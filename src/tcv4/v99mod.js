/* ============================================================================
   v9.9
   一、結構物左右偏移：stOffStep（① 高程區的 ◀ ▶ 置中按鈕）
   二、附掛工（試用版）state.att：掛在護岸（頂／趾）、結構物（壩翼外側沿岸上下游）、中心線（偏距）
       種類：木樁、石籠、土包袋、拋石基礎保護；橫斷面、平面、3D、工程數量、存檔、復原
   資料：state.att = [{id,kind,host:'rv'|'st'|'cl',hid,at,side,s0,s1,L,e,dz,p:{}}]
   ============================================================================ */
function stOffStep(d) {
  const st = state.structs && state.structs[state.structSel]; if (!st) return;
  const v = d === 0 ? 0 : +(((+st.p.off) || 0) + d).toFixed(2), el = document.querySelector('input[data-path="p.off"]');
  if (el && typeof stCommit === 'function') { pushUndoSnapshot(); el.value = v; stCommit(el); return; }   // v10.0：按鈕也推復原（59 號第 5 項）
  pushUndoSnapshot(); st.p.off = v; st._gk = null; ST_SIG = ''; rebuildAlignmentAndSections();
}

/* ---------------- 二、附掛工 ---------------- */
const V99A = {
  kinds: {
    pile: { name: '木樁', col: '#a16207', c3: [150, 110, 60], P: [['D', '樁徑', 0.12, 'm'], ['hp', '露出高', 1.0, 'm'], ['he', '打入深', 1.0, 'm'], ['nr', '排數', 1, '排', 1], ['sr', '排距', 0.5, 'm'], ['sp', '樁距（沿線）', 0.5, 'm'], ['u0', '第一排距掛點', 0.2, 'm']] },
    gab: { name: '石籠', col: '#64748b', c3: [140, 140, 130], P: [['b', '單籠寬', 1.0, 'm'], ['h', '單籠高', 0.5, 'm'], ['l', '單籠長（沿線）', 2.0, 'm'], ['nL', '層數', 2, '層', 1], ['nC', '每層列數', 1, '列', 1], ['sb', '每層退縮', 0.0, 'm'], ['u0', '距掛點', 0.0, 'm']] },
    bag: { name: '土包袋', col: '#b45309', c3: [176, 150, 110], P: [['b', '單袋寬', 1.0, 'm'], ['h', '單袋高', 0.5, 'm'], ['l', '單袋長（沿線）', 1.0, 'm'], ['nL', '層數', 2, '層', 1], ['nC', '底層袋數', 2, '袋', 1], ['u0', '距掛點', 0.0, 'm']] },
    rip: { name: '拋石基礎保護', col: '#57534e', c3: [120, 115, 110], P: [['B', '底寬', 2.0, 'm'], ['t', '厚度（埋入）', 1.0, 'm'], ['m', '外緣坡 1:m', 1.5, ''], ['u0', '距掛點', 0.0, 'm']] }
  },
  hosts: { rv: '護岸／擋土牆', st: '防砂壩／固床工', cl: '中心線（偏距）' },
  atRv: { top: '牆頂（往岸側）', toe: '牆趾（往溪側）' },
  atSt: { dn: '壩下游沿岸', up: '壩上游沿岸', both: '上下游沿岸' }
};
state.att = state.att || []; let V99_SEL = -1, V99_OPEN = false, V99_SIG = '';
function v99Def(kind) { const o = {}; V99A.kinds[kind].P.forEach(q => { o[q[0]] = q[2]; }); return o; }
function v99Norm(o) {
  o = o || {}; const kind = V99A.kinds[o.kind] ? o.kind : 'gab', host = V99A.hosts[o.host] ? o.host : 'rv', p = Object.assign(v99Def(kind), o.p || {});
  V99A.kinds[kind].P.forEach(q => { let v = +p[q[0]]; if (!Number.isFinite(v)) v = q[2]; if (q[4]) v = Math.max(1, Math.round(v)); p[q[0]] = v; });
  const n = (v, d) => (Number.isFinite(+v) && v !== null && v !== '' ? +v : d);
  return { id: o.id || ('at' + Math.random().toString(36).slice(2, 8)), kind, host, hid: o.hid || '', at: String(o.at || (host === 'rv' ? 'toe' : host === 'st' ? 'dn' : '')),
    side: ['L', 'R', 'LR'].includes(o.side) ? o.side : 'L', s0: n(o.s0, 0), s1: n(o.s1, 0), L: Math.max(0.5, n(o.L, 10)), e: n(o.e, 5), dz: n(o.dz, 0), p };
}
const v99Clean = () => (state.att || []).map(a => JSON.parse(JSON.stringify(a)));
function v99Rv(a) { return (state.revs || []).find(r => r.id === a.hid) || null; }
function v99St(a) { return (state.structs || []).find(s => s.id === a.hid) || null; }
function v99Sides(a) { if (a.host === 'rv') { const r = v99Rv(a); return r ? [r.side] : []; } return a.side === 'LR' ? ['L', 'R'] : [a.side]; }
function v99Ranges(a) {   // 沿線樁號區間 [[a,b],...]
  const al = state.alignment || {}, A0 = Number.isFinite(+al.startSta) ? +al.startSta : -1e9, A1 = Number.isFinite(+al.endSta) && +al.endSta > A0 ? +al.endSta : 1e9;
  const clip = R => R.map(([x, y]) => [Math.max(A0, x), Math.min(A1, y)]).filter(([x, y]) => y > x + 1e-3);   // v10.0：超出中心線不計（59 號第 7 項）
  if (a.host === 'rv') { const r = v99Rv(a); if (!r) return []; const L = rvLim(r), s0 = Math.max(L.a, Math.min(a.s0, a.s1)), s1 = Math.min(L.b, Math.max(a.s0, a.s1)); if (!(s1 > s0 + 1e-3)) return [];
    // v10.0：與護岸實際連續段（扣結構物截斷區）取交集（59 號第 6 項）
    let pcs = null; try { pcs = typeof rvPiecesInfo === 'function' ? rvPiecesInfo(r) : null; } catch (e) { pcs = null; }
    if (!pcs || !pcs.length) return clip([[s0, s1]]);
    return clip(pcs.map(pc => [Math.max(s0, pc.a), Math.min(s1, pc.b)]).filter(([x, y]) => y > x + 1e-3)); }
  if (a.host === 'st') { const st = v99St(a); if (!st) return []; const d = st.dir < 0 ? -1 : 1, s = st.sta, R = [];
    if (typeof v100StRanges === 'function') { const X = v100StRanges(a, st); if (X) return clip(X); }
    if (a.at !== 'up') R.push([Math.min(s, s + d * a.L), Math.max(s, s + d * a.L)]); if (a.at !== 'dn') R.push([Math.min(s, s - d * a.L), Math.max(s, s - d * a.L)]); return clip(R); }
  const s0 = Math.min(a.s0, a.s1), s1 = Math.max(a.s0, a.s1); return clip(s1 > s0 + 1e-3 ? [[s0, s1]] : []);
}
function v99Len(a) { return v99Ranges(a).reduce((t, r) => t + (r[1] - r[0]), 0) * v99Sides(a).length; }
/* 單位斷面（局部座標 u＝自掛點往外、v＝自基面往上） */
function v99Shape(a) {
  const p = a.p, P = [], rect = (u0, v0, w, h) => P.push([[u0, v0], [u0 + w, v0], [u0 + w, v0 + h], [u0, v0 + h]]);
  if (a.kind === 'pile') for (let r = 0; r < p.nr; r++) { const u = p.u0 + r * p.sr; rect(u - p.D / 2, -p.he, p.D, p.he + p.hp); }
  else if (a.kind === 'gab') for (let i = 0; i < p.nL; i++) for (let c = 0; c < p.nC; c++) rect(p.u0 + i * p.sb + c * p.b, i * p.h, p.b, p.h);
  else if (a.kind === 'bag') for (let i = 0; i < p.nL; i++) { const n = Math.max(1, p.nC - i); for (let c = 0; c < n; c++) rect(p.u0 + i * p.b / 2 + c * p.b, i * p.h, p.b, p.h); }
  else P.push([[p.u0, -p.t], [p.u0 + p.B, -p.t], [p.u0 + p.B + p.m * p.t, 0], [p.u0, 0]]);
  return P;
}
function v99Unit(a) { const p = a.p; if (a.kind === 'pile') return 0; if (a.kind === 'gab') return p.nL * p.nC; if (a.kind === 'bag') { let n = 0; for (let i = 0; i < p.nL; i++) n += Math.max(1, p.nC - i); return n; } return 0; }
function v99Qty(a) {
  const p = a.p, K = V99A.kinds[a.kind], R = v99Ranges(a), ns = v99Sides(a).length, rows = [], L = v99Len(a);
  if (!(L > 0.05)) return { L: 0, rows };
  if (a.kind === 'pile') { const n = R.reduce((t, r) => t + Math.floor((r[1] - r[0]) / p.sp + 1e-9) + 1, 0) * p.nr * ns, lp = p.hp + p.he;
    rows.push({ it: `木樁 ø${+(p.D * 100).toFixed(1)}cm，L=${+lp.toFixed(2)}m`, u: '支', v: n, fx: `每段（長÷樁距 ${p.sp}）＋1 × ${p.nr} 排 × ${ns} 側` }, { it: '木樁總長', u: 'm', v: n * lp, fx: `${n} 支 × ${+lp.toFixed(2)} m` }); }
  else if (a.kind === 'gab' || a.kind === 'bag') { const per = v99Unit(a), nAl = R.reduce((t, r) => t + Math.ceil((r[1] - r[0]) / p.l - 1e-9), 0) * ns, n = per * nAl, u = a.kind === 'gab' ? '籠' : '袋';
    rows.push({ it: `${K.name}（${p.b}×${p.h}×${p.l} m）`, u, v: n, fx: `每斷面 ${per} ${u} × 沿線 ${nAl} 組（長÷${p.l} 取整，含 ${ns} 側）` }, { it: `${K.name}體積`, u: 'm³', v: n * p.b * p.h * p.l, fx: `${n} × ${p.b}×${p.h}×${p.l}` }); }
  else { const A = (p.B + p.B + p.m * p.t) / 2 * p.t; rows.push({ it: `拋石基礎保護（寬 ${p.B}、厚 ${p.t} m）`, u: 'm³', v: A * L, fx: `斷面積 ${A.toFixed(3)} m² × 長 ${L.toFixed(2)} m` }); }
  return { L, rows };
}
/* 斷面掛點：{a0（距中心，正值）, k（+1 往岸側、−1 往溪側）, z0} */
function v99Surf(sec, o) { const g = secInterp(sec, o, 'groundZ'), d = secInterp(sec, o, 'desZ'); return Number.isFinite(g) && Number.isFinite(d) ? Math.min(g, d) : (Number.isFinite(g) ? g : d); }
function v99Anchor(sec, a, sd) {
  const sg = sd === 'L' ? -1 : 1;
  const wall = () => { const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null; if (!G || !G.wall || !G.wall.length) return null; const pts = G.polys.flatMap(pg => pg.pts || []); return { G, pts }; };
  if (a.host === 'rv') { const W = wall(); if (!W) return null; const zT = Math.max(...W.pts.map(q => q[1]));
    if (a.at === 'top') { const tp = W.pts.filter(q => q[1] >= zT - 0.02); return { a0: Math.min(...tp.map(q => q[0])), k: 1, z0: zT }; }
    const a0 = Math.min(...W.pts.map(q => q[0])); return { a0, k: -1, z0: v99Surf(sec, sg * (a0 - 0.05)) }; }
  if (a.host === 'st') { const W = wall(); const a0 = W ? Math.min(...W.pts.map(q => q[0])) : (typeof rvEDefAt === 'function' ? rvEDefAt(sec.sta) : 5); return { a0, k: -1, z0: v99Surf(sec, sg * (a0 - 0.05)) }; }
  return { a0: Math.abs(a.e), k: 1, z0: v99Surf(sec, sg * Math.abs(a.e)) };
}
function v99SecPolys(sec, a) {   // → [{sd, polys:[[[o,z]]]}]
  const out = [], inR = v99Ranges(a).some(r => sec.sta >= r[0] - 0.02 && sec.sta <= r[1] + 0.02); if (!inR) return out;
  const S = v99Shape(a);
  v99Sides(a).forEach(sd => { const A = v99Anchor(sec, a, sd); if (!A || !Number.isFinite(A.z0) || !Number.isFinite(A.a0)) return; const sg = sd === 'L' ? -1 : 1;
    out.push({ sd, polys: S.map(pg => pg.map(([u, v]) => [sg * (A.a0 + A.k * u), A.z0 + a.dz + v])) }); });
  return out;
}
function v99Name(a, i) { return `附掛#${i + 1} ${V99A.kinds[a.kind].name}`; }
function v99HostTxt(a) {
  if (a.host === 'rv') { const r = v99Rv(a); return (r ? rvName(r) : '（護岸已刪）') + (V99A.atRv[a.at] ? '・' + V99A.atRv[a.at].replace(/（.*$/, '') : ''); }
  if (a.host === 'st') { const s = v99St(a); return (s ? s.name : '（結構物已刪）') + '・' + (V99A.atSt[a.at] || '') + '・' + ({ L: '左', R: '右', LR: '兩側' }[a.side]); }
  return `中心線${a.side === 'L' ? '左' : '右'} ${a.e} m`;
}
/* ---- 橫斷面 ---- */
{
  const _dc = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) {
    _dc.apply(this, arguments);
    try { (state.att || []).forEach((a, i) => { const K = V99A.kinds[a.kind]; v99SecPolys(sec, a).forEach(G => {
      ctx.save(); ctx.setLineDash([]); ctx.strokeStyle = K.col; ctx.fillStyle = 'rgba(161,98,7,.18)'; ctx.lineWidth = i === V99_SEL ? 2 : (isLarge ? 1.3 : 0.9);
      G.polys.forEach(P => { ctx.beginPath(); P.forEach((p, k) => (k ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1])))); ctx.closePath(); ctx.fill(); ctx.stroke(); });
      if (isLarge) { const F = G.polys.flat(), x = F.reduce((t, q) => t + q[0], 0) / F.length, z = Math.max(...F.map(q => q[1])); ctx.fillStyle = K.col; ctx.font = '11px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(K.name, sx(x), sy(z) - 4); }
      ctx.restore(); }); }); } catch (e) { console.error('v99Cross', e); }
  };
  const _dx = rvDxfCross; rvDxfCross = function (D, sec, sx, sy, TH) {
    _dx.apply(this, arguments);
    try { (state.att || []).forEach(a => { const K = V99A.kinds[a.kind]; v99SecPolys(sec, a).forEach(G => {
      G.polys.forEach(P => D.poly(P.map(p => [sx(p[0]), sy(p[1])]), 'SEC_ATTACH', 30, 0, true));
      const F = G.polys.flat(), x = F.reduce((t, q) => t + q[0], 0) / F.length, z = Math.max(...F.map(q => q[1])); D.text(sx(x), sy(z) + TH * 0.4, TH * 0.7, K.name, 'SEC_ATTACH_TEXT', 30, { align: 'c', valign: 'b' }); }); }); } catch (e) { console.error('v99CrossDxf', e); }
  };
}
/* ---- 平面：外框兩邊線 ---- */
function v99Plan(a) {
  const out = [], S = v99Shape(a).flat(), uMin = Math.min(...S.map(q => q[0])), uMax = Math.max(...S.map(q => q[0]));
  v99Ranges(a).forEach(([s0, s1]) => v99Sides(a).forEach(sd => {
    const sg = sd === 'L' ? -1 : 1, n = Math.max(2, Math.ceil((s1 - s0) / 1)), l0 = [], l1 = [];
    for (let k = 0; k <= n; k++) { const s = s0 + (s1 - s0) * k / n, g = getPointAndNormalAtStation(s); if (!g) continue;
      const sec = (state.sections || []).reduce((b, x) => (!b || Math.abs(x.sta - s) < Math.abs(b.sta - s) ? x : b), null), A = sec ? v99Anchor(sec, a, sd) : null; if (!A) continue;
      const P = u => { const o = sg * (A.a0 + A.k * u); return [g.x - g.nx * o, g.y - g.ny * o]; }; l0.push(P(uMin)); l1.push(P(uMax)); }
    if (l0.length > 1) out.push({ l0, l1 }); }));
  return out;
}
{
  const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try { if (state.viewMode !== '2D') return; (state.att || []).forEach((a, i) => { const K = V99A.kinds[a.kind]; v99Plan(a).forEach(G => {
      ctx.save(); ctx.strokeStyle = K.col; ctx.lineWidth = i === V99_SEL ? 2.2 : 1.2; ctx.setLineDash([4, 3]);
      [G.l0, G.l1].forEach(P => { ctx.beginPath(); P.forEach((q, k) => { const s = worldToScreen2D(q[0], q[1]); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); });
      ctx.setLineDash([]); [0, G.l0.length - 1].forEach(k => { const p = worldToScreen2D(G.l0[k][0], G.l0[k][1]), q = worldToScreen2D(G.l1[k][0], G.l1[k][1]); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); });
      ctx.restore(); }); }); } catch (e) { console.error('v99Plan', e); }
  };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    _xp.apply(this, arguments);
    try { (state.att || []).forEach(a => v99Plan(a).forEach(G => { D.poly(G.l0, 'ATTACH_PLAN', 30, 0, false, 'DASHED'); D.poly(G.l1, 'ATTACH_PLAN', 30, 0, false, 'DASHED'); [0, G.l0.length - 1].forEach(k => D.poly([G.l0[k], G.l1[k]], 'ATTACH_PLAN', 30, 0, false)); })); } catch (e) { console.error('v99PlanDxf', e); }
  };
}
/* ---- 起迄加斷面 ---- */
{
  const _kk = rvKeyStations; rvKeyStations = function () {
    const out = _kk.apply(this, arguments);
    (state.att || []).forEach((a, i) => v99Ranges(a).forEach(([s0, s1]) => { out.push({ s: +s0.toFixed(3), ptName: `附掛#${i + 1}起`, priority: 4, isCurveTick: false }); out.push({ s: +s1.toFixed(3), ptName: `附掛#${i + 1}迄`, priority: 4, isCurveTick: false }); }));
    return out;
  };
}
/* ---- 數量 ---- */
{
  const _tw = ttWorks; ttWorks = function (curOnly) {
    const W = _tw.apply(this, arguments);
    try { (state.att || []).forEach((a, i) => { const Q = v99Qty(a); if (!(Q.L > 0.05)) return; const R = v99Ranges(a);
      W.push({ cat: '附掛工', name: v99Name(a, i), sub: V99A.kinds[a.kind].name, a: Math.min(...R.map(r => r[0])), b: Math.max(...R.map(r => r[1])), L: Q.L, rows: Q.rows.map(r => Object.assign({}, r, { fx: v99HostTxt(a) + '；' + r.fx })) }); }); } catch (e) { console.error('v99tt', e); }
    return W;
  };
}
/* ---- 3D ---- */
if (typeof v95Exo === 'function') {
  const _ex = v95Exo; v95Exo = function (O, M, E) {
    let n = _ex.apply(this, arguments) || 0;
    try { (state.att || []).forEach(a => { const col = V99A.kinds[a.kind].c3; v99Ranges(a).forEach(([s0, s1]) => { const S = v95SecsIn(s0, s1); if (S.length < 2) return;
      v99Sides(a).forEach(sd => { const nP = v99Shape(a).length; for (let j = 0; j < nP; j++) {
        const R = S.map(sec => { const f = v3dSecW(sec, O), G = f && v99SecPolys(sec, a).find(g => g.sd === sd); if (!G || !G.polys[j]) return null; const xz = v95Ring(G.polys[j]); return { xz, w: xz.map(([x, z]) => f(x, z)) }; });
        v95Loft(M, E, R, col); n++; } }); }); }); } catch (e) { console.error('v99 3D', e); }
    return n;
  };
}
if (typeof v95Sig === 'function') { const _sg = v95Sig; v95Sig = function () { return _sg.apply(this, arguments) + '|att' + JSON.stringify(state.att || []); }; }
/* ---- 存檔、復原 ---- */
{
  const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { o.data.v99 = { att: v99Clean() }; } catch (e) { } return o; };
  const _ap = applyProject; applyProject = function (obj, fname) { const Z = (obj && obj.data && obj.data.v99) || {}; state.att = (Z.att || []).map(v99Norm); V99_SEL = -1; const r = _ap.apply(this, arguments); v99UI(true); return r; };
  const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { _pu.apply(this, arguments); try { const n = state.undoStack.length - 1, o = JSON.parse(state.undoStack[n]); o.v99 = v99Clean(); state.undoStack[n] = JSON.stringify(o); } catch (e) { } };
  const _un = undoLastAction; undoLastAction = function () { let z = null; try { const t = state.undoStack[state.undoStack.length - 1]; z = t ? JSON.parse(t).v99 : null; } catch (e) { } const r = _un.apply(this, arguments); if (z) { state.att = z.map(v99Norm); v99UI(true); requestRedraw(); } return r; };
}
/* ---- 面板 ---- */
function v99Add() {
  if (!state.alignment || !(state.alignment.segments || []).length) { updateStatus('請先繪製中心線。'); return; }
  pushUndoSnapshot(); const rv = (state.revs || [])[0], st = (state.structs || [])[0];
  let o; if (rv) { const L = rvLim(rv); o = { host: 'rv', hid: rv.id, at: 'toe', kind: 'rip', s0: L.a, s1: L.b }; }
  else if (st) o = { host: 'st', hid: st.id, at: 'dn', side: 'LR', kind: 'gab', L: 10 };
  else o = { host: 'cl', side: 'L', e: 5, kind: 'pile', s0: state.alignment.startSta, s1: Math.min(state.alignment.endSta, state.alignment.startSta + 20) };
  state.att.push(v99Norm(o)); V99_SEL = state.att.length - 1; V99_OPEN = true; rebuildAlignmentAndSections(); v99UI(true);
  updateStatus('🧩 已新增附掛工（試用）：選宿主（護岸、結構物或中心線）、掛點與種類；橫斷面、平面、3D、數量會自動帶出。');
}
function v99Del(i) { pushUndoSnapshot(); state.att.splice(i, 1); V99_SEL = -1; rebuildAlignmentAndSections(); v99UI(true); }
function v99Set(i, k, el) {
  const a = state.att[i]; if (!a) return; pushUndoSnapshot(); const v = el.value;
  if (k === 'kind') { a.kind = V99A.kinds[v] ? v : a.kind; a.p = v99Def(a.kind); }
  else if (k === 'host') { a.host = v; a.hid = ''; if (v === 'rv') { const r = (state.revs || [])[0]; a.hid = r ? r.id : ''; a.at = 'toe'; if (r) { const L = rvLim(r); a.s0 = L.a; a.s1 = L.b; } } else if (v === 'st') { const s = (state.structs || [])[0]; a.hid = s ? s.id : ''; a.at = 'dn'; } else { a.at = ''; if (a.side === 'LR') a.side = 'L'; if (!(Math.abs(a.s1 - a.s0) > 0.5)) { a.s0 = state.alignment.startSta; a.s1 = Math.min(state.alignment.endSta, a.s0 + 20); } } }
  else if (k === 'hid') { a.hid = v; if (a.host === 'rv') { const r = v99Rv(a); if (r) { const L = rvLim(r); a.s0 = L.a; a.s1 = L.b; } } }
  else if (k === 'at' || k === 'side') a[k] = v;
  else if (k === 's0' || k === 's1') { const s = typeof rvParseSta === 'function' ? rvParseSta(v) : parseFloat(v); if (Number.isFinite(s)) a[k] = s; }
  else if (k.startsWith('p.')) { const q = V99A.kinds[a.kind].P.find(x => x[0] === k.slice(2)); let x = parseFloat(v); const z0 = q && /^(u0|sb)$/.test(q[0]);   // v10.0：尺寸須 > 0（59 號第 11 項）
    if (q && Number.isFinite(x) && !z0 && x < 0.01) { updateStatus('⚠ ' + q[1] + ' 須大於 0，已改為 0.01'); x = 0.01; }
    if (q && Number.isFinite(x) && x >= 0) { if (q[4]) x = Math.max(1, Math.round(x)); a.p[q[0]] = x; } }
  else { const x = parseFloat(v); if (Number.isFinite(x)) a[k] = k === 'L' ? Math.max(0.5, x) : x; }
  rebuildAlignmentAndSections(); v99UI(true);
}
function v99UI(force) {
  let box = document.getElementById('v99Att');
  const host = document.getElementById('rvCard') || document.getElementById('tab-dn');   // v10.0：附掛工移到護岸分頁（護岸卡片底部）
  if (!box) { if (!host) return; box = document.createElement('div'); box.id = 'v99Att'; box.style.cssText = 'margin-top:8px;'; host.appendChild(box); } else if (host && box.parentElement !== host) host.appendChild(box);
  const act = document.activeElement; if (!force && act && box.contains(act) && (act.tagName === 'INPUT' || act.tagName === 'SELECT')) return;
  const sig = JSON.stringify([state.att, V99_SEL, (state.revs || []).map(r => [r.id, r.side, r.s0, r.s1]), (state.structs || []).map(s => [s.id, s.name])]); if (!force && sig === V99_SIG) return; V99_SIG = sig;
  const opt = (o, cur) => Object.keys(o).map(k => `<option value="${k}"${k === cur ? ' selected' : ''}>${o[k].name || o[k]}</option>`).join('');
  const inp = (i, k, v, w) => `<input class="input-num" style="width:${w}px;padding:1px 3px;font-size:10.5px;" type="text" value="${v}" onchange="v99Set(${i},'${k}',this)">`;
  const sel = (i, k, o, cur, w) => `<select class="input-select" style="width:${w}px;font-size:10.5px;" onchange="v99Set(${i},'${k}',this)">${opt(o, cur)}</select>`;
  const rows = (state.att || []).map((a, i) => { const Q = v99Qty(a), K = V99A.kinds[a.kind], qt = Q.rows.map(r => `${r.it.replace(/（.*$/, '')} ${r.u === 'm³' || r.u === 'm' ? (+r.v).toFixed(2) : Math.round(r.v)} ${r.u}`).join('、') || '（範圍為 0，未計）';
    if (i !== V99_SEL) return `<div class="v91-sumrow" onclick="V99_SEL=${i};v99UI(true);requestRedraw();" title="點選展開編輯" style="display:flex;gap:4px;align-items:center;padding:3px 6px;border-top:1px solid var(--border-dim);font-size:10.5px;cursor:pointer;"><span style="color:var(--text-muted);">▸</span><b style="color:${K.col};">#${i + 1} ${K.name}</b><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--text-muted);">${escAttr(v99HostTxt(a))}　${qt}</span><button class="btn" style="padding:0 7px;color:#dc2626;" onclick="event.stopPropagation();v99Del(${i})" title="刪除">✕</button></div>`;
    const hostSel = a.host === 'rv' ? sel(i, 'hid', Object.fromEntries((state.revs || []).map(r => [r.id, rvName(r)])), a.hid, 110) + sel(i, 'at', V99A.atRv, a.at, 104)
      : a.host === 'st' ? sel(i, 'hid', Object.fromEntries((state.structs || []).map(s => [s.id, s.name])), a.hid, 100) + sel(i, 'at', V99A.atSt, a.at, 100) + sel(i, 'side', { L: '左岸', R: '右岸', LR: '兩岸' }, a.side, 58)
      : sel(i, 'side', { L: '左', R: '右' }, a.side, 46) + `<span>偏距</span>${inp(i, 'e', a.e, 40)}<span>m</span>`;
    const range = a.host === 'st' ? `<span>${a.at === 'wing' || a.at === 'sub' ? '沿壩軸長' : '沿岸長'}</span>${inp(i, 'L', a.L, 40)}<span>m</span>${a.at === 'wing' || a.at === 'sub' ? '<span style="font-size:10px;color:var(--text-muted);">（≥翼頂長＝整段翼頂，自翼端往溢洪口量）</span>' : ''}` : `${inp(i, 's0', formatStation(Math.min(a.s0, a.s1)), 66)}<span>～</span>${inp(i, 's1', formatStation(Math.max(a.s0, a.s1)), 66)}`;
    const ps = K.P.map(q => `<label style="display:flex;gap:3px;align-items:center;"><span>${q[1]}</span>${inp(i, 'p.' + q[0], a.p[q[0]], 40)}<span style="color:var(--text-muted);">${q[3]}</span></label>`).join('');
    return `<div style="padding:4px 6px;border-top:1px solid var(--border-dim);background:rgba(161,98,7,.10);border-left:4px solid ${K.col};font-size:10.5px;">
      <div style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;"><span title="收合" style="color:var(--text-muted);cursor:pointer;" onclick="V99_SEL=-1;v99UI(true);requestRedraw();">▾</span><b>#${i + 1}</b>${sel(i, 'kind', V99A.kinds, a.kind, 96)}<span>掛在</span>${sel(i, 'host', V99A.hosts, a.host, 104)}<button class="btn" style="padding:0 7px;margin-left:auto;color:#dc2626;" onclick="v99Del(${i})" title="刪除">✕</button></div>
      <div style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;margin-top:3px;">${hostSel}${range}<span>高程微調</span>${inp(i, 'dz', a.dz, 36)}<span>m</span></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 8px;margin-top:3px;">${ps}</div>
      <div style="color:var(--text-muted);margin-top:3px;">數量：${qt}</div></div>`; }).join('');
  box.innerHTML = `<details class="rvacc"${V99_OPEN ? ' open' : ''} ontoggle="V99_OPEN=this.open"><summary>🧩 附掛工（${(state.att || []).length}）<span class="sm">護岸牆頂／牆趾、壩翼端、側牆、副壩、中心線偏距：木樁、石籠、土包袋、拋石基礎保護</span></summary><div class="rvab">
    <button class="btn primary" onclick="v99Add()">＋ 新增附掛工</button>
    <div style="margin-top:4px;max-height:320px;overflow-y:auto;border:1px solid var(--border-dim);border-radius:4px;">${rows || '<div style="padding:8px;text-align:center;color:var(--text-muted);font-size:11px;">尚無附掛工</div>'}</div>
    <div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">掛點跟著宿主走：護岸改高、搬動或改型式時自動更新。牆頂＝自牆頂前緣往岸側堆放；牆趾＝自牆趾往溪側（拋石埋入）；結構物＝壩翼端（以壩軸為中心沿岸長 L）、側牆（沿側牆內側往溪中）、副壩（下游最近副壩的翼端，沿岸長 L）、或自壩下游面（上游面）往下（上）游沿岸長 L（有護岸取牆趾，無護岸取設計河寬邊）；結構物面板也可按「＋ 附掛工」。件數取整數。DXF 圖層 SEC_ATTACH、ATTACH_PLAN。</div>
  </div></details>`;
}
setInterval(() => { try { v99UI(false); } catch (e) { } }, 800);
window.addEventListener('load', () => { try { v99UI(true); } catch (e) { } });
