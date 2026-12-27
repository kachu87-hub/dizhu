/* ============================================================================
   v13.9（2026-12-27）整合：
   103 固床工換型式／新放／📏 依溪床寬後一律接到兩岸
     a 預鑄拱型 a0608：內弦長到 600 cm 上限時自動增加拱跨數（中間加墩座），不再加寬兩岸基座
     b 開「防砂壩引擎壩翼」的型式（溢流口型 n1 等）：壩翼水平段 r2 加長到護岸牆腳外 2 m（同防砂壩）
     c 左右不對稱的型式（stf、tgb…）依左右寬置中；攔石工扣翼段與斜坡；件數型無條件進位；
       槽式／梯形砌塊石不再把全寬寫進左半長；石樑平面外形依全長（後兩者在 steps/s139.py）
   階梯式固床工 stepgs：既有固床工畫到胸牆頂、背坡連續、拿掉斜角線（steps/s139.py）
   ============================================================================ */
var V139 = { pad: 2, part: ['fw', 'gro', 'tdr', 'sst', 'fst'] };   // part＝局部型式（不跨全河寬，不置中）

/* ---------------- 103a 預鑄拱型：拱跨數 ---------------- */
// 最少跨數使 L2 ≤ 600：N＝ceil((溪床寬−左W0−右W0＋中W0)/(600＋中W0))，L2＝(溪床寬−左W0−右W0−(N−1)×中W0)/N（180～600）
function v139A608Fit(sp, W) {
  const D = TCO_S.a0608.DEF, eq = String(sp.p_LReq ?? D.p_LReq) !== '0', W0 = +(sp.p_W0 ?? D.p_W0), WC = +(sp.p_W0C ?? D.p_W0C), WR = eq ? W0 : +(sp.p_W0R ?? D.p_W0R);
  const avail = W * 100 - W0 - WR, auto = typeof v129FitOn !== 'function' || v129FitOn();
  const N = auto ? Math.max(2, Math.min(12, Math.ceil((avail + WC) / (600 + WC) - 1e-9))) : Math.max(2, Math.round(+(sp.p_N_arch ?? 2)));
  const L2 = Math.max(180, Math.min(600, Math.round((avail - (N - 1) * WC) / N)));
  return { p_N_arch: N, p_L2: L2, p_L2R: L2 };
}
if (typeof SLT !== 'undefined' && SLT.a0608) {
  SLT.a0608.fit = v139A608Fit;
  SLT.a0608.fitTxt = '依此樁號溪床寬反算：內弦長 L2 超過 600 cm 時自動增加拱跨數（中間加墩座），L2＝(溪床寬−左W0−右W0−(N−1)×中W0)÷N（180～600 cm）';
  SLT.a0608.note = '全長＝左W0＋各跨內弦長 L2＋(拱跨數−1)×中W0＋右W0（預設 2 跨＝原圖雙拱；溪床寬不夠時自動增加跨數）；出露高＝層數×單層高；基礎深 D_fnd；順水流厚＝基礎厚 BL';
}
if (typeof V107LR !== 'undefined') { const _lr = V107LR.a0608; V107LR.a0608 = P => (P.N_arch > 2 && Number.isFinite(P.xCL) ? [P.xCL, P.L_total - P.xCL] : _lr(P)); }

/* ---------------- 103c 攔石工：中央溢流段＝溪床寬−兩側斜坡−兩側翼段 ---------------- */
if (typeof SLT !== 'undefined' && SLT.rockc) {
  SLT.rockc.fitTxt = '依此樁號溪床寬設定中央溢流段長＝溪床寬−兩側斜坡−兩側翼段（溢流段不足 1 m 時翼段等量縮短）';
  SLT.rockc.fit = function (sp, W) {
    const D = TCO_S.rockc.DEF, g = k => +(sp[k] ?? D[k]), sl = g('p_L_slpL') + g('p_L_slpR'), wL = g('p_L_wingL'), wR = g('p_L_wingR'), B = W * 100;
    let mid = Math.round(B - sl - wL - wR);
    if (mid >= 100) return { p_L_mid: mid };
    const k = Math.max(0, (B - sl - 100) / Math.max(1, wL + wR));
    return { p_L_mid: 100, p_L_wingL: Math.max(0, Math.round(wL * k)), p_L_wingR: Math.max(0, Math.round(wR * k)) };
  };
}

/* ---------------- 103b／c：依溪床寬之後補到兩岸 ---------------- */
// 引擎壩翼：r2 加長到 翼端 ≥ 溪床半寬＋2 m（不縮短；r1 依地面者照算）。無引擎壩翼且左右寬不同：中心偏移加 (左寬−右寬)/2，兩端各齊牆腳
function v139Edge(st) {
  try {
    if (typeof sltOn !== 'function' || !sltOn(st)) return null;
    if (typeof v114On === 'function' && v114On(st)) { const g = stGeo(st); return { L: -g.xmin, R: g.xmax, wing: 1 }; }
    const R = sltRun(st), e = SLT[st.sty].env(R.P, st.sp) || {}, wh = (e.w || 0) / 2;
    return { L: Number.isFinite(e.whL) ? e.whL : wh, R: Number.isFinite(e.whR) ? e.whR : wh, wing: 0 };
  } catch (er) { console.warn('v139Edge', er); return null; }
}
{ const _f = v129FitSt; v129FitSt = function (st, quiet) {
    const b = _f.apply(this, arguments);
    try {
      if (!b || !st || st.par || typeof sltOn !== 'function' || !sltOn(st)) return b;
      const r2 = x => Math.round(x * 100) / 100, msg = []; let ch = 0;
      if (typeof v114On === 'function' && v114On(st)) {
        const J = v114J(st);
        ['L', 'R'].forEach(sd => { if (st.eq && sd === 'R') return; const e = stEff(st, sd), wh = J.side[sd].x, s = stSide(st.p, Object.assign({}, e, { wh })), need = r2(b.B / 2 + V139.pad - s.x3);
          if (need > (e.r2 || 0) + 0.005) { stW(st, sd).r2 = need; ch = 1; msg.push((sd === 'L' ? '左' : '右') + '翼 r2＝' + rvF(need)); } });
        if (ch) msg.unshift('壩翼水平段加長到護岸牆腳外 ' + V139.pad + ' m');
      } else {
        const E = v139Edge(st);   // 只對全寬型式（丁壩、魚道、階梯等局部型式不動）
        if (E && !V139.part.includes(st.sty) && E.L > 0 && E.R > 0 && Math.abs(E.L + E.R - b.B) < 0.25 * b.B && Math.abs(E.L - E.R) > 0.005) { const d = (E.L - E.R) / 2; st.p.off = r2((st.dir || 1) * b.c + d); ch = 1; msg.push(`左右寬不同（左 ${rvF(E.L)}／右 ${rvF(E.R)} m），中心偏移改 ${rvF(st.p.off)} m 使兩端齊牆腳`); }
      }
      if (ch) { ST_SIG = ''; try { st._it = 0; } catch (e) { } rebuildAlignmentAndSections(); const m = `📏 ${st.name}：${msg.join('；')}。`; if (!quiet) updateStatus(m); else setTimeout(() => updateStatus(m), 5); }
    } catch (er) { console.warn('v139 fit', er); }
    return b;
  };
}
// 📏 依溪床寬（原圖型式卡片按鈕）也走同一套：先原本 sltFitW，再補到兩岸
{ const _w = sltFitW; sltFitW = function () {
    const r = _w.apply(this, arguments);
    try { const st = state.structs[state.structSel]; if (st && !V139.inFit && typeof v129FitOn === 'function') { V139.inFit = 1; try { const pu = pushUndoSnapshot; pushUndoSnapshot = function () { }; try { v139After(st); } finally { pushUndoSnapshot = pu; } } finally { V139.inFit = 0; } } } catch (e) { console.warn(e); }
    return r;
  };
}
// 只做「補到兩岸」那一段（不重跑 fit、不改中心）：給 sltFitW 用
function v139After(st) {
  if (!st || st.par || typeof sltOn !== 'function' || !sltOn(st)) return;
  const b = v129Bed(st.sta), r2 = x => Math.round(x * 100) / 100; let ch = 0;
  if (typeof v114On === 'function' && v114On(st)) {
    const J = v114J(st);
    ['L', 'R'].forEach(sd => { if (st.eq && sd === 'R') return; const e = stEff(st, sd), s = stSide(st.p, Object.assign({}, e, { wh: J.side[sd].x })), need = r2(b.B / 2 + V139.pad - s.x3); if (need > (e.r2 || 0) + 0.005) { stW(st, sd).r2 = need; ch = 1; } });
  }
  if (ch) { ST_SIG = ''; st._it = 0; rebuildAlignmentAndSections(); }
}
// v129FitSt 內呼叫 sltFitW 時不要重複
{ const _f2 = v129FitSt; v129FitSt = function () { V139.inFit = (V139.inFit || 0) + 1; try { return _f2.apply(this, arguments); } finally { V139.inFit--; } }; }
