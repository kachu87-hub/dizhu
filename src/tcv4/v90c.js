/* ===== v9.0 C：鋪面區間（類別／厚度／左右寬）、既有物斜線、道路規範選單 =====
   state.paves：[{id,s0,s1,cls,t(cm),wL,wR,note}]   沿中心線；橫斷面畫示意斷面＋斜線、平面畫兩邊線與標註、縱斷畫起迄、工程內容與總表自動帶出數量
   state.exo  ：[{id,kind,name,s0,s1,side:'L'|'R'|'C'(中，只限既有路面),d(距中心),w(寬),wL/wR(中：左右寬),h(高／厚)}]  既有物，橫斷面畫斜線（圖層 SEC_EXIST／SEC_EXIST_HATCH）
   state.roadRule：'' | 'A' | 'B' | 'C' | 'W'（檢核用，預設無）                                                              */
const V90P = {
  cls: { RC: { name: 'RC鋪面', short: 'RC', t: 20, sp: 0.35, ang: 45, col: '#f59e0b' }, GRAVEL: { name: '級配複式鋪面', short: '級配', t: 15, sp: 0.3, ang: -45, col: '#a3a3a3' } },
  exK: { ditch: { name: '水溝', w: 0.3, h: 0.3 }, wall: { name: '擋土牆', w: 0.6, h: 2.0 }, culv: { name: '橫向排水', w: 0.6, h: 0.6 }, road: { name: '既有路面', w: 3.0, h: 0.2 }, dam: { name: '防砂壩', w: 2.0, h: 3.0 } },
  rules: { '': { name: '無' }, A: { name: '甲種林道', lane: 3.5, grade: 10, gradeMax: 12, rmin: 20 }, B: { name: '乙種林道', lane: 3.0, grade: 10, gradeMax: 12, rmin: 15 }, C: { name: '丙種林道', lane: 2.8, grade: 15, gradeMax: 15, rmin: 10 }, W: { name: '人工林作業道', lane: null, grade: 30, gradeMax: 30, rmin: 6.5 } }
};
state.paves = state.paves || []; state.exo = state.exo || []; state.roadRule = state.roadRule || '';
let V90P_SEL = -1;
let V90X_SEL = -1; const V90P_OPEN = { pv: false, ex: false, ck: false };   // v9.1：既有物選取列、兩區預設摺疊並記住開合
const v90n = (v, d) => (Number.isFinite(+v) && v !== '' && v !== null ? +v : d);
function v90PvNorm(o) {
  o = o || {}; const cls = V90P.cls[o.cls] ? o.cls : 'RC';
  return { id: o.id || ('pv' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36)), s0: v90n(o.s0, 0), s1: v90n(o.s1, 0), cls, t: Math.max(0, v90n(o.t, V90P.cls[cls].t)), wL: Math.max(0, v90n(o.wL, 3)), wR: Math.max(0, v90n(o.wR, 3)), note: String(o.note || '') };
}
function v90ExNorm(o) {
  o = o || {}; const kind = V90P.exK[o.kind] ? o.kind : 'ditch', K = V90P.exK[kind];
  return { id: o.id || ('ex' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36)), kind, name: String(o.name || K.name), s0: v90n(o.s0, 0), s1: v90n(o.s1, 0), side: o.side === 'L' ? 'L' : (o.side === 'C' && (kind === 'road' || kind === 'dam') ? 'C' : 'R'), d: v90n(o.d, 3), w: Math.max(0.05, v90n(o.w, K.w)), h: Math.max(0.05, v90n(o.h, K.h)), wL: Math.max(0, v90n(o.wL, K.w / 2)), wR: Math.max(0, v90n(o.wR, K.w / 2)), ...(Array.isArray(o.pr) && o.pr.length ? { pr: o.pr.map(r => r.map(Number)).filter(r => r.every(Number.isFinite)) } : {}), ...(o.src ? { src: String(o.src) } : {}), ...(Array.isArray(o.ol) && o.ol.length ? { ol: o.ol.map(L => (L || []).map(r => [+r[0], +r[1]]).filter(r => r.every(Number.isFinite))).filter(L => L.length >= 2) } : {}) };
}
function v90ExOff(q, s) {   // v9.9 橫斷面偏距 [o0,o1]（左負右正）；中＝[−左寬, ＋右寬]
  // v10.0：平面指認的既有物帶逐樁偏距 q.pr＝[[樁號, o0, o1], …]（線彎曲、距中心不固定也畫得準）
  if (Array.isArray(q.pr) && q.pr.length && Number.isFinite(s)) { const P = q.pr; if (s <= P[0][0]) return [P[0][1], P[0][2]]; if (s >= P[P.length - 1][0]) return [P[P.length - 1][1], P[P.length - 1][2]];
    let i = 0; while (i < P.length - 2 && s > P[i + 1][0]) i++; const A = P[i], B = P[i + 1], t = (s - A[0]) / ((B[0] - A[0]) || 1); return [A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]; }
  if (q.side === 'C') return [-(+q.wL || 0), +q.wR || 0];
  return q.side === 'L' ? [-(q.d + q.w), -q.d] : [q.d, q.d + q.w];
}
function v90PvClean() { return (state.paves || []).map(p => Object.assign({}, p)); }
function v90ExClean() { return (state.exo || []).map(p => Object.assign({}, p)); }
const v90Lo = p => Math.min(p.s0, p.s1), v90Hi = p => Math.max(p.s0, p.s1);
function v90PvList() { return (state.paves || []).map((p, i) => ({ p, i })).sort((a, b) => v90Lo(a.p) - v90Lo(b.p)); }
function v90PvAt(sec) { const e = 0.02; return (state.paves || []).map((p, i) => ({ p, i })).filter(q => sec.sta >= v90Lo(q.p) - e && sec.sta <= v90Hi(q.p) + e); }
function v90ExAt(sec) { const e = 0.02; return (state.exo || []).filter(q => sec.sta >= v90Lo(q) - (q.kind === 'culv' ? 0.5 : e) && sec.sta <= v90Hi(q) + (q.kind === 'culv' ? 0.5 : e)); }
function v90PvPoly(sec, p) {   // 鋪面帶：上緣取設計面，厚度往下
  const a = -p.wL, b = p.wR, offs = [a];
  (sec.samples || []).forEach(s => { if (s.offset > a + 0.01 && s.offset < b - 0.01) offs.push(s.offset); }); offs.push(b);
  const top = offs.map(o => [o, secInterp(sec, o, 'desZ')]).filter(q => Number.isFinite(q[1])); if (top.length < 2) return null;
  const t = p.t / 100; return { top, poly: top.concat(top.slice().reverse().map(q => [q[0], q[1] - t])) };
}
function v90ExPoly(sec, q) {
  const [o0, o1] = v90ExOff(q, sec.sta), g = o => secInterp(sec, o, 'groundZ');
  const z0 = g(o0), z1 = g(o1); if (!Number.isFinite(z0) || !Number.isFinite(z1)) return null;
  if (q.kind === 'ditch') { const t = Math.min(0.1, q.w / 3); return { poly: [[o0, z0], [o0, z0 - q.h], [o1, z1 - q.h], [o1, z1], [o1 - t, z1], [o1 - t, z1 - q.h + t], [o0 + t, z0 - q.h + t], [o0 + t, z0]], lab: [(o0 + o1) / 2, Math.max(z0, z1)] }; }
  if (q.kind === 'wall') { const near = q.side === 'L' ? o1 : o0, far = q.side === 'L' ? o0 : o1, zn = g(near), zb = Math.min(z0, z1) - 0.5, zt = zn + q.h, tw = Math.min(0.3, q.w) * (far > near ? 1 : -1); return { poly: [[near, zb], [far, zb], [near + tw, zt], [near, zt]], lab: [near, zt] }; }
  if (q.kind === 'road') { return { poly: [[o0, z0], [o1, z1], [o1, z1 - q.h], [o0, z0 - q.h]], lab: [(o0 + o1) / 2, Math.max(z0, z1)] }; }
  if (q.kind === 'dam') { const zb = Math.min(z0, z1) - 0.5; return { poly: [[o0, zb], [o1, zb], [o1, Math.max(z1, zb) + q.h * 0.3], [o0, Math.max(z0, zb) + q.h * 0.3]], lab: [(o0 + o1) / 2, Math.max(z0, z1) + q.h * 0.3] }; }   // v10.0：既有防砂壩只畫示意
  const c = (o0 + o1) / 2, zc = g(c) - q.w / 2 - 0.3, R = q.w / 2, pts = []; for (let k = 0; k < 24; k++) pts.push([c + R * Math.cos(k * Math.PI / 12), zc + R * Math.sin(k * Math.PI / 12)]); return { poly: pts, lab: [c, zc + R] };
}
function v90Hatch(poly, sp, angDeg) {   // 多邊形內斜線段（世界座標）
  const a = angDeg * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), P = poly.map(p => [p[0] * ca + p[1] * sa, -p[0] * sa + p[1] * ca]);
  let lo = Infinity, hi = -Infinity; P.forEach(p => { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); });
  const out = [], inv = (u, v) => [u * ca - v * sa, u * sa + v * ca];
  for (let v = Math.ceil(lo / sp) * sp + sp / 2; v < hi; v += sp) {
    const xs = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length]; if ((A[1] <= v && B[1] > v) || (B[1] <= v && A[1] > v)) xs.push(A[0] + (v - A[1]) / (B[1] - A[1]) * (B[0] - A[0])); }
    xs.sort((x, y) => x - y); for (let k = 0; k + 1 < xs.length; k += 2) out.push([inv(xs[k], v), inv(xs[k + 1], v)]);
  }
  return out;
}
function v90PvLen(p) { const al = state.alignment || {}, A0 = Number.isFinite(+al.startSta) ? +al.startSta : -1e9, A1 = Number.isFinite(+al.endSta) && +al.endSta > A0 ? +al.endSta : 1e9; return Math.max(0, Math.min(A1, v90Hi(p)) - Math.max(A0, v90Lo(p))); }   // v10.0：超出中心線的部分不計（59 號第 7 項）
function v90PvQty(p) { const L = v90PvLen(p), A = L * (p.wL + p.wR); return { L, A, V: A * p.t / 100 }; }

/* ---- 橫斷面（畫面與 DXF 共用幾何） ---- */
function v90CrossItems(sec) {
  const out = [];
  v90PvAt(sec).forEach(({ p, i }) => { const g = v90PvPoly(sec, p); if (!g) return; const C = V90P.cls[p.cls];
    const ends = [Math.abs(sec.sta - p.s0) < 0.03 || Math.abs(sec.sta - p.s1) < 0.03 ? (Math.abs(sec.sta - v90Lo(p)) < 0.03 ? '鋪面起點' : '鋪面迄點') : ''];
    out.push({ kind: 'pave', n: i + 1, p, C, g, hatch: v90Hatch(g.poly, C.sp, C.ang), lab: `#${i + 1} ${C.name} t=${+p.t.toFixed(1)}cm`, dim: `左 ${+p.wL.toFixed(2)} ｜ 右 ${+p.wR.toFixed(2)} m`, note: ends[0] }); });
  v90ExAt(sec).forEach(q => { const g = v90ExPoly(sec, q); if (g) out.push({ kind: 'exo', q, g, hatch: v90Hatch(g.poly, 0.18, 45), lab: (/^既有/.test(q.name) ? '' : '既有') + q.name }); });
  return out;
}
{
  const _dc = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) {
    _dc.apply(this, arguments);
    try {
      v90CrossItems(sec).forEach(K => {
        ctx.save(); ctx.setLineDash([]);
        const col = K.kind === 'pave' ? K.C.col : '#9ca3af', P = K.kind === 'pave' ? K.g.poly : K.g.poly;
        ctx.fillStyle = K.kind === 'pave' ? 'rgba(245,158,11,.18)' : 'rgba(156,163,175,.15)'; ctx.strokeStyle = col; ctx.lineWidth = isLarge ? 1.4 : 1;
        ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1])))); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.lineWidth = 0.6; ctx.beginPath(); K.hatch.forEach(([a, b]) => { ctx.moveTo(sx(a[0]), sy(a[1])); ctx.lineTo(sx(b[0]), sy(b[1])); }); ctx.stroke();
        if (isLarge) {
          ctx.fillStyle = col; ctx.font = '11px "Noto Sans TC","JetBrains Mono"'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
          if (K.kind === 'pave') { const m = (K.g.top[0][0] + K.g.top[K.g.top.length - 1][0]) / 2, z = Math.max(...K.g.top.map(q => q[1])); ctx.fillText(K.lab, sx(m), sy(z) - 54); ctx.fillText(K.dim, sx(m), sy(z) - 41); if (K.note) { ctx.textBaseline = 'top'; ctx.fillText(K.note, sx(m), sy(Math.min(...K.g.poly.map(q => q[1]))) + 4); } }
          else ctx.fillText(K.lab, sx(K.g.lab[0]), sy(K.g.lab[1]) - 4);
        }
        ctx.restore();
      });
    } catch (e) { console.error('v90Cross', e); }
  };
  const _dx = rvDxfCross; rvDxfCross = function (D, sec, sx, sy, TH) {
    _dx.apply(this, arguments);
    try {
      v90CrossItems(sec).forEach(K => {
        const L = K.kind === 'pave' ? 'SEC_PAVE' : 'SEC_EXIST', LH = K.kind === 'pave' ? 'SEC_PAVE_HATCH' : 'SEC_EXIST_HATCH', c = K.kind === 'pave' ? 2 : 8;
        D.poly(K.g.poly.map(p => [sx(p[0]), sy(p[1])]), L, c, 0, true);
        K.hatch.forEach(([a, b]) => D.poly([[sx(a[0]), sy(a[1])], [sx(b[0]), sy(b[1])]], LH, c, 0, false));
        if (K.kind === 'pave') { const m = (K.g.top[0][0] + K.g.top[K.g.top.length - 1][0]) / 2, z = Math.max(...K.g.top.map(q => q[1]));
          D.text(sx(m), sy(z) + TH * 1.6, TH * 0.75, K.lab, 'SEC_PAVE_TEXT', 2, { align: 'c', valign: 'b' }); D.text(sx(m), sy(z) + TH * 0.5, TH * 0.75, K.dim, 'SEC_PAVE_TEXT', 2, { align: 'c', valign: 'b' });
          if (K.note) D.text(sx(m), sy(Math.min(...K.g.poly.map(q => q[1]))) - TH * 0.4, TH * 0.75, K.note, 'SEC_PAVE_TEXT', 2, { align: 'c', valign: 't' }); }
        else D.text(sx(K.g.lab[0]), sy(K.g.lab[1]) + TH * 0.4, TH * 0.7, K.lab, 'SEC_EXIST_TEXT', 8, { align: 'c', valign: 'b' });
      });
    } catch (e) { console.error('v90CrossDxf', e); }
  };
}

/* ---- 平面（兩邊線、起迄短線、標註） ---- */
function v90PvPlan(p) {
  const L = v90PvLen(p), n = Math.max(2, Math.ceil(L / 1)), l = [], r = [], mid = []; let bad = false;
  for (let k = 0; k <= n; k++) { const s = v90Lo(p) + L * k / n, g = getPointAndNormalAtStation(s); if (!g) { bad = true; continue; } l.push([g.x + g.nx * p.wL, g.y + g.ny * p.wL]); r.push([g.x - g.nx * p.wR, g.y - g.ny * p.wR]); mid.push([g.x, g.y, g.nx, g.ny]); }
  return bad || l.length < 2 ? null : { l, r, mid };
}
function v90PvTxt(p, i) { return `#${i + 1} ${V90P.cls[p.cls].name} t=${+p.t.toFixed(1)}cm W=${+(p.wL + p.wR).toFixed(2)}m`; }
{
  const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try {
      if (state.viewMode !== '2D' || (typeof ST_NOPK !== 'undefined' && ST_NOPK)) return;
      (state.paves || []).forEach((p, i) => { const G = v90PvPlan(p); if (!G) return; const C = V90P.cls[p.cls];
        ctx.save(); ctx.strokeStyle = C.col; ctx.lineWidth = i === V90P_SEL ? 2.2 : 1.3; ctx.setLineDash([7, 3]);
        [G.l, G.r].forEach(P => { ctx.beginPath(); P.forEach((q, k) => { const s = worldToScreen2D(q[0], q[1]); k ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); });
        ctx.setLineDash([]); [0, G.l.length - 1].forEach(k => { const a = worldToScreen2D(G.l[k][0], G.l[k][1]), b = worldToScreen2D(G.r[k][0], G.r[k][1]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); });
        const m = G.mid[Math.floor(G.mid.length / 2)], m2 = G.mid[Math.min(G.mid.length - 1, Math.floor(G.mid.length / 2) + 1)], s = worldToScreen2D(m[0], m[1]), s2 = worldToScreen2D(m2[0], m2[1]);
        let an = Math.atan2(s2.y - s.y, s2.x - s.x); if (an > Math.PI / 2) an -= Math.PI; if (an < -Math.PI / 2) an += Math.PI;
        ctx.translate(s.x, s.y); ctx.rotate(an); ctx.fillStyle = C.col; ctx.font = '11px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.fillText(v90PvTxt(p, i), 0, 14); ctx.restore(); });
    } catch (e) { console.error('v90Plan', e); }
  };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) {
    _xp.apply(this, arguments);
    try {
      (state.paves || []).forEach((p, i) => { const G = v90PvPlan(p); if (!G) return;
        D.poly(G.l, 'PAVE_PLAN', 2, 0, false, 'DASHED'); D.poly(G.r, 'PAVE_PLAN', 2, 0, false, 'DASHED');
        [0, G.l.length - 1].forEach(k => D.poly([G.l[k], G.r[k]], 'PAVE_PLAN', 2, 0, false));
        const m = G.mid[Math.floor(G.mid.length / 2)], m2 = G.mid[Math.min(G.mid.length - 1, Math.floor(G.mid.length / 2) + 1)]; let an = Math.atan2(m2[1] - m[1], m2[0] - m[0]) * 180 / Math.PI; if (an > 90) an -= 180; if (an < -90) an += 180;
        D.text(m[0] - m[2] * 1.5, m[1] - m[3] * 1.5, 1.0, v90PvTxt(p, i), 'PAVE_TEXT', 2, { align: 'c', rot: an }); });
    } catch (e) { console.error('v90PlanDxf', e); }
  };
}
/* ---- 縱斷（起迄標示） ---- */
function v90PvProfMarks(a, b) {
  const o = []; (state.paves || []).forEach((p, i) => [[v90Lo(p), '起'], [v90Hi(p), '迄']].forEach(([s, t]) => { if (s >= a - 1e-6 && s <= b + 1e-6) { const z = typeof evalProfileLine === 'function' ? evalProfileLine(s) : NaN; if (Number.isFinite(z)) o.push({ s, z, t: `#${i + 1} ${V90P.cls[p.cls].short}鋪面${t}` }); } })); return o;
}
{
  const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) {
    _pp.apply(this, arguments);
    try { v90PvProfMarks(a, b).forEach(m => { ctx.save(); ctx.strokeStyle = '#f59e0b'; ctx.fillStyle = '#f59e0b'; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(sx(m.s), sy(m.z)); ctx.lineTo(sx(m.s), sy(m.z) - 26); ctx.stroke(); ctx.font = '10.5px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.fillText(m.t, sx(m.s), sy(m.z) - 29); ctx.restore(); }); } catch (e) { console.error('v90Prof', e); }
  };
  const _xpp = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) {
    _xpp.apply(this, arguments);
    try { v90PvProfMarks(a, b).forEach(m => { D.poly([[X(m.s), Y(m.z)], [X(m.s), Y(m.z) + th * 2.4]], 'PAVE_PROF', 2, 0, false); D.text(X(m.s), Y(m.z) + th * 2.6, th * 0.8, m.t, 'PAVE_TEXT', 2, { align: 'c', valign: 'b' }); }); } catch (e) { console.error('v90ProfDxf', e); }
  };
}
/* ---- 起迄自動加斷面 ---- */
{
  const _kk = rvKeyStations; rvKeyStations = function () {
    const out = _kk.apply(this, arguments);
    (state.paves || []).forEach((p, i) => { out.push({ s: +v90Lo(p).toFixed(3), ptName: `鋪面#${i + 1}起`, priority: 4, isCurveTick: false }); out.push({ s: +v90Hi(p).toFixed(3), ptName: `鋪面#${i + 1}迄`, priority: 4, isCurveTick: false }); });
    (state.exo || []).forEach(q => { if (q.kind === 'culv') out.push({ s: +v90Lo(q).toFixed(3), ptName: q.name, priority: 3, isCurveTick: false }); });
    return out;
  };
}
/* ---- 數量：總表（工程內容、數量表）、工作表 ---- */
function v90PvChecks() {
  const out = [], P = v90PvList();
  P.forEach((q, k) => { const p = q.p; if (v90PvLen(p) < 0.5) out.push({ sev: 'warn', obj: `鋪面 #${q.i + 1}`, msg: '起迄樁號相同或過短，不計入數量' });
    if (p.wL + p.wR <= 0) out.push({ sev: 'warn', obj: `鋪面 #${q.i + 1}`, msg: '左右寬度都是 0' });
    if (k > 0) { const a = P[k - 1].p; if (v90Lo(p) < v90Hi(a) - 0.01) out.push({ sev: 'warn', obj: `鋪面 #${P[k - 1].i + 1}／#${q.i + 1}`, msg: `樁號區間重疊（${formatStation(v90Lo(p))} ～ ${formatStation(v90Hi(a))}），數量會重複計算` }); else if (v90Lo(p) > v90Hi(a) + 0.01) out.push({ sev: 'info', obj: `鋪面 #${P[k - 1].i + 1}／#${q.i + 1}`, msg: `兩段之間 ${formatStation(v90Hi(a))} ～ ${formatStation(v90Lo(p))} 沒有指定鋪面（請確認是否為未鋪面路段）` }); } });
  const al = state.alignment; if (al && P.length) P.forEach(q => { if (v90Lo(q.p) < al.startSta - 0.01 || v90Hi(q.p) > al.endSta + 0.01) out.push({ sev: 'warn', obj: `鋪面 #${q.i + 1}`, msg: '起迄超出中心線範圍' }); });
  const R = V90P.rules[state.roadRule]; if (R && R.lane) P.forEach(q => { const w = q.p.wL + q.p.wR; if (Math.abs(w - R.lane) > 0.3 && w < R.lane) out.push({ sev: 'info', obj: `鋪面 #${q.i + 1}`, msg: `路面寬 ${+w.toFixed(2)} m 小於${R.name}規定的 ${R.lane} m` }); });
  if (R && R.grade) { const V = state.profile.vips || []; for (let i = 0; i + 1 < V.length; i++) { const g = Math.abs((V[i + 1].z - V[i].z) / ((V[i + 1].sta - V[i].sta) || 1)) * 100; if (g > R.gradeMax + 1e-6) out.push({ sev: 'warn', obj: `縱坡 ${formatStation(V[i].sta)}～${formatStation(V[i + 1].sta)}`, msg: `縱坡 ${g.toFixed(1)}% 超過${R.name}上限 ${R.gradeMax}%` }); else if (g > R.grade + 1e-6) out.push({ sev: 'info', obj: `縱坡 ${formatStation(V[i].sta)}～${formatStation(V[i + 1].sta)}`, msg: `縱坡 ${g.toFixed(1)}% 超過${R.name}一般值 ${R.grade}%（不得已時可到 ${R.gradeMax}%）` }); } }
  if (R && R.rmin) (state.axisNodes || []).forEach((n, i, a) => { if (i > 0 && i < a.length - 1 && n.r > 0 && n.r < R.rmin) out.push({ sev: 'warn', obj: `IP${i}`, msg: `曲線半徑 ${n.r} m 小於${R.name}最小半徑 ${R.rmin} m` }); });
  return out;
}
{
  const _tw = ttWorks; ttWorks = function (curOnly) {
    const W = _tw.apply(this, arguments);
    try { v90PvList().forEach(({ p, i }) => { const Q = v90PvQty(p), C = V90P.cls[p.cls]; if (Q.L < 0.5) return;
      W.push({ cat: '路面鋪面', name: `鋪面#${i + 1} ${C.name}`, sub: C.name, a: v90Lo(p), b: v90Hi(p), L: Q.L,
        rows: [{ it: `${C.name}面積`, u: 'm²', v: Q.A, fx: `L ${+Q.L.toFixed(2)} × 路寬 ${+(p.wL + p.wR).toFixed(2)}（左 ${+p.wL.toFixed(2)}＋右 ${+p.wR.toFixed(2)}）` }, { it: `${C.name}體積（t=${+p.t.toFixed(1)}cm）`, u: 'm³', v: Q.V, fx: `面積 × ${+p.t.toFixed(1)} cm` }] }); }); } catch (e) { console.error('v90Works', e); }
    return W;
  };
  const _lw = lyWorksAuto; lyWorksAuto = function () {
    const out = _lw.apply(this, arguments);
    try { const pv = v90PvList().filter(q => v90PvLen(q.p) >= 0.5); if (pv.length) { const cnt = { }; pv.forEach(q => { const k = q.p.cls; cnt[k] = cnt[k] || { L: 0, A: 0 }; cnt[k].L += v90PvLen(q.p); cnt[k].A += v90PvQty(q.p).A; });
      const rest = out.filter(t => !/^\d+\.\s*路面鋪面/.test(t)).map(t => t.replace(/^\d+\.\s*/, ''));
      Object.keys(cnt).forEach(k => rest.push(`${V90P.cls[k].name},L=${cnt[k].L.toFixed(1)}m,A=${cnt[k].A.toFixed(1)}m2（${pv.filter(q => q.p.cls === k).map(q => `${formatStation(v90Lo(q.p))}~${formatStation(v90Hi(q.p))}`).join('及')}）`));
      return rest.map((t, i) => `${i + 1}. ${t}`); } } catch (e) { console.error('v90LyWorks', e); }
    return out;
  };
  const _bk = stQtyBook; stQtyBook = function () {
    const B = _bk.apply(this, arguments);
    try { const P = v90PvList(); if (P.length) { const H = a => a.map(v => ({ v, s: 1 })), r2 = v => Math.round(v * 100) / 100;
      const rows = [[{ v: '鋪面區間數量', s: 5 }], ['每段依樁號區間、類別、厚度與左右路寬自動帶出；面積＝長度×(左寬＋右寬)，體積＝面積×厚度'], [], H(['編號', '類別', '起', '迄', '長度 m', '左寬 m', '右寬 m', '厚度 cm', '面積 m²', '體積 m³', '備註'])]; const tot = {};
      P.forEach(({ p, i }) => { const Q = v90PvQty(p); const T = tot[p.cls] = tot[p.cls] || { L: 0, A: 0, V: 0 }; T.L += Q.L; T.A += Q.A; T.V += Q.V;
        rows.push([`#${i + 1}`, V90P.cls[p.cls].name, formatStation(v90Lo(p)), formatStation(v90Hi(p)), r2(Q.L), r2(p.wL), r2(p.wR), r2(p.t), r2(Q.A), r2(Q.V), p.note || ''].map(v => ({ v, s: typeof v === 'number' ? 3 : 2 }))); });
      rows.push([]); rows.push(H(['小計', '類別', '', '', '長度 m', '', '', '', '面積 m²', '體積 m³', '']));
      Object.keys(tot).forEach(k => rows.push(['', V90P.cls[k].name, '', '', r2(tot[k].L), '', '', '', r2(tot[k].A), r2(tot[k].V), ''].map(v => ({ v, s: typeof v === 'number' ? 3 : 2 }))));
      B.sheets.push({ name: '鋪面區間', cols: [8, 18, 12, 12, 10, 8, 8, 9, 11, 11, 24], rows, freeze: 4, merges: ['A1:K1'] }); B.n += 1; } } catch (e) { console.error('v90Sheet', e); }
    return B;
  };
  const _ck = chkCollect; chkCollect = function () {
    const out = _ck.apply(this, arguments);
    try { v90PvChecks().forEach(c => out.push({ sev: c.sev, cat: '鋪面區間', obj: c.obj, msg: c.msg, go: { tab: 'tab-dn', view: '2D' } })); } catch (e) { console.error('v90Chk', e); }
    return out;
  };
}
/* ---- 存檔、復原、反轉 ---- */
{
  const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); o.data.v90 = { paves: v90PvClean(), exo: v90ExClean(), rule: state.roadRule || '' }; return o; };
  const _ap = applyProject; applyProject = function (obj, fname) { const Z = (obj && obj.data && obj.data.v90) || {}; state.paves = (Z.paves || []).map(v90PvNorm); state.exo = (Z.exo || []).map(v90ExNorm); state.roadRule = V90P.rules[Z.rule] ? Z.rule : ''; V90P_SEL = -1; const r = _ap.apply(this, arguments); v90PvUI(true); return r; };
  const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { _pu.apply(this, arguments); try { const n = state.undoStack.length - 1, o = JSON.parse(state.undoStack[n]); o.v90 = { paves: v90PvClean(), exo: v90ExClean(), rule: state.roadRule || '' }; state.undoStack[n] = JSON.stringify(o); } catch (e) { } };
  const _un = undoLastAction; undoLastAction = function () { let z = null; try { const t = state.undoStack[state.undoStack.length - 1]; z = t ? JSON.parse(t).v90 : null; } catch (e) { } const r = _un.apply(this, arguments); if (z) { state.paves = z.paves.map(v90PvNorm); state.exo = z.exo.map(v90ExNorm); state.roadRule = z.rule || ''; v90PvUI(true); requestRedraw(); } return r; };
  if (typeof v90Reverse === 'function') { const _vr = v90Reverse; v90Reverse = function () { const al = state.alignment, S = al ? +al.startSta + +al.endSta : 0; const ok = _vr.apply(this, arguments); if (ok) { (state.paves || []).forEach(p => { const a = S - p.s1, b = S - p.s0; p.s0 = +a.toFixed(3); p.s1 = +b.toFixed(3); const t = p.wL; p.wL = p.wR; p.wR = t; }); v90PvUI(true); } return ok; }; }
}
/* ---- 面板 ---- */
let V90P_SIG = '';
function v90PvSta(x) { const v = typeof rvParseSta === 'function' ? rvParseSta(x) : parseFloat(x); return Number.isFinite(v) ? v : NaN; }
function v90PvSet(i, k, el) {
  const p = state.paves[i]; if (!p) return; pushUndoSnapshot();
  if (k === 's0' || k === 's1') { const v = v90PvSta(el.value); if (!Number.isFinite(v)) { v90PvUI(true); return; } p[k] = v; }
  else if (k === 'cls') { p.cls = el.value; p.t = V90P.cls[p.cls].t; }
  else if (k === 'note') p.note = el.value;
  else { const v = parseFloat(el.value); if (Number.isFinite(v) && v >= 0) p[k] = v; }
  rebuildAlignmentAndSections(); v90PvUI(true);
}
function v90PvAdd() {
  if (!state.alignment || !(state.alignment.segments || []).length) { updateStatus('請先繪製中心線。'); return; }
  pushUndoSnapshot(); const L = v90PvList(), last = L.length ? v90Hi(L[L.length - 1].p) : state.alignment.startSta, s1 = Math.min(state.alignment.endSta, last + 100), W = Math.max(0, v90Num('desWidth', 14)) / 2;
  const p = v90PvNorm({ s0: L.length ? last : state.alignment.startSta, s1: s1 > last ? s1 : state.alignment.endSta, cls: 'RC', wL: Math.min(3, W || 3), wR: Math.min(3, W || 3) }); state.paves.push(p); V90P_SEL = state.paves.length - 1; V90P_OPEN.pv = true;
  rebuildAlignmentAndSections(); v90PvUI(true); updateStatus('🛣 已新增鋪面區間：改類別、起迄、厚度與左右寬；起迄位置會自動加斷面。');
}
function v90PvDel(i) { pushUndoSnapshot(); state.paves.splice(i, 1); V90P_SEL = -1; rebuildAlignmentAndSections(); v90PvUI(true); }
function v90PvSel(i) { V90P_SEL = i; V90P_OPEN.pv = true; requestRedraw(); v90PvUI(true); }
function v90ExSet(i, k, el) {
  const q = state.exo[i]; if (!q) return; pushUndoSnapshot();
  if (k === 's0' || k === 's1') { const v = v90PvSta(el.value); if (!Number.isFinite(v)) { v90PvUI(true); return; } q[k] = v; }
  else if (k === 'kind') { q.kind = el.value; const K = V90P.exK[q.kind]; q.name = K.name; q.w = K.w; q.h = K.h; q.wL = K.w / 2; q.wR = K.w / 2; if (q.kind !== 'road' && q.kind !== 'dam' && q.side === 'C') q.side = 'R'; }
  else if (k === 'side') { delete q.pr; const sd = el.value === 'L' ? 'L' : (el.value === 'C' && (q.kind === 'road' || q.kind === 'dam') ? 'C' : 'R'); if (sd === 'C' && q.side !== 'C') { q.wL = +(q.w / 2).toFixed(3); q.wR = +(q.w / 2).toFixed(3); } else if (sd !== 'C' && q.side === 'C') q.w = Math.max(0.05, (+q.wL || 0) + (+q.wR || 0)); q.side = sd; }
  else if (k === 'name') q.name = el.value;
  else { const v = parseFloat(el.value); if (Number.isFinite(v) && v >= 0) q[k] = v; }
  rebuildAlignmentAndSections(); v90PvUI(true);
}
function v90ExAdd() {
  if (!state.alignment || !(state.alignment.segments || []).length) { updateStatus('請先繪製中心線。'); return; }
  pushUndoSnapshot(); state.exo.push(v90ExNorm({ kind: 'ditch', s0: state.alignment.startSta, s1: Math.min(state.alignment.endSta, state.alignment.startSta + 50), side: 'R', d: 3 })); V90X_SEL = state.exo.length - 1; V90P_OPEN.ex = true; rebuildAlignmentAndSections(); v90PvUI(true); updateStatus('已新增既有物：橫斷面會畫示意斷面加斜線（圖層 SEC_EXIST／SEC_EXIST_HATCH）。');
}
function v90ExDel(i) { pushUndoSnapshot(); state.exo.splice(i, 1); V90X_SEL = -1; rebuildAlignmentAndSections(); v90PvUI(true); }
function v90RuleSet(v) { pushUndoSnapshot(); state.roadRule = V90P.rules[v] ? v : ''; v90PvUI(true); if (typeof chkRefresh === 'function') try { chkRefresh(); } catch (e) { } }
function v90PvUI(force) {
  let box = document.getElementById('v90Pv');
  if (!box) { const host = document.getElementById('tab-dn'); if (!host) return; box = document.createElement('div'); box.id = 'v90Pv'; box.style.cssText = 'margin-top:8px;'; host.appendChild(box); }
  const act = document.activeElement; if (!force && act && box.contains(act) && (act.tagName === 'INPUT' || act.tagName === 'SELECT')) return;
  const sig = JSON.stringify([state.paves, state.exo, state.roadRule, V90P_SEL, V90X_SEL, state.alignment && state.alignment.startSta]); if (!force && sig === V90P_SIG) return; V90P_SIG = sig;
  const inp = (i, k, v, w, fn) => `<input class="input-num" style="width:${w}px;padding:1px 3px;font-size:10.5px;" type="text" value="${v}" onchange="${fn}(${i},'${k}',this)">`;
  const opt = (o, cur) => Object.keys(o).map(k => `<option value="${k}"${k === cur ? ' selected' : ''}>${o[k].name}</option>`).join('');
  const P = v90PvList(), ck = v90PvChecks().filter(c => c.sev === 'warn');
  const rows = P.map(({ p, i }) => { const Q = v90PvQty(p);
    if (i !== V90P_SEL) return `<div class="v91-sumrow" onclick="v90PvSel(${i})" title="點選展開編輯" style="padding:3px 6px;border-top:1px solid var(--border-dim);cursor:pointer;font-size:10.5px;display:flex;gap:4px;align-items:center;"><span style="color:var(--text-muted);">▸</span><b style="color:#f59e0b;">#${i + 1}</b><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${V90P.cls[p.cls].name} ${formatStation(v90Lo(p))}～${formatStation(v90Hi(p))}<span style="color:var(--text-muted);">　t=${+p.t.toFixed(1)}　左${+p.wL.toFixed(2)}／右${+p.wR.toFixed(2)}　A=${Q.A.toFixed(1)} m²</span></span><button class="btn" style="padding:0 7px;margin-left:auto;color:#dc2626;" onclick="event.stopPropagation();v90PvDel(${i})" title="刪除">✕</button></div>`;
    return `<div style="padding:3px 6px;border-top:1px solid var(--border-dim);${i === V90P_SEL ? 'background:rgba(245,158,11,.14);border-left:4px solid #f59e0b;' : ''}">
      <div style="display:flex;gap:3px;align-items:center;"><span title="收合" style="color:var(--text-muted);cursor:pointer;" onclick="event.stopPropagation();v90PvSel(-1)">▾</span><b style="color:#f59e0b;">#${i + 1}</b><select class="input-select" style="width:104px;" onchange="v90PvSet(${i},'cls',this)">${opt(V90P.cls, p.cls)}</select>${inp(i, 's0', formatStation(v90Lo(p)), 68, 'v90PvSet')}<span>～</span>${inp(i, 's1', formatStation(v90Hi(p)), 68, 'v90PvSet')}<button class="btn" style="padding:0 7px;margin-left:auto;color:#dc2626;" onclick="event.stopPropagation();v90PvDel(${i})" title="刪除">✕</button></div>
      <div style="display:flex;gap:4px;align-items:center;margin-top:2px;font-size:10.5px;"><span>厚</span>${inp(i, 't', +p.t.toFixed(1), 38, 'v90PvSet')}<span>cm　左寬</span>${inp(i, 'wL', +p.wL.toFixed(2), 38, 'v90PvSet')}<span>右寬</span>${inp(i, 'wR', +p.wR.toFixed(2), 38, 'v90PvSet')}<span>m</span></div>
      <div style="font-size:10px;color:var(--text-muted);margin-top:2px;">L=${Q.L.toFixed(1)} m　A=${Q.A.toFixed(1)} m²　V=${Q.V.toFixed(2)} m³</div></div>`; }).join('');
  const T = {}; P.forEach(({ p }) => { const Q = v90PvQty(p), t = T[p.cls] = T[p.cls] || { L: 0, A: 0, V: 0 }; t.L += Q.L; t.A += Q.A; t.V += Q.V; });
  const sum = Object.keys(T).map(k => `${V90P.cls[k].name} L=${T[k].L.toFixed(1)} m、A=${T[k].A.toFixed(1)} m²、V=${T[k].V.toFixed(2)} m³`).join('<br>');
  const ex = (state.exo || []).map((q, i) => i !== V90X_SEL ? `<div class="v91-sumrow" onclick="V90X_SEL=${i};v90PvUI(true);" title="點選展開編輯" style="display:flex;gap:4px;align-items:center;padding:3px 6px;border-top:1px solid var(--border-dim);font-size:10.5px;cursor:pointer;"><span style="color:var(--text-muted);">▸</span><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"><b>${(V90P.exK[q.kind] || {}).name || q.kind}</b> ${q.side === 'L' ? '左' : q.side === 'C' ? '中' : '右'} ${formatStation(v90Lo(q))}～${formatStation(v90Hi(q))}<span style="color:var(--text-muted);">${q.side === 'C' ? `　左寬 ${+(+q.wL).toFixed(2)}　右寬 ${+(+q.wR).toFixed(2)}` : `　距中心 ${+q.d.toFixed(2)}　寬 ${+q.w.toFixed(2)}`}　高 ${+q.h.toFixed(2)}</span></span><button class="btn" style="padding:0 7px;margin-left:auto;color:#dc2626;" onclick="event.stopPropagation();v90ExDel(${i})">✕</button></div>`
    : `<div style="display:flex;gap:3px;align-items:center;flex-wrap:wrap;padding:3px 6px;border-top:1px solid var(--border-dim);font-size:10.5px;background:rgba(245,158,11,.10);"><span title="收合" style="color:var(--text-muted);cursor:pointer;" onclick="V90X_SEL=-1;v90PvUI(true);">▾</span><select class="input-select" style="width:78px;" onchange="v90ExSet(${i},'kind',this)">${opt(V90P.exK, q.kind)}</select>${inp(i, 's0', formatStation(v90Lo(q)), 66, 'v90ExSet')}<span>～</span>${inp(i, 's1', formatStation(v90Hi(q)), 66, 'v90ExSet')}<select class="input-select" style="width:50px;" onchange="v90ExSet(${i},'side',this)"><option value="L"${q.side === 'L' ? ' selected' : ''}>左</option>${(q.kind === 'road' || q.kind === 'dam') ? `<option value="C"${q.side === 'C' ? ' selected' : ''}>中</option>` : ''}<option value="R"${q.side === 'R' ? ' selected' : ''}>右</option></select>${q.side === 'C' ? `<span>左寬</span>${inp(i, 'wL', +(+q.wL).toFixed(2), 34, 'v90ExSet')}<span>右寬</span>${inp(i, 'wR', +(+q.wR).toFixed(2), 34, 'v90ExSet')}` : `<span>距中心</span>${inp(i, 'd', +q.d.toFixed(2), 34, 'v90ExSet')}<span>寬</span>${inp(i, 'w', +q.w.toFixed(2), 34, 'v90ExSet')}`}<span>高</span>${inp(i, 'h', +q.h.toFixed(2), 34, 'v90ExSet')}<button class="btn" style="padding:0 7px;margin-left:auto;color:#dc2626;" onclick="v90ExDel(${i})">✕</button></div>`).join('');
  const R = V90P.rules[state.roadRule];
  box.innerHTML = `<details class="rvacc"${V90P_OPEN.pv ? ' open' : ''} ontoggle="V90P_OPEN.pv=this.open"><summary>🛣 鋪面區間（${P.length}）<span class="sm">類別、厚度、左右路寬依樁號區間指定；工項數量自動帶出</span></summary><div class="rvab">
    <div style="display:flex;gap:6px;"><button class="btn primary" onclick="v90PvAdd()">＋ 新增鋪面區間</button><span style="font-size:10.5px;color:var(--text-muted);align-self:center;">起迄自動加斷面；斷面圖畫鋪面帶＋斜線，平面畫兩邊線</span></div>
    <div style="margin-top:4px;max-height:260px;overflow-y:auto;border:1px solid var(--border-dim);border-radius:4px;">${rows || '<div style="padding:8px;text-align:center;color:var(--text-muted);font-size:11px;">尚無鋪面區間</div>'}</div>
    ${sum ? `<div style="font-size:10.5px;margin-top:4px;color:var(--text-muted);">小計：<br>${sum}</div>` : ''}
    ${ck.length ? (ck.length === 1 ? `<div style="font-size:10.5px;color:#dc2626;margin-top:3px;">⚠ ${ck[0].obj}：${ck[0].msg}</div>` : `<details style="font-size:10.5px;color:#dc2626;margin-top:3px;"${V90P_OPEN.ck ? ' open' : ''} ontoggle="V90P_OPEN.ck=this.open"><summary style="cursor:pointer;">⚠ ${ck.length} 項提醒（點開看）</summary>${ck.map(c => '⚠ ' + c.obj + '：' + c.msg).join('<br>')}</details>`) : ''}
    <div style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:11px;"><span>道路規範檢核</span><select class="input-select" onchange="v90RuleSet(this.value)">${opt(V90P.rules, state.roadRule)}</select></div>
    ${R && R.grade ? `<div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${R.name}：${R.lane ? '路面寬 ' + R.lane + ' m；' : ''}縱坡一般 ≤ ${R.grade}%（不得已 ${R.gradeMax}%）；最小半徑 ${R.rmin} m。只做提醒，列入檢核。</div>` : '<div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">預設「無」：不做規範檢核。依甲乙丙種林道設計規範與人工林作業道原則列出。</div>'}
  </div></details>
  <details class="rvacc" style="margin-top:6px;"${V90P_OPEN.ex ? ' open' : ''} ontoggle="V90P_OPEN.ex=this.open"><summary>🧱 既有物（${(state.exo || []).length}）<span class="sm">水溝、擋土牆、橫向排水、既有路面、防砂壩</span></summary><div class="rvab">
    <button class="btn" onclick="v90ExAdd()">＋ 新增既有物</button>
    <div style="margin-top:4px;border:1px solid var(--border-dim);border-radius:4px;">${ex || '<div style="padding:8px;text-align:center;color:var(--text-muted);font-size:11px;">尚無既有物</div>'}</div>
    <div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">依種類畫示意斷面貼在地面線上並畫斜線：水溝 U 形、擋土牆（頂寬 0.3 m）、橫向排水（圓管）、既有路面（帶狀）。可改尺寸或刪除；DXF 圖層 SEC_EXIST、SEC_EXIST_HATCH。</div>
  </div></details>`;
}
setInterval(() => { try { v90PvUI(false); } catch (e) { } }, 800);
v90PvUI(true);
function v90IsRoad(d) { return typeof dnIsRoad === 'function' ? dnIsRoad(d) : false; }
