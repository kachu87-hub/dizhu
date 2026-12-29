/* ============================================================================
   v14.5（2026-12-29）整合下一步 120～121 與 v14.4 留下的把手項目：
   120 魚道（護岸附掛工 kind＝fish）沿用原工具魚道 fw 的全部參數（54 欄、7 組，單位 cm 照原圖）：
       a.sp＝原工具 sp（預設＝原值）；直走沿護岸用不到的欄位（階數、迴轉池、出口轉向段、過壩段、
       靠岸側牆、入口底高程、外側擋牆基礎底、設於左右岸、距中心）灰掉並寫原因。
       斷面：槽底＝各樁護岸基礎頂（牆趾），靠岸側用護岸牆面；底板 s、通道內寬 b、外側擋牆頂厚 t、
       外坡 1:mo（自底板底起算）、牆頂＝槽底＋h（不超過護岸頂）。
       數量依原工具算式、幾何取本系統各斷面（平均斷面法）：混凝土、鋼筋依配筋（D19@sp＋D13@lsp）、軀體模板、
       仿岩模板、消能檻（自上游端 b0 起每 bs 一座）、靠岸植筋（植入護岸牆）、側面封牆、排石深槽（放下游端）、開挖。
       附掛工魚道專頁：左參數欄（反亮、灰欄）＋右三窗（現地橫斷、本體平面、縱斷立面）＋「標準圖」頁籤（原圖）。
   121 結構物 ① 高程「左右偏移」◀ ▶ 跟著橫斷面畫面方向（水流←減時 ◀＝往右岸），提示字寫出畫面方向與岸別；off 定義不變。
   把手：現地橫斷淡化其他時，滑鼠移到護岸／排水溝把手（或拖曳、點選輸入中）恢復原色。
   ============================================================================ */
var V145 = { pg: null, hl: null };

/* ======================= 120 魚道：原工具參數 ======================= */
const V145_NA = {
  p_nS: '沿護岸直走一段（多階迴轉不做）', p_L: '長度＝附掛工起訖樁號', p_g: '無迴轉', p_Z0: '槽底＝各樁護岸基礎頂', p_dzc: '無出口轉向段',
  p_bw: '靠岸側用護岸牆面，不另做側牆', p_Zf: '外側擋牆基礎底＝底板底', p_pl: '無迴轉池', p_cg: '無出口轉向段', p_Lo: '出口只在溪旁，無過壩段',
  p_npL: '無過壩段', p_nps: '無過壩段', p_npl: '無過壩段', p_side: '岸別跟所掛的護岸', p_xb: '位置＝護岸牆趾'
};
const V145_HL = {   // 參數 → 圖上元件
  p_b: ['ch'], p_t: ['wall'], p_h: ['wall'], p_s: ['slab'], p_mo: ['wall'], p_D1: ['wall', 'slab'], p_D2: ['wall', 'slab'], p_sp: ['wall', 'slab'], p_lsp: ['wall', 'slab'], p_cv: ['wall', 'slab'],
  p_dwN: ['dw'], p_dwL: ['dw'], p_S: ['bot'], p_nSW: ['sw'], p_nTR: ['tr']
};
['bs', 'b0', 'ta', 'ha', 'tb', 'hb', 'br', 'bL1', 'bL2'].forEach(k => { V145_HL['p_' + k] = ['baf']; });
['swH', 'swT', 'swB', 'swD', 'swN', 'swL', 'swR'].forEach(k => { V145_HL['p_' + k] = ['sw']; });
['trW', 'trD', 'A1', 'A2', 'A3', 'tL1', 'tL2', 'tR'].forEach(k => { V145_HL['p_' + k] = ['tr']; });
const V145_WD = { 10: 0.56, 13: 0.994, 16: 1.56, 19: 2.25, 22: 3.04, 25: 3.98 };
V99A.kinds.fish.P = [];   // 參數改存 a.sp（原工具 54 欄），不用通用格
function v145Def() { return Object.assign({}, TCO_S.fw.DEF); }
function v145SpFrom(o) {   // 舊 v14.4（8 欄 m）→ 原工具 sp（cm）
  const sp = v145Def(); if (o && o.sp && typeof o.sp === 'object') return Object.assign(sp, o.sp);
  const p = (o && o.p) || {}, cm = v => Math.round(v * 1000) / 10;
  if (+p.b > 0) sp.p_b = cm(+p.b); if (+p.t > 0) sp.p_t = cm(+p.t); if (+p.h > 0) sp.p_h = cm(+p.h); if (+p.s > 0) sp.p_s = cm(+p.s); if (+p.bs > 0) sp.p_bs = cm(+p.bs);
  if (+p.hb > 0 && Math.abs(+p.hb - 0.6) > 1e-6) { const k = +p.hb * 100 / 60; sp.p_ha = Math.round(50 * k); sp.p_hb = Math.round(70 * k); }
  if (+p.tb > 0 && Math.abs(+p.tb - 0.4) > 1e-6) { const k = +p.tb * 100 / 40; sp.p_ta = Math.round(30 * k); sp.p_tb = Math.round(50 * k); }
  return sp;
}
{ const _n = v99Norm; v99Norm = function (o) { const r = _n.apply(this, arguments); if (r.kind === 'fish') r.sp = v145SpFrom(o); return r; }; }
function v145P(a) { if (!a.sp) a.sp = v145SpFrom(a); return TCO_S.fw.getParams(a.sp); }

/* ---- 斷面幾何（距中心 a 為正、z 高程） ---- */
function v145Geo(sec, a, sd) {
  const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null; if (!G || !G.polys || !G.G || !G.G.face || !G.G.face.length) return null;
  const PP = G.polys.map(p => p.pts).filter(p => p && p.length > 2), toe = G.G.face[0]; if (!PP.length || !toe) return null;
  const aI = Z => { let m = Infinity; PP.forEach(p => { for (let i = 0; i < p.length; i++) { const A = p[i], C = p[(i + 1) % p.length]; if ((A[1] - Z) * (C[1] - Z) > 0) continue;
      m = Math.abs(C[1] - A[1]) < 1e-9 ? Math.min(m, A[0], C[0]) : Math.min(m, A[0] + (Z - A[1]) * (C[0] - A[0]) / (C[1] - A[1])); } }); return Number.isFinite(m) ? m : toe[0]; };
  const P = v145P(a), b = P.b / 100, t = P.t / 100, h = P.h / 100, s = P.s / 100, mo = Math.max(0, +P.mo || 0);
  const z0 = toe[1] + (+a.dz || 0), zTop = Math.max(...PP[0].map(q => q[1])), aT = toe[0], aW = aT - b, zs = z0 - s, zw = Math.max(z0 + 0.05, Math.min(z0 + h, zTop));
  const H = zw - zs, aOt = aW - t, aOb = aOt - mo * H;
  const inner = []; for (let k = 0; k <= V144.NI; k++) { const z = zs + (z0 - zs) * k / V144.NI; inner.push([Math.max(aW + 0.01, aI(z - (k === V144.NI ? 1e-4 : -1e-4))), z]); }
  const slab = [[aW, zs]].concat(inner).concat([[aW, z0]]), wall = [[aOb, zs], [aW, zs], [aW, zw], [aOt, zw]];
  return { aO: aOb, aOb, aOt, aW, aT, z0, zw, zs, zTop, H, slab, wall, aI, G, P };
}
v144FishGeo = v145Geo;   // v14.4 的斷面、縱斷、3D 都改用原工具參數
{ const _sh = v99Shape; v99Shape = function (a) { if (a.kind !== 'fish') return _sh.apply(this, arguments); const n = V144.NI + 3; return [Array.from({ length: n }, () => [0, 0]), [[0, 0], [1, 0], [1, 1], [0, 1]]]; }; }

/* ---- 上游端、消能檻、封牆／深槽位置 ---- */
function v145Up(s0, s1) { try { return getDesignZ(s0) >= getDesignZ(s1) ? 1 : -1; } catch (e) { return 1; } }   // +1＝s0 為上游端
function v145Baf(a, s0, s1) {   // 消能檻樁號（自上游端 b0 起每 bs 一座，不超過下游端 tb/2）
  const P = v145P(a), L = (s1 - s0) * 100, up = v145Up(s0, s1), out = [], bs = Math.max(10, P.bs);
  for (let j = 0; j < 400; j++) { const d = P.b0 + j * bs; if (d > L - P.tb / 2 + 1e-6) break; out.push(up > 0 ? s0 + d / 100 : s1 - d / 100); }
  return out;
}
function v145Dn(a) {   // 整段最下游端 {s, d：往下游 +1/−1}
  const R = v99Ranges(a); if (!R.length) return null; const s0 = Math.min(...R.map(r => r[0])), s1 = Math.max(...R.map(r => r[1])), up = v145Up(s0, s1);
  return up > 0 ? { s: s1, d: 1 } : { s: s0, d: -1 };
}
function v145Secs(s0, s1) { return (state.sections || []).filter(x => x.sta >= s0 - 0.02 && x.sta <= s1 + 0.02).sort((x, y) => x.sta - y.sta); }

/* ---- 平面 ---- */
{ const _pl = v99Plan; v99Plan = function (a) {
    if (a.kind !== 'fish') return _pl.apply(this, arguments);
    const out = [], P = v145P(a), dn = v145Dn(a);
    v99Ranges(a).forEach(([s0, s1]) => v99Sides(a).forEach(sd => {
      const sg = sd === 'L' ? -1 : 1, n = Math.max(2, Math.ceil((s1 - s0) / 1)), l0 = [], l1 = [], l2 = [], l3 = [], bf = [];
      const at = s => { const g = getPointAndNormalAtStation(s), sec = v144Near(s), F = sec && g ? v145Geo(sec, a, sd) : null; if (!F) return null; const W = o => { const q = sg * o; return [g.x - g.nx * q, g.y - g.ny * q]; }; return { F, W, g }; };
      for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, A = at(s); if (!A) continue; l0.push(A.W(A.F.aT)); l1.push(A.W(A.F.aOb)); l2.push(A.W(A.F.aW)); l3.push(A.W(A.F.aOt)); }
      v145Baf(a, s0, s1).forEach(s => { const A = at(s); if (A) bf.push([A.W(A.F.aW), A.W(A.F.aT)]); });
      const G = { l0, l1, l2, l3, bf, sd, s0, s1 };
      if (dn && Math.abs(dn.s - (dn.d > 0 ? s1 : s0)) < 1e-6) {   // 下游端：側面封牆（槽內）、排石深槽（槽外往下游）
        const A = at(dn.s), sw = Math.max(0.05, P.swD / 100);
        if (A && P.nSW > 0) { const B = at(dn.s - dn.d * sw); if (B) G.sw = [A.W(A.F.aT), A.W(A.F.aOb), B.W(B.F.aOb), B.W(B.F.aT)]; }
        if (A && P.nTR > 0) { const Lt = Math.max(0.5, (+P.tL1 || 0) + (+P.tL2 || 0)), c = (A.F.aT + A.F.aOb) / 2, hw = P.trW / 200, e = dn.s + dn.d * Lt, g2 = getPointAndNormalAtStation(e) || getPointAndNormalAtStation(dn.s);
          const W2 = o => { const q = sg * o; return [g2.x - g2.nx * q, g2.y - g2.ny * q]; }; G.tr = [A.W(c - hw), A.W(c + hw), W2(c + hw), W2(c - hw)]; G.trL = Lt; }
      }
      if (l0.length > 1) out.push(G); }));
    return out;
  }; }
{ const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try { if (state.viewMode !== '2D') return; (state.att || []).forEach((a, i) => { if (a.kind !== 'fish') return; v99Plan(a).forEach(G => {
      const ln = (P, cl) => { ctx.beginPath(); P.forEach((q, k) => { const s = worldToScreen2D(q[0], q[1]); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); if (cl) ctx.closePath(); ctx.stroke(); };
      ctx.save(); ctx.strokeStyle = V99A.kinds.fish.col; ctx.lineWidth = i === V99_SEL ? 1.4 : 0.8; ctx.setLineDash([]); if (G.l3.length > 1) ln(G.l3);
      if (G.sw) { ctx.lineWidth = 1.2; ln(G.sw, true); }
      if (G.tr) { ctx.setLineDash([5, 3]); ctx.lineWidth = 1; ln(G.tr, true); const m = G.tr.reduce((p, q) => [p[0] + q[0] / 4, p[1] + q[1] / 4], [0, 0]), s = worldToScreen2D(m[0], m[1]); ctx.fillStyle = V99A.kinds.fish.col; ctx.font = '10.5px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.fillText('排石深槽', s.x, s.y); }
      ctx.restore(); }); }); } catch (e) { console.error('v145 fish plan', e); }
  };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    _xp.apply(this, arguments);
    try { (state.att || []).forEach(a => { if (a.kind !== 'fish') return; v99Plan(a).forEach(G => { if (G.l3.length > 1) D.poly(G.l3, 'ATTACH_PLAN', 30, 0, false); if (G.sw) D.poly(G.sw, 'ATTACH_PLAN', 30, 0, true); if (G.tr) D.poly(G.tr, 'ATTACH_PLAN', 30, 0, true, 'DASHED'); }); }); } catch (e) { console.error('v145 fish dxf', e); }
  };
}

/* ---- 數量（原工具算式，幾何取各斷面） ---- */
function v145Qty(a) {
  const P = v145P(a), R = v99Ranges(a), rows = [], L = v99Len(a), chk = []; if (!(L > 0.05)) return { L: 0, rows, chk };
  const area = Q => { let s = 0; for (let i = 0; i < Q.length; i++) { const A = Q[i], B = Q[(i + 1) % Q.length]; s += A[0] * B[1] - B[0] * A[1]; } return Math.abs(s) / 2; };
  const w1 = V145_WD[P.D1] || 2.25, w2 = V145_WD[P.D2] || 0.994, c2 = 2 * P.cv / 100, bm = P.b / 100, sl = Math.sqrt(1 + P.mo * P.mo), N = v => String(Math.round(v * 100) / 100), F2 = v => (+v).toFixed(2);
  const faces = H => [H - c2, H * sl - c2, bm + 0.2], rbm = H => { const f = faces(H); return f.reduce((x, c) => x + c, 0) / (P.sp / 100) * w1 + f.reduce((x, c) => x + Math.floor(c / (P.lsp / 100) + 1e-6) + 1, 0) * w2; };
  let Vs = 0, Vw = 0, Rb = 0, Fm = 0, Fr = 0, Vx = 0, nB = 0, hS = 0, nS = 0, dzMax = 0, Hs = [];
  R.forEach(([s0, s1]) => v99Sides(a).forEach(sd => {
    const Q = [];
    v145Secs(s0, s1).forEach(sec => { const F = v145Geo(sec, a, sd); if (!F) return; const sg = sd === 'L' ? -1 : 1; let ex = 0;
      for (let k = 0; k < 10; k++) { const aa = F.aOb + (F.aT - F.aOb) * (k + 0.5) / 10, g = secInterp(sec, sg * aa, 'groundZ'); if (Number.isFinite(g)) ex += Math.max(0, g - F.zs) * (F.aT - F.aOb) / 10; }
      Q.push({ s: Math.max(s0, Math.min(s1, sec.sta)), as: area(F.slab), aw: area(F.wall), H: F.H, z0: F.z0, ex }); hS += F.zw - F.z0; nS++; Hs.push(F.H); });
    if (Q.length === 1) Q.push(Object.assign({}, Q[0], { s: Q[0].s === s0 ? s1 : s0 }));
    for (let i = 1; i < Q.length; i++) { const d = Q[i].s - Q[i - 1].s; if (!(d > 0)) continue; const A = Q[i - 1], B = Q[i];
      Vs += (A.as + B.as) / 2 * d; Vw += (A.aw + B.aw) / 2 * d; Rb += (rbm(A.H) + rbm(B.H)) / 2 * d * 1.05; Fm += (A.H + B.H) / 2 * d; Fr += (A.H + B.H) / 2 * sl * d; Vx += (A.ex + B.ex) / 2 * d; }
    if (Q.length > 1) { const S = Math.abs(Q[Q.length - 1].z0 - Q[0].z0) / Math.max(0.01, Q[Q.length - 1].s - Q[0].s) * 100; dzMax = Math.max(dzMax, S); }
    nB += v145Baf(a, s0, s1).length; }));
  const Hm = Hs.length ? Hs.reduce((x, c) => x + c, 0) / Hs.length : P.h / 100 + P.s / 100;
  rows.push({ it: '魚道 底板＋外側擋牆 280kgf/cm² 混凝土', u: 'm³', v: Vs + Vw, fx: `底板（通道內寬 ${N(bm)} 鋪到護岸前緣、厚 ${N(P.s / 100)}）${F2(Vs)}＋外側擋牆 (${N(P.t / 100)}+${N(P.t / 100)}+${N(P.mo)}×H)×0.5×H（H＝底板底到牆頂，平均 ${F2(Hm)} m）${F2(Vw)}；各斷面平均斷面法 L=${F2(L)} m；靠岸側用護岸牆面` });
  rows.push({ it: `魚道 鋼筋（D${P.D1}@${N(P.sp)}＋D${P.D2}@${N(P.lsp)}）`, u: 'kg', v: Rb, fx: `原工具式：每 m＝(Σ面長)/${N(P.sp / 100)}×${w1}＋Σ(int(面長/${N(P.lsp / 100)})+1)×${w2}，面長＝H−${N(c2)}、H×${sl.toFixed(3)}−${N(c2)}、${N(bm)}+0.2；×長 ×1.05（平均 H ${F2(Hm)} m 每 m ${F2(rbm(Hm) * 1.05)} kg）` });
  rows.push({ it: '魚道 軀體模板', u: 'm²', v: Fm, fx: `外側擋牆內面 H×L（平均 H ${F2(Hm)} m）` });
  rows.push({ it: '魚道 仿岩模板（外坡面）', u: 'm²', v: Fr, fx: `H×√(1+${N(P.mo)}²)×L＝${F2(Hm)}×${sl.toFixed(3)}×${F2(L)}` });
  const cv1 = (P.ta * P.ha + P.tb * P.hb) / 1e4 * 0.5 * bm, rb1 = w2 * (3 * P.bL1 / 100 + 2 * P.bL2 / 100) * 1.05, fm1 = (P.ha + P.hb) / 100 * bm * 0.5 * 2;
  rows.push({ it: '魚道 消能檻', u: '座', v: nB, fx: `自上游端 ${N(P.b0)} cm 起每 ${N(P.bs)} cm 一座（不超過下游端）` });
  if (nB) {
    rows.push({ it: '魚道 消能檻 280kgf/cm² 混凝土', u: 'm³', v: cv1 * nB, fx: `每座 (${N(P.ta / 100)}×${N(P.ha / 100)}+${N(P.tb / 100)}×${N(P.hb / 100)})×0.5×${N(bm)}＝${cv1.toFixed(3)} × ${nB} 座` });
    rows.push({ it: '魚道 消能檻 鋼筋', u: 'kg', v: rb1 * nB, fx: `每座 ${w2}×(3×${N(P.bL1 / 100)}+2×${N(P.bL2 / 100)})×1.05＝${F2(rb1)} × ${nB} 座` });
    rows.push({ it: '魚道 消能檻 植筋', u: '孔', v: 6 * nB, fx: `每座 6 孔 × ${nB} 座` });
    rows.push({ it: '魚道 消能檻 軀體模板', u: 'm²', v: fm1 * nB, fx: `每座 (${N(P.ha / 100)}+${N(P.hb / 100)})×${N(bm)}×0.5×2＝${F2(fm1)} × ${nB} 座` });
  }
  const nD = Math.ceil(P.dwN * L - 1e-6);
  rows.push({ it: `魚道 靠岸植筋 D${P.D1} L=${N(P.dwL / 100)}m（植入護岸牆）`, u: '孔', v: nD, fx: `${N(P.dwN)} 孔/m × ${F2(L)} m` });
  rows.push({ it: '魚道 靠岸植筋 鋼筋', u: 'kg', v: nD * P.dwL / 100 * w1 * 1.05, fx: `${nD}×${N(P.dwL / 100)}×${w1}×1.05` });
  const nW = Math.max(0, Math.round(P.nSW)), nT = Math.max(0, Math.round(P.nTR));
  if (nW) { const cv = (P.swT + P.swB) / 200 * P.swH / 100 * P.swD / 100;
    rows.push({ it: `魚道 側面封牆（下游端 ${nW} 座）280kgf/cm² 混凝土`, u: 'm³', v: cv * nW, fx: `每座 (${N(P.swT / 100)}+${N(P.swB / 100)})×0.5×${N(P.swH / 100)}×${N(P.swD / 100)}＝${cv.toFixed(3)} × ${nW}` });
    rows.push({ it: '魚道 側面封牆 鋼筋（植筋）', u: 'kg', v: 0.994 * P.swN * P.swL / 100 * 1.05 * nW, fx: `每座 0.994×${N(P.swN)}×${N(P.swL / 100)}×1.05 × ${nW}` });
    rows.push({ it: '魚道 側面封牆 植筋', u: '孔', v: Math.round(P.swN) * nW, fx: `每座 ${N(P.swN)} 孔 × ${nW}` });
    rows.push({ it: '魚道 側面封牆 仿岩模板', u: 'm²', v: (P.swR * 1.044 + P.swD / 100 * P.swH / 100) * nW, fx: `每座 ${N(P.swR)}×1.044+${N(P.swD / 100)}×${N(P.swH / 100)} × ${nW}` });
    rows.push({ it: '魚道 側面封牆 軀體模板', u: 'm²', v: (P.swT + P.swB) / 200 * P.swH / 100 * sl * nW, fx: `每座 (${N(P.swB / 100)}+${N(P.swT / 100)})×0.5×${N(P.swH / 100)}×${sl.toFixed(3)} × ${nW}` }); }
  if (nT) { const v1 = ((P.A1 + P.A2) / 2 * P.tL1 + (P.A2 + P.A3) / 2 * P.tL2) * P.tR;
    rows.push({ it: `魚道 排石深槽（下游端 ${nT} 座）採塊石`, u: 'm³', v: v1 * nT, fx: `每座 ((${N(P.A1)}+${N(P.A2)})×0.5×${N(P.tL1)}+(${N(P.A2)}+${N(P.A3)})×0.5×${N(P.tL2)})×${N(P.tR)}＝${F2(v1)} × ${nT}` }); }
  rows.push({ it: '魚道 結構物開挖（概估）', u: 'm³', v: Vx, fx: '底板底以上、地面以下、外側擋牆外緣到護岸前緣（平均斷面法；未扣護岸開挖重疊）' });
  rows.forEach(r => { if (/^(孔|座|支|塊|片)$/.test(r.u)) r.v = Math.round(r.v); });
  chk.push({ ok: !(dzMax > P.S + 0.05), text: `槽底縱坡（跟護岸基礎頂）最大 ${dzMax.toFixed(1)}%，原圖斜率 S ${P.S}%` + (dzMax > P.S + 0.05 ? '：超過，請檢討' : '') });
  chk.push({ ok: P.bs >= 150, text: `消能檻間距 ${P.bs} cm、共 ${nB} 座` });
  return { L, rows, hw: nS ? hS / nS : 0, chk, Hm };
}
{ const _q = v99Qty; v99Qty = function (a) { return a.kind === 'fish' ? v145Qty(a) : _q.apply(this, arguments); }; }

/* ---- 舊專案 fw → 附掛工魚道：整份原工具參數保留 ---- */
v144FwConvert = function () {
  if (!v144FishOn()) return 0; const L = (state.structs || []).filter(st => st.type === 'sill' && st.sty === 'fw' && !st.par); if (!L.length) return 0;
  let n = 0; const msg = [];
  L.forEach(st => { try {
    const P = TCO_S.fw.getParams(st.sp || {}), d = st.dir < 0 ? -1 : 1, rs = +P.side === -1 ? -1 : 1, b = (rs > 0) === (d > 0) ? 'R' : 'L';
    let rv = null; (state.revs || []).forEach(r => { if (r.side !== b || r.ign) return; const Q = rvLim(r); if (st.sta >= Q.a - 1e-6 && st.sta <= Q.b + 1e-6) rv = rv || r; });
    if (!rv) return;
    const Ln = Math.max(2, +st.p.d1 || 20), Q = rvLim(rv), s0 = st.sta, s1 = Math.max(Q.a, Math.min(Q.b, st.sta + d * Ln));
    state.att = state.att || []; state.att.push(v99Norm({ host: 'rv', hid: rv.id, at: 'toe', kind: 'fish', s0: Math.min(s0, s1), s1: Math.max(s0, s1), sp: Object.assign({}, st.sp || {}) }));
    const i = state.structs.indexOf(st); if (i >= 0) state.structs.splice(i, 1); n++; msg.push(`${st.name}→${rvName(rv)} 魚道`);
  } catch (e) { console.warn('v145 fw convert', e); } });
  if (n) { state.structSel = -1; V144.fwMsg = `🐟 魚道改為護岸附屬設施：${msg.join('、')}（原圖參數全部保留；護岸分頁「附掛工」→ 專頁可改）`; }
  return n;
};

/* ---- 參數卡（側欄與專頁共用） ---- */
function v145ParamHTML(i, pg) {
  const a = (state.att || [])[i]; if (!a || a.kind !== 'fish') return ''; const S = TCO_S.fw, sp = a.sp || {};
  const inp = q => { const v = sp[q.k] ?? q.def, na = V145_NA[q.k], dis = na ? ` disabled title="不適用：${escAttr(na)}"` : '', ev = `onchange="v145Set(${i},'${q.k}',this)" onfocus="v145Hl('${q.k}')" onblur="v145Hl(null)"`;
    return q.opt ? `<select class="input-select" style="width:110px;font-size:11px;"${dis} ${ev}>${q.opt.map(([o, t]) => `<option value="${o}"${String(v) === String(o) ? ' selected' : ''}>${escAttr(t)}</option>`).join('')}</select>`
      : `<input type="number" class="input-num" style="width:72px;font-size:11px;" step="${q.st || 1}"${q.min ? ` min="${q.min}"` : ''}${q.max && +q.max > 0 ? ` max="${q.max}"` : ''} value="${v}" data-v145="${q.k}"${dis} ${ev}>`; };
  const grp = S.GT.map((t, gi) => ({ t, qs: S.PR.filter(q => q.g === gi) })).filter(g => g.qs.length);
  const op = V145.open || (V145.open = {});
  return grp.map((g, gi) => `<details class="v145g"${pg || op[gi] ? ' open' : ''} ontoggle="V145.open[${gi}]=this.open"><summary>${escAttr(g.t)}</summary><div class="v145gb">` +
    g.qs.map(q => { const na = V145_NA[q.k]; return `<label class="v145r${na ? ' na' : ''}" data-k="${q.k}"><span>${escAttr(q.nm)}${na ? `<i>（不適用：${escAttr(na)}）</i>` : ''}</span>${inp(q)}</label>`; }).join('') + '</div></details>').join('');
}
function v145Set(i, k, el) {
  const a = (state.att || [])[i]; if (!a || a.kind !== 'fish' || V145_NA[k]) return; const q = TCO_S.fw.PR.find(x => x.k === k); if (!q) return;
  let v = el.value; if (!q.opt) { v = parseFloat(v); if (!Number.isFinite(v)) { el.value = a.sp[k] ?? q.def; return; } if (q.min !== '' && v < +q.min) v = +q.min; if (q.max !== '' && +q.max > 0 && v > +q.max) v = +q.max; if (String(v) !== el.value) el.value = v; }
  pushUndoSnapshot(); a.sp = Object.assign({}, a.sp || {}, { [k]: v }); rebuildAlignmentAndSections(); v99UI(false);
  if (V145.pg && V145.pg.i === i) v145PgRefresh();
}
function v145Hl(k) { V145.hl = k ? (V145_HL[k] || null) : null; if (V145.pg) v145PgDraw(); }
function v145QtyHTML(Q) {
  return `<table class="v145t"><tr><th>項目</th><th>數量</th><th>單位</th></tr>${Q.rows.map(r => `<tr title="${escAttr(r.fx)}"><td>${escAttr(r.it.replace(/^魚道 /, ''))}</td><td style="text-align:right;">${/^(孔|座|支|塊|片)$/.test(r.u) ? Math.round(r.v) : (+r.v).toFixed(2)}</td><td>${r.u}</td></tr>`).join('')}</table>` +
    (Q.chk || []).map(c => `<div style="font-size:10.5px;color:${c.ok ? '#047857' : '#b45309'};">${c.ok ? '✔' : '⚠'} ${escAttr(c.text)}</div>`).join('');
}
(function () {
  const s = document.createElement('style');
  s.textContent = `
  .v145g { border:1px solid var(--border-dim,#cbd5e1); border-radius:4px; margin-top:4px; }
  .v145g > summary { font-size:11px; font-weight:700; color:#0369a1; padding:2px 6px; cursor:pointer; }
  .v145gb { display:grid; grid-template-columns:1fr; gap:2px; padding:2px 6px 4px; }
  .v145r { display:flex; justify-content:space-between; align-items:center; gap:6px; font-size:11px; }
  .v145r.na > span { color:#94a3b8; } .v145r i { font-style:normal; font-size:10px; color:#94a3b8; }
  .v145r input:disabled, .v145r select:disabled { background:#e2e8f0; color:#64748b; }
  .v145t { border-collapse:collapse; width:100%; font-size:10.5px; margin-top:4px; }
  .v145t th, .v145t td { border:1px solid #cbd5e1; padding:1px 4px; } .v145t th { background:#f1f5f9; }
  #v145Pg { position:fixed; inset:0; z-index:9000; display:none; flex-direction:column; background:#070a0f; zoom:var(--ts,1); }
  #v145Pg.on { display:flex; }
  #v145Bar { display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding:5px 10px; background:#0f172a; color:#e2e8f0; border-bottom:1px solid #334155; font-size:12px; }
  #v145Bar .btn { padding:3px 9px; font-size:12px; } #v145Bar .btn.on { background:#0e7490; color:#fff; border-color:#22d3ee; }
  #v145Bar b { color:#ffd08a; font-size:14px; } #v145Bar .gap { flex:1 1 0; }
  #v145Main { flex:1 1 auto; display:flex; min-height:0; }
  #v145L { width:440px; flex:0 0 440px; background:#fff; color:#0f172a; overflow-y:auto; padding:6px 10px 40px; border-right:1px solid #d7dde6; }
  #v145R { flex:1 1 auto; position:relative; min-width:0; }
  .v145c { position:absolute; border:1px solid #1e3a5f; background:#0b1018; overflow:hidden; }
  .v145c .hd { position:absolute; left:0; top:0; right:0; height:24px; display:flex; align-items:center; gap:6px; padding:0 6px; background:#0f1c2e; color:#7dd3fc; font-size:12px; font-weight:700; z-index:2; }
  .v145c .hd span { color:#94a3b8; font-weight:400; font-size:10.5px; }
  .v145c canvas { position:absolute; left:0; top:24px; width:100%; height:calc(100% - 24px); cursor:grab; }
  .v145k { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:4px; margin:6px 0; }
  .v145k > div { border:1px solid #e2e8f0; border-radius:5px; padding:3px 5px; } .v145k b { display:block; font-size:13px; font-family:"JetBrains Mono",monospace; } .v145k span { font-size:10px; color:#64748b; }
  `;
  document.head.appendChild(s);
})();
/* ---- 側欄卡片：每筆魚道加參數與專頁鈕 ---- */
{ const _ui = v99UI; v99UI = function () {
    const r = _ui.apply(this, arguments);
    try { const box = document.getElementById('v99Att'), L = box && box.querySelector('.rvab > div[style*="max-height"]'); if (!L) return r;
      (state.att || []).forEach((a, i) => { if (a.kind !== 'fish') return; const el = L.children[i]; if (!el || el.querySelector('.v145pgb')) return;
        const btn = `<button class="btn v145pgb" style="padding:0 7px;" onclick="event.stopPropagation();v145PgOpen(${i})" title="魚道專頁：原圖參數 54 欄、現地橫斷／平面／縱斷三視圖、標準圖">📄 專頁</button>`;
        if (i !== V99_SEL) { const x = el.querySelector('button'); if (x) x.insertAdjacentHTML('beforebegin', btn); return; }
        const Q = v99Qty(a), last = el.lastElementChild;
        const head = `<div style="margin-top:4px;display:flex;gap:4px;align-items:center;">${btn}<span style="color:var(--text-muted);">原圖參數（單位 cm，灰色＝沿護岸直走不適用）</span></div>`;
        if (last) last.outerHTML = head + `<div class="v145side">${v145ParamHTML(i, false)}</div><div style="margin-top:3px;">${v145QtyHTML(Q)}</div>`;
      }); } catch (e) { console.warn('v145 ui', e); }
    return r;
  }; }

/* ======================= 120 魚道專頁（三視圖＋標準圖） ======================= */
function v145Ix() { const P = V145.pg; if (!P) return -1; const i = (state.att || []).findIndex(a => a.id === P.id); P.i = i; return i; }
function v145A() { const i = v145Ix(); return i >= 0 ? state.att[i] : null; }
function v145PgBuild() {
  let el = document.getElementById('v145Pg'); if (el) return el;
  el = document.createElement('div'); el.id = 'v145Pg';
  el.innerHTML = `<div id="v145Bar"><button class="btn" onclick="v145PgClose()" title="回到主畫面（Esc）">← 回圖面</button><b id="v145Ttl"></b><span id="v145Sub" style="color:#94a3b8;"></span>
    <select class="input-select" id="v145Sw" onchange="v145PgOpen(+this.value)" style="max-width:220px;"></select><span class="gap"></span>
    <button class="btn" data-v="tri" onclick="v145PgTab('tri')" title="現地橫斷、本體平面、縱斷立面">三視圖</button><button class="btn" data-v="std" onclick="v145PgTab('std')" title="原圖標準圖（數量表＝本系統數量）">標準圖</button>
    <button class="btn" onclick="v145PgStep(-1)" title="上一個斷面（魚道範圍內）">上一樁</button><span id="v145Sta" style="font-family:'JetBrains Mono',monospace;"></span><button class="btn" onclick="v145PgStep(1)" title="下一個斷面（魚道範圍內）">下一樁</button>
    <button class="btn" onclick="v145PgFit()" title="各窗縮放到全圖">全圖</button></div>
    <div id="v145Main"><aside id="v145L"></aside><div id="v145R">
      <div class="v145c" data-c="x"><div class="hd">現地橫斷<span id="v145Xs"></span></div><canvas></canvas></div>
      <div class="v145c" data-c="p"><div class="hd">本體平面<span>橫軸＝樁號、縱軸＝距中心；青箭頭＝水流、灰帶＝護岸</span></div><canvas></canvas></div>
      <div class="v145c" data-c="z"><div class="hd">縱斷立面<span id="v145Zs"></span></div><canvas></canvas></div>
      <div class="v145c" data-c="s" style="display:none;"><div class="hd">標準圖<span>原工具魚道標準圖（沿護岸直走：1 段斜坡）；數量表＝本系統數量</span></div><canvas></canvas></div></div></div>`;
  document.body.appendChild(el);
  el.querySelectorAll('.v145c').forEach(c => v145Wire(c.dataset.c, c.querySelector('canvas')));
  window.addEventListener('resize', () => { if (V145.pg) { v145PgLay(); v145PgDraw(); } });
  window.addEventListener('keydown', e => { if (V145.pg && e.key === 'Escape') { e.stopPropagation(); v145PgClose(); } }, true);
  return el;
}
function v145PgOpen(i) {
  const a = (state.att || [])[i]; if (!a || a.kind !== 'fish') return false; const el = v145PgBuild();
  V145.pg = { id: a.id, i, tab: (V145.pg && V145.pg.tab) || 'tri', V: {}, si: -1 }; V99_SEL = i; el.classList.add('on');
  const R = v99Ranges(a), S = R.length ? v145Secs(Math.min(...R.map(r => r[0])), Math.max(...R.map(r => r[1]))) : [], m = R.length ? (R[0][0] + R[R.length - 1][1]) / 2 : 0;
  let bk = -1, bd = 1e9; S.forEach(s => { const d = Math.abs(s.sta - m); if (d < bd) { bd = d; bk = state.sections.indexOf(s); } }); V145.pg.si = bk;
  v145PgHead(); v145PgLeft(); v145PgTab(V145.pg.tab); return true;
}
function v145PgClose() { const el = document.getElementById('v145Pg'); if (el) el.classList.remove('on'); V145.pg = null; V145.hl = null; try { v99UI(true); } catch (e) { } requestRedraw(); }
function v145PgHead() {
  const a = v145A(); if (!a) { v145PgClose(); return; } const i = V145.pg.i, R = v99Ranges(a), rv = v99Rv(a);
  document.getElementById('v145Ttl').textContent = `附掛#${i + 1} 魚道　專頁`;
  document.getElementById('v145Sub').textContent = `${rv ? rvName(rv) : '（護岸已刪）'}・牆趾　${R.length ? formatStation(Math.min(...R.map(r => r[0]))) + '～' + formatStation(Math.max(...R.map(r => r[1]))) : '（範圍為 0）'}`;
  document.getElementById('v145Sw').innerHTML = (state.att || []).map((x, j) => x.kind === 'fish' ? `<option value="${j}"${j === i ? ' selected' : ''}>附掛#${j + 1} 魚道</option>` : '').join('');
  const sec = state.sections[V145.pg.si]; document.getElementById('v145Sta').textContent = sec ? formatStation(sec.sta) : '—';
  document.querySelectorAll('#v145Bar [data-v]').forEach(b => b.classList.toggle('on', b.dataset.v === V145.pg.tab));
}
function v145PgLeft() {
  const a = v145A(), L = document.getElementById('v145L'); if (!a || !L) return; const i = V145.pg.i, Q = v99Qty(a), R = v99Ranges(a);
  const sum = u => Q.rows.filter(r => r.u === u && (u !== 'm³' || /混凝土/.test(r.it))).reduce((x, r) => x + r.v, 0);
  L.innerHTML = `<div class="v145k" id="v145K"></div>
    <div style="display:flex;gap:4px;align-items:center;font-size:11px;flex-wrap:wrap;"><span>起</span><input class="input-num" style="width:84px;" value="${R.length ? formatStation(Math.min(a.s0, a.s1)) : ''}" onchange="v145SetRange(${i},'s0',this)"><span>迄</span><input class="input-num" style="width:84px;" value="${formatStation(Math.max(a.s0, a.s1))}" onchange="v145SetRange(${i},'s1',this)"><span>高程微調</span><input class="input-num" style="width:44px;" value="${a.dz}" onchange="v145SetRange(${i},'dz',this)"><span>m</span></div>
    <div style="font-size:10.5px;color:#64748b;margin:3px 0;">槽底＝各樁護岸基礎頂、靠岸側用護岸牆面、外牆頂不超過護岸頂；消能檻自上游端排起，側面封牆、排石深槽放下游端。點欄位時圖上相關線條亮洋紅。</div>
    ${v145ParamHTML(i, true)}<div style="margin-top:6px;font-weight:700;font-size:12px;color:#0369a1;">工程數量（依圖面幾何、原工具算式）</div><div id="v145Q">${v145QtyHTML(Q)}</div>`;
  v145PgKpi(Q, sum);
}
function v145PgKpi(Q, sum) {
  const k = document.getElementById('v145K'); if (!k) return; sum = sum || (u => Q.rows.filter(r => r.u === u && (u !== 'm³' || /混凝土/.test(r.it))).reduce((x, r) => x + r.v, 0));
  const ok = (Q.chk || []).every(c => c.ok);
  k.innerHTML = [[Q.L.toFixed(2), '長 m'], [sum('m³').toFixed(2), '混凝土 m³'], [Math.round(sum('kg')), '鋼筋 kg'], [ok ? '✓' : '⚠', '檢核']].map(([v, l], j) => `<div><b style="${j === 3 ? `color:${ok ? '#047857' : '#b45309'}` : ''}">${v}</b><span>${l}</span></div>`).join('');
}
function v145PgRefresh() {   // 改參數後：只換數量與圖，不重建輸入框（不跳）
  const a = v145A(); if (!a) return; const Q = v99Qty(a), q = document.getElementById('v145Q'); if (q) q.innerHTML = v145QtyHTML(Q); v145PgKpi(Q); v145PgHead(); v145PgDraw();
}
function v145SetRange(i, k, el) {
  const a = (state.att || [])[i]; if (!a) return; let v = k === 'dz' ? parseFloat(el.value) : (typeof rvParseSta === 'function' ? rvParseSta(el.value) : parseFloat(el.value)); if (!Number.isFinite(v)) return;
  pushUndoSnapshot(); a[k] = v; rebuildAlignmentAndSections(); v99UI(true); if (V145.pg) { v145PgLeft(); v145PgRefresh(); }
}
function v145PgTab(t) {
  if (!V145.pg) return; V145.pg.tab = t; document.querySelectorAll('#v145R .v145c').forEach(c => { c.style.display = (t === 'std') === (c.dataset.c === 's') ? '' : 'none'; });
  v145PgHead(); v145PgLay(); V145.pg.V = {}; v145PgDraw();
}
function v145PgLay() {
  const R = document.getElementById('v145R'); if (!R) return; const W = R.clientWidth, H = R.clientHeight, g = 4, hT = Math.round(H * 0.52);
  const pos = { x: [0, 0, W, hT], p: [0, hT + g, Math.round(W / 2) - g / 2, H - hT - g], z: [Math.round(W / 2) + g / 2, hT + g, W - Math.round(W / 2) - g / 2, H - hT - g], s: [0, 0, W, H] };
  R.querySelectorAll('.v145c').forEach(c => { const p = pos[c.dataset.c]; Object.assign(c.style, { left: p[0] + 'px', top: p[1] + 'px', width: p[2] + 'px', height: p[3] + 'px' }); });
}
function v145PgStep(d) {
  const a = v145A(); if (!a) return; const R = v99Ranges(a); if (!R.length) return; const S = v145Secs(Math.min(...R.map(r => r[0])), Math.max(...R.map(r => r[1]))).map(s => state.sections.indexOf(s));
  let k = S.indexOf(V145.pg.si); k = k < 0 ? 0 : Math.max(0, Math.min(S.length - 1, k + d)); V145.pg.si = S[k]; v145PgHead(); delete V145.pg.V.x; v145PgDraw();
}
function v145PgFit() { if (V145.pg) { V145.pg.V = {}; v145PgDraw(); } }
/* ---- 圖元：{l:[[x,y]], c, w, d, cl, f, g} 文字 {t, x, y, s, c, h, al} ；g＝元件代號（反亮用） ---- */
function v145PrimsX(a) {   // 現地橫斷（x＝距中心，畫面依里程方向：左＝中心線左側）
  const sec = state.sections[V145.pg.si], O = []; if (!sec) return O; const sd = (v99Sides(a)[0]) || 'L', sg = sd === 'L' ? -1 : 1, F = v145Geo(sec, a, sd);
  const inR = v99Ranges(a).some(r => sec.sta >= r[0] - 0.02 && sec.sta <= r[1] + 0.02);
  const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null, X = o => sg * o;
  const ex = [F ? F.aOb - 3 : 0, G ? Math.max(...G.polys.flatMap(p => p.pts.map(q => q[0]))) + 2 : 10];
  const xs = [Math.min(X(ex[0]), X(ex[1])), Math.max(X(ex[0]), X(ex[1]))], gl = [], dl = [];
  for (let x = xs[0]; x <= xs[1] + 1e-6; x += 0.2) { const g = secInterp(sec, x, 'groundZ'), d = secInterp(sec, x, 'desZ'); if (Number.isFinite(g)) gl.push([x, g]); if (Number.isFinite(d)) dl.push([x, d]); }
  if (gl.length > 1) O.push({ l: gl, c: '#94a3b8', w: 1 }); if (dl.length > 1) O.push({ l: dl, c: '#ff6b88', w: 0.8, d: [5, 3] });
  if (G) G.polys.forEach(p => O.push({ l: p.pts.map(q => [X(q[0]), q[1]]), c: '#526174', w: 1, cl: 1, f: 'rgba(82,97,116,.18)' }));
  if (G && F) O.push({ l: [[X(F.aT), F.z0], [X(F.aT), F.zw]], c: '#64748b', w: 1, d: [2, 2], g: 'dw' });
  if (!F || !inR) { O.push({ t: 1, x: X((ex[0] + ex[1]) / 2), y: (gl[0] || [0, 0])[1] + 2, s: inR ? '此斷面無護岸幾何' : '此斷面不在魚道範圍', c: '#fbbf24', h: 13, px: 1 }); return O; }
  O.push({ l: F.slab.map(q => [X(q[0]), q[1]]), c: '#ffffff', w: 1.8, cl: 1, f: 'rgba(14,165,233,.22)', g: 'slab' });
  O.push({ l: F.wall.map(q => [X(q[0]), q[1]]), c: '#ffffff', w: 1.8, cl: 1, f: 'rgba(14,165,233,.22)', g: 'wall' });
  O.push({ l: [[X(F.aW), F.z0 + 0.02], [X(F.aT), F.z0 + 0.02]], c: '#38bdf8', w: 1, d: [3, 2], g: 'ch' });
  const P = F.P, f2 = v => (+v).toFixed(2);
  O.push({ t: 1, x: X((F.aW + F.aT) / 2), y: F.z0 + 0.15, s: `b=${P.b}`, c: '#7dd3fc', h: 11, px: 1, g: 'ch' });
  O.push({ t: 1, x: X((F.aW + F.aOt) / 2), y: F.zw + 0.12, s: `t=${P.t}`, c: '#7dd3fc', h: 11, px: 1, g: 'wall' });
  O.push({ t: 1, x: X(F.aOb - 0.3), y: (F.zs + F.zw) / 2, s: `H=${f2(F.zw - F.zs)} 1:${P.mo}`, c: '#7dd3fc', h: 11, px: 1, al: sg < 0 ? 'l' : 'r', g: 'wall' });
  O.push({ t: 1, x: X(F.aOb - 1.2), y: F.z0 - 0.35, s: `槽底 EL ${f2(F.z0)}（護岸基礎頂）`, c: '#e2e8f0', h: 11, px: 1, al: sg < 0 ? 'l' : 'r' });
  O.push({ t: 1, x: X(F.aOb - 1.2), y: F.zw + 0.35, s: `牆頂 EL ${f2(F.zw)}`, c: '#e2e8f0', h: 11, px: 1, al: sg < 0 ? 'l' : 'r' });
  O.push({ t: 1, x: X((F.aW + F.aT) / 2), y: F.zs - 0.25, s: `s=${P.s}`, c: '#7dd3fc', h: 11, px: 1, g: 'slab' });
  return O;
}
function v145PrimsP(a) {   // 本體平面（沿中心線展開：x＝樁號、y＝距中心（靠岸側在上））
  const O = [], P = v145P(a); v99Ranges(a).forEach(([s0, s1]) => v99Sides(a).forEach(sd => {
    const S = v145Secs(s0, s1).map(sec => ({ s: Math.max(s0, Math.min(s1, sec.sta)), F: v145Geo(sec, a, sd) })).filter(x => x.F); if (S.length === 1) S.push({ s: S[0].s === s0 ? s1 : s0, F: S[0].F });
    S.sort((x, y) => x.s - y.s); if (S.length < 2) return;
    const ln = (k, c, w, d, g) => O.push({ l: S.map(x => [x.s, x.F[k]]), c, w, d, g });
    const top = Math.max(...S.map(x => Math.max(...x.F.G.polys.flatMap(p => p.pts.map(q => q[0])))));
    O.push({ l: S.map(x => [x.s, x.F.aT]).concat(S.slice().reverse().map(x => [x.s, top])), c: '#526174', w: 1, cl: 1, f: 'rgba(82,97,116,.18)' });
    ln('aT', '#ffffff', 1.6, null, 'dw'); ln('aW', '#ffffff', 1.4, null, 'ch'); ln('aOt', '#ffffff', 1.6, null, 'wall'); ln('aOb', '#ffffff', 1, [4, 3], 'wall');
    O.push({ l: [[S[0].s, S[0].F.aOb], [S[0].s, S[0].F.aT]], c: '#ffffff', w: 1.4 }, { l: [[S[S.length - 1].s, S[S.length - 1].F.aOb], [S[S.length - 1].s, S[S.length - 1].F.aT]], c: '#ffffff', w: 1.4 });
    const Fm = S[0].F; v145Baf(a, s0, s1).forEach((s, j) => { const tb = P.tb / 200, ta = P.ta / 200, w = j % 2 ? [Fm.aW, Fm.aT] : [Fm.aT, Fm.aW];
      O.push({ l: [[s - tb, w[0]], [s - ta, w[1]], [s + ta, w[1]], [s + tb, w[0]]], c: '#38bdf8', w: 1, cl: 1, g: 'baf' }); });
    const up = v145Up(s0, s1), dn = v145Dn(a);
    if (dn && Math.abs(dn.s - (up > 0 ? s1 : s0)) < 1e-6) {
      const F = S[up > 0 ? S.length - 1 : 0].F, e = dn.s, sw = P.swD / 100;
      if (P.nSW > 0) { O.push({ l: [[e, F.aOb], [e, F.aT], [e - dn.d * sw, F.aT], [e - dn.d * sw, F.aOb]], c: '#fbbf24', w: 1.4, cl: 1, g: 'sw' }); O.push({ t: 1, x: e - dn.d * sw / 2, y: F.aOb - 0.5, s: '側面封牆', c: '#fbbf24', h: 11, px: 1, g: 'sw' }); }
      if (P.nTR > 0) { const c = (F.aT + F.aOb) / 2, hw = P.trW / 200, Lt = Math.max(0.5, (+P.tL1 || 0) + (+P.tL2 || 0));
        O.push({ l: [[e, c - hw], [e + dn.d * Lt, c - hw], [e + dn.d * Lt, c + hw], [e, c + hw]], c: '#fbbf24', w: 1, d: [5, 3], cl: 1, g: 'tr', nf: 1 }); O.push({ t: 1, x: e + dn.d * Math.min(Lt / 2, 4), y: c, s: `排石深槽（往下游 ${Lt} m）`, c: '#fbbf24', h: 11, px: 1, g: 'tr', al: dn.d > 0 ? 'l' : 'r' }); }
    }
    const xm = (s0 + s1) / 2, yc = (S[0].F.aW + S[0].F.aT) / 2, ar = Math.min(3, (s1 - s0) / 5) * (up > 0 ? 1 : -1);
    O.push({ l: [[xm - ar, yc], [xm + ar, yc]], c: '#22d3ee', w: 1 }, { l: [[xm + ar * 0.7, yc + 0.25], [xm + ar, yc], [xm + ar * 0.7, yc - 0.25]], c: '#22d3ee', w: 1 });
    O.push({ t: 1, x: s0, y: top + 0.6, s: formatStation(s0), c: '#94a3b8', h: 10.5, px: 1, al: 'l' }, { t: 1, x: s1, y: top + 0.6, s: formatStation(s1), c: '#94a3b8', h: 10.5, px: 1, al: 'r' });
    O.push({ t: 1, x: xm, y: top - 0.3, s: `${(v99Rv(a) && rvName(v99Rv(a))) || '護岸'}（靠岸側）`, c: '#94a3b8', h: 11, px: 1 });
    const sec = state.sections[V145.pg.si]; if (sec && sec.sta >= s0 - 0.02 && sec.sta <= s1 + 0.02) O.push({ l: [[sec.sta, S[0].F.aOb - 1], [sec.sta, top]], c: '#fb923c', w: 1, d: [6, 3] });
  }));
  return O;
}
function v145PrimsZ(a) {   // 縱斷立面（x＝樁號、y＝高程×垂直放大）
  const O = [], P = v145P(a), ve = V145.pg.ve || 1;
  v99Ranges(a).forEach(([s0, s1]) => v99Sides(a).forEach(sd => {
    const S = v145Secs(s0, s1).map(sec => ({ s: Math.max(s0, Math.min(s1, sec.sta)), F: v145Geo(sec, a, sd), sec })).filter(x => x.F); if (S.length === 1) S.push({ s: S[0].s === s0 ? s1 : s0, F: S[0].F, sec: S[0].sec });
    S.sort((x, y) => x.s - y.s); if (S.length < 2) return; const Y = z => z * ve, sg = sd === 'L' ? -1 : 1;
    O.push({ l: S.map(x => [x.s, Y(x.F.zTop)]), c: '#526174', w: 1.2 }); O.push({ t: 1, x: S[0].s, y: Y(S[0].F.zTop) + 0.3, s: '護岸頂', c: '#64748b', h: 10.5, px: 1, al: 'l' });
    const gl = S.map(x => { const g = secInterp(x.sec, sg * (x.F.aW + x.F.aT) / 2, 'groundZ'); return Number.isFinite(g) ? [x.s, Y(g)] : null; }).filter(Boolean); if (gl.length > 1) O.push({ l: gl, c: '#94a3b8', w: 0.8, d: [4, 3] });
    O.push({ l: S.map(x => [x.s, Y(x.F.zs)]).concat(S.slice().reverse().map(x => [x.s, Y(x.F.zw)])), c: '#ffffff', w: 1.6, cl: 1, f: 'rgba(14,165,233,.15)', g: 'wall' });
    O.push({ l: S.map(x => [x.s, Y(x.F.z0)]), c: '#38bdf8', w: 1.4, g: 'bot' });
    const zAt = s => { for (let i = 1; i < S.length; i++) if (s <= S[i].s + 1e-9) { const A = S[i - 1], B = S[i], k = (s - A.s) / ((B.s - A.s) || 1); return A.F.z0 + (B.F.z0 - A.F.z0) * k; } return S[S.length - 1].F.z0; };
    v145Baf(a, s0, s1).forEach(s => { const z = zAt(s), hb = P.hb / 100, tb = P.tb / 200; O.push({ l: [[s - tb, Y(z)], [s - tb, Y(z + hb)], [s + tb, Y(z + hb)], [s + tb, Y(z)]], c: '#38bdf8', w: 1, cl: 1, g: 'baf' }); });
    const f2 = v => (+v).toFixed(2);
    O.push({ t: 1, x: S[0].s, y: Y(S[0].F.z0) - 0.4 * ve, s: `${formatStation(S[0].s)} 槽底 ${f2(S[0].F.z0)}`, c: '#e2e8f0', h: 10.5, px: 1, al: 'l' });
    O.push({ t: 1, x: S[S.length - 1].s, y: Y(S[S.length - 1].F.z0) - 0.4 * ve, s: `${formatStation(S[S.length - 1].s)} 槽底 ${f2(S[S.length - 1].F.z0)}`, c: '#e2e8f0', h: 10.5, px: 1, al: 'r' });
    const sec = state.sections[V145.pg.si]; if (sec && sec.sta >= s0 - 0.02 && sec.sta <= s1 + 0.02) { const z = zAt(sec.sta); O.push({ l: [[sec.sta, Y(z - 1)], [sec.sta, Y(z + 2.5)]], c: '#fb923c', w: 1, d: [6, 3] }); }
  }));
  return O;
}
function v145PrimsS(a) {   // 標準圖：原工具 FW_GEN（直走：1 段斜坡、長＝附掛工長）＋本系統數量表
  const k = a.id + JSON.stringify(a.sp) + v99Len(a).toFixed(2); if (V145.std && V145.std.k === k) return V145.std.O;
  const Q = v99Qty(a), sp = Object.assign({}, a.sp, { p_nS: 2, p_L: Math.max(300, Math.round(Q.L * 100)) }), P = TCO_S.fw.getParams(sp);
  const rows = Q.rows.map(r => ({ name: r.it, unit: r.u, qty: r.v, perM: null, int: v98Int(r.u), formula: r.fx }));
  let O = []; try { const D = V98G.place(V98G.cl2O(V98G.gen('FW_GEN', P)), { rows, title: '本系統數量表（依圖面幾何、原工具算式）' }); O = tcoStdPrims(D, 0.01, 0, 0, 'STD_').map(p => p.t === 't' ? { t: 1, x: p.x, y: p.y, s: p.s, c: p.c, h: p.h, al: p.al, va: p.va, rot: p.rot } : (p.t === 'f' ? null : { l: p.p, c: p.c === '#ffffff' ? '#e2e8f0' : p.c, w: p.w >= 0.5 ? 1.1 : 0.8, d: p.d ? [6, 4] : null, cl: p.cl })).filter(Boolean); } catch (e) { console.error('v145 std', e); }
  V145.std = { k, O }; return O;
}
function v145BB(O) { const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }; O.forEach(o => { if (o.nf) return; (o.l || (o.px ? [] : [[o.x, o.y]])).forEach(p => { b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]); }); }); return b; }
function v145Paint(cv, O, V, key) {
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; if (!r.width || !r.height) return;
  if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
  const c = cv.getContext('2d'), W = r.width, H = r.height; c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#0b1018'; c.fillRect(0, 0, W, H);
  if (!V.k) { const b = v145BB(O); if (!Number.isFinite(b.x0)) { c.fillStyle = '#94a3b8'; c.font = '12px "Noto Sans TC"'; c.fillText('（無圖）', 10, 20); return; } V.cx = (b.x0 + b.x1) / 2; V.cy = (b.y0 + b.y1) / 2; V.k = Math.min((W - 50) / Math.max(0.5, b.x1 - b.x0), (H - 40) / Math.max(0.5, b.y1 - b.y0)); }
  const X = (x, y) => [W / 2 + (x - V.cx) * V.k, H / 2 - (y - V.cy) * V.k], hl = V145.hl || [];
  c.lineJoin = 'round';
  O.forEach(o => { if (!o.l || !o.f) return; c.beginPath(); o.l.forEach((p, i) => { const s = X(p[0], p[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.closePath(); c.fillStyle = o.f; c.fill(); });
  O.forEach(o => { if (!o.l) return; const on = o.g && hl.includes(o.g); c.beginPath(); o.l.forEach((p, i) => { const s = X(p[0], p[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); if (o.cl) c.closePath();
    c.strokeStyle = on ? '#ff4fd8' : o.c; c.lineWidth = on ? Math.max(2.4, (o.w || 1) + 1) : (o.w || 1); c.setLineDash(o.d || []); c.stroke(); });
  c.setLineDash([]);
  O.forEach(o => { if (!o.t) return; const px = o.px ? o.h : o.h * V.k; if (px < 2.5) return; const s = X(o.x, o.y), on = o.g && hl.includes(o.g);
    c.save(); c.translate(s[0], s[1]); if (o.rot) c.rotate(-o.rot * Math.PI / 180); c.font = `${Math.min(px, 60)}px "Noto Sans TC","JetBrains Mono",sans-serif`; c.fillStyle = on ? '#ff4fd8' : o.c;
    c.textAlign = o.al === 'l' ? 'left' : (o.al === 'r' ? 'right' : 'center'); c.textBaseline = o.va === 't' ? 'top' : (o.va === 'b' ? 'bottom' : 'middle'); c.fillText(o.s, 0, 0); c.restore(); });
  V145.last = V145.last || {}; V145.last[key] = O.length;
}
function v145PgDraw() {
  const a = v145A(); if (!a || !V145.pg) return; const el = document.getElementById('v145Pg'); if (!el) return; const VV = V145.pg.V;
  const cv = k => el.querySelector(`.v145c[data-c="${k}"] canvas`);
  if (V145.pg.tab === 'std') { v145Paint(cv('s'), v145PrimsS(a), VV.s = VV.s || {}, 's'); return; }
  const sec = state.sections[V145.pg.si]; document.getElementById('v145Xs').textContent = sec ? `${formatStation(sec.sta)}（依里程方向看：畫面左＝中心線左側）` : '';
  const R = v99Ranges(a), Lr = R.reduce((x, r) => x + r[1] - r[0], 0), F = sec ? v145Geo(sec, a, v99Sides(a)[0] || 'L') : null;
  V145.pg.ve = Math.max(1, Math.min(8, Math.round(Lr / 6 / Math.max(0.5, F ? F.zTop - F.zs + 1 : 3))));
  document.getElementById('v145Zs').textContent = `垂直放大 ${V145.pg.ve} 倍；藍＝槽底、白框＝底板底到外牆頂、灰＝護岸頂`;
  v145Paint(cv('x'), v145PrimsX(a), VV.x = VV.x || {}, 'x'); v145Paint(cv('p'), v145PrimsP(a), VV.p = VV.p || {}, 'p'); v145Paint(cv('z'), v145PrimsZ(a), VV.z = VV.z || {}, 'z');
}
function v145Wire(k, cv) {
  cv.addEventListener('wheel', e => { if (!V145.pg) return; e.preventDefault(); const V = V145.pg.V[k]; if (!V || !V.k) return; const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, wx = V.cx + (mx - r.width / 2) / V.k, wy = V.cy - (my - r.height / 2) / V.k, f = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    V.k *= f; V.cx = wx - (mx - r.width / 2) / V.k; V.cy = wy + (my - r.height / 2) / V.k; v145PgDraw(); }, { passive: false });
  let dg = null;
  cv.addEventListener('mousedown', e => { const V = V145.pg && V145.pg.V[k]; if (!V) return; dg = { x: e.clientX, y: e.clientY, cx: V.cx, cy: V.cy }; cv.style.cursor = 'grabbing'; });
  cv.addEventListener('dblclick', () => { if (V145.pg) { delete V145.pg.V[k]; v145PgDraw(); } });
  window.addEventListener('mousemove', e => { if (!dg || !V145.pg) return; const V = V145.pg.V[k]; V.cx = dg.cx - (e.clientX - dg.x) / V.k; V.cy = dg.cy + (e.clientY - dg.y) / V.k; v145PgDraw(); });
  window.addEventListener('mouseup', () => { if (dg) { dg = null; cv.style.cursor = 'grab'; } });
}
// 復原／重開專案後：專頁物件不在就關
{ const _r = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () { const r = _r.apply(this, arguments); try { if (V145.pg && !V145.busy) { if (v145Ix() < 0) v145PgClose(); else { V145.busy = 1; try { v145PgDraw(); } finally { V145.busy = 0; } } } } catch (e) { } return r; }; }

/* ======================= 121 左右偏移 ◀ ▶ 跟著橫斷面畫面方向 ======================= */
// 橫斷面依里程增加方向看：水流增→（dir>0）畫面左＝左岸；水流←減（dir<0）畫面左＝右岸。off 仍是「＋右岸（面向下游）」。
function v145ScrLeftIsR(st) { return !!(st && st.dir < 0); }
function v145OffTip(s) {   // s：−1＝◀（畫面左）、+1＝▶（畫面右）
  const st = (state.structs || [])[state.structSel], R = v145ScrLeftIsR(st) ? s < 0 : s > 0;
  return `往畫面${s < 0 ? '左' : '右'}（${R ? '右岸' : '左岸'}）0.5 m`;
}
function v145OffNote() { const st = (state.structs || [])[state.structSel]; return `<span style="font-size:10px;color:var(--text-muted);margin-left:4px;">橫斷畫面：${v145ScrLeftIsR(st) ? '左岸在右' : '左岸在左'}</span>`; }
{ const _o = stOffStep; stOffStep = function (d, scr) { if (scr && d) { const st = (state.structs || [])[state.structSel]; if (v145ScrLeftIsR(st)) d = -d; } return _o.call(this, d); }; }

/* ======================= 把手：現地橫斷淡化時，滑鼠移到把手（或拖曳、輸入中）恢復原色 ======================= */
if (typeof v92Hook === 'function') { const _d = v92Hook; v92Hook = function (k) {
    const live = typeof V92 !== 'undefined' && ((V92.hov && V92.hov.kind === k) || (V92.drag && V92.drag.kind === k) || (V92.focusK && V92.kind === k) || (V92.bbx && V92.bbx.near && V92.kind === k && k !== 'st'));
    const o = V145.live; V145.live = live ? 1 : 0; try { return _d.apply(this, arguments); } finally { V145.live = o; }
  }; }
if (typeof v144With === 'function') { const _w = v144With; v144With = function (mode, f, self, args) { if (V145.live && mode === 'dim') mode = null; return _w.call(this, mode, f, self, args); }; }
