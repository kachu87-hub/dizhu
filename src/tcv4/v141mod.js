/* ============================================================================
   v14.1（2026-12-27）整合下一步 108～111：
   108 丁壩：壩底＝該岸護岸基礎底（不含 PC），頂＝底＋根部高；根部 φ16 預留鋼筋（牆面、基礎各 36 支，L＝0.2＋1.0＋0.2 m）列數量；
       位置與高程分開自動：手改高程（頂／底 EL、▲▼、把手）只關「高程貼齊」，靠岸位置照貼
   109 魚道、砌石階梯、防汛階梯：原圖斷面／平面依靠岸側翻面（高階梯側、靠岸牆在護岸那側），外緣仍貼牆腳
   110/111b 8 種防砂壩式壩翼（s0603 cdam n1 comb gsp steel gcg scd）：翼斷面由本體斷面推算——上游面與本體上游面連續、
       翼頂寬／上下游坡預設＝本體（原圖翼段），翼底寬＝本體端部底寬（曲型副壩接弧端）；③ 卡加「翼頂寬、翼上／下游坡」
   111a 所有表格改數字不跳動：重建前記焦點欄、游標、各捲動容器位置，重建後放回；重建期間鎖住高度；Tab 到下一格
   ============================================================================ */
var V141 = { ZT: { gro: 'zf', fw: 'toe' }, WC: new Map(), busy: 0, K: ['s0603', 'cdam', 'n1', 'comb', 'gsp', 'steel', 'gcg', 'scd'] };   // K＝110/111b 套用的 8 種型式

/* ======================= 110/111b 壩翼斷面接本體 ======================= */
// 各型式原圖翼段斷面（cm 參數換 m；沒有的項目由本體斷面推算）。P＝含預設值的原圖參數
V141.TY = {
  comb: P => ({ T: P.p_B_wing_top / 100, sU: +P.p_S_up, sD: +P.p_wdn_on ? +P.p_S_wdn : 0 }),
  cdam: P => ({ T: P.p_Bwt / 100, sU: +P.p_mup, sD: +P.p_mdn }),
  scd: P => { const Wt = (+P.p_W_top_L + +P.p_W_top_R) / 200, Wb = (P.p_B_slab - P.p_dB_wing) / 100, H = (+P.p_H_wing_lo + +P.p_H_wing_hi) / 100, s = H > 0 ? Math.max(0, (Wb - Wt) / 2 / H) : 0; return { T: Wt, sU: s, sD: s }; },
  gcg: P => ({ T: P.p_bt / 100, sD: +P.p_m }),
  gsp: P => ({ T: P.p_B_top / 100 }), steel: P => ({ T: P.p_B_top1 / 100 })
};
function v141P(st) { const S = TCO_S[st.sty], P = {}; (S && S.PR || []).forEach(q => { const v = (st.sp || {})[q.k]; P[q.k] = v !== undefined && v !== '' ? v : q.def; }); return P; }
V141.BOT = { comb: 'sec' };   // 底寬取本體斷面基礎版（平面含護坦，不能用）
function v141Rng(segs, z) { return v114URange(segs, z); }
// 本體斷面（順水流）推算：上游面錨點 aU0（z＝0 處）、上下游坡、z＝0 寬 d0、底寬 [aB,bB]、建議翼頂寬
function v141Body(st, J) {
  const sp = st.sp || {}, key = J.key; let B = V141.WC.get(key); if (B) return B;
  const VB = J.VB || {}, sW = v114Segs(VB.sect), sA = v114Segs(VB.sect, true), zbt = J.zbt;
  const zr = S => { let a = Infinity, b = -Infinity; S.forEach(([p, q]) => { a = Math.min(a, p[1], q[1]); b = Math.max(b, p[1], q[1]); }); return [a, b]; };
  const [wz0, wz1] = zr(sW), [az0, az1] = zr(sA), H = Math.max(0.5, az1 - az0);
  const sF = (wz1 - wz0) > 0.5 * H ? sW : sA;   // 白線只畫局部（例：踏步式）時改用全部線
  const sTop = zr(sF)[1];
  const r = z => { const v = v141Rng(sF, z); return v && v[1] - v[0] > 0.05 ? v : null; };
  let sU = 0, sD = 0, aU0 = null, d0 = null, from = '';
  if (sTop > 0.3) {   // 本體斷面有翼段（原圖翼牆在溢洪口以上）：照翼段上下游面
    const zh = sTop - 0.03, zl = Math.min(0.1, zh / 3), A = r(zh), C = r(zl);
    if (A && C && zh - zl > 0.1) { sU = (A[0] - C[0]) / (zh - zl); sD = (C[1] - A[1]) / (zh - zl); aU0 = C[0] - sU * zl; d0 = (C[1] - C[0]) + (sU + sD) * zl; from = '原圖翼段'; }
  }
  if (aU0 === null) {   // 只到溢洪口：照溢洪口以下壩面往上延伸（取前幾段坡度中位數，避開踏步、基礎版）
    const zt = Math.min(J.zF || 0, sTop) - 0.02, h = Math.max(0.05, 0.06 * (zt - zbt)), R = [];
    for (let k = 0; k <= 8; k++) { const v = r(zt - k * h); if (v) R.push([zt - k * h, v]); }
    const med = a => { const b = a.filter(Number.isFinite).sort((x, y) => x - y); return b.length ? b[Math.floor(b.length / 2)] : 0; };
    const su = [], sd = []; for (let i = 1; i < R.length; i++) { const dz = R[i - 1][0] - R[i][0], u = (R[i - 1][1][0] - R[i][1][0]) / dz, d = (R[i][1][1] - R[i - 1][1][1]) / dz; if (Math.abs(u) < 3) su.push(u); if (Math.abs(d) < 3) sd.push(d); }
    sU = Math.max(0, Math.min(2, med(su))); sD = Math.max(0, Math.min(2, med(sd)));
    const T0 = R.length ? R[0] : [0, [J.top ? J.top.a : -1.1, J.top ? J.top.b : 1.1]], zp = Math.max(0, T0[0]);
    aU0 = T0[1][0] - sU * zp; d0 = (T0[1][1] - T0[1][0]) + (sU + sD) * zp; from = '溢洪口以下壩面延伸';
  }
  // 底寬：本體端部平面外形（交接面內 5 cm），沒有就用斷面最寬處；曲型副壩等端部不在斷面中心時，翼整體平移到端部
  const sec = (() => { let best = null; for (let i = 0; i <= 30; i++) { const z = zbt + 0.02 + (Math.min(0, sTop) - zbt - 0.04) * i / 30 * 0.6, v = v141Rng(sA, z); if (v && (!best || v[1] - v[0] > best[1] - best[0])) best = v; } return best; })();
  const plan = (() => { const out = {}; ['L', 'R'].forEach(sd => { const sg = sd === 'L' ? -1 : 1, x = sg * (J.side[sd].x - 0.05), W = [];
      (VB.plan || []).forEach(q => { const P = q.p || [], n = P.length; for (let i = 0; i < n - (q.cl ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % n]; if ((a[1] - x) * (b[1] - x) <= 0 && a[1] !== b[1]) { const t = (x - a[1]) / (b[1] - a[1]); W.push(a[0] + t * (b[0] - a[0])); } } });
      if (W.length) out[sd] = [Math.min(...W), Math.max(...W)]; }); return out.L && out.R ? [(out.L[0] + out.R[0]) / 2, (out.L[1] + out.R[1]) / 2] : (out.L || out.R || null); })();
  let bot = null, dU = 0;
  if (V141.BOT[st.sty] === 'sec') bot = J.bot ? [J.bot.a, J.bot.b] : sec;
  else bot = plan || sec;
  if (plan && sec && V141.BOT[st.sty] !== 'sec') { const d = (plan[0] + plan[1]) / 2 - (sec[0] + sec[1]) / 2; if (Math.abs(d) > 0.3) dU = d; }
  aU0 += dU;
  let ty = {}; try { ty = V141.TY[st.sty] ? V141.TY[st.sty](v141P(st)) : {}; } catch (e) { ty = {}; }
  const ok = v => Number.isFinite(v) && v >= 0;
  if (from !== '原圖翼段') { if (ok(ty.sU)) sU = ty.sU; if (ok(ty.sD)) sD = ty.sD; }
  B = { sU: +sU.toFixed(4), sD: +sD.toFixed(4), aU0: +aU0.toFixed(4), d0: +Math.max(0.1, d0).toFixed(4), bot: bot ? bot.map(v => +v.toFixed(4)) : null, dU: +dU.toFixed(3), tw: ok(ty.T) && ty.T > 0 && from !== '原圖翼段' ? ty.T : null, from };
  if (V141.WC.size > 80) V141.WC.clear(); V141.WC.set(key, B); return B;
}
// 翼斷面參數（預設＋使用者覆寫 __wT／__wsU／__wsD）
function v141Wing(st, J) {
  const B = v141Body(st, J), sp = st.sp || {}, p = st.p, h1 = Math.max(0, +p.h1 || 0), n = v => (v !== undefined && v !== null && v !== '' && Number.isFinite(+v)) ? +v : null;
  let sU = B.sU, sD = B.sD; const uU = n(sp.__wsU), uD = n(sp.__wsD), uT = n(sp.__wT);
  if (uU !== null) sU = Math.max(0, uU); if (uD !== null) sD = Math.max(0, uD);
  const Tg = B.d0 - (sU + sD) * h1;
  let T = uT !== null ? Math.max(0.1, uT) : (B.tw || Math.max(0.3, Tg));
  // 翼最高處（翼頂沿 r1 往上升到 zW）不可薄於 0.3 m：太薄時先減下游坡、再減上游坡
  let zW = h1; try { zW = Math.max(h1, stSide(p, stEff(st, 'L')).zW, stSide(p, stEff(st, 'R')).zW); } catch (e) { }
  if (zW > h1 + 1e-6 && T - (sU + sD) * (zW - h1) < 0.3) { const room = Math.max(0, (T - 0.3) / (zW - h1)); if (sU + sD > room) { sD = Math.max(0, Math.min(sD, room - Math.min(sU, room))); sU = Math.min(sU, room - sD); } }
  // 翼在溢洪口高（z＝0）的寬度不可超出本體底寬（否則翼下游面倒懸）：先減下游坡、再減上游坡、最後減頂寬
  if (B.bot) { const mx = B.bot[1] - B.aU0; let ex = T + (sU + sD) * h1 - mx;
    if (ex > 1e-4 && h1 > 0) { const d = Math.min(sD, ex / h1); sD -= d; ex -= d * h1; }
    if (ex > 1e-4 && h1 > 0) { const d = Math.min(sU, ex / h1); sU -= d; ex -= d * h1; }
    if (ex > 1e-4) T = Math.max(0.1, T - ex); }
  const D1 = T + (sU + sD) * h1, c = B.aU0 + D1 / 2, zb = -(J.zbt || -1);
  let s3 = 0, s2 = 0; if (B.bot && zb > 0.05) { s3 = (B.aU0 - B.bot[0]) / zb; s2 = (B.bot[1] - (B.aU0 + D1)) / zb; }
  const r4 = v => Math.round(v * 1e4) / 1e4;
  return { T: r4(T), sU: r4(sU), sD: r4(sD), d1: r4(Math.max(0.1, D1)), c: r4(c), s2: r4(Math.max(0, Math.min(5, s2))), s3: r4(Math.max(0, Math.min(5, s3))), B, Tdef: r4(B.tw || Math.max(0.3, B.d0 - (B.sU + B.sD) * h1)), gap: [r4(s3 < 0 ? -s3 * zb : 0), r4(s2 < 0 ? -s2 * zb : 0)] };
}
{ const _f = v114Fit; v114Fit = function (st) {
    const J = _f.apply(this, arguments); if (st) delete st._v141w;
    try { if (st && V141.K.includes(st.sty) && localStorage.getItem('dizhu.v141w') !== '0') { /* 只套用 110/111b 的 8 種型式 */ const W = v141Wing(st, J); Object.assign(st.p, { d1: W.d1, s2: W.s2, s3: W.s3, s4: W.sD, s5: W.sU, v114c: W.c }); st._v141w = W; } } catch (e) { console.warn('v141 wing', st && st.sty, e); }
    return J;
  };
}
// 舊專案：使用者改過的 s4／s5（不是預設 0.1）轉成翼坡覆寫，其餘改由本體推算
{ const _ap = applyProject; applyProject = function (obj) {
    try { const D = obj && obj.data; if (D && !D.v141w && Array.isArray(D.structs)) { let n = 0;
        D.structs.forEach(s => { if (!s || s.type !== 'sill' || !s.sp || !V114.W[s.sty] || !V141.K.includes(s.sty) || !s.p) return; const sp = s.sp;
          if (Number.isFinite(+s.p.s4) && Math.abs(+s.p.s4 - 0.1) > 1e-6 && sp.__wsD === undefined) { sp.__wsD = +s.p.s4; n++; }
          if (Number.isFinite(+s.p.s5) && Math.abs(+s.p.s5 - 0.1) > 1e-6 && sp.__wsU === undefined) { sp.__wsU = +s.p.s5; n++; } });
        if (n) V141.wMig = n; } } catch (e) { console.warn('v141 mig', e); }
    return _ap.apply(this, arguments);
  };
  const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { o.data.v141w = 1; } catch (e) { } return o; };
}
// ③ 卡：翼頂寬、翼上／下游坡（取代原本的 s4／s5 兩欄）
{ const _c = v114CardHTML; v114CardHTML = function (st) {
    let h = _c.apply(this, arguments); if (!v114On(st)) return h;
    try {
      const W = st._v141w || (stGeo(st), st._v141w); if (!W) return h; const sp = st.sp || {}, f = v => +(+v).toFixed(3);
      const one = (k, v, step, def, tip) => `<input type="number" class="input-num" style="width:62px;${sp['__' + k] !== undefined ? 'color:var(--cad-amber);' : ''}" step="${step}" value="${f(v)}" placeholder="${f(def)}" title="${escAttr(tip + `（預設＝本體 ${f(def)}；清空＝預設）`)}" onchange="v114SetHS('${k}',this)">`;
      const R = (lab, tip, inp) => `<div class="stlr-l" title="${escAttr(tip)}">${lab}</div><div class="stlr-c stlr-one">${inp}</div>`;
      const rows = R('翼頂寬 (m)', '溢洪口側翼頂（h1 處）順水流寬', one('wT', W.T, 0.05, W.Tdef, '溢洪口側翼頂（h1 處）順水流寬')) +
        R('翼上游面坡 1:', '翼上游面坡（溢洪口以上；與本體上游面連續）', one('wsU', W.sU, 0.05, W.B.sU, '翼上游面坡（溢洪口以上；上游面與本體上游面連續）')) +
        R('翼下游面坡 1:', '翼下游面坡（溢洪口以上）', one('wsD', W.sD, 0.05, W.B.sD, '翼下游面坡（溢洪口以上）'));
      const re = lab => new RegExp('<div class="stlr-l"[^>]*>' + lab.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '</div><div class="stlr-c stlr-one">[\\s\\S]*?</div>');
      const r4 = re('翼下游面坡 1:s4'), r5 = re('翼上游面坡 1:s5');
      if (r4.test(h)) h = h.replace(r4, rows).replace(r5, ''); else { const i = h.lastIndexOf('</div><div style="font-size:10px'); if (i >= 0) h = h.slice(0, i) + rows + h.slice(i); }
      const note = `<div style="font-size:10px;color:var(--text-muted);margin-top:2px;line-height:1.5;">翼斷面接本體（${escAttr(W.B.from)}）：上游面與本體上游面連續；翼底寬＝本體端部底寬 ${W.B.bot ? f(W.B.bot[1] - W.B.bot[0]) + ' m' : ''}（基礎坡 1:${W.s3}／1:${W.s2} 自動）${W.B.dU ? `；翼整體往下游移 ${f(W.B.dU)} m 接到端部` : ''}。</div>`;
      h += note;
    } catch (e) { console.warn('v141 card', e); }
    return h;
  };
}

/* ======================= 108 丁壩：壩底＝護岸基礎底、根部植筋、高程可下降 ======================= */
// 該岸有效護岸在樁號 s 的基礎底高（不含 PC 打底）；沒有護岸回傳 null
function v141RvZf(b, s) {
  let best = null;
  (state.revs || []).forEach(r => { if (r.side !== b || r.ign) return; const L = rvLim(r); if (s < L.a - 1e-6 || s > L.b + 1e-6) return; if (!best || L.a >= best.a - 1e-9) best = { r, a: L.a }; });
  if (!best) return null;
  try { const zd = getDesignZ(s), R = rvAt(best.r, s, rvEDefAt(s)), zc = typeof v133Zc === 'function' ? v133Zc(R, zd) : zd, G = rvGeo(R, zc);
    let z = Infinity; (G.polys || []).forEach(pg => { if (pg.m === 'pc') return; (pg.pts || []).forEach(q => { if (Number.isFinite(q[1])) z = Math.min(z, q[1]); }); });
    if (!Number.isFinite(z) && Number.isFinite(G.zf)) z = G.zf; return Number.isFinite(z) ? { z, src: rvName(best.r) } : null; } catch (e) { return null; }
}
{ const _a = v140AttApply; v140AttApply = function (st) {
    if (!st || !V141.ZT[st.sty]) return _a.apply(this, arguments);   // v14.2：魚道也可高程貼齊（魚道底＝護岸基礎頂）
    if (!st.sp) st.sp = {};
    // 高程：自動貼齊時壩底＝護岸基礎底；使用者手改過高程（zB 與上次自動值不同）→ 只關高程貼齊
    const sp = st.sp; let zOn = +sp.__attZ !== 0;
    if (zOn && Number.isFinite(st._v141z) && Number.isFinite(+st.zB) && Math.abs(+st.zB - st._v141z) > 0.003) { st.sp = Object.assign({}, sp, { __attZ: 0 }); zOn = false; }
    const X = v140Ext(st); if (!Number.isFinite(X.x0)) return false;
    const d = st.dir < 0 ? -1 : 1, sEl = (X.x0 + X.x1) >= 0 ? 1 : -1, b = d * sEl > 0 ? 'R' : 'L', F = v140Face(b, st.sta), r3 = v => Math.round(v * 1000) / 1000;
    let ch = false, pl = stPlace(st); const Zf = v141RvZf(b, st.sta);
    if (zOn) {
      const Zb = V141.ZT[st.sty] === 'toe' ? (F.has ? F.toe[1] : null) : (Zf ? Zf.z : (F.has ? F.toe[1] : null)), cur = pl.zS + X.z0;
      if (Zb !== null && (Math.abs(Zb - cur) > 0.003 || st.link)) { st.link = false; st.dz = 0; st.zB = r3(pl.zB + (Zb - cur)); ch = true; pl = stPlace(st); }
      st._v141z = +st.zB;
    }
    const a = Math.round(F.amin(pl.zS + X.z0, pl.zS + X.z1) * 100) / 100;
    if (Math.abs((+st.sp.p_xb || 0) - a) > 0.004) { st.sp = Object.assign({}, st.sp, { p_xb: a }); ch = true; }
    if (Math.abs(+st.p.off || 0) > 1e-6) { st.p.off = 0; ch = true; }
    st._v140 = { b, src: F.src, a, has: F.has, zOn, zf: V141.ZT[st.sty] === 'toe' ? (F.has ? F.toe[1] : null) : (Zf ? Zf.z : null) };
    return ch;
  };
}
{ const _s = v140SetAtt; v140SetAtt = function (on) {
    const st = state.structs[state.structSel]; if (st && V141.ZT[st.sty] && on) { st.sp = Object.assign({}, st.sp, { __attZ: 1 }); delete st._v141z; }
    return _s.apply(this, arguments);
  };
}
function v141SetAttZ(on) {
  const st = state.structs[state.structSel]; if (!st || !V141.ZT[st.sty]) return; pushUndoSnapshot();
  st.sp = Object.assign({}, st.sp, { __attZ: on ? 1 : 0 }); delete st._v141z; if (on && +st.sp.__att === 1) v140Apply(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); try { stRenderUI(); } catch (e) { }
  updateStatus(on ? `${st.name}：${V141.ZT[st.sty] === 'toe' ? '魚道底貼齊護岸基礎頂' : '壩底貼齊護岸基礎底'}（護岸改了會跟著）。` : `${st.name}：高程改為手動（可用頂／底 EL、▲▼、把手調整），靠岸位置仍貼護岸。`);
}
// 卡片：自動貼護岸框加「高程貼護岸基礎底」
{ const _h = sltParamHTML; sltParamHTML = function (st) {
    let s = _h.apply(this, arguments); if (!st || !V141.ZT[st.sty] || !v140On(st)) return s;
    const on = st.sp && +st.sp.__att === 1, zOn = +((st.sp || {}).__attZ) !== 0, I = st._v140 || {};
    const lab = `<br><label style="display:inline-flex;gap:4px;align-items:center;"${on ? '' : ' title="先開自動貼護岸"'}><input type="checkbox" id="v141AttZ"${zOn ? ' checked' : ''}${on ? '' : ' disabled'} onchange="v141SetAttZ(this.checked)">${V141.ZT[st.sty] === 'toe' ? '高程：魚道底＝護岸基礎頂' : '高程：壩底＝護岸基礎底'}${Number.isFinite(I.zf) ? ` EL ${(+I.zf).toFixed(2)}` : ''}</label><span style="color:var(--text-muted);">（手改頂／底高程即改手動）</span>`;
    s = s.replace('，壩底＝護岸牆腳高', '').replace(/(<input type="checkbox" id="v140Att"[^>]*>自動貼護岸<\/label>)/, '$1' + lab);
    return s;
  };
}
// 根部 φ16 預留鋼筋（原圖「護岸保護工斷面圖」：植入護岸牆面、基礎各 36 支，L＝0.2＋1.0＋0.2 m）
if (typeof TCO_S !== 'undefined' && TCO_S.gro) {
  const S = TCO_S.gro, gi = Math.max(0, S.GT.findIndex(t => /材料/.test(t)));
  [['p_nbW', '根部預留鋼筋（植入護岸牆面）支數', 36, 1], ['p_nbF', '根部預留鋼筋（植入護岸基礎）支數', 36, 1], ['p_Lb', '預留鋼筋每支長 L (cm)', 140, 5], ['p_wb', 'φ16 單位重 (kg/m)', 1.56, 0.01]].forEach(([k, nm, d, st]) => {
    if (S.PR.some(q => q.k === k)) return; S.PR.push({ k, nm, st: String(st), min: '0', max: '', def: d, g: gi }); S.DEF[k] = d; });
  const _run = S.run; S.run = function (R) {
    const o = _run.apply(this, arguments);
    try { const P = S.getParams(R || {}), nW = Math.max(0, Math.round(+P.nbW || 0)), nF = Math.max(0, Math.round(+P.nbF || 0)), L = Math.max(0, +P.Lb || 0) / 100, w = Math.max(0, +P.wb || 0);
      if (nW + nF > 0) { const no = o.rows.length;
        o.rows = o.rows.concat([v98Row(no + 1, 'φ16 預留鋼筋（植入護岸牆面）', '支', nW, `${nW} 支（原圖縱向 4 排×橫向 9 排 @30 cm）`),
          v98Row(no + 2, 'φ16 預留鋼筋（植入護岸基礎）', '支', nF, `${nF} 支（原圖縱向 4 排 @30 cm）`),
          v98Row(no + 3, '鋼筋 φ16（根部預留）', 'kg', (nW + nF) * L * w, `(${nW}＋${nF}) 支 × ${L.toFixed(2)} m（0.2＋1.0＋0.2）× ${w} kg/m`)]); } } catch (e) { console.warn('v141 gro rebar', e); }
    return o;
  };
}

/* ======================= 109 魚道、砌石階梯、防汛階梯：原圖視圖依靠岸側翻面 ======================= */
// 原圖視圖（顯示用 dplan／delev）方向固定；與依靠岸側建出的實體外形（plan／elev）比對，翻面後較吻合就以自身中心鏡射
V141.MIR = ['fw', 'sst', 'fst'];
function v141MirScore(D, Bs, ix) {   // 顯示圖元各點到基準外形線段的平均距離（只取橫向 ix 與另一軸）
  const iy = 1 - ix, segs = []; (Bs || []).forEach(q => { const P = q.p || []; for (let i = 0; i + 1 < P.length; i++) segs.push([P[i], P[i + 1]]); if (q.cl && P.length > 2) segs.push([P[P.length - 1], P[0]]); });
  if (!segs.length) return Infinity; let s = 0, n = 0;
  const dist = (p, a, b) => { const ax = a[ix], ay = a[iy], bx = b[ix], by = b[iy], px = p[0], py = p[1], dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy; let t = L > 1e-12 ? ((px - ax) * dx + (py - ay) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); const qx = ax + t * dx - px, qy = ay + t * dy - py; return Math.sqrt(qx * qx + qy * qy); };
  D.forEach(q => (q.p || []).forEach(p => { let m = Infinity; const pp = [p[ix], p[iy]]; for (const [a, b] of segs) { const d = dist(pp, a, b); if (d < m) m = d; } s += m; n++; }));
  return n ? s / n : Infinity;
}
function v141Mirror(D, ix) { let a = Infinity, b = -Infinity; D.forEach(q => (q.p || []).forEach(p => { a = Math.min(a, p[ix]); b = Math.max(b, p[ix]); })); const c = a + b; return D.map(q => Object.assign({}, q, { p: q.p.map(p => { const r = p.slice(); r[ix] = c - p[ix]; return r; }) })); }
{ const _v = sltViews; sltViews = function (st) {
    const V = _v.apply(this, arguments);
    if (!V || !st || !V141.MIR.includes(st.sty) || V._v141m) return V;
    try {
      const k = 'm|' + st.sty + '|' + JSON.stringify(st.sp || {}); let M = V141.WC.get(k);
      if (!M) { M = {}; [['dplan', 'plan', 1], ['delev', 'elev', 0]].forEach(([d, b, ix]) => { const D = V[d], B = V[b]; if (!D || !D.length || !B || !B.length) return; const s0 = v141MirScore(D, B, ix), s1 = v141MirScore(v141Mirror(D, ix), B, ix); M[d] = s1 < s0 * 0.8 ? 1 : 0; M[d + 's'] = [+s0.toFixed(3), +s1.toFixed(3)];
          if (st.sty === 'fw' && d === 'delev') {   // 魚道 C-C' 剖面：第 1 階（最高）緊貼靠岸側牆 → 最高點要在靠岸那側
            const sg = String((st.sp || {}).p_side ?? '1') === '-1' ? -1 : 1, bank = sg * (+(st.sp || {}).p_xb || 0); let zx = -Infinity, xz = 0, a = Infinity, b2 = -Infinity;
            D.forEach(q => (q.p || []).forEach(p => { a = Math.min(a, p[0]); b2 = Math.max(b2, p[0]); if (p[1] > zx + 1e-6) { zx = p[1]; xz = p[0]; } }));
            M[d] = Math.abs(xz - bank) > Math.abs((a + b2 - xz) - bank) ? 1 : 0; } }); V141.WC.set(k, M); }
      const out = Object.assign({}, V, { _v141m: 1 }); if (M.dplan) out.dplan = v141Mirror(V.dplan, 1); if (M.delev) out.delev = v141Mirror(V.delev, 0); out._v141mi = M; return out;
    } catch (e) { console.warn('v141 mir', e); return V; }
  };
}

/* ======================= 111a 所有表格改數字不跳動 ======================= */
// 任何區塊以 innerHTML 重建時（使用者剛改值、或焦點在區塊內）：記住焦點欄／游標／各捲動容器位置，重建後放回；
// 重建期間把區塊高度鎖在舊高度兩個畫格，避免內容短暫變矮造成捲動被夾、畫面瞬跳；Tab 會移到下一格。
V141.edit = 0;
['change', 'input'].forEach(ev => document.addEventListener(ev, e => { const t = e.target; if (t && /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName)) V141.edit = Date.now(); }, true));
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target && /^(INPUT|SELECT)$/.test(e.target.tagName)) V141.edit = Date.now(); }, true);
{ const _k = v119Key; v119Key = function (el) {
    if (!el || !el.getAttribute) return null; const ds = el.dataset || {};
    if (ds.rv || ds.v119cp) return _k(el);
    if (el.id && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return 'id:' + el.id;
    if (ds.path) return 'path:' + ds.path; if (ds.k) return 'k:' + ds.k + '|' + (ds.i || '');
    const b = _k(el); if (!b) return null;
    // 同樣的 onchange（例：多欄共用 stCommit(this)）加上序號
    try { const oc = el.getAttribute('onchange') || el.getAttribute('oninput'), root = el.closest('.card,.stsec,#pgBody,details,table,div') || document.body; const same = [...root.querySelectorAll('input,select,textarea')].filter(x => (x.getAttribute('onchange') || x.getAttribute('oninput')) === oc); if (same.length > 1) return b + '#' + same.indexOf(el); } catch (e) { }
    return b;
  };
}
{ const _h = v119Hosts; v119Hosts = function () { return _h().concat([document.body]); }; }
function v141FindIn(root, key) { if (!key) return null; const A = root.querySelectorAll('input,select,textarea'); for (const e of A) if (v119Key(e) === key) return e; return null; }
(function () {
  const D = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML'); if (!D || !D.set) return;
  Object.defineProperty(Element.prototype, 'innerHTML', { configurable: true, enumerable: D.enumerable, get: D.get, set: function (v) {
    const a = document.activeElement, fa = a && a !== document.body && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName) && this.contains(a);
    if (V141.busy || !this.isConnected || !(fa || Date.now() - V141.edit < 800) || this === document.body || this === document.documentElement || /^(SCRIPT|STYLE|CANVAS|svg|OPTION|SELECT)$/.test(this.tagName)) return D.set.call(this, v);
    V141.busy = 1;
    try {
      const S = []; for (let e = this; e && e !== document.documentElement; e = e.parentElement) if (e.scrollHeight > e.clientHeight + 1) S.push([e, e.scrollTop]);
      const se = document.scrollingElement; if (se) S.push([se, se.scrollTop]);
      const key = fa ? v119Key(a) : null, IA = fa ? [...this.querySelectorAll('input,select,textarea')] : null, ord = IA ? IA.indexOf(a) : -1, nIn = IA ? IA.length : 0; let ss = null, sEnd = null; if (fa) { try { ss = a.selectionStart; sEnd = a.selectionEnd; } catch (e) { } }
      const h0 = this.offsetHeight, mh = this.style.minHeight, lock = h0 > 0 && getComputedStyle(this).display !== 'inline';
      if (lock) this.style.minHeight = h0 + 'px';
      D.set.call(this, v);
      const back = () => S.forEach(([e, t]) => { if (e.isConnected && Math.abs(e.scrollTop - t) > 0.5) e.scrollTop = t; });
      back();
      if (fa && !a.isConnected) {
        let el = v141FindIn(this, key);
        if (!el && ord >= 0) { const IB = [...this.querySelectorAll('input,select,textarea')]; if (IB.length === nIn && IB[ord] && IB[ord].tagName === a.tagName) el = IB[ord]; }   // 欄位鍵每次重建會變（例：隨機 id）→ 依同位置
        if (el) {
          if (typeof V119 !== 'undefined' && V119.tab && !V119.tab.done && V119.tab.key === key) v119TabMove(el);
          else { el.focus({ preventScroll: true }); try { if (ss === null && el.select) el.select(); else if (el.setSelectionRange) el.setSelectionRange(ss, sEnd); } catch (e) { } }
          back();
        } else if (key) {   // 新欄位晚一步才補上（例：IP 表 A 欄在重建後才插入）→ 稍後再找一次
          const host = this; setTimeout(() => { const cur = document.activeElement; if (cur && cur !== document.body && cur.isConnected) return; const e2 = v141FindIn(host.isConnected ? host : document.body, key) || v141FindIn(document.body, key); if (e2) { e2.focus({ preventScroll: true }); try { if (ss === null && e2.select) e2.select(); else if (e2.setSelectionRange) e2.setSelectionRange(ss, sEnd); } catch (er) { } back(); } }, 0);
        }
      }
      if (lock) { const me = this; requestAnimationFrame(() => requestAnimationFrame(() => { if (me.style.minHeight === h0 + 'px') me.style.minHeight = mh; back(); })); }
    } catch (e) { console.warn('v141 keep', e); D.set.call(this, v); }
    finally { V141.busy = 0; }
  } });
})();
// 其他重建方式（換整張卡、晚一步重畫）：改值後稍後檢查，焦點掉了就依欄位鍵找回新欄位，並把它捲回原本的螢幕位置
function v141NormKey(k) { return k ? String(k).replace(/'[^']*'/, "''").replace(/#\d+$/, '') : k; }
function v141Refocus(R) {
  const cur = document.activeElement; let el = R.el && R.el.isConnected ? R.el : null;
  if (cur && cur !== document.body && cur.isConnected && cur !== R.el) { if (v119Key(cur) !== R.key) return; el = cur; }
  if (!el) { const A = [...document.querySelectorAll('input,select,textarea')].filter(e => e.offsetParent); el = A.find(e => v119Key(e) === R.key) || null;
    if (!el) { const nk = v141NormKey(R.key), B = A.filter(e => v141NormKey(v119Key(e)) === nk); if (B.length === 1) el = B[0]; } }
  if (!el) return;
  if (el !== cur) { el.focus({ preventScroll: true }); try { if (R.ss === null && el.select) el.select(); else if (el.setSelectionRange) el.setSelectionRange(R.ss, R.se); } catch (e) { } }
  const dy = el.getBoundingClientRect().top - R.y;
  if (Math.abs(dy) > 2) { for (let p = el.parentElement; p && p !== document.documentElement; p = p.parentElement) { if (p.scrollHeight > p.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(p).overflowY)) { const t0 = p.scrollTop; p.scrollTop = t0 + dy; if (Math.abs(p.scrollTop - t0) > 0.5) break; } } }
}
document.addEventListener('change', e => {
  const t = e.target; if (!t || !/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) || t.type === 'file') return;
  if (typeof V119 !== 'undefined' && V119.tab) return;   // Tab 由 v119 處理
  const R = { el: t, key: v119Key(t), y: t.getBoundingClientRect().top, ss: null, se: null }; try { R.ss = t.selectionStart; R.se = t.selectionEnd; } catch (er) { }
  if (!R.key) return;
  if (!t.isConnected || !t.getBoundingClientRect().height) return;   // 量不到原位置就不補捲動
  [0, 60, 250, 600].forEach(ms => setTimeout(() => { try { if (Date.now() - V119.md < 700 && V119.md > V141.edit - 50) return; v141Refocus(R); } catch (er) { } }, ms));   // 改完值後點了別處就不搶
}, true);   // 捕獲階段：在欄位自己的 onchange 重建畫面之前記下原位置
