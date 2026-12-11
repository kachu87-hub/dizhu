/* ============================================================================
   v10.7
   15. 原圖型式左右：查核結果 26 種原圖型式的「左／右」參數全部＝左岸／右岸（面向下游），
       平面、橫斷面放置正確；但 r0607 石樑、a0608 預鑄拱型、s0603 踏步式、g604 箱籠 在左右不等寬時
       以「全寬中點」為中心線（應以左右分界為中心線），本版修正並把左右寬交給外包斷面。
       標準圖加「依下游視出圖（左岸在圖右）」選項，與防砂壩標準圖一致。
   ============================================================================ */
const V107LR = {
  r0607: P => [P.WhL ?? P.W_bed / 2, P.WhR ?? P.W_bed / 2],
  a0608: P => { const l = (P.W0L ?? P.W0) + P.L2 + (P.W0C ?? P.W0) / 2; return [l, P.L_total - l]; },
  s0603: P => { const c = (P.W1 - P.eL - P.eR) / 2; return [P.eL + c, P.eR + c]; },
  g604: P => { const m = Math.max(P.maxFrontW, P.frontCounts[0] * P.B1) / 2; return [m + (P.extL ?? 259), m + (P.extR ?? 259)]; }
};
Object.keys(V107LR).forEach(k => {
  const T = SLT[k]; if (!T) return; const _env = T.env;
  T.env = function (P, sp) { const e = _env.call(this, P, sp), [l, r] = V107LR[k](P).map(v => v / 100); if (Math.abs(l - r) > 1e-6) { e.whL = l; e.whR = r; } return e; };
  const _v = SLT_VIEW[k]; if (!_v) return;
  SLT_VIEW[k] = function (P, L, e) {
    let V;
    if (k === 'g604') {   // 立面裁切窗依左右延伸分別取（原本取平均，不等寬時會裁掉一側）
      const H = P.H, O = this.O, cx = L.frontCenterX, m = Math.max(P.maxFrontW, P.frontCounts[0] * P.B1) / 2;
      V = _v.call(this, P, L, e); V.elev = sltTf(sltPick(O, [cx - m - (P.extL ?? 259) - 5, -P.t - 5, cx + m + (P.extR ?? 259) + 5, H + 5]), ([x, y]) => [(x - cx) / 100, (y - H) / 100]);
      return V;   // g604 以箱籠中心為中心線（原本就是），只修裁切
    }
    V = _v.call(this, P, L, e); const [l, r] = V107LR[k](P).map(v => v / 100), dx = l - (l + r) / 2;
    if (Math.abs(dx) < 1e-9) return V;
    const sh = (A, i) => (A || []).map(q => Object.assign({}, q, { p: q.p.map(pt => { const o = pt.slice(); o[i] -= dx; return o; }) }));
    // 原本以全寬中點為 0（左緣 −w/2）；改以左右分界為 0（左緣 −l）→ x' = x − (l − w/2)
    return Object.assign(V, { elev: V.elev ? sh(V.elev, 0) : V.elev, plan: V.plan ? sh(V.plan, 1) : V.plan });
  };
});
/* 標準圖依下游視（左岸在圖右）：整張左右鏡射，文字不鏡射只換對齊 */
function v107Mirror(r, st) {
  const P = r.P, sw = { l: 'r', r: 'l', left: 'right', right: 'left' };
  P.forEach(o => { if (o.p) o.p = o.p.map(([x, y]) => [-x, y]); if (o.t === 't') { o.x = -o.x; if (sw[o.al]) o.al = sw[o.al]; if (o.rot) o.rot = -o.rot; } });
  const bb = { x0: -r.bb.x1, x1: -r.bb.x0, y0: r.bb.y0, y1: r.bb.y1 };
  const ti = P.find(o => o.t === 't' && o.ly === 'STD_TITLE'); if (ti) { ti.x = bb.x0; ti.al = 'l'; }
  const TH = ti ? ti.h / 1.4 : 0.3; P.push({ t: 't', x: bb.x0, y: bb.y1 + TH * 0.6, h: TH * 0.9, s: '本圖依下游視（自下游往上游看）左右鏡射：左岸在圖右、右岸在圖左（與防砂壩標準圖一致）；參數左／右＝左岸／右岸', c: '#fde047', a: 2, ly: 'STD_TITLE', al: 'l', va: 'b', rot: 0 });
  bb.y1 += TH * 2; r.bb = bb; return r;
}
(function () {
  const _s = sltStdPrims; sltStdPrims = function (st) { const r = _s(st); return st.sp && st.sp.__mir ? v107Mirror(r, st) : r; };
  const _h = sltParamHTML; sltParamHTML = function (st) {
    const on = !!(st.sp && st.sp.__mir), lr = (TCO_S[st.sty].PR || []).some(q => /左|右/.test(q.nm));
    return _h(st) + `<div style="margin-top:5px;font-size:10.5px;line-height:1.55;">${lr ? '<div style="color:var(--text-muted);">參數的左／右＝左岸／右岸（面向下游）；平面圖與橫斷面依此放置。</div>' : ''}<label style="display:flex;gap:4px;align-items:center;cursor:pointer;" title="原圖立面多為左岸在左；勾選後標準圖（含 DXF）整張左右鏡射成下游視，與防砂壩標準圖相同"><input type="checkbox" id="v107Mir"${on ? ' checked' : ''} onchange="v107SetMir(this.checked)">標準圖依下游視出圖（左岸在圖右）</label></div>`;
  };
})();
function v107SetMir(on) { const st = state.structs[state.structSel]; if (!st || !sltOn(st)) return; pushUndoSnapshot(); st.sp = st.sp || {}; if (on) st.sp.__mir = 1; else delete st.sp.__mir; try { stRenderUI(); } catch (e) { } updateStatus(on ? '標準圖改依下游視出圖（左岸在圖右）' : '標準圖依原圖方向（左岸在圖左）'); }

/* ============================================================================
   1. 把手第 3 期：護岸卡片斷面示意小圖、崩塌地坡面剖面（含護坡）直接拖曳改尺寸
   共通：拖曳中即時重畫＋「舊值 → 新值」，放開才寫入（一筆復原），Esc 取消；1 cm 吸附
   ============================================================================ */
var V107H = { d: null };
function v107Snap(v, u) { const s = typeof v92Step === 'function' ? v92Step(u) : 0.01; return Math.round(v / s) * s; }
function v107Dot(g, x, y, on) { g.save(); g.fillStyle = on ? '#fde047' : '#ff4fd8'; g.strokeStyle = '#0b1018'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, on ? 6 : 4.5, 0, 7); g.fill(); g.stroke(); g.restore(); }
function v107Tag(g, x, y, s) { g.save(); g.font = 'bold 11px "Noto Sans TC",sans-serif'; const w = g.measureText(s).width; g.fillStyle = 'rgba(11,16,24,.9)'; g.fillRect(x + 8, y - 20, w + 10, 17); g.fillStyle = '#fde047'; g.textAlign = 'left'; g.fillText(s, x + 13, y - 8); g.restore(); }
function v107Pos(cv, e) { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
function v107Wire(cv, api) {   // api: hit(px,py) → h；move(h, px, py) → {v, tag}；commit(h, v)；redraw(h|null, v)
  cv._v107 = api; if (cv._v107w) return; cv._v107w = 1;
  cv.addEventListener('mousedown', e => { const A = cv._v107; if (!A) return; const [x, y] = v107Pos(cv, e), h = A.hit(x, y); if (!h) return; e.preventDefault(); e.stopPropagation(); V107H.d = { cv, h, x, y, v: h.v0 }; cv.style.cursor = 'grabbing'; });
  cv.addEventListener('mousemove', e => { const A = cv._v107; if (!A || V107H.d) return; const [x, y] = v107Pos(cv, e); cv.style.cursor = A.hit(x, y) ? 'grab' : ''; });
  if (!V107H.w) { V107H.w = 1;
    window.addEventListener('mousemove', e => { const D = V107H.d; if (!D) return; const [x, y] = v107Pos(D.cv, e), r = D.cv._v107.move(D.h, x - D.x, y - D.y); D.v = r.v; D.cv._v107.redraw(D.h, D.v, r.tag); });
    window.addEventListener('mouseup', () => { const D = V107H.d; if (!D) return; V107H.d = null; D.cv.style.cursor = ''; if (Math.abs(D.v - D.h.v0) > 1e-9) D.cv._v107.commit(D.h, D.v); else D.cv._v107.redraw(null); });
    window.addEventListener('keydown', e => { const D = V107H.d; if (!D || e.key !== 'Escape') return; V107H.d = null; D.cv.style.cursor = ''; D.cv._v107.redraw(null); updateStatus('已取消拖曳'); }, true); }
}

/* ---- 1a. 護岸卡片斷面示意小圖（v871-rvcv）：T.dims 尺寸線端點＝把手 ---- */
function v107RvMap(cv, type, p) {   // 同 rvWizDraw（v92 高解析包裝：CSS 寬 W、高 W×190/320）
  const r = cv.getBoundingClientRect(), W = Math.round(r.width) || 320, Hc = Math.round(W * 190 / 320), T = tcType(type), R = Object.assign({}, p, { e: 0.5, rv: { type }, T }), G = T.geo(R, 0);
  const hb = p.sgH === null || p.sgH === undefined ? 0.7 * p.H : p.sgH, gz = a => (a <= R.e ? 0 : a <= G.a0b ? hb * (a - R.e) / Math.max(1e-6, G.a0b - R.e) : hb + (p.sgS || 0) * (a - G.a0b));
  const tr = rvTrench(R, 0, gz, G.a0b + 30, G), xs = [0, G.a0b + 1.5, tr.aB + 0.3], zs = [G.zTop + 0.5, G.zf - 0.4];
  G.polys.forEach(pg => pg.pts.forEach(q => { xs.push(q[0]); zs.push(q[1]); }));
  const x0 = Math.min(...xs) - 0.3, x1 = Math.max(...xs) + 0.3, z0 = Math.min(...zs), z1 = Math.max(...zs), pad = 26, k = Math.min((W - 2 * pad) / (x1 - x0), (Hc - 2 * pad) / (z1 - z0));
  return { T, R, G, k, X: a => pad + (a - x0) * k, Y: z => Hc - pad - (z - z0) * k };
}
function v107RvDims(T, p, type) { const R = Object.assign({}, p, { e: 0.5, rv: { type }, T }), G = T.geo(R, 0); return T.dims ? T.dims(G, R, 0) : {}; }
function v107RvHandles(cv, rv) {
  const M = v107RvMap(cv, rv.type, rv.p), D = M.T.dims ? M.T.dims(M.G, M.R, 0) : {}, H = [], len = s => Math.hypot(s[1][0] - s[0][0], s[1][1] - s[0][1]);
  Object.entries(D).forEach(([k, sg]) => {
    if (!sg) return; const q = (M.T.params || []).find(x => x.k === k); if (!q || ['sel', 'chk'].includes(q.u)) return; const v0 = +rv.p[k]; if (!Number.isFinite(v0)) return;
    const eps = Math.max(Math.abs(v0) * 0.02, q.u === 'cm' ? 1 : 0.01), p1 = Object.assign({}, rv.p, { [k]: v0 + eps }); let L1; try { const s1 = v107RvDims(M.T, p1, rv.type)[k]; L1 = s1 ? len(s1) : NaN; } catch (e) { return; }
    const jac = (L1 - len(sg)) / eps; if (!(Math.abs(jac) > 1e-6)) return;
    const a = [M.X(sg[0][0]), M.Y(sg[0][1])], b = [M.X(sg[1][0]), M.Y(sg[1][1])], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    H.push({ k, q, v0, jac, x: b[0], y: b[1], ux: (b[0] - a[0]) / dl, uy: (b[1] - a[1]) / dl, kpx: M.k, nm: q.l || q.nm || k });
  });
  return H;
}
function v107RvThumb(cv) {
  const rv = state.revs && state.revs[state.rvSel]; if (!cv || !rv || !tcType(rv.type) || !tcType(rv.type).dims) return;
  if (!cv._v107ro && typeof ResizeObserver === 'function') { cv._v107ro = new ResizeObserver(() => { const r = state.revs && state.revs[state.rvSel]; if (r && cv.isConnected && cv.getBoundingClientRect().width && !V107H.d) rvWizDraw(cv, r.type, r.p, null, false); }); cv._v107ro.observe(cv); }
  cv.title = '型式斷面示意（單岸、示意地形）；拖曳粉紅點可直接改尺寸（Esc 取消）';
  const HH = () => { if (!cv.getBoundingClientRect().width) return []; try { return v107RvHandles(cv, rv); } catch (e) { return []; } }, g = cv.getContext('2d'), paint = () => HH().forEach(h => v107Dot(g, h.x, h.y, false));
  paint();
  v107Wire(cv, {
    hit: (x, y) => HH().find(h => Math.hypot(h.x - x, h.y - y) <= 8) || null,
    move: (h, dx, dy) => { const dL = (dx * h.ux + dy * h.uy) / h.kpx, v = Math.max(0, v107Snap(h.v0 + dL / h.jac, h.q.u)), st = v92Step(h.q.u); return { v, tag: `${h.k}：${v92Fmt(h.v0, h.q.u, st)} → ${v92Fmt(v, h.q.u, st)}` }; },
    redraw: (h, v, tag) => { V107H.busy = 1; try { if (!h) { rvWizDraw(cv, rv.type, rv.p, null, false); return; } rvWizDraw(cv, rv.type, Object.assign({}, rv.p, { [h.k]: v }), h.k, false); v107Tag(g, 8, 24, tag); } finally { V107H.busy = 0; } if (!h) paint(); },
    commit: (h, v) => { rvSet({ dataset: { rv: 'p.' + h.k }, value: String(+v.toFixed(4)) }); updateStatus(`✏ ${rvName(rv)} ${h.k} ${h.v0} → ${+v.toFixed(4)}（Ctrl+Z 復原）`); }
  });
}
{ const _wd = rvWizDraw; rvWizDraw = function (cv, type, p, focus, thumb) { const r = _wd.apply(this, arguments);
    try { if (!V107H.busy && cv && cv.classList && cv.classList.contains('v871-rvcv')) { const rv = state.revs && state.revs[state.rvSel]; if (rv && rv.type === type && rv.p === p) v107RvThumb(cv); } } catch (e) { console.warn('v107 rv thumb', e); }
    return r; }; }

/* ---- 1b. 崩塌地坡面剖面：擋土牆頂（牆高 H）、護坡（自由梁／固定框／預鑄格框）沿坡示意＋間距把手 ---- */
const V107SLP = [['frb', '自由梁', p => [p.B2_cm, p.B3_cm, p.H_beam_cm], 'B2_cm'], ['fix', '固定框', p => [p.S_clear_cm, p.W_beam_cm, p.H_beam_cm], 'S_clear_cm'], ['pcf', '預鑄格框', p => [p.L_bar_cm, p.W_bar_cm, p.H_bar_cm], 'L_bar_cm']];
function v107DzMap(cv, c, sec, big) {   // 同 dzProfDraw
  const Wd = cv.width, Ht = cv.height, D = dzProfData(c, sec), zs = D.G.map(q => q.z).filter(Number.isFinite).concat(D.W.map(w => w.z + w.H).filter(Number.isFinite)); if (!zs.length) return null;
  let z0 = Math.min(...zs), z1 = Math.max(...zs); const pad = (z1 - z0) * 0.12 + 0.5; z0 -= pad; z1 += pad;
  const ml = big ? 56 : 40, mr = 12, mt = 14, mb = big ? 34 : 26, sx = (Wd - ml - mr) / (D.L || 1), sy = (Ht - mt - mb) / (z1 - z0), kx = sy < sx ? sy : sx, ky = sy < sx ? sy : Math.min(sy, sx * 6);
  const r = cv.getBoundingClientRect(), cs = r.width ? Wd / r.width : 1;   // CSS px → canvas px
  return { D, kx, ky, cs, X: v => ml + v * kx, Y: z => Ht - mb - (z - z0) * ky, S: px => (px - ml) / kx };
}
function v107DzArc(D) { const A = [0]; for (let i = 1; i < D.G.length; i++) { const a = D.G[i - 1], b = D.G[i]; A.push(A[i - 1] + (Number.isFinite(a.z) && Number.isFinite(b.z) ? Math.hypot(b.s - a.s, b.z - a.z) : b.s - a.s)); } return s => { const n = D.G.length - 1, i = Math.max(0, Math.min(n - 1, Math.floor(s / (D.L || 1) * n))), t = (s - D.G[i].s) / ((D.G[i + 1].s - D.G[i].s) || 1); return A[i] + (A[i + 1] - A[i]) * t; }; }
function v107DzItems(c, sec, M) {
  const D = M.D, S = sec.pts || [], H = [], prot = [];
  (c.walls || []).forEach((w, k) => { if ((c.bl || []).length < 2) return; const P = dzBlSub(c.bl, Math.min(w.s0, w.s1), Math.max(w.s0, w.s1), (w.side === 'R' ? -1 : 1) * Math.abs(w.off || 0)); dzPolyX(S, P).forEach(s0 => { const z = D.zAt(s0), Hh = +(w.H ?? 3); if (Number.isFinite(z)) H.push({ t: 'w', k, w, s: s0, z, v0: Hh, x: M.X(s0), y: M.Y(z + Hh), nm: w.name || '擋土牆' }); }); });
  (c.swalls || []).forEach((w, k) => dzPolyX(S, w.pts || []).forEach(s0 => { const z = D.zAt(s0), Hh = +w.H || 0; if (Number.isFinite(z)) H.push({ t: 's', k, w, s: s0, z, v0: Hh, x: M.X(s0), y: M.Y(z + Hh), nm: w.name }); }));
  const arc = v107DzArc(D);
  V107SLP.forEach(([key, nm, dimf, pk]) => {
    const F = c[key]; if (!F || !F.on) return; let P = null; try { P = key === 'frb' ? frbPoly(c) : slp6Poly(c, key); } catch (e) { } if (!P || P.length < 3) return;
    const X = dzPolyX(S, P.concat([P[0]])).sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) {
      const [cl, bw, bh] = dimf(F.p).map(v => v / 100), pitch = cl + bw, a = X[i], b = X[i + 1]; prot.push({ key, nm, a, b, pitch, bw, bh, arc, F, pk });
      if (b - a > pitch * 1.2 && !H.some(h => h.t === 'p' && h.key === key)) { const s2 = v107DzSAtArc(arc, a, arc(a) + pitch, b), z2 = D.zAt(s2); if (Number.isFinite(z2)) H.push({ t: 'p', key, nm, F, pk, a, arc, bw, v0: +F.p[pk], s: s2, z: z2, x: M.X(s2), y: M.Y(z2) }); }
    }
  });
  return { H, prot, arc };
}
function v107DzSAtArc(arc, a, L, b) { let lo = a, hi = b; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (arc(m) < L) lo = m; else hi = m; } return (lo + hi) / 2; }
function v107DzPaint(cv, M, I, hk) {
  const g = cv.getContext('2d'), D = M.D;
  I.prot.forEach(P => {   // 沿坡面畫梁（示意，沿剖面線）；梁高依縱向放大倍率放大以便看見
    g.save(); g.strokeStyle = 'rgba(34,197,94,.9)'; g.lineWidth = 3; g.beginPath(); let on = false; D.G.forEach(q => { if (q.s < P.a || q.s > P.b || !Number.isFinite(q.z)) { on = false; return; } on ? g.lineTo(M.X(q.s), M.Y(q.z)) : g.moveTo(M.X(q.s), M.Y(q.z)); on = true; }); g.stroke();
    const A0 = P.arc(P.a), A1 = P.arc(P.b), hp = Math.max(3, P.bh * M.ky); g.fillStyle = 'rgba(134,239,172,.9)';
    for (let L = A0, n = 0; L <= A1 + 1e-6 && n < 400; L += P.pitch, n++) { const s = v107DzSAtArc(P.arc, P.a, L, P.b), z = D.zAt(s); if (!Number.isFinite(z)) continue; const w = Math.max(2, P.bw * M.kx); g.fillRect(M.X(s) - w / 2, M.Y(z) - hp, w, hp); }
    g.fillStyle = '#86efac'; g.font = '10px sans-serif'; const zm = D.zAt((P.a + P.b) / 2); if (Number.isFinite(zm)) g.fillText(`${P.nm} @${dzF(P.pitch, 2)} m（沿剖面示意）`, M.X((P.a + P.b) / 2) + 4, M.Y(zm) + 14); g.restore();
  });
  I.H.forEach(h => v107Dot(g, h.x, h.y, h === hk));
}
{ const _pd = dzProfDraw; dzProfDraw = function (cv, c, sec, big) {
    _pd.apply(this, arguments); if (V107H.d && V107H.d.cv === cv && V107H.d.inDraw) return;
    try { const M = v107DzMap(cv, c, sec, big); if (!M) return; const I = v107DzItems(c, sec, M); v107DzPaint(cv, M, I, null);
      if (I.H.length) cv.title = '拖曳粉紅點：擋土牆頂＝改牆高、護坡第 2 支梁＝改梁淨距（Esc 取消）';
      v107Wire(cv, {
        hit: (x, y) => { const px = x * M.cs, py = y * M.cs; return I.H.find(h => Math.hypot(h.x - px, h.y - py) <= 8 * M.cs) || null; },
        move: (h, dx, dy) => {
          if (h.t === 'p') { const s = Math.max(h.a, M.S(h.x + dx * M.cs)), L = h.arc(s) - h.arc(h.a), v = Math.max(5, v107Snap((L - h.bw) * 100, 'cm')); return { v, tag: `${h.nm} 淨距 ${h.v0} → ${v} cm` }; }
          const v = Math.max(0, Math.round((h.v0 - dy * M.cs / M.ky) * 100) / 100); return { v, tag: `${h.nm} 牆高 ${dzF(h.v0, 2)} → ${dzF(v, 2)} m` };
        },
        redraw: (h, v, tag) => {
          const set = x => { if (h.t === 'p') h.F.p[h.pk] = x; else h.w.H = x; };
          if (h) set(v); try { _pd(cv, c, sec, big); const M2 = v107DzMap(cv, c, sec, big), I2 = M2 && v107DzItems(c, sec, M2); if (I2) v107DzPaint(cv, M2, I2, null); if (h && tag) v107Tag(cv.getContext('2d'), 10, 40, tag); } finally { if (h) set(h.v0); }
          if (!h) dzProfDraw(cv, c, sec, big);
        },
        commit: (h, v) => {
          if (h.t === 'w') dzWallSet(h.k, 'H', v); else if (h.t === 's') dzSwSet(h.k, 'H', v); else if (h.key === 'frb') frbSet('p.' + h.pk, v); else slp6Set(h.key, 'p.' + h.pk, v);
          const big2 = document.getElementById('dzProfBigCv'); if (big2 && big2 === cv) dzProfBig();
          updateStatus(`✏ ${h.nm} ${h.t === 'p' ? '淨距' : '牆高'} ${h.v0} → ${v}（Ctrl+Z 復原）`);
        }
      });
    } catch (e) { console.warn('v107 dz handles', e); }
  }; }

/* ============================================================================
   3. 安定檢核第 3 期：配筋設計（懸臂式 rwc、半重力式 rwsg），容許應力法，每公尺牆長
   - 懸臂式：豎壁底（底版頂面）、踵板（豎壁背面處）、趾板（豎壁前面處）三個斷面；
     豎壁土壓 Rankine／M-O（同穩定檢核），踵板＝上方土重＋版重−地盤反力，趾板＝地盤反力−版重（地盤反力取穩定檢核結果）
   - 半重力式：河床面以上逐 0.1 m 水平切斷面，σ＝N/A ± 6M/w²；背側拉應力超過容許才需計算拉力筋，否則配構造筋
   - 選筋：#4～#8 × @12.5～30 cm，取最小號數中最大間距；As ≥ max(需要, 0.0015 b h)；配力筋 0.002 b h（兩面各半）
   - 鋼筋數量改依配筋表（可在穩定檢核卡切回 kg/m³ 估算）
   ============================================================================ */
DC_DEF.fcR = 280; DC_DEF.fsR = 1400; DC_DEF.covR = 7.5;
DC_F.push(['fcR', '鋼筋混凝土 fc′（配筋設計）', 'kgf/cm²', '懸臂式、半重力式擋土牆；容許壓應力 0.45fc′、剪應力 0.29√fc′、無筋拉應力 0.35√fc′（半重力式）', 'mat'],
  ['fsR', '鋼筋容許拉應力 fs', 'kgf/cm²', '工作應力法（ACI 318 附錄 A，舊版混凝土結構設計規範附篇 G 同）：SD280＝20 ksi≈1400、SD420＝24 ksi≈1700；地震時×1.5', 'mat'], ['covR', '保護層（至主筋中心另加半徑）', 'cm', '接土面 7.5', 'mat']);
const V107BAR = [['#4', 1.267, 0.994, 1.27], ['#5', 1.986, 1.56, 1.59], ['#6', 2.865, 2.25, 1.91], ['#7', 3.871, 3.04, 2.22], ['#8', 5.067, 3.98, 2.54]];
const V107SP = [30, 25, 20, 15, 12.5];
function v107Pick(As) { for (const b of V107BAR) for (const s of V107SP) if (b[1] * 100 / s >= As - 1e-9) return { bar: b[0], a: b[1], w: b[2], db: b[3], s, As: b[1] * 100 / s }; const b = V107BAR[V107BAR.length - 1]; return { bar: b[0], a: b[1], w: b[2], db: b[3], s: 10, As: b[1] * 10, over: true }; }
function v107Sec(M, V, h, f, P) {   // M t·m/m、V t/m、h 斷面厚 cm；f 容許應力放大倍率（地震 1.5）
  const fc = P.fc, fs = P.fs * f, fca = 0.45 * fc * f, va = 0.29 * Math.sqrt(fc) * f, n = Math.max(6, Math.round(2.04e6 / (15000 * Math.sqrt(fc)))), b = 100;
  const d0 = h - P.cov - 1.0, Mk = Math.abs(M) * 1e5, k0 = n / (n + fs / fca), j0 = 1 - k0 / 3;
  const Areq = Mk / (fs * j0 * Math.max(1, d0)), Amin = 0.0015 * b * h, pick = v107Pick(Math.max(Areq, Amin)), d = h - P.cov - pick.db / 2;
  const r = pick.As / (b * d), k = Math.sqrt(2 * r * n + (r * n) ** 2) - r * n, j = 1 - k / 3, sf = Mk / (pick.As * j * d), sc = 2 * Mk / (k * j * b * d * d), v = Math.abs(V) * 1000 / (b * j * d);
  return { M, V, h, d, Areq, Amin, pick, sf, sc, v, fs, fca, va, n, ok: sf <= fs + 1e-6 && sc <= fca + 1e-6 && v <= va + 1e-6 && !pick.over };
}
function v107RcP(rv) { const o = (state.wc || {})[rv.id] || {}; return { fc: +dcV('fcR'), fs: +dcV('fsR'), cov: +dcV('covR'), rbm: o.rbm || 'design' }; }
function v107StemPress(P, H, zTop, z, zc, ztopBack, K, q, kh, Wfn) {   // 豎壁背面（鉛直面）z 以上的水平力與對 z 的力矩（t、t·m）；含殘留水位、牆前水位
  const zwB = P.hwr > 0 ? zc + P.hwr * H : null, n = 200, dz = (ztopBack - z) / n; let F = 0, Mz = 0, sv = q;
  for (let i = 0; i < n; i++) { const zt = ztopBack - i * dz, zm = zt - dz / 2, g = zwB !== null && zm < zwB ? P.gsat - P.gw : P.gt; const s0 = sv; sv += g * dz; const f = K * (s0 + sv) / 2 * dz; F += f; Mz += f * (zm - z);
    if (zwB !== null && zm < zwB) { const w = P.gw * (zwB - zm) * dz; F += w; Mz += w * (zm - z); }
    if (P.hwr > 0 && zm < zc) { const w = P.gw * (zc - zm) * dz; F -= w; Mz -= w * (zm - z); } }
  if (Wfn) { const [W, y] = Wfn(z); F += kh * W; Mz += kh * W * y; }
  return { F, M: Mz };
}
function v107BaseQ(c, B) {   // 地盤反力分布（自趾端 a=0 起，t/m²）
  const x = c.x, e = B / 2 - x, V = c.V; if (Math.abs(e) <= B / 6) { const q1 = V / B * (1 + 6 * e / B), q2 = V / B * (1 - 6 * e / B); return a => q1 + (q2 - q1) * a / B; }
  if (e > 0) { const L = 3 * x, q1 = 2 * V / L; return a => a <= L ? q1 * (1 - a / L) : 0; } const L = 3 * (B - x), q2 = 2 * V / L; return a => a >= B - L ? q2 * (1 - (B - a) / L) : 0;
}
const V107RC = new Map();
function v107Rc(rv, pOver) {
  const p = pOver || rv.p, T = TC_TYPES[rv.type]; if (!T || (rv.type !== 'rwc' && rv.type !== 'rwsg')) return null;
  const P = wcP(rv), Q = v107RcP(rv), key = JSON.stringify([rv.type, p.H, p.b, p.t, p.n, p.Bt, p.Bh, p.tb, p.D, P, Q, state.dc]); let R = V107RC.get(key); if (R) return R;
  const Wc = wcCalc(pOver ? Object.assign({}, rv, { p }) : rv), zc = 0, H = p.H, Kh = P.kh, Kv = 2 * Kh / 3, out = { type: rv.type, secs: [], Q };
  const CS = [['n', '常時', Wc.Ka, P.q, 0, 1], ['e', '地震', Wc.Kae * (1 - Kv), 0, Kh, 1.5]];
  if (rv.type === 'rwc') {
    const G = Wc.G, tb = G.zb - G.zf, ts = (G.asb - G.asf), hs = G.zTop - G.zb, B = Wc.B, aT = G.aT, gc = P.gc, Lh = G.aH - G.asb;
    CS.forEach(([k, nm, K, q, kh, f], ci) => {
      const Wst = z => { const hh = G.zTop - z, w = (Math.max(0.1, p.b) + (ts - Math.max(0.1, p.b)) * hh / hs + Math.max(0.1, p.b)) / 2 * hh; return [gc * w, hh / 2]; };
      const st = v107StemPress(P, H, G.zTop, G.zb, zc, G.zTop, K, q, kh, kh ? Wst : null);
      const c = Wc.cs[ci], qa = c.x > 0 && c.x < B ? v107BaseQ(c, B) : () => 0;
      // 踵板：自豎壁背面 asb 到 aH（長 Bh），下壓＝土重（γ×(zTop−zb)）＋q＋版重，上托＝地盤反力
      const n = 100; let Mh = 0, Vh = 0;
      for (let i = 0; i < n; i++) { const dx = Lh / n, xm = (i + 0.5) * dx, a = G.asb + xm - aT, wdn = (P.gt * (G.zTop - G.zb) + q + gc * tb) * dx - qa(a) * dx; Mh += wdn * xm; Vh += wdn; }
      // 趾板：自豎壁前面 asf 往前 Bt，上托＝地盤反力，下壓＝版重（前方覆土不計，偏安全）
      const Lt = G.asf - aT; let Mt = 0, Vt = 0;
      for (let i = 0; i < n; i++) { const dx = Lt / n, xm = (i + 0.5) * dx, a = G.asf - xm - aT, wup = qa(a) * dx - gc * tb * dx; Mt += wup * xm; Vt += wup; }
      out.secs.push({ k, nm, at: 'stem', lab: '豎壁底（背側受拉）', ...v107Sec(st.M, st.F, ts * 100, f, Q) });
      out.secs.push({ k, nm, at: 'heel', lab: `踵板（${Mh >= 0 ? '上側' : '下側'}受拉）`, ...v107Sec(Mh, Vh, tb * 100, f, Q) });
      out.secs.push({ k, nm, at: 'toe', lab: `趾板（${Mt >= 0 ? '下側' : '上側'}受拉）`, ...v107Sec(Mt, Vt, tb * 100, f, Q) });
    });
    const gov = at => out.secs.filter(s => s.at === at).reduce((a, s) => (s.pick.As > a.pick.As ? s : a));
    const S = gov('stem').pick, Hh = gov('heel').pick, To = gov('toe').pick, dist = v107Pick(0.002 * 100 * Math.max(ts, tb) * 100 / 2), nom = v107Pick(0);
    const cov = Q.cov / 100, ld = db => 40 * db / 100;
    const L = [['豎壁背側主筋（垂直）', S, hs + tb - cov + 12 * S.db / 100], ['豎壁前側筋（垂直）', nom, hs + tb - cov + 12 * nom.db / 100], ['踵板上側主筋', Hh, Lh + ts + ld(Hh.db)], ['趾板下側主筋（通長）', To, B - 2 * cov], ['底版另側筋（通長）', nom, B - 2 * cov]];
    const faces = 2 * hs + 2 * B; L.push(['配力筋（沿牆長，各面）', dist, null, faces]);
    out.bars = L; out.dist = dist;
  } else {   // 半重力式：自牆頂逐 0.1 m 切到基礎底（含根入）；根入段計牆前被動土壓（與穩定檢核同一開關，擋土牆預設計入）
    const G = Wc.G, gc = P.gc, ft = 0.35 * Math.sqrt(Q.fc), poly = G.polys[0].pts, pp = v107PP(rv), Kp = Math.pow(Math.tan(Math.PI / 4 + sbD2R(P.phi) / 2), 2);
    const clip = z => { const o = []; for (let i = 0; i < poly.length; i++) { const A = poly[i], B = poly[(i + 1) % poly.length], ia = A[1] >= z, ib = B[1] >= z; if (ia) o.push(A); if (ia !== ib) { const t = (z - A[1]) / (B[1] - A[1]); o.push([A[0] + t * (B[0] - A[0]), z]); } } return o; };
    const span = z => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < poly.length; i++) { const A = poly[i], B = poly[(i + 1) % poly.length]; if ((A[1] - z) * (B[1] - z) <= 0 && A[1] !== B[1]) { const x = A[0] + (z - A[1]) / (B[1] - A[1]) * (B[0] - A[0]); lo = Math.min(lo, x); hi = Math.max(hi, x); } } return [lo, hi]; };
    out.pp = pp; out.Kp = Kp;
    CS.forEach(([k, nm, K, q, kh, f], ci) => {
      for (let z = G.zTop - 0.1; z >= G.zf + 0.05 - 1e-6; z -= 0.1) {
        const [lo, hi] = span(z), w = hi - lo; if (!(w > 0.01)) continue; const cp = clip(z); if (cp.length < 3) continue; const C = wcPoly(cp), W = gc * C.A, hh = G.zTop - z, ac = (lo + hi) / 2;
        const pr = v107StemPress(P, H, G.zTop, z, zc, G.zTop, K, q, kh, kh ? (() => [W, C.cz - z]) : null);
        const dP = pp && z < zc ? zc - z : 0, Pp = 0.5 * Kp * P.gt * dP * dP;
        const M = pr.M - Pp * dP / 3 - W * (C.cx - ac), sB = W / w - 6 * M / (w * w), sF = W / w + 6 * M / (w * w), r = { k, nm, z, w, W, M, sB: sB / 10, sF: sF / 10, ft: ft * f, f, Pp };
        out.cut = out.cut || {}; const cur = out.cut[k]; if (!cur || r.sB < cur.sB) out.cut[k] = r;
      }
    });
    Object.values(out.cut).forEach(r => { const tens = r.sB < 0 ? -r.sB : 0, comp = Math.max(0, r.sF), xt = tens > 0 ? r.w * 100 * tens / (tens + comp || 1) : 0, Tn = 0.5 * tens * xt * 100, need = tens > r.ft + 1e-9;
      const Areq = need ? Tn / (Q.fs * r.f) : 0, pk = v107Pick(Areq); out.secs.push({ k: r.k, nm: r.nm, at: 'cut', lab: `本體 ${Math.abs(r.z) < 0.005 ? '河床面' : r.z > 0 ? `河床面以上 ${r.z.toFixed(2)} m` : `根入 河床面以下 ${(-r.z).toFixed(2)} m`} 切面（寬 ${r.w.toFixed(2)} m${r.Pp > 0 ? `，已計前方被動土壓 ${r.Pp.toFixed(2)} t` : ''}）`, M: r.M, V: 0, h: r.w * 100, sB: r.sB, sF: r.sF, ft: r.ft, need, Areq, pick: pk, ok: !need || !pk.over, Tn }); });
    const gv = out.secs.reduce((a, s) => (s.pick.As > a.pick.As ? s : a)), nom = v107Pick(0), cov = Q.cov / 100, hT = G.zTop - G.zf;
    out.bars = [['背側垂直筋' + (out.secs.some(s => s.need) ? '（拉力筋）' : '（構造筋）'), gv.pick, hT - 2 * cov + 12 * gv.pick.db / 100], ['配力筋（沿牆長，背側）', nom, null, hT]];
  }
  out.kgm = out.bars.reduce((s, [nm, b, len, face]) => s + (len !== null ? 100 / b.s * len * b.w : face / (b.s / 100) * 1 * b.w), 0);
  out.ok = out.secs.every(s => s.ok);
  if (V107RC.size > 200) V107RC.clear(); V107RC.set(key, out); return out;
}
/* 數量：鋼筋改依配筋表（每公尺 kg × 長度，與混凝土同樣平均斷面法累計）；可切回 kg/m³ */
['rwc', 'rwsg'].forEach(id => { const T = TC_TYPES[id]; if (!T) return; const _q = T.qty;
  T.qty = function (G, R) { const q = _q.call(this, G, R); try { const rv = R && R.rv; if (rv && v107RcP(rv).rbm === 'design') { const D = v107Rc(rv, R); if (D) q.rebar = D.kgm; } } catch (e) { } return q; };
  const it = (T.items || []).find(x => x.k === 'rebar'); if (it) { const fx0 = it.fx; it.it = '鋼筋（依配筋設計；可切回 kg/m³ 估算）'; it.fx = R => { try { const rv = R && R.rv; if (rv && v107RcP(rv).rbm === 'design') { const D = v107Rc(rv); return `配筋表每公尺 ${D.kgm.toFixed(1)} kg × 實長（平均斷面法）`; } } catch (e) { } return fx0(R); }; }
  const _sd = T.stdDims; T.stdDims = function (K) { const R = K.R, rv = R && R.rv; let D = null; try { if (rv && v107RcP(rv).rbm === 'design') D = v107Rc(rv); } catch (e) { }
    if (!D) return _sd.call(this, K); const T0 = K.T; K.T = (x, y, h, s, ...a) => (/kg\/m³ 估算/.test(s) ? null : T0(x, y, h, s, ...a)); try { _sd.call(this, K); } finally { K.T = T0; }
    const { G, X } = K; let y = G.zf - 0.2; const xs = X(G.aH !== undefined ? G.aH + 2.2 : G.a0b + 2.2);
    K.T(xs, y, 0.22, `配筋（容許應力法，fc′=${D.Q.fc}、fs=${D.Q.fs} kgf/cm²）：`, '#fbbf24', 4, 'STD_DIM', { al: 'l', va: 'm' });
    D.bars.forEach(([nm, b]) => { y -= 0.32; K.T(xs, y, 0.2, `${nm} ${b.bar}@${b.s}cm`, '#fbbf24', 4, 'STD_DIM', { al: 'l', va: 'm' }); });
    y -= 0.32; K.T(xs, y, 0.2, `鋼筋量 ${D.kgm.toFixed(1)} kg/m（依配筋表）`, '#fbbf24', 4, 'STD_DIM', { al: 'l', va: 'm' }); };
});
function v107RcHTML(rv) {
  let D; try { D = v107Rc(rv); } catch (e) { console.error('v107Rc', e); return ''; } if (!D) return '';
  const f = (v, n) => (Number.isFinite(v) ? (+v).toFixed(n ?? 2) : '—'), ok = b => `<b style="color:${b ? '#16a34a' : '#dc2626'};">${b ? '✓' : '✗'}</b>`, Q = D.Q;
  const short = l => l.replace(/（.*$/, ''), lt = s => `${s.nm}・${D.type === 'rwc' ? short(s.lab) : '本體'}`;
  const tip = s => D.type === 'rwc' ? `${s.lab}：M=${f(Math.abs(s.M))} t·m、V=${f(Math.abs(s.V))} t、d=${f(s.d, 1)} cm；需 As=${f(s.Areq)}（下限 ${f(s.Amin)}）cm²，配 ${s.pick.bar}@${s.pick.s} As=${f(s.pick.As)}；fs=${f(s.sf, 0)}≤${f(s.fs, 0)}、fc=${f(s.sc, 1)}≤${f(s.fca, 1)}、v=${f(s.v, 2)}≤${f(s.va, 2)} kgf/cm²`
    : `${s.lab}：M=${f(s.M)} t·m；背側 σ=${f(s.sB, 2)}（容許拉 −${f(s.ft, 2)}）、前側 σ=${f(s.sF, 2)} kgf/cm²${s.need ? `；拉力 ${f(s.Tn / 1000, 2)} t → 需 As=${f(s.Areq)} cm²` : '；拉應力在容許內，配構造筋'}`;
  const rows = D.secs.map(s => `<tr title="${escAttr(tip(s))}"><td style="text-align:left;">${lt(s)}</td><td>${f(Math.abs(s.M))}</td><td>${s.pick.bar}@${s.pick.s}</td><td>${ok(s.ok)}${D.type === 'rwc' ? ` <small>fs ${f(s.sf, 0)}</small>` : ` <small>σ ${f(s.sB, 1)}</small>`}</td></tr>`).join('');
  const hd = `<th style="width:38%;">斷面</th><th>M t·m</th><th>配筋</th><th>應力</th>`;
  const det = D.secs.map(s => `<div style="margin:1px 0;">${lt(s)}：${escAttr(tip(s).replace(/^[^：]*：/, ''))}</div>`).join('');
  const bars = D.bars.map(([nm, b, len, face]) => `<tr title="${len !== null ? `單支長 ${f(len)} m × ${f(100 / b.s, 2)} 支/m` : `沿牆長配置，面長 ${f(face)} m ÷ 間距`}"><td style="text-align:left;">${nm}</td><td>${b.bar}@${b.s}</td><td>${f(len !== null ? 100 / b.s * len * b.w : face / (b.s / 100) * b.w, 1)}</td></tr>`).join('');
  const sel = `<select class="input-select" style="font-size:10.5px;width:auto;min-width:0;max-width:none;" title="鋼筋數量：依配筋表或依 kg/m³ 估算" onchange="wcSet('${rv.id}','rbm',this.value)"><option value="design"${Q.rbm === 'design' ? ' selected' : ''}>依配筋表</option><option value="kgm3"${Q.rbm !== 'design' ? ' selected' : ''}>${rvF(rv.p.rbk, 0)} kg/m³</option></select>`;
  return `<div class="v101wc" id="v107Rc" style="border:1px solid ${D.ok ? '#16a34a' : '#dc2626'};background:${D.ok ? 'rgba(22,163,74,.05)' : 'rgba(220,38,38,.05)'};">
    <div style="display:flex;align-items:center;gap:6px;"><b style="color:${D.ok ? '#16a34a' : '#dc2626'};">${D.ok ? '✔' : '✗'} 配筋設計</b><span style="flex:1"></span>${sel}</div>
    <div style="display:flex;gap:6px;align-items:center;margin-top:2px;"><span>鋼筋</span><select class="input-select" style="font-size:10.5px;width:auto;min-width:0;max-width:none;" title="SD280：fs 1400；SD420：fs 1700 kgf/cm²" onchange="dcSet('fsR',this.value)"><option value="1400"${Q.fs === 1400 ? ' selected' : ''}>SD280</option><option value="1700"${Q.fs === 1700 ? ' selected' : ''}>SD420</option>${Q.fs !== 1400 && Q.fs !== 1700 ? `<option selected>自訂 fs ${Q.fs}</option>` : ''}</select></div>
    <div style="color:var(--text-muted);">容許應力法、每公尺、起點參數；fc′=${Q.fc}、fs=${Q.fs}（地震×1.5）、保護層 ${Q.cov} cm（設計條件卡）</div>
    <div class="pt-table-wrap" style="margin-top:3px;"><table class="pt-table"><thead><tr>${hd}</tr></thead><tbody>${rows}</tbody></table></div>
    <details style="margin-top:2px;"><summary style="cursor:pointer;">計算細節</summary><div style="font-size:10.5px;line-height:1.5;">${det}</div></details>
    <details style="margin-top:2px;"><summary style="cursor:pointer;">鋼筋表（每公尺 ${f(D.kgm, 1)} kg）</summary><div class="pt-table-wrap"><table class="pt-table"><thead><tr><th style="width:55%;">位置</th><th>配筋</th><th>kg/m</th></tr></thead><tbody>${bars}</tbody></table></div></details>
    <div style="font-size:10px;color:var(--text-muted);margin-top:2px;">${D.type === 'rwc' ? '豎壁土壓同穩定檢核；踵板、趾板用穩定檢核的地盤反力；趾板前方覆土不計（偏安全）；As 下限 0.0015bh、配力筋 0.002bh。' : `自牆頂每 0.1 m 切到基礎底（含根入），σ＝N/A±6M/w²；根入段${D.pp ? `計牆前被動土壓（Kp=${D.Kp.toFixed(2)}）` : '不計被動土壓'}；背側拉應力 ≤ 0.35√fc′ 時只配構造筋。`}</div></div>`;
}
{ const _h = wcHTML; wcHTML = function (rv) { let h = _h(rv); if (rv && (rv.type === 'rwc' || rv.type === 'rwsg')) h = h.replace('只做穩定，配筋另案。', '配筋見下方「配筋設計」。') + v107RcHTML(rv); return h; }; }
{ const _s = wcSet; wcSet = function (id, k, v) { if (k === 'rbm') { pushUndoSnapshot(); const o = (state.wc = state.wc || {})[id] = (state.wc[id] || {}); o.rbm = v === 'kgm3' ? 'kgm3' : null; V107RC.clear(); const rv = state.revs.find(r => r.id === id); if (rv) rv._k = null; try { rebuildAlignmentAndSections(); } catch (e) { } wcRender(); try { rvRenderUI(); } catch (e) { } return; } V107RC.clear(); return _s(id, k, v); }; }
{ const _a = dcAfter; dcAfter = function () { V107RC.clear(); return _a.apply(this, arguments); }; }

/* 被動土壓開關沿用 v10.3：根入 D>0 預設計入，取消勾選存 pp=0；配筋同一開關 */
function v107PP(rv) { const o = (state.wc || {})[rv.id] || {}; return !(o.pp === 0 || o.pp === '0' || o.pp === false); }
{ const _s = v102WcSet; v102WcSet = function () { V107RC.clear(); return _s.apply(this, arguments); }; }
