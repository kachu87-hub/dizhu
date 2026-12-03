/* ============================================================================
   v9.2 橫斷面：直接在圖上修改結構物尺寸（43 號文件方案 2）
   1. 開挖修正：牆頂以上地形較高（hill）時，背後開挖坡 1:設計邊坡若比地形緩、永遠接不到地面，
      改用護岸開挖坡 1:ec（仍接不到則直上至地面），避免開挖面積暴增、畫面縮小一半。
   2. 向量式放大：單樁放大且鏡頭倍率 >1 時，改以「比例尺×倍率」重畫，線寬、字高、點大小維持螢幕像素，
      不再整張圖等比放大（線越放越粗）。滑鼠換算（camInv）同步改為畫面座標，所有點選／拖曳照常。
   3. 改參數自動放大到結構物；亮點改細；改前外形（灰虛線）＋「舊值 → 新值」對照。
   4. 拖曳把手（護岸、排水溝、防砂壩）：拖曳換算參數（1 cm 吸附）、即時尺寸、拖曳中可直接打數字＋Enter、
      Esc 取消、放開才寫入（一筆復原）。
   ============================================================================ */
var V92 = { vec: null, lastVec: null, kind: null, ghost: null, H: [], drag: null, hov: null, tabi: 0, focusSig: '' };

/* ---------------- 1. 開挖修正（hill：牆頂以上地形較高，背後開挖坡） ----------------
   原：設計線＝min(牆頂＋(a−a0b)/n, 地面)，一路到讀取範圍；開挖坡一度碰到地面後，地形再變陡又會「再挖下去」，
       坡比地形緩時則永遠接不到地面 → 開挖面積暴增（示範地形改植生塊寬 90→92 cm，單樁 9→453 m²）。
   新：開挖坡第一次碰到地面（出露點）即停止，之後＝地面；1:設計邊坡在讀取範圍內接不到地面時，改用該護岸開挖坡 1:ec，
       仍接不到則直上至地面。 */
{ const _rb = rvBank; rvBank = function (R, e, zc, hS, g, BF) {
    const r = _rb.apply(this, arguments), B = r.B;
    try {
      if (B && B.mode === 'hill' && R) {
        const gg = a => g(Math.min(a, hS)), a0b = B.a0b, zT = B.zTop;
        const meet = n => { if (!(n > 0)) return a0b; let ap = a0b, fp = zT - gg(a0b); if (fp >= 0) return a0b;
          for (let a = a0b + 0.1; a <= hS + 1e-9; a += 0.1) { const z = gg(a); if (!Number.isFinite(z)) continue; const f = zT + (a - a0b) / n - z; if (f >= 0) return ap + (-fp) / ((f - fp) || 1) * (a - ap); ap = a; fp = f; } return null; };
        const n1 = rvSlope(); let n = n1, c = meet(n1);
        if (c === null) { const ec = Math.max(0.01, +R.ec || 0.3); n = ec < n1 ? ec : 0; c = n > 0 ? meet(n) : null; if (c === null) { n = 0; c = a0b; } }
        B.hn = n; B.hc = c;
      }
    } catch (err) { }
    return r;
  }; }
{ const _dz = designOffsetZ; designOffsetZ = function (off, zc, p, slope, gZ, bk) {
    const a = Math.abs(off), B = bk ? bk[off < 0 ? -1 : 1] : null;
    if (B && B.mode === 'hill' && B.hc !== undefined && a > B.a0b + 1e-9) { if (a >= B.hc - 1e-9 || !(B.hn > 0)) return gZ; return Math.min(B.zTop + (a - B.a0b) / B.hn, gZ); }
    return _dz.apply(this, arguments);
  }; }

/* ---------------- 2. 向量式放大（單樁、倍率 >1） ---------------- */
function v92W() { const T = state.textScale, d = window.devicePixelRatio || 1; return { w: cadCanvas.width / d / T, h: cadCanvas.height / d / T }; }
function v92PPM() { const S = parseFloat((document.getElementById('crossScale') || {}).value) || 0; return S > 0 ? 1000 * 3.7795 / S : 0; }
function v92Y0(sec, ppm) {   // 倍率 1 時，z＝zc 在鏡頭座標的 y（與主程式單樁版面相同算法）
  const { w, h } = v92W(), d = crossBoxDims(sec, ppm), zc = (sec.groundCenter + sec.desCenterZ) / 2, SH = typeof ST_STRIP_H === 'number' ? ST_STRIP_H : 0;
  const by0 = d.h <= h - 131 - SH ? 94 + (h - 131 - SH - d.h) / 2 : Math.min(94, h / 2 - (d.P.padT + (d.r.maxZ - zc) * ppm));
  return { X0: w / 2, Y0: by0 + d.P.padT + (d.r.maxZ - zc) * ppm, zc, w, h };
}
function v92Map(sec) {   // 世界(off,z) → 鏡頭座標（倍率 1 版面）
  const ppm = v92PPM(); if (!ppm || !sec) return null; const L = v92Y0(sec, ppm);
  return { ppm, X: off => L.X0 + off * ppm, Y: z => L.Y0 + (L.zc - z) * ppm, L };
}
{ const _rf = renderFullScreenCrossSections; renderFullScreenCrossSections = function () {
    const c = state.cams && state.cams.CROSS;
    V92.vec = (state.crossDisplayMode === 'SINGLE' && c && c.k > 1.0001 && v92PPM() > 0) ? { k: c.k, tx: c.tx, ty: c.ty } : null; V92.lastVec = V92.vec;
    V92.H = V92.H.filter(h => h.view !== 'CROSS');
    try { return _rf.apply(this, arguments); } finally { V92.vec = null; }
  }; }
{ const _bc = beginCam; beginCam = function (v) { if (v === 'CROSS' && V92.vec) { ctx.save(); return; } return _bc.apply(this, arguments); }; }
{ const _ds = drawSingleCrossSectionBox; drawSingleCrossSectionBox = function (sec, bx, by, bw, bh, isLarge, isSel, idx, ppm) {
    if (V92.vec && isLarge && ppm > 0 && !V92._in) {
      const V = V92.vec, k = V.k, L = v92Y0(sec, ppm), p2 = ppm * k, d = crossBoxDims(sec, p2);
      const bx2 = V.tx + k * L.X0 - d.P.padL + d.r.minOff * p2, by2 = V.ty + k * L.Y0 - d.P.padT - (d.r.maxZ - L.zc) * p2;
      V92._in = true; try { return _ds.call(this, sec, bx2, by2, d.w, d.h, isLarge, isSel, idx, p2); } finally { V92._in = false; }
    }
    return _ds.apply(this, arguments);
  }; }
{ const _ci = camInv; camInv = function (mx, my) {
    if (state.viewMode === 'CROSS' && state.crossDisplayMode === 'SINGLE' && V92.lastVec) { const T = state.textScale; return { x: mx / T, y: my / T }; }
    return _ci.apply(this, arguments);
  }; }
if (typeof stPickAt === 'function') { const _sp = stPickAt; stPickAt = function () {
    const c = state.cams && state.cams.CROSS; if (!(state.viewMode === 'CROSS' && V92.lastVec && c)) return _sp.apply(this, arguments);
    const k = c.k; c.k = 1; try { return _sp.apply(this, arguments); } finally { c.k = k; }
  }; }
/* 世界座標 → 畫面（CSS px）：向量式或點陣式皆適用 */
function v92ToScreen(sec, off, z) {
  const M = v92Map(sec), c = state.cams.CROSS, T = state.textScale; if (!M) return null;
  return { x: T * (c.tx + c.k * M.X(off)), y: T * (c.ty + c.k * M.Y(z)) };
}

/* ---------------- 3. 亮點改細 ---------------- */
tcHLDraw = function (ctx, D, X, Y, lab) {
  ctx.save(); ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 1.4; ctx.shadowBlur = 0;
  ctx.beginPath(); D.segs.forEach(s => { ctx.moveTo(X(s[0][0]), Y(s[0][1])); ctx.lineTo(X(s[1][0]), Y(s[1][1])); }); ctx.stroke();
  if (D.pts.length <= 8) D.pts.forEach(p => { ctx.beginPath(); ctx.arc(X(p[0]), Y(p[1]), 2, 0, 7); ctx.fillStyle = '#ffe600'; ctx.fill(); });
  if (lab) { const s = D.segs[0], mx = (X(s[0][0]) + X(s[1][0])) / 2, my = (Y(s[0][1]) + Y(s[1][1])) / 2; ctx.font = 'bold 12px "Noto Sans TC"'; const w = ctx.measureText(lab).width; ctx.fillStyle = 'rgba(11,16,24,.88)'; ctx.fillRect(mx + 8, my - 22, w + 10, 18); ctx.fillStyle = '#ff4fd8'; ctx.textAlign = 'left'; ctx.fillText(lab, mx + 13, my - 9); }
  ctx.restore(); return true;
};
if (typeof stPaint === 'function') stPaint = function (st, lines, map, o) {   // 同 stmod，只把亮線改細（3.4→1.6、去光暈）
  o = o || {}; const lw = o.lw || 1;
  ctx.save(); ctx.lineJoin = 'round';
  lines.forEach(l => {
    const sty = ST_STY[l.k || 'main']; ctx.strokeStyle = (o.col && l.k !== 'ref') ? o.col : ((o.yellow && l.k !== 'ref') ? '#ffe600' : sty[0]); ctx.lineWidth = sty[1] * lw; ctx.setLineDash(o.dash ? (l.k === 'hid' ? [2, 3] : [7, 4]) : (sty[2] || [])); ctx.beginPath();
    l.p.forEach((q, i) => { const s = map(q); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
    if (l.t && l.t.length && !ST_NOPK) ST_PK.push({ st, v: state.viewMode, p: l.p.map(map), t: l.t });
  });
  const sel = st === state.structs[state.structSel];
  if (sel && stHLtag()) {
    let shown = false; ctx.setLineDash([]); ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 1.6 * lw; ctx.shadowBlur = 0;
    lines.forEach(l => {
      if (!stHit(st, l.t)) return; ctx.beginPath(); l.p.forEach((q, i) => { const s = map(q); i ? ctx.lineTo(s[0], s[1]) : ctx.moveTo(s[0], s[1]); }); ctx.stroke();
      if (!shown) { shown = true; const a = map(l.p[0]), b = map(l.p[l.p.length - 1]); o._hl = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }
    });
    if (shown && !o.noLabel) { const tx = stHLlabel(st); ctx.font = 'bold 12px "Noto Sans TC"'; const w = ctx.measureText(tx).width; ctx.fillStyle = 'rgba(11,16,24,.88)'; ctx.fillRect(o._hl[0] + 8, o._hl[1] - 22, w + 10, 18); ctx.fillStyle = '#ff4fd8'; ctx.textAlign = 'left'; ctx.fillText(tx, o._hl[0] + 13, o._hl[1] - 9); }
  }
  ctx.restore();
};
/* 護岸卡片示意小圖：高解析（依螢幕 dpr）＋游標所在參數亮線 */
if (typeof rvWizDraw === 'function') { const _wd = rvWizDraw; rvWizDraw = function (cv, type, p, focus, thumb) {
    if (cv && cv.classList && cv.classList.contains('v871-rvcv')) {
      try {
        const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, W = Math.round(r.width) || 320, H = Math.round(W * 190 / 320);
        if (cv.width !== Math.round(W * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); cv.style.width = '100%'; }
        const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
        return _wd.call(this, { width: W, height: H, getContext: () => c }, type, p, focus || (typeof tcHLTag === 'function' ? tcHLTag() : null), thumb);
      } catch (e) { }
    }
    return _wd.apply(this, arguments);
  }; }

/* ---------------- 4. 可編輯物件（護岸／排水溝／防砂壩）在本斷面的幾何與參數 ---------------- */
const V92_CNT = /^(層|顆|孔|支|塊|片|個|座|處)$/;
function v92Step(u, isInt) { if (isInt || V92_CNT.test(u || '')) return 1; if (u === 'cm') return 1; if (u === 'mm') return 10; return 0.01; }   // 一律 1 cm；比值 0.01；件數取整數
function v92Fmt(v, u, step) { const dg = step >= 1 ? 0 : 2; return `${(+v).toFixed(dg)}${u ? ' ' + u : ''}`; }
function v92Flat(polys) { const o = []; polys.forEach(P => P.forEach(p => o.push(p))); return o; }
function v92Ctx(sec, kind) {
  if (!sec) return null;
  if (kind === 'rv') {
    const rv = state.revs && state.revs[state.rvSel]; if (!rv) return null;
    for (const sd of ['L', 'R']) {
      let g = null; try { g = rvGeomSec(sec, sd); } catch (e) { } if (!g || g.R.rv !== rv) continue;
      const R = g.R, T = R.T, zc = g.zc || 0, sg = g.sg;
      const geo = R2 => T.geo(R2, zc).polys.map(pg => pg.pts.map(([a, z]) => [sg * a, z]));
      const params = T.params.filter(q => q.u !== 'sel' && q.u !== 'chk' && Number.isFinite(+rv.p[q.k]) && Number.isFinite(+R[q.k])).map(q => {
        const step = v92Step(q.u, q.k === 'N_layer'), u = q.u === 'm' || q.u === 'cm' || V92_CNT.test(q.u || '') ? q.u : '';
        return { k: q.k, nm: String(q.nm).replace(/[（(].*$/, '').trim(), u, step, val: +rv.p[q.k], min: q.k === 'N_layer' ? 1 : (['sdz', 'sgH', 'sgS'].includes(q.k) ? -1e9 : 0), max: q.k === 'N_layer' ? 6 : 1e9,
          polysAt: v => { const R2 = Object.assign({}, R, { [q.k]: +R[q.k] + (v - +rv.p[q.k]) }); try { if (T.sync) T.sync(R2); } catch (e) { } return geo(R2); },
          commit: v => rvSet({ dataset: { rv: 'p.' + q.k }, value: String(v) }),
          field: () => document.querySelector(`#pgBody .rv-detail [data-rv="p.${q.k}"]:not([data-rvi])`) || document.querySelector(`#rvBox [data-rv="p.${q.k}"]:not([data-rvi])`),
          hl: on => { try { on ? tcHLSet(q.k) : tcHLClr(q.k); } catch (e) { } } };
      });
      return { kind, obj: rv, id: rv.id || state.rvSel, name: rvName(rv), polys: () => geo(R), params };
    }
    return null;
  }
  if (kind === 'dn') {
    const d = state.dns && state.dns[state.dnSel]; if (!d) return null;
    const find = () => { const K = dnSecItems(sec).find(K => K.d === d); return K ? K.polys : null; }; const P0 = find(); if (!P0) return null;
    const isN = !!(typeof DN2 !== 'undefined' && DN2[d.type]), cmK = ['B', 'H', 't', 'tb', 'pad'];
    const list = isN ? DN2[d.type].PR.filter(q => q[5] !== 'sel').map(q => ({ k: q[0], nm: q[1], u: q[2] || '', toP: v => v, val: +dn2P(d)[q[0]] }))
      : [['B', d.type === 'trap' ? '底寬 b' : '內寬 B', 'cm'], ['H', d.type === 'trap' ? '溝深 H' : '內高 H', 'cm'], ['t', d.type === 'trap' ? '襯砌厚 t' : '側壁厚 t', 'cm'], ['m', '側坡 1:m', ''], ['pad', '碎石墊層厚', 'cm']].filter(q => q[0] !== 'm' || d.type === 'trap')
        .map(q => ({ k: q[0], nm: q[1], u: q[2], toP: v => cmK.includes(q[0]) ? v / 100 : v, val: cmK.includes(q[0]) ? +d.p[q[0]] * 100 : +d.p[q[0]] }));
    const params = list.filter(q => Number.isFinite(q.val)).map(q => { const step = v92Step(q.u);
      return { k: q.k, nm: String(q.nm).replace(/[（(].*$/, '').trim(), u: q.u, step, val: q.val, min: 0, max: 1e9,
        polysAt: v => { const old = d.p[q.k], og = d._g; d.p[q.k] = q.toP(v); d._g = null; let P; try { P = find(); } finally { d.p[q.k] = old; d._g = og; } return P || []; },
        commit: v => dnSet('p.' + q.k, String(v)),
        field: () => [...document.querySelectorAll('#dnPanel input')].find(e => new RegExp(`dnSet\\('p\\.${q.k}'`).test(e.getAttribute('onchange') || '')),
        hl: on => { try { const el = params._f && params._f(q.k); if (on) TC_DNHL.hover = { k: q.k, nm: q.nm, el: { value: v92Fmt(q.val, '', step) } }; else TC_DNHL.hover = null; requestRedraw(); } catch (e) { } } }; });
    return { kind, obj: d, id: d.id, name: d.name, polys: () => find() || [], params };
  }
  if (kind === 'st') {
    const st = state.structs && state.structs[state.structSel]; if (!st || !stAtSec(sec).includes(st) || st.par) return null;
    const S = stSecAt(st), dir = st.dir, isUp = (S.pre && S.post) ? (dir > 0 ? sec === S.pre : sec === S.post) : true; if (!isUp) return null;
    const lines = () => { const g = stGeo(st), pl = stPlace(st), off = st.p.off || 0; return g.lines.elev.filter(l => l.k !== 'ref').map(l => l.p.map(([x, z]) => [dir * (x + off), pl.zS + z])); };
    const snap = () => JSON.stringify({ p: st.p, w: st.w, zB: st.zB, zT: st._zT }), rest = s => { const o = JSON.parse(s); Object.assign(st.p, o.p); Object.assign(st.w.L, o.w.L); Object.assign(st.w.R, o.w.R); st.zB = o.zB; st._zT = o.zT; st._gk = null; };
    const paths = stFieldPaths(st).filter(p => p !== 'zB' && !p.startsWith('a.') && !/^p\.(wsp|nh|dh|hsp|hcl|hb|hwx|kx|km)$/.test(p) && !(st.eq && /^w\.R\./.test(p)));
    const params = paths.map(path => {
      const tag = stTagOf(path), inf = ST_INFO[tag] || { n: tag, u: '' }, ks = path.split('.');
      let val = stGetPath(st, path); if (ks[0] === 'w' && /^(r1|rs|r5)$/.test(ks[2])) { const e = stEff(st, ks[1]); val = e[ks[2]]; }
      if (!Number.isFinite(+val)) return null; const step = v92Step(inf.u === 'm' ? 'm' : inf.u, false);
      return { k: path, nm: inf.n, u: inf.u === 'm' ? 'm' : (V92_CNT.test(inf.u || '') ? inf.u : ''), step, val: +val, min: Math.max(stMinOf(path) + (stMinOf(path) >= 0 ? step : 0), -1e9), max: 1e9,
        polysAt: v => { const s0 = snap(); try { stApplyVal(st, path, v); return lines(); } finally { rest(s0); } },
        commit: v => { pushUndoSnapshot(); stApplyVal(st, path, v); stCommitMove(st); st._it = 0; st._boost = 0; ST_SIG = ''; rebuildAlignmentAndSections(); },
        field: () => document.querySelector(`input[data-path="${path}"]`),
        hl: on => { try { on ? stHLset(tag) : stHLclr(tag); } catch (e) { } } };
    }).filter(Boolean);
    return { kind, obj: st, id: st.id, name: st.name, polys: lines, params, open: true };
  }
  return null;
}
/* 把手：每個參數取「位移最大的頂點」與位移方向（世界座標，每 1 單位參數） */
const V92_JC = {};
function v92Jac(C, sec) {
  const P0 = C.polys(), F0 = v92Flat(P0), sig = C.kind + '|' + C.id + '|' + sec.sta.toFixed(2) + '|' + JSON.stringify(F0.length) + '|' + F0.map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(';') + '|' + (C.view || 'CROSS') + '|' + C.params.map(q => q.val).join(',');
  const ck = C.kind + '|' + (C.view || 'CROSS'), hit = V92_JC[ck]; if (hit && hit.sig === sig) return hit.out;
  const out = [], used = [];
  C.params.forEach(q => {
    let cand = null; for (const sgn of [1, -1]) {
      const dd = sgn * Math.max(q.step, Math.abs(q.val) * 0.04); if (q.val + dd < q.min - 1e-9) continue;
      let P1; try { P1 = q.polysAt(q.val + dd); } catch (e) { continue; } const F1 = v92Flat(P1 || []);
      if (F1.length !== F0.length) { const bb = typeof v101BBox === 'function' ? v101BBox(F0, F1, dd) : null; if (bb) { cand = [bb]; break; } continue; }   // v10.1：件數類（頂點數改變）→ 外框法
      const L = F0.map((p, i) => { const dx = (F1[i][0] - p[0]) / dd, dz = (F1[i][1] - p[1]) / dd; return { p, v: [dx, dz], m: Math.hypot(dx, dz) }; }), mx = Math.max(0, ...L.map(o => o.m));
      if (mx > 1e-6) { cand = L.filter(o => o.m >= mx * 0.98); break; }
    }
    if (!cand || cand[0].m * q.step <= 2e-4) return;
    // 同樣位移量的頂點中：優先選「還沒有其他把手」的點，其次選沿位移方向最外側的點
    const ext = o => (o.p[0] * o.v[0] + o.p[1] * o.v[1]) / (o.m || 1), far = o => used.reduce((a, u) => Math.min(a, Math.hypot(u[0] - o.p[0], u[1] - o.p[1])), 1e9);
    cand.sort((a, b) => (far(b) > 0.05 ? 1 : 0) - (far(a) > 0.05 ? 1 : 0) || ext(b) - ext(a));
    const best = cand[0]; used.push(best.p); out.push({ q, p: best.p, v: best.v });
  });
  V92_JC[ck] = { sig, out }; return out;
}

/* ---------------- 5. 圖面繪製：把手、拖曳預覽、改前外形 ---------------- */
const V92_COL = { rv: '#ff4fd8', dn: '#22d3ee', st: '#ffb020' };
function v92Path(polys, X, Y, close) { ctx.beginPath(); polys.forEach(P => P.forEach((p, i) => (i ? ctx.lineTo(X(p[0]), Y(p[1])) : ctx.moveTo(X(p[0]), Y(p[1]))))); }
function v92Tag(x, y, txt, col) { ctx.font = 'bold 12px "Noto Sans TC","JetBrains Mono"'; const w = ctx.measureText(txt).width; ctx.fillStyle = 'rgba(11,16,24,.9)'; ctx.fillRect(x, y - 15, w + 10, 19); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y - 14.5, w + 9, 18); ctx.fillStyle = col; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(txt, x + 5, y); }
function v92Hook(kind, sec, sx, sy, isLarge) {
  if (!isLarge || state.crossDisplayMode !== 'SINGLE' || state.viewMode !== 'CROSS') return;
  const cur = state.sections[state.selectedStaIdx]; if (cur !== sec) return;
  const sk = sec.sta.toFixed(2), col = V92_COL[kind], dsx = sx(1) - sx(0), dsy = sy(1) - sy(0), X = a => sx(a), Y = z => sy(z);
  ctx.save(); ctx.setLineDash([]);
  try {
    const G = V92.ghost;   // 改前外形＋舊值→新值
    if (G && G.kind === kind && G.sk === sk && Date.now() - G.t < 12000) {
      ctx.strokeStyle = '#fb923c'; ctx.lineWidth = 1.3; ctx.setLineDash([5, 3]); v92Path(G.polys, X, Y); ctx.stroke(); ctx.setLineDash([]);
      const F = v92Flat(G.polys); if (F.length) { const xs = F.map(p => X(p[0])), ys = F.map(p => Y(p[1])); v92Tag(Math.max(...xs) + 10, Math.min(...ys) + 4, '改前（橘虛線） ' + G.lab, '#fb923c'); }
    }
    const D = V92.drag;
    if (D && D.kind === kind) {
      let P = []; try { P = D.q.polysAt(D.val); } catch (e) { }
      ctx.strokeStyle = col; ctx.lineWidth = 1.6; v92Path(P, X, Y); ctx.stroke();
      const hp = [X(D.j.p[0] + D.j.v[0] * (D.val - D.q.val)), Y(D.j.p[1] + D.j.v[1] * (D.val - D.q.val))];
      ctx.fillStyle = col; ctx.fillRect(hp[0] - 4, hp[1] - 4, 8, 8);
      const dv = D.val - D.q.val; v92Tag(hp[0] + 12, hp[1] - 10, `${D.q.nm} = ${v92Fmt(D.val, D.q.u, D.q.step)}（${dv >= 0 ? '+' : ''}${v92Fmt(dv, '', D.q.step)}）`, col);
    }
    if (V92.kind !== kind || D) return;
    const C = v92Ctx(sec, kind); if (!C) return; C.sta = sec.sta;
    v92Draw(C, kind, X, Y, dsx, dsy, 'CROSS', sk, () => v92Ctx(state.sections[state.selectedStaIdx], kind), 1);
  } catch (e) { console.warn('v92 hook', e); } finally { ctx.restore(); }
}
function v92Draw(C, kind, X, Y, dsx, dsy, view, sk, mk, sc) {
  if (typeof V101H !== 'undefined' && !V101H.on) return;
  const F = v92Flat(C.polys()); if (!F.length) return; sc = sc || 1;
  const xs = F.map(p => X(p[0])), ys = F.map(p => Y(p[1])), bx0 = Math.min(...xs), bx1 = Math.max(...xs), by0 = Math.min(...ys), by1 = Math.max(...ys);
  if (Math.max(bx1 - bx0, by1 - by0) < 45 * sc) return;   // 太小：等自動放大或自行放大
  const J = v92Jac(C, { sta: C.sta !== undefined ? C.sta : 0 }), placed = [], foc = V92.focusK, col = V92_COL[kind] || '#ffb020';
  const m = V92.mouse, b = m ? camInv(m.x, m.y) : null, pad = 40 * sc, near = !!(b && b.x > bx0 - pad && b.x < bx1 + pad && b.y > by0 - pad && b.y < by1 + pad);
  const full = near || !!foc || !!(V92.hov && V92.hov.kind === kind);
  V92.bbx = { view, x0: bx0 - pad, x1: bx1 + pad, y0: by0 - pad, y1: by1 + pad, near };
  J.forEach(j => {
    let x = X(j.p[0]), y = Y(j.p[1]); const vx = j.v[0] * dsx, vy = j.v[1] * dsy, vm = Math.hypot(vx, vy) || 1, ux = vx / vm, uy = vy / vm, g = 9 * sc;
    let tt = 0; while (placed.some(p => Math.hypot(p[0] - x, p[1] - y) < g) && tt < 6) { x += ux * g; y += uy * g; tt++; }
    placed.push([x, y]);
    const hov = V92.hov && V92.hov.kind === kind && V92.hov.q.k === j.q.k, on = hov || foc === j.q.k;
    ctx.save(); ctx.globalAlpha = full || on ? 1 : 0.32; ctx.strokeStyle = col; ctx.lineWidth = 1 * sc;
    if (full || on) { ctx.beginPath(); ctx.moveTo(x - ux * g, y - uy * g); ctx.lineTo(x + ux * g, y + uy * g); ctx.stroke(); }
    const r = (on ? 4.5 : full ? 3.5 : 2.5) * sc; ctx.fillStyle = on ? col : '#0b1018'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); ctx.strokeRect(x - r, y - r, 2 * r, 2 * r); ctx.restore();
    V92.H.push({ view, kind, x, y, j, q: j.q, dsx, dsy, sk, mk, sc });
    if (hov && foc !== j.q.k) { ctx.save(); if (sc !== 1) { ctx.translate(x, y); ctx.scale(sc, sc); ctx.translate(-x, -y); } v92Tag(x + 10, y - 8, `${j.q.nm} = ${v92Fmt(j.q.val, j.q.u, j.q.step)}　拖曳改尺寸／點一下輸入`, col); ctx.restore(); }
  });
}
{ const _r = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) { const r = _r.apply(this, arguments); v92Hook('rv', sec, sx, sy, isLarge); return r; }; }
{ const _d = dnDrawCross; dnDrawCross = function (sec, sx, sy, isLarge) { const r = _d.apply(this, arguments); v92Hook('dn', sec, sx, sy, isLarge); return r; }; }
{ const _s = stDrawCross; stDrawCross = function (sec, sx, sy, isLarge) { const r = _s.apply(this, arguments); v92Hook('st', sec, sx, sy, isLarge); return r; }; }

/* ---------------- 6. 滑鼠：拖曳把手、點一下輸入數字、Esc 取消 ---------------- */
function v92Hit(e) {
  const vm = state.viewMode; if (!V92.H.length || !((vm === 'CROSS' && state.crossDisplayMode === 'SINGLE') || vm === 'PROFILE')) return null;
  const r = cadCanvas.getBoundingClientRect(), b = camInv(e.clientX - r.left, e.clientY - r.top), c = state.cams[vm], tol = (vm === 'CROSS' && V92.lastVec) ? 7 : 7 / Math.max(c.k, 1e-6);
  let best = null, bd = tol; V92.H.forEach(h => { if (h.view !== vm) return; const d = Math.hypot(b.x - h.x, b.y - h.y); if (d < bd) { bd = d; best = h; } });
  return best ? { h: best, b } : null;
}
function v92Clamp(q, v) { v = Math.round(v / q.step) * q.step; v = Math.max(q.min, Math.min(q.max, v)); return +v.toFixed(q.step >= 1 ? 0 : 2); }
function v92Commit(kind, q, v, oldPolys) {
  if (!Number.isFinite(v)) return; v = v92Clamp(q, v); if (Math.abs(v - q.val) < 1e-9) { requestRedraw(); return; }
  const sec = state.sections[state.selectedStaIdx], sk = state.viewMode === 'PROFILE' ? 'PROF' : (sec ? sec.sta.toFixed(2) : '');
  V92.ghost = { kind, sk, polys: oldPolys, lab: `${q.nm}：${v92Fmt(q.val, q.u, q.step)} → ${v92Fmt(v, q.u, q.step)}`, t: Date.now() };
  clearTimeout(V92._gt); V92._gt = setTimeout(requestRedraw, 12100);
  q.commit(v);
  setTimeout(() => { v92Fit(kind, true); updateStatus(`✥ ${q.nm}：${v92Fmt(q.val, q.u, q.step)} → ${v92Fmt(v, q.u, q.step)}（整段共用；Ctrl＋Z 復原）`); }, 30);
}
function v92Edit(h, cx, cy, first) {   // 點一下把手：就地輸入數字
  v92EditClose(); const C = h.mk ? h.mk() : v92Ctx(state.sections[state.selectedStaIdx], h.kind); if (!C) return; const q = C.params.find(p => p.k === h.q.k); if (!q) return; const P0 = C.polys();
  const box = document.createElement('div'); box.id = 'v92Edit';
  box.style.cssText = `position:fixed;left:${cx + 12}px;top:${cy - 14}px;z-index:9500;background:#0b1018;border:1px solid ${V92_COL[h.kind]};border-radius:4px;padding:3px 6px;color:#e2e8f0;font:12px "Noto Sans TC";display:flex;gap:4px;align-items:center;box-shadow:0 4px 14px rgba(0,0,0,.5)`;
  box.innerHTML = `<span>${q.nm}</span><input type="number" step="${q.step}" style="width:76px;font:12px 'JetBrains Mono';background:#111827;color:#fff;border:1px solid #334155;border-radius:3px;padding:1px 3px" value="${first !== undefined ? '' : (+q.val).toFixed(q.step >= 1 ? 0 : 2)}"><span>${q.u || ''}</span><span style="color:#8b9bb4">Enter 套用・Esc 取消</span>`;
  document.body.appendChild(box); const inp = box.querySelector('input'); if (first !== undefined) inp.value = first; inp.focus(); if (first === undefined) inp.select();
  let done = false; const fin = ok => { if (done) return; done = true; const v = parseFloat(inp.value); v92EditClose(); if (ok && Number.isFinite(v)) v92Commit(h.kind, q, v, P0); };
  inp.addEventListener('keydown', ev => { ev.stopPropagation(); if (ev.key === 'Enter') fin(true); else if (ev.key === 'Escape') fin(false); });
  inp.addEventListener('blur', () => setTimeout(() => fin(false), 0));
}
function v92EditClose() { const b = document.getElementById('v92Edit'); if (b) b.remove(); }
window.addEventListener('mousedown', e => {
  if (e.target !== cadCanvas || e.button !== 0 || state.panMode || e.defaultPrevented) return;
  if ((typeof ST_DRAG !== 'undefined' && ST_DRAG) || (typeof RV_XD !== 'undefined' && RV_XD)) return;
  const r = v92Hit(e); if (!r) return;
  e.preventDefault(); e.stopImmediatePropagation(); v92EditClose();
  const C = r.h.mk ? r.h.mk() : v92Ctx(state.sections[state.selectedStaIdx], r.h.kind), q = C && C.params.find(p => p.k === r.h.q.k); if (!q) return;
  V92.drag = { kind: r.h.kind, h: r.h, j: r.h.j, q, val: q.val, b0: r.b, cx: e.clientX, cy: e.clientY, moved: false, P0: C.polys(), field: q.field() };
  V92.kind = r.h.kind; V92.focusK = q.k;
}, true);
window.addEventListener('mousemove', e => {
  const D = V92.drag;
  if (D) {
    const r = cadCanvas.getBoundingClientRect(), b = camInv(e.clientX - r.left, e.clientY - r.top);
    if (Math.hypot(e.clientX - D.cx, e.clientY - D.cy) > 3) D.moved = true; if (!D.moved) return;
    const wx = (b.x - D.b0.x) / D.h.dsx, wz = (b.y - D.b0.y) / D.h.dsy, v = D.j.v, dv = (wx * v[0] + wz * v[1]) / (v[0] * v[0] + v[1] * v[1]);
    const nv = v92Clamp(D.q, D.q.val + dv); if (nv !== D.val) { D.val = nv; if (D.field) { D.field.value = nv; D.field.classList.add('v92-live'); } updateStatus(`✥ 拖曳 ${D.q.nm}：${v92Fmt(D.q.val, D.q.u, D.q.step)} → ${v92Fmt(nv, D.q.u, D.q.step)}（放開套用；Esc 取消；拖曳中可直接打數字）`); requestRedraw(); }
    return;
  }
  if (e.target === cadCanvas) { const rc = cadCanvas.getBoundingClientRect(), nm = { x: e.clientX - rc.left, y: e.clientY - rc.top }; V92.mouse = nm; const B = V92.bbx; if (B && B.view === state.viewMode) { const q = camInv(nm.x, nm.y), nr = q.x > B.x0 && q.x < B.x1 && q.y > B.y0 && q.y < B.y1; if (nr !== B.near) { B.near = nr; clearTimeout(V92._mt); V92._mt = setTimeout(requestRedraw, 30); } } }
  if (e.target !== cadCanvas || state.panDrag) return;
  const r = v92Hit(e), h = r ? r.h : null, was = V92.hov;
  if ((h && (!was || was.q.k !== h.q.k || was.kind !== h.kind)) || (!h && was)) {
    if (was) try { was.q.hl(false); } catch (er) { }
    V92.hov = h; if (h) { try { h.q.hl(true); } catch (er) { } cadCanvas.style.cursor = 'move'; } else if (cadCanvas.style.cursor === 'move') cadCanvas.style.cursor = '';
    const f = h && h.q.field && h.q.field(); document.querySelectorAll('.v92-hov').forEach(x => x.classList.remove('v92-hov')); if (f) { f.classList.add('v92-hov'); }
    requestRedraw();
  }
}, true);
window.addEventListener('mouseup', e => {
  const D = V92.drag; if (!D) return; V92.drag = null; if (D.field) D.field.classList.remove('v92-live');
  if (!D.moved) { v92Edit(D.h, e.clientX, e.clientY); requestRedraw(); return; }
  if (D.field) D.field.value = D.q.val;
  v92Commit(D.kind, D.q, D.val, D.P0);
}, true);
window.addEventListener('keydown', e => {
  const D = V92.drag; if (!D) return;
  if (e.key === 'Escape') { V92.drag = null; if (D.field) { D.field.value = D.q.val; D.field.classList.remove('v92-live'); } updateStatus('已取消拖曳。'); requestRedraw(); e.preventDefault(); e.stopImmediatePropagation(); return; }
  if (/^[0-9.\-]$/.test(e.key)) { V92.drag = null; if (D.field) { D.field.value = D.q.val; D.field.classList.remove('v92-live'); } v92Edit(D.h, D.cx, D.cy, e.key); e.preventDefault(); e.stopImmediatePropagation(); requestRedraw(); }
}, true);
(function () { const s = document.createElement('style'); s.textContent = '.v92-hov{outline:2px solid #ff4fd8 !important;outline-offset:1px;} .v92-live{background:#fff1fb !important;color:#be185d !important;font-weight:700;}'; (document.head || document.documentElement).appendChild(s); })();

/* ---------------- 7. 表格欄位 ↔ 圖面：聚焦欄位＝切換把手對象、自動放大到結構物、改前改後對照 ---------------- */
function v92FieldInfo(el) {
  if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) return null;
  if (el.dataset && el.dataset.rv && /^p\./.test(el.dataset.rv) && el.dataset.rvi === undefined && el.closest('#rvBox')) return { kind: 'rv', k: el.dataset.rv.slice(2) };
  const m = /dnSet\('p\.(\w+)'/.exec(el.getAttribute('onchange') || ''); if (m) return { kind: 'dn', k: m[1] };
  if (el.dataset && el.dataset.path && /^(p|w)\./.test(el.dataset.path)) return { kind: 'st', k: el.dataset.path };
  if (el.dataset && el.dataset.rv && el.closest('#rvBox')) return { kind: 'rv', k: null };
  return null;
}
function v92Fit(kind, onlyIfNeeded) {   // 自動放大到結構物（單樁放大）
  if (state.viewMode !== 'CROSS' || state.crossDisplayMode !== 'SINGLE') return false;
  const sec = state.sections[state.selectedStaIdx], C = v92Ctx(sec, kind), M = v92Map(sec); if (!C || !M) return false;
  const F = v92Flat(C.polys()); if (!F.length) return false;
  const pad = 0.6, x0 = Math.min(...F.map(p => p[0])) - pad, x1 = Math.max(...F.map(p => p[0])) + pad, z0 = Math.min(...F.map(p => p[1])) - pad, z1 = Math.max(...F.map(p => p[1])) + pad;
  const T = state.textScale, { w, h } = v92W(), s = typeof v88Safe === 'function' ? v88Safe() : { t: 0, r: 0, b: 0 };
  const L = 8, R = w - (s.r || 0) / T - 8, Tp = (s.t || 0) / T + 8, B = h - (s.b || 0) / T - 8 - (typeof ST_STRIP_H === 'number' ? ST_STRIP_H : 0), SW = R - L, SH = B - Tp;
  const c = state.cams.CROSS, sx0 = c.tx + c.k * M.X(x0), sx1 = c.tx + c.k * M.X(x1), sy0 = c.ty + c.k * M.Y(z1), sy1 = c.ty + c.k * M.Y(z0);
  const inside = sx0 >= L && sx1 <= R && sy0 >= Tp && sy1 <= B, small = (sx1 - sx0) < SW * 0.3 && (sy1 - sy0) < SH * 0.3;
  if (onlyIfNeeded && inside && !small) return false;
  const k = Math.max(1, Math.min(16, 0.75 * SW / ((x1 - x0) * M.ppm), 0.75 * SH / ((z1 - z0) * M.ppm)));
  if (onlyIfNeeded && inside && Math.abs(k - c.k) / c.k < 0.25) return false;
  try { camSave('CROSS', true); } catch (e) { }
  c.k = k; c.tx = (L + R) / 2 - k * M.X((x0 + x1) / 2); c.ty = (Tp + B) / 2 - k * M.Y((z0 + z1) / 2); if (typeof V88 !== 'undefined') V88.xAuto = null;
  requestRedraw(); return true;
}
document.addEventListener('focusin', e => {
  const f = v92FieldInfo(e.target); if (!f) return; V92.kind = f.kind; V92.focusK = f.k;
  const sec = state.sections[state.selectedStaIdx], C = v92Ctx(sec, f.kind); if (!C) { requestRedraw(); return; }
  const q = f.k && C.params.find(p => p.k === f.k); V92.pre = q ? { kind: f.kind, k: f.k, val: q.val, polys: C.polys(), sk: sec.sta.toFixed(2) } : null;
  v92Fit(f.kind, true); requestRedraw();
}, true);
document.addEventListener('focusout', e => { const f = v92FieldInfo(e.target); if (f && V92.focusK === f.k) { V92.focusK = null; requestRedraw(); } }, true);
document.addEventListener('change', e => {
  const f = v92FieldInfo(e.target); if (!f || !f.k) return; const P = V92.pre;
  setTimeout(() => {
    const sec = state.sections[state.selectedStaIdx], C = v92Ctx(sec, f.kind), q = C && C.params.find(p => p.k === f.k);
    if (q && P && P.kind === f.kind && P.k === f.k && Math.abs(q.val - P.val) > 1e-9 && sec && P.sk === sec.sta.toFixed(2)) {
      V92.ghost = { kind: f.kind, sk: P.sk, polys: P.polys, lab: `${q.nm}：${v92Fmt(P.val, q.u, q.step)} → ${v92Fmt(q.val, q.u, q.step)}`, t: Date.now() };
      clearTimeout(V92._gt); V92._gt = setTimeout(requestRedraw, 12100);
      V92.pre = { kind: f.kind, k: f.k, val: q.val, polys: C.polys(), sk: P.sk };
    }
    v92Fit(f.kind, true); requestRedraw();
  }, 60);
}, true);
{ const _a = rvSel; rvSel = function () { V92.kind = 'rv'; return _a.apply(this, arguments); }; }
{ const _a = stSelect; stSelect = function () { V92.kind = 'st'; return _a.apply(this, arguments); }; }

/* 拖曳中隱藏欄位亮線與其標籤（避免與拖曳標籤重疊） */
{ const _t = tcHLTag; tcHLTag = function () { return V92.drag ? null : _t.apply(this, arguments); }; }
{ const _t = stHLtag; stHLtag = function () { return V92.drag ? null : _t.apply(this, arguments); }; }

/* ◆ 高程控點（防砂壩整座／溢洪口底／h1／壩翼）拖曳改為 1 cm 吸附（原 5 cm）；箱籠層數、附屬結構物照舊 */
{ const _a = stApplyDrag, s1 = z => Math.round(z / 0.01) * 0.01;
  stApplyDrag = function (hd, z) {
    const st = hd.st, hk = typeof stzHeightKind === 'function' ? stzHeightKind(st) : 'h2';
    if (st.par && (hd.kind === 'zB' || hd.kind === 'zS')) return;
    if ((typeof sltOn === 'function' && sltOn(st) && st.sty === 'g604') || (hd.kind === 'zS' && hd.shift && hk !== 'h2')) return _a(hd, z);
    if (hd.kind === 'zB' || hd.kind === 'zS') {
      if (!hd._s) { const pl = stPlace(st), zb = hd.zB0 !== undefined ? hd.zB0 : pl.zB; hd._s = { zB0: zb, zS0: zb + (pl.zS - pl.zB), h20: st.p.h2 }; }
      if (hd.kind === 'zS' && hd.shift) { st.p.h2 = +Math.max(0.3, hd._s.h20 + s1(z - hd._s.zS0)).toFixed(3); if (st.link) st._zT = hd._s.zB0; else st.zB = hd._s.zB0; return; }
      const d = +s1(z - (hd.kind === 'zS' ? hd._s.zS0 : hd._s.zB0)).toFixed(3), zb = +(hd._s.zB0 + d).toFixed(3); hd._d = d; if (st.link) st._zT = zb; else st.zB = zb; return;
    }
    const pl = stPlace(st); z = +s1(z).toFixed(3);
    if (hd.kind === 'h1') { st.p.h1 = +Math.max(0.1, z - pl.zS).toFixed(3); return; }
    if (hd.kind === 'wL' || hd.kind === 'wR') { const sd = hd.kind === 'wL' ? 'L' : 'R', e = stEff(st, sd), tg = (st.eq && sd === 'R') ? 'L' : sd; st.w[tg].r1 = +Math.max(0, (z - pl.zS - st.p.h1) * Math.max(e.rs, 1e-6)).toFixed(2); st.w[tg].auto = false; return; }
    return _a(hd, z);
  }; }
{ const _u = undoLastAction; undoLastAction = function () { V92.ghost = null; V92.drag = null; v92EditClose(); return _u.apply(this, arguments); }; }
document.addEventListener('focusin', e => { const f = v92FieldInfo(e.target); if (!f || V92._tip) return; setTimeout(() => { if (V92.H.length && !V92._tip) { V92._tip = 1; updateStatus('✥ 橫斷面單樁放大圖上的小方框＝尺寸把手：拖曳直接改尺寸（1 cm 吸附），點一下可輸入數字；Esc 取消，Ctrl＋Z 復原。'); } }, 300); }, true);
