/* ============================================================================
   v13.3（88／87／89 號）
   一、護岸橫斷面線條照原工具標準圖的「斷面圖」：B 類 9 型（只有外框者）從 TY.orig.prims 取出斷面圖的結構圖元
       （去掉尺寸、文字、引線、示意地形、水位、渠底拋石／底版），以頂點比對自動求鏡射＋平移，
       對齊本系統外形（牆腳 e、設計河床），疊到橫斷面、專頁、DXF、出圖包、工項縮圖；數量不變。
       localStorage dizhu.v133x='0' 關。
   二、B 型（bty）乾砌石下緣貼到混凝土斜肩（不懸空）；乾砌石數量改依實際幾何（前、背緣斜長平均）；H_up<100 cm 提醒。
   三、重力式護岸、重力式／半重力式／懸臂式擋土牆加 PC 打底、背填礫石（洩水管原有）：圖面與數量。
   四、護岸「高程基準」：跟設計線（預設）／固定高程；重新貼齊設計線；固定時根入不足警告（橫斷面＋檢核清單）。
   ============================================================================ */
const V133 = {
  C: new Map(), TH: new Map(),
  T: ['bty', 'arev', 'rcb', 'rcbox', 'p405', 'crib', 'hcell', 'coir', 'wpr'],
  on() { try { return localStorage.getItem('dizhu.v133x') !== '0'; } catch (e) { return true; } },
  XLY: /WATER|TERRAIN|GROUND|STREAMBED|BED_|_BED|^BED|TRENCH|EXCAV|TOP_BANK|CENTER|RIPRAP|DIM|LEADER|TABLE|FORMULA|ALIGN|SLOPE_TRI|BREAK|LEGEND|BUBBLE|DETAIL|SUBGRADE|GL_LINE|SHEET|TEXT|NOTE|TITLE|FLOW|ISO_|GIRL|^PLAN|^ELEV|AXIS|SCREW|CIRCLE|HONEY|SEP|FRAME|SYM|ARROW|^HDR_|^STR_|ANCHOR_|BOX_SIDE|BOX_FRONT|BOX_PLAN|BOX_VOID|SLOT|M22_TIE|STEEL_PLATE|HOLE_30|REBAR_TABLE|REBAR_HORIZ|REBAR_4|REBAR_5|REBAR_FRONT|REBAR_PLAN|CURRENT_REBAR/i,
  X0C: /^(#38bdf8|#cbd5e1|#22d3ee|#64748b|#94a3b8|#334155)$/i,
  S: {
    coir: { k: 0.96, drop: /AR_SAND/ },
    crib: { drop: /BATTER_TRI/ }
  }
};
function v133Key(k, R) { return k + JSON.stringify(R, (kk, v) => (kk === 'e' || kk === 'rv' || kk === 'T' || kk === 'sta' || kk === 'cps' || kk === 'id' || kk === 'nm' || kk === 'zfx') ? undefined : (v && typeof v === 'object' && !Array.isArray(v) && kk) ? undefined : v); }
function v133Xf(o, T, r) { const q = Object.assign({}, o); if (q.p) q.p = q.p.map(T); if (q.outer) q.outer = q.outer.map(T); if (q.holes) q.holes = q.holes.map(h => h.map(T));
  if (q.x !== undefined) { const c = T([q.x, q.y]); q.x = c[0]; q.y = c[1]; } if (q.r) q.r *= r; if (q.h) q.h *= r; if (q.tile) q.tile *= r; return q; }
function v133Pts(o) { return o.k === 'C' ? [[o.x, o.y]] : (o.p || o.outer || []); }
function v133Keep(o, sp) {
  if (o.k === 'T' || o.k === 'CB' || o.k === 'CE') return false;
  const ly = o.ly || '', c = String(o.c || '');
  if (sp && sp.keep && sp.keep.test(ly)) return true;
  if (sp && sp.drop && sp.drop.test(ly)) return false;
  if (ly && ly !== '0' && V133.XLY.test(ly)) return false;
  if ((!ly || ly === '0') && V133.X0C.test(c) && o.k !== 'G' && o.k !== 'H' && o.k !== 'E') return false;
  return v133Pts(o).length > 0;
}
/* 對齊：原圖斷面頂點 vs 本系統外形頂點，找鏡射＋平移（1 原圖單位＝1 cm） */
function v133Fit(src, tgt) {
  const tol = 2.5, cell = 5, best = { n: -1 };
  const t0 = tgt.reduce((a, b) => (b[1] < a[1] - 1e-6 || (Math.abs(b[1] - a[1]) < 1e-6 && b[0] < a[0])) ? b : a);
  [1, -1].forEach(sg => {
    const H = new Map(), key = (x, y) => Math.floor(x / cell) + ',' + Math.floor(y / cell);
    src.forEach(([x, y]) => { const X = sg * x, k = key(X, y); (H.get(k) || H.set(k, []).get(k)).push([X, y]); });
    const near = (x, y) => { const i = Math.floor(x / cell), j = Math.floor(y / cell); let d = Infinity; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const L = H.get((i + a) + ',' + (j + b)); if (L) L.forEach(q => { const dd = Math.hypot(q[0] - x, q[1] - y); if (dd < d) d = dd; }); } return d; };
    const seen = new Set();
    src.forEach(([x, y]) => { const dx = t0[0] - sg * x, dy = t0[1] - y, kk = Math.round(dx * 2) + ',' + Math.round(dy * 2); if (seen.has(kk)) return; seen.add(kk);
      let n = 0, er = 0; for (const t of tgt) { const d = near(t[0] - dx, t[1] - dy); if (d <= tol) { n++; er += d; } }
      if (n > best.n || (n === best.n && er < best.er)) Object.assign(best, { n, er, sg, dx, dy }); });
  });
  return best;
}
function v133Sec(TY, R) {
  const k = TY.id, key = v133Key(k, R); if (V133.C.has(key)) return V133.C.get(key);
  let out = null;
  try {
    const sp = V133.S[k] || {}, R1 = Object.assign({}, R, { e: 3.8 }), G = TY.geo(R1, 0), m = TY.orig.model(R1), O0 = TY.orig.prims(m, {}), kk = sp.k || 1, O = kk === 1 ? O0 : O0.map(o => v133Xf(o, ([x, y]) => [x / kk, y / kk], 1 / kk));
    const tgt = []; G.polys.forEach(pg => pg.pts.forEach(([a, z]) => tgt.push([(a - R1.e) * 100, z * 100])));
    const K = O.filter(o => v133Keep(o, sp)), src = []; K.forEach(o => { if (o.k !== 'C' && o.k !== 'G' && o.k !== 'H' && o.k !== 'E') v133Pts(o).forEach(p => src.push(p)); });
    const F = v133Fit(src, tgt);
    const mg = sp.mg || 30, PB = G.polys.map(pg => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; pg.pts.forEach(([x, z]) => { const u = (x - R1.e) * 100, v = z * 100; a = Math.min(a, u); c = Math.max(c, u); b = Math.min(b, v); d = Math.max(d, v); }); return [a - mg, b - mg, c + mg, d + (sp.top || mg)]; });
    const T = ([x, y]) => [F.sg * x + F.dx, y + F.dy];
    const O2 = [];
    const inB = ([x, y]) => PB.some(B => x >= B[0] && x <= B[2] && y >= B[1] && y <= B[3]), hit = P => P.every(inB);
    K.forEach(o => { const P = v133Pts(o).map(T); if (!P.length) return; if (!hit(P)) return;
      O2.push(v133Xf(o, T, 1)); });
    out = { O: O2, fit: F, nT: tgt.length, ok: F.n >= Math.max(3, tgt.length * 0.5) };
  } catch (err) { out = { O: [], err: String(err), ok: false }; }
  if (V133.C.size > 400) V133.C.clear(); V133.C.set(key, out); return out;
}

function v133SecFor(R) {
  try { if (!R || !R.T || !V133.on() || !V133.T.includes(R.T.id) || !R.T.orig) return null; const S = v133Sec(R.T, R); return S && S.ok && S.O.length ? S : null; } catch (e) { return null; }
}
/* 工項縮圖（v13.2 一律斷面圖）：B 類 9 型加畫原圖斷面圖線條 */
(function () {
  if (typeof v132Prims !== 'function') return;
  const _p = v132Prims;
  v132Prims = function (it) {
    const A = _p.apply(this, arguments);
    try {
      if (it && it.kind === 'rv' && V133.on() && V133.T.includes(it.type)) {
        const p = Object.assign(tcDefaults(it.type), { e: 0 }); p.T = tcType(it.type); const S = v133SecFor(p); if (!S) return A;
        const add = []; S.O.forEach(o => { if (o.k === 'L' || o.k === 'P') { if (o.p && o.p.length >= 2) add.push({ p: o.p.map(([u, v]) => [u / 100, v / 100]), cl: o.k === 'P' && !!o.cl, m: 'line' }); }
          else if (o.k === 'C' && o.r > 3) add.push({ p: Array.from({ length: 12 }, (_, i) => [(o.x + o.r * Math.cos(i * Math.PI / 6)) / 100, (o.y + o.r * Math.sin(i * Math.PI / 6)) / 100]), cl: true, m: 'line' }); });
        return A.filter(q => q.m !== 'line').concat(add);
      }
    } catch (e) { }
    return A;
  };
})();

/* ---------------- 二、B 型 bty：乾砌石貼混凝土斜肩、數量依實際幾何 ---------------- */
(function () {
  if (typeof TCO_T === 'undefined' || !TCO_T.bty || typeof TC_TYPES === 'undefined' || !TC_TYPES.bty) return;
  const _m = TCO_T.bty.model, ar = P => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  TCO_T.bty.model = function (R) {
    const m = _m.apply(this, arguments);
    try {
      const Wb = m.W_berm, Hl = m.H_low, s0 = [Wb, Hl], s1 = [m.B, m.Hv], b0 = m.dry[3], b1 = m.dry[2];
      const dx = b0[0] - b1[0], dz = b0[1] - b1[1], ex = s1[0] - s0[0], ez = s1[1] - s0[1], den = dx * ez - dz * ex;
      let P = null; if (Math.abs(den) > 1e-9) { const t = ((s0[0] - b1[0]) * ez - (s0[1] - b1[1]) * ex) / den, u = ((s0[0] - b1[0]) * dz - (s0[1] - b1[1]) * dx) / den; if (t >= 1 - 1e-9 && u >= -1e-9 && u <= 1 + 1e-9) P = [b1[0] + dx * t, b1[1] + dz * t]; }
      if (P) {
        m.dry0 = m.dry; m.dry = [s0, m.dry[1], m.dry[2], P];
        const Lf = Math.hypot(m.dry[1][0] - s0[0], m.dry[1][1] - s0[1]), Lb = Math.hypot(b1[0] - P[0], b1[1] - P[1]);
        m.Lf = Lf; m.Lb = Lb; m.Q.dry = (Lf + Lb) / 2 / 100; m.Q.Adry = ar(m.dry) / 1e4; m.p.q_dry_stone = m.Q.dry;
      }
    } catch (e) { }
    return m;
  };
  const T = TC_TYPES.bty, it = T.items.find(x => x.k === 'dry');
  if (it) it.fx = p => { try { const m = TCO_T.bty.model(p); return m.Lf ? `(前緣斜長 ${rvF(m.Lf / 100)}＋背緣斜長 ${rvF(m.Lb / 100)})/2＝${rvF(m.Q.dry, 3)}（實際幾何：乾砌石下緣貼混凝土斜肩）` : `${rvF(m.H_up / 100)}×√(1+${m.m_up}²)`; } catch (e) { return ''; } };
  const _c = T.checks;
  T.checks = function (p) {
    const A = _c.apply(this, arguments); try { const m = TCO_T.bty.model(p), i = A.findIndex(x => /H_up/.test(x.text));
      const c = { ok: m.H_up >= 100, text: `上部乾砌石高 H_up＝${rvF(m.H_up, 0)} cm${m.H_up < 100 ? '（低於 100 cm，標準圖 300 cm；乾砌石只剩一小段，建議改型式或加高 H）' : ''}（＝H ${rvF(p.H * 100, 0)}−(H_low ${m.H_low}−D_bed ${m.D_bed})）` };
      if (i >= 0) A[i] = c; else A.unshift(c); } catch (e) { }
    return A;
  };
})();

/* ---------------- 三、重力式護岸／擋土牆：PC 打底、背填礫石 ---------------- */
const V133_CW = ['grav', 'rwg', 'rwsg', 'rwc'];
(function () {
  if (typeof TC_TYPES === 'undefined') return;
  const NP = [{ k: 'tpc', nm: 'PC 打底厚', u: 'cm', st: 1, def: 10, g: 'det', tip: '基礎（底版）下 PC 打底厚度；0＝不設' },
    { k: 'wpc', nm: 'PC 打底前後外推', u: 'cm', st: 1, def: 10, g: 'det', tip: 'PC 打底比基礎前後各寬出' },
    { k: 'tgv', nm: '背填礫石寬', u: 'cm', st: 5, def: 30, g: 'det', tip: '牆背透水礫石層水平寬（自設計河床高起，至牆頂下 30 cm）；0＝不設' }];
  const done = new Set();
  V133_CW.forEach(k => {
    const T = TC_TYPES[k]; if (!T) return;
    if (!done.has(T.params)) { done.add(T.params); NP.forEach(q => { if (!T.params.some(x => x.k === q.k)) T.params.push(Object.assign({}, q)); }); }
    T.groups = (T.groups || []).concat(T.groups && T.groups.some(g => g.k === 'det') ? [] : [{ k: 'det', t: 'PC 打底與背填礫石' }]);
    const _g = T.geo;
    T.geo = function (R, zc) {
      const G = _g.apply(this, arguments); if (!G || !G.polys || !G.polys.length) return G;
      try {
        const tpc = Math.max(0, +R.tpc || 0) / 100, wpc = Math.max(0, +R.wpc || 0) / 100, tgv = Math.max(0, +R.tgv || 0) / 100, zf = G.zf;
        let a0, a1;
        if (k === 'rwc') { a0 = G.aT; a1 = G.aH; } else { a0 = R.e; a1 = G.a0b; G.polys[0].pts.forEach(([a, z]) => { if (Math.abs(z - zf) < 1e-6) { a0 = Math.min(a0, a); a1 = Math.max(a1, a); } }); }
        if (tpc > 0) {
          const x0 = a0 - wpc, x1 = a1 + wpc; G.polys = G.polys.concat([{ m: 'pc', det: 1, pts: [[x0, zf - tpc], [x1, zf - tpc], [x1, zf], [x0, zf]] }]);
          G.zfEx = zf - tpc;   // 開挖底＝PC 底（基礎底 G.zf 不變：配筋、安定、標註照舊）
        }
        if (tgv > 0) {
          const zb = k === 'rwc' ? G.zb : zf, z0 = Math.max(zc, zb), z1 = G.zTop - 0.3;
          if (z1 > z0 + 0.1) {
            const xb = z => k === 'rwc' ? G.asb + (G.a0b - G.asb) * (z - G.zb) / ((G.zTop - G.zb) || 1) : G.a0b;
            G.polys = G.polys.concat([{ m: 'gravel', det: 1, pts: [[xb(z0), z0], [xb(z0) + tgv, z0], [xb(z1) + tgv, z1], [xb(z1), z1]] }]);
          }
        }
      } catch (e) { }
      return G;
    };
    const _q = T.qty;
    T.qty = function (G) { const o = _q.apply(this, arguments); try { const pc = G.polys.find(q => q.m === 'pc' && q.det), gv = G.polys.find(q => q.m === 'gravel' && q.det); if (pc) o.pc = tcPolyArea(pc.pts); if (gv) o.gbf = tcPolyArea(gv.pts); } catch (e) { } return o; };
    T.items = T.items.filter(x => x.k !== 'pc' && x.k !== 'gbf').concat([
      { k: 'pc', it: 'PC 打底（140 kgf/cm² 混凝土）', u: 'm³', fx: R => `(基礎寬＋2×${rvF((R && R.wpc) || 0, 0)} cm)×厚 ${rvF((R && R.tpc) || 0, 0)} cm` },
      { k: 'gbf', it: '背填透水礫石', u: 'm³', fx: R => `寬 ${rvF((R && R.tgv) || 0, 0)} cm × 高（設計河床高至牆頂下 30 cm）` }]);
  });
})();

/* ---------------- 四、護岸高程基準：跟設計線／固定高程 ---------------- */
function v133ZfAt(rv, s) {
  const A = rv && rv.zb === 'fix' && rv.zfx; if (!A || !A.length) return null;
  if (s <= A[0][0]) return A[0][1]; if (s >= A[A.length - 1][0]) return A[A.length - 1][1];
  for (let i = 1; i < A.length; i++) if (s <= A[i][0]) { const a = A[i - 1], b = A[i], t = (s - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; }
  return A[A.length - 1][1];
}
function v133Zc(R, z) { return R && Number.isFinite(R.zfx) ? R.zfx : z; }
(function () {
  if (typeof rvNorm === 'function') { const _n = rvNorm; rvNorm = function (o) { const r = _n.apply(this, arguments);
    try { if (o && o.zb === 'fix' && Array.isArray(o.zfx)) { const A = o.zfx.map(q => [+q[0], +q[1]]).filter(q => Number.isFinite(q[0]) && Number.isFinite(q[1])).sort((a, b) => a[0] - b[0]); if (A.length) { r.zb = 'fix'; r.zfx = A; } } } catch (e) { }
    return r; }; }
  if (typeof rvAt === 'function') { const _a = rvAt; rvAt = function (rv, s) { const R = _a.apply(this, arguments); try { if (rv && rv.zb === 'fix') { const z = v133ZfAt(rv, s); if (Number.isFinite(z)) R.zfx = z; } } catch (e) { } return R; }; }
  if (typeof rvBank === 'function') { const _b = rvBank; rvBank = function (R, e, zc) { const a = Array.from(arguments); if (R && Number.isFinite(R.zfx)) a[2] = R.zfx; return _b.apply(this, a); }; }
})();
function v133ZbSample(rv) {
  const L = rvLim(rv), S = new Set([L.a, L.b]); (rv.cps || []).forEach(c => S.add(c.s));
  (state.sections || []).forEach(sec => { if (sec.sta >= L.a - 1e-6 && sec.sta <= L.b + 1e-6) S.add(sec.sta); });
  try { ((state.profile && state.profile.vips) || []).forEach(v => { const s = +(v.sta ?? v.s); if (s >= L.a && s <= L.b) S.add(s); }); } catch (e) { }
  for (let s = L.a; s < L.b; s += 5) S.add(s);
  return [...S].filter(s => Number.isFinite(s)).sort((a, b) => a - b).filter((s, i, A) => !i || s - A[i - 1] > 0.01).map(s => [+s.toFixed(3), +getDesignZ(s).toFixed(3)]).filter(q => Number.isFinite(q[1]));
}
function v133ZbApply(msg) { try { rebuildAlignmentAndSections(); } catch (e) { } try { rvRecalc(); } catch (e) { } try { RV_SIG = ''; rvRenderUI(); } catch (e) { } try { requestRedraw(); } catch (e) { } if (msg) try { updateStatus(msg); } catch (e) { } }
function v133ZbSet(i, v) {
  const rv = state.revs[i]; if (!rv) return; try { pushUndoSnapshot(); } catch (e) { }
  if (v === 'fix') { rv.zb = 'fix'; rv.zfx = v133ZbSample(rv); v133ZbApply(`📌「${rvName(rv)}」改為固定高程：已記下目前 ${rv.zfx.length} 個樁號的基準河床高，之後設計線改動護岸不跟著動。`); }
  else { delete rv.zb; delete rv.zfx; v133ZbApply(`「${rvName(rv)}」改回跟設計線：護岸頂、基礎底依目前設計線。`); }
}
function v133ZbSnap(i) {
  const rv = state.revs[i]; if (!rv) return;
  if (rv.zb !== 'fix') { try { updateStatus(`「${rvName(rv)}」高程基準是「跟設計線」，本來就貼齊目前設計線。`); } catch (e) { } return; }
  try { pushUndoSnapshot(); } catch (e) { } rv.zfx = v133ZbSample(rv); v133ZbApply(`📌「${rvName(rv)}」已重新貼齊目前設計線（仍為固定高程）。`);
}
/* 根入檢查：固定高程時，設計河床相對護岸基準的變化 */
function v133Emb(sec, sd) {
  const g = rvGeomSec(sec, sd); if (!g || !g.R || !g.R.rv || g.R.rv.zb !== 'fix') return null;
  const bed = sec.desCenterZ, zf = g.G.zf, D = Math.max(0, g.zc - zf), emb = bed - zf, dz = bed - g.zc;
  return { g, bed, zf, D, emb, dz, bad: emb < D - 0.05, high: dz > 0.05 };
}
function v133ZbHTML(rv) {
  const i = state.revs.indexOf(rv), fx = rv.zb === 'fix'; let st = '';
  if (fx) { let n = 0, mn = Infinity; (state.sections || []).forEach(sec => { ['L', 'R'].forEach(sd => { try { const E = v133Emb(sec, sd); if (E && E.g.R.rv === rv && E.bad) { n++; mn = Math.min(mn, E.emb); } } catch (e) { } }); });
    st = n ? `<span style="color:#dc2626;">⚠ ${n} 處根入不足（最小 ${rvF(mn)} m）</span>` : '<span style="color:#16a34a;">根入足夠</span>'; }
  return `<div style="margin-top:4px;font-size:11px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;"><span title="跟設計線：護岸頂、基礎底隨設計線（縱斷面）移動。固定高程：記下目前每個樁號的基準河床高，之後調固床工、改設計線，護岸都不動。">高程基準</span>`
    + `<select class="input-select" style="width:96px;" onchange="v133ZbSet(${i},this.value)"><option value=""${fx ? '' : ' selected'}>跟設計線</option><option value="fix"${fx ? ' selected' : ''}>固定高程</option></select>`
    + `<button class="btn" style="padding:1px 6px;font-size:10.5px;" onclick="v133ZbSnap(${i})" title="把固定的基準高重新設成目前設計線（之後仍固定）">重新貼齊設計線</button>${st}</div>`;
}
(function () {
  if (typeof rvDrawCross === 'function') { const _d = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) {
    _d.apply(this, arguments); if (!isLarge || !sec || !sec.bkInfo) return;
    ['L', 'R'].forEach(sd => { let E = null; try { E = v133Emb(sec, sd); } catch (e) { } if (!E || (!E.bad && !E.high)) return;
      const sg = E.g.sg, x = sx(sg * E.g.R.e), y = sy(E.bed); ctx.save(); ctx.font = 'bold 11px "Noto Sans TC"'; ctx.textAlign = sg < 0 ? 'right' : 'left'; ctx.fillStyle = E.bad ? '#dc2626' : '#d97706';
      const t = E.bad ? `⚠ 根入不足：基礎底 EL ${rvF(E.zf)}、設計河床 EL ${rvF(E.bed)}，根入 ${rvF(E.emb)} m（設計 ${rvF(E.D)} m）` : `設計河床高於固定基準 ${rvF(E.dz)} m（出水高減少）`;
      ctx.fillText(t, x + (sg < 0 ? -8 : 8), y + 30); ctx.restore(); });
  }; }
  if (typeof chkCollect === 'function') { const _c = chkCollect; chkCollect = function () {
    const out = _c.apply(this, arguments);
    try { (state.revs || []).forEach((rv, i) => { if (rv.zb !== 'fix') return; const bad = [];
      (state.sections || []).forEach(sec => { const E = v133Emb(sec, rv.side); if (E && E.g.R.rv === rv && E.bad) bad.push([sec.sta, E.emb, E.D]); });
      if (bad.length) out.push({ sev: 'warn', cat: '護岸', obj: rvName(rv), msg: `固定高程：${bad.length} 處根入不足（最小 ${rvF(Math.min(...bad.map(b => b[1])))} m，設計 ${rvF(bad[0][2])} m；${formatStation(bad[0][0])}～${formatStation(bad[bad.length - 1][0])}），設計河床已低於護岸原基準，可按「重新貼齊設計線」或加深基礎`, go: { view: 'CROSS', sta: bad[0][0] } }); }); } catch (e) { }
    return out;
  }; }
})();
