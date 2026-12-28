/* ===== v14.2：下一步 112～114（階梯式固床工頂牆＝溢洪口高、魚道底接護岸基礎頂、丁壩開挖＝埋入寬×長）＋105 附帶端部檢查 =====
 * 113 魚道高程貼齊寫在 v141mod（V141.ZT：gro＝護岸基礎底、fw＝護岸基礎頂）。 */
var V142 = {};

/* ---------------- 112 階梯式固床工 stepgs：頂部胸牆頂＝溢洪口（既有固床工頂 H_back） ---------------- */
if (typeof TCO_S !== 'undefined' && TCO_S.stepgs) {
  const S = TCO_S.stepgs, gi = Math.max(0, (S.PR.find(q => q.k === 'p_H_top') || {}).g || 0);
  if (!S.PR.some(q => q.k === 'p_top_ovf')) {
    const i = S.PR.findIndex(q => q.k === 'p_H_top');
    S.PR.splice(i < 0 ? S.PR.length : i, 0, { k: 'p_top_ovf', nm: '頂部胸牆頂', def: '1', opt: [['1', '齊溢洪口（既有固床工頂）'], ['0', '依胸牆高']], g: gi });
    S.DEF.p_top_ovf = '1';
  }
}
// 由 build 步驟接到 stepgs 的 model：齊溢洪口時胸牆高＝既有固床工頂 H_back − 最上階踏面高（不小於 0）
function v142StepTop(P) {
  try {
    if (P && String(P.top_ovf) !== '0') {
      const n = Math.max(2, Math.round(+P.N_tiers || 3)); let y = +P.H_s1 || 0; for (let i = 2; i <= n; i++) y += (i === 2 ? +P.H_s2 : +P.H_s3) || 0;
      P.H_top_set = P.H_top; P.H_top = Math.max(0, Math.round(((+P.H_back || 0) - y) * 10) / 10);
    }
  } catch (e) { }
  return P;
}

/* ---------------- 114 丁壩 gro：結構物開挖＝埋入部分（平面範圍 × 地面到壩底深度），不放坡 ---------------- */
function v142GroEx(st) {
  const V = sltViews(st) || {}, pl = stPlace(st), X = v140Ext(st), zb = pl.zS + X.z0;
  let poly = null, A0 = 0;
  (V.plan || []).forEach(q => { const P = q.p || q; if (!P || P.length < 3) return; let a = 0; for (let i = 0; i < P.length; i++) { const p = P[i], r = P[(i + 1) % P.length]; a += p[0] * r[1] - r[0] * p[1]; } a = Math.abs(a) / 2; if (a > A0) { A0 = a; poly = P; } });
  if (!poly) return null;
  let u0 = Infinity, u1 = -Infinity, x0 = Infinity, x1 = -Infinity; poly.forEach(([u, x]) => { u0 = Math.min(u0, u); u1 = Math.max(u1, u); x0 = Math.min(x0, x); x1 = Math.max(x1, x); });
  const GR = stGround(st), surf = GR.surf, c = 0.1; let Vx = 0, Ain = 0, dMax = 0;
  for (let u = u0 + c / 2; u < u1; u += c) for (let x = x0 + c / 2; x < x1; x += c) {
    if (!stInPoly(poly, u, x)) continue; Ain += c * c; const g = surf(u, x); if (!Number.isFinite(g)) continue; const d = g - zb; if (d > 0) { Vx += d * c * c; dMax = Math.max(dMax, d); }
  }
  return { V: Vx, A: Ain, L: u1 - u0, W: x1 - x0, dAvg: Ain > 0 ? Vx / Ain : 0, dMax, zb };
}
{ const _q = sltQty; sltQty = function (st, q) {
    const r = _q.apply(this, arguments);
    try { if (st && st.sty === 'gro' && r && r.rows && !r.rows.some(x => /開挖/.test(x.it) && x.u === 'm³')) { const E = v142GroEx(st);
        if (E) { const f = v => (+v).toFixed(2); r.rows.push({ no: String(r.rows.length + 1), it: '結構物開挖（埋入部分）', u: 'm³', v: +E.V.toFixed(3), fx: `平面埋入範圍 ${f(E.A)} m²（長 ${f(E.L)} × 寬 ${f(E.W)}）× 平均埋深 ${f(E.dAvg)} m（地面至壩底 EL ${f(E.zb)}，不放坡）` }); r.ex = E.V; } } } catch (e) { console.warn('v142 gro ex', e); }
    return r;
  };
}
