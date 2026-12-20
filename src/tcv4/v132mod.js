/* ============================================================================
   v13.2：148 號第三版——排水溝平面細節（放大才畫）＋縱斷溝頂／基礎底線＋工項清單縮圖一律斷面圖
   顯示用，不改數量。localStorage dizhu.v132='0' 關閉（回到 v13.1 畫法）。
   ============================================================================ */
const V132 = { det: new WeakMap(), TH: new Map(), on: () => localStorage.getItem('dizhu.v132') !== '0' };
// 型式 → 平面花紋：j＝接縫（間距 m）、s＝砌石（塊徑 m）、g＝格網（格長 m）、p＝樁柱（間距 m）、b＝袋（袋長 m）、v＝植生
const V132_DNPAT = {
  rect: ['j', 10], u: ['j', 2], trap: ['j', 10], dry: ['s', 0.3], wet: ['s', 0.3], gab: ['g', 1.0], bag: ['b', 0.6], grass: ['v', 0.5],
  wave: ['g', 0.3], pat: ['j', 10], bl1: ['g', 1.0], bl2: [], rcrd: ['j', 5], gvrd: ['j', 5], lgw: ['j', 10], lgc: ['j', 10], lgs: ['s', 0.3],
  njn: ['j', 4], njr: ['j', 4], rff: ['p', 3], lwp: ['p', 1.0], wcf: ['p', 1.0], eco: ['j', 2], hp: ['g', 1.0], blk: ['j', 2], peb: ['b', 0.6]
};
function v132DnDet(d) {   // 世界座標細節：[{sp, L:[[ [x,y]... ]], C:[[x,y,r]]}]
  const al = state.alignment || {}, key = JSON.stringify([d.type, d.mode, d.s0, d.s1, d.e, d.side, d.p, d.pts, d.cl, al.totalLength, al.startSta, (al.segments || []).length]);
  const c0 = V132.det.get(d); if (c0 && c0.key === key) return c0.D;
  const D = []; let S; try { S = dnSec(d); } catch (e) { return D; }
  const pat = V132_DNPAT[d.type] || [], L = dnLen(d), Q = dnSamples(d, d.mode === 'B' ? 0.5 : Math.max(0.5, L / 400));
  if (Q.length < 2) { V132.det.set(d, { key, D }); return D; }
  const P = (q, x) => [q.x - q.nx * x, q.y - q.ny * x], wo = S.Wt / 2, wi = (S.B + 2 * (S.m || 0) * S.H) / 2;
  const polys = (S.polys || []).filter(p => p && p.length >= 3), box = p => { const xs = p.map(v => v[0]), ys = p.map(v => v[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }; };
  // 1. 沿線縱向線：各斷面多邊形頂點的偏距（不含外緣、內緣已畫的）
  const xs = []; polys.forEach(p => p.forEach(([x]) => { if (!Number.isFinite(x) || Math.abs(Math.abs(x) - wo) < 0.02 || Math.abs(Math.abs(x) - wi) < 0.02 || Math.abs(x) > wo + 0.01) return; if (!xs.some(o => Math.abs(o - x) < 0.02)) xs.push(x); }));
  xs.sort((a, b) => a - b);
  if (xs.length && xs.length <= 16) {
    const all = [-wo].concat(xs, [wo]).sort((a, b) => a - b), gp = []; for (let k = 1; k < all.length; k++) if (all[k] - all[k - 1] > 0.005) gp.push(all[k] - all[k - 1]); gp.sort((a, b) => a - b);
    D.push({ sp: gp.length ? gp[gp.length >> 1] : 0.1, L: xs.map(x => Q.map(q => P(q, x))) });
  }
  // 2. 型式花紋
  const s0 = d.mode === 'B' ? 0 : d.s0, at = s => { let k = 0; while (k < Q.length - 2 && Q[k + 1].s < s) k++; const u = Q[k], v = Q[k + 1], t = Math.max(0, Math.min(1, (s - u.s) / ((v.s - u.s) || 1))); return { x: u.x + (v.x - u.x) * t, y: u.y + (v.y - u.y) * t, nx: u.nx, ny: u.ny }; };
  const along = (sp, fn) => { for (let j = 1; j * sp < L - 0.01; j++) fn(at(s0 + j * sp), j); };
  const body = polys.length ? box(polys[0]) : { x0: -wo, x1: wo }, k = pat[0], sp = pat[1] || 1;
  if (k === 'j') { const g = { sp: 1, L: [] }; along(sp, q => g.L.push([P(q, -wo), P(q, wo)])); if (g.L.length) D.push(g); }
  if (k === 'g') { const g = { sp, L: [] }; along(sp, q => g.L.push([P(q, body.x0), P(q, body.x1)])); if (g.L.length) D.push(g); }
  if (k === 's' || k === 'b') {   // 砌石／袋：沿兩側壁與溝底交錯排列
    const r = k === 's' ? sp / 2 : 0.16, g = { sp: r, C: [] }, step = k === 's' ? sp * 1.2 : sp, band = [];
    if (S.inner && S.inner.length >= 2) { const xi = S.inner.map(v => v[0]); band.push([body.x0, Math.min(...xi)], [Math.max(...xi), body.x1]); if (k === 's') band.push([Math.min(...xi) + 0.05, Math.max(...xi) - 0.05]); } else band.push([body.x0, body.x1]);
    along(step, (q, j) => band.forEach(([a, b]) => { if (b - a < r * 1.2) { const c = P(q, (a + b) / 2); g.C.push([c[0], c[1], Math.max(0.06, (b - a) / 2.4)]); return; } for (let o = a + r * (j % 2 ? 1 : 1.9); o < b - r * 0.6; o += 2.1 * r) { const c = P(q, o); g.C.push([c[0], c[1], r]); } }));
    if (g.C.length) D.push(g);
  }
  if (k === 'p') {   // 樁柱：斷面中細長的多邊形中心（沒有就用中心）
    const xp = polys.map(box).filter(b => b.x1 - b.x0 < 0.4 && (b.y1 - b.y0) > 2 * (b.x1 - b.x0)).map(b => (b.x0 + b.x1) / 2), X = xp.length ? xp : [0], g = { sp, C: [] };
    along(sp, q => X.forEach(x => { const c = P(q, x); g.C.push([c[0], c[1], k === 'p' && sp >= 2 ? 0.15 : 0.08]); })); if (g.C.length) D.push(g);
  }
  if (k === 'v') {   // 植生：溝面短斜線
    const g = { sp: sp / 2, L: [] }; along(sp, (q, j) => { const q2 = at(s0 + j * sp + 0.12); for (let o = body.x0 + 0.1 + (j % 2) * 0.12; o < body.x1 - 0.05; o += 0.25) g.L.push([P(q, o), P(q2, o + 0.06)]); }); if (g.L.length) D.push(g);
  }
  V132.det.set(d, { key, D }); return D;
}
function v132PxM() { const a = worldToScreen2D(0, 0), b = worldToScreen2D(1, 0); return Math.hypot(b.x - a.x, b.y - a.y); }
{
  const _dp = dnDrawPlan;
  dnDrawPlan = function () {
    const r = _dp.apply(this, arguments);
    try {
      if (V132.on() && state.viewMode === '2D' && state.dns && state.dns.length && !(typeof ST_NOPK !== 'undefined' && ST_NOPK)) {
        const k = v132PxM(), PX = (typeof V130 !== 'undefined' && V130.PX) || 4, S1 = p => worldToScreen2D(p[0], p[1]);
        ctx.save(); ctx.setLineDash([]); ctx.strokeStyle = DN_COL; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.75;
        state.dns.forEach(d => {
          if (!dnOn(d)) return;
          v132DnDet(d).forEach(gp => {
            if (gp.sp * k < PX) return;
            (gp.L || []).forEach(l => { ctx.beginPath(); l.forEach((p, i) => { const s = S1(p); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); });
            (gp.C || []).forEach(c => { const s = S1(c); ctx.beginPath(); ctx.ellipse(s.x, s.y, Math.max(0.8, c[2] * k), Math.max(0.6, c[2] * k * 0.7), 0, 0, Math.PI * 2); ctx.stroke(); });
          });
        });
        ctx.restore();
      }
    } catch (e) { console.warn(e); }
    return r;
  };
}
{
  const _dx = dnDxfPlan;
  dnDxfPlan = function (D) {
    const r = _dx.apply(this, arguments);
    try {
      if (V132.on()) state.dns.forEach(d => {
        if (!dnOn(d) || (d.mode === 'B' && state.clCur !== 0 && clMulti())) return;
        v132DnDet(d).forEach(gp => {
          if (gp.sp < 0.05) return;
          (gp.L || []).forEach(l => D.poly(l, 'DN_PLAN_DET', 4));
          (gp.C || []).forEach(c => { const n = 10, pts = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; pts.push([c[0] + c[2] * Math.cos(t), c[1] + c[2] * 0.7 * Math.sin(t)]); } D.poly(pts, 'DN_PLAN_DET', 4, 0, true); });
        });
      });
    } catch (e) { console.warn(e); }
    return r;
  };
}
/* ---- 縱斷：排水溝加溝頂（虛線）、基礎底（中心線型）；路面、護欄、擋土牆、護坡等非溝類維持原本一條 ---- */
const V132_DITCH = ['rect', 'u', 'trap', 'dry', 'wet', 'gab', 'bag', 'grass', 'wave', 'pat', 'bl1', 'bl2', 'lgw', 'lgc', 'lgs', 'peb'];
function v132ProfExtra(minSta, maxSta) {
  const out = []; if (!V132.on()) return out;
  dnProfLines(minSta, maxSta).forEach(l => { if (dnIsRd(l.d) || !V132_DITCH.includes(l.d.type)) return; let S; try { S = dnSec(l.d); } catch (e) { return; } if (!(S.H > 0)) return;
    out.push({ d: l.d, k: 'top', pts: l.pts.map(([s, z]) => [s, z + S.H]) }); if (Number.isFinite(S.zb) && S.zb < -0.005) out.push({ d: l.d, k: 'bot', pts: l.pts.map(([s, z]) => [s, z + S.zb]) }); });
  return out;
}
{
  const _pp = dnDrawProfile;
  dnDrawProfile = function (sx, sy, minSta, maxSta) {
    const r = _pp.apply(this, arguments);
    try { v132ProfExtra(minSta, maxSta).forEach(l => { ctx.save(); ctx.strokeStyle = DN_COL; ctx.globalAlpha = 0.8; ctx.lineWidth = l.k === 'top' ? 1.1 : 0.9; ctx.setLineDash(l.k === 'top' ? [6, 3] : [2, 3]); ctx.beginPath(); l.pts.forEach((p, i) => (i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1])))); ctx.stroke();
      if (l.k === 'top') { ctx.setLineDash([]); ctx.globalAlpha = 1; ctx.fillStyle = DN_COL; ctx.font = '10px "Noto Sans TC"'; ctx.textAlign = 'right'; const p = l.pts[l.pts.length - 1]; ctx.fillText(`${l.d.name} 溝頂`, sx(p[0]) - 4, sy(p[1]) - 4); } ctx.restore(); }); } catch (e) { console.warn(e); }
    return r;
  };
  const _px = dnDxfProfile;
  dnDxfProfile = function (D, X, Y, minSta, maxSta, th) {
    const r = _px.apply(this, arguments);
    try { v132ProfExtra(minSta, maxSta).forEach(l => D.poly(l.pts.map(p => [X(p[0]), Y(p[1])]), 'DN_DRAIN', 4, 0, false, l.k === 'top' ? 'DASHED' : 'CENTER')); } catch (e) { console.warn(e); }
    return r;
  };
}

/* ---- 工項清單縮圖：結構物、護岸／擋土牆、排水溝一律用斷面圖，統一線寬與材料填樣 ---- */
// 排水溝各斷面多邊形的材料（依 dnSec 多邊形順序；沒列的用 v132Mat 依材料名推）
const V132_DNMAT = { rect: ['conc'], u: ['conc'], trap: ['conc'], dry: ['stone', 'grav'], wet: ['stone', 'conc'], gab: ['gab'], bag: ['veg'], grass: ['veg'], wave: ['steel', 'grav', 'grav'],
  pat: ['conc'], bl1: ['grav', 'gab', 'line'], bl2: ['grav', 'steel', 'line'], rcrd: ['conc'], gvrd: ['conc', 'grav', 'conc'], lgw: ['conc'], lgc: ['conc'], lgs: ['conc', 'stone'], njn: ['conc'], njr: ['conc'],
  rff: ['steel', 'conc'], lwp: ['steel', 'steel', 'wood'], wcf: ['wood'], eco: ['conc'], hp: ['stone', 'gab'], blk: ['conc'], peb: ['veg'] };
function v132Mat(s) {
  s = String(s || '').split(/[／\/]/)[0];
  if (/籠/.test(s)) return 'gab'; if (/砌石|塊石|卵石|拋石|石$/.test(s)) return 'stone'; if (/碎石|級配|礫/.test(s)) return 'grav';
  if (/木|樁|竹/.test(s)) return 'wood'; if (/草|植生|袋|土包/.test(s)) return 'veg'; if (/混凝土|RC|預鑄/.test(s)) return 'conc'; if (/鋼|鐵|網管|HDPE/.test(s)) return 'steel'; return 'conc';
}
function v132Prims(it) {   // [{p, cl, m}]  m：conc stone gab grav wood veg steel line
  if (it.kind === 'rv') {
    const p = Object.assign(tcDefaults(it.type), { e: 0 }); p.T = tcType(it.type); const G = tcType(it.type).geo(p, 0);
    return (G.polys || []).map(q => ({ p: q.pts, cl: true, m: q.m === 'conc' ? 'conc' : q.m === 'stone' ? 'stone' : q.m === 'gab' || q.m === 'gabion' ? 'gab' : q.m === 'grav' || q.m === 'gravel' ? 'grav' : q.m === 'wood' ? 'wood' : q.m === 'veg' ? 'veg' : 'conc' })).concat(G.face ? [{ p: G.face, cl: false, m: 'line' }] : []);
  }
  if (it.kind === 'dn') {
    const T = DN_TYPES[it.type] || {}, M = V132_DNMAT[it.type] || (T.mat || []).map(v132Mat), S = dnSec(dnNorm({ type: it.type }));
    return (S.polys || []).map((p, i) => { const xs = p.map(v => v[0]), ys = p.map(v => v[1]), thin = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < 0.025; return { p, cl: true, m: thin ? 'line' : (M[Math.min(i, M.length - 1)] || 'conc') }; });
  }
  if (it.kind === 'st' && it.sty && it.sty !== 'gen') {
    const V = sltViews({ type: 'sill', sty: it.sty, sp: {} }); if (!V) return [];
    const A = (it.sty === 'bcul' ? [V.delev, V.elev] : [V.dsect, V.sect, V.delev, V.elev, V.dplan, V.plan]).find(a => a && a.length) || [];   // 箱涵的斷面圖＝橫向正視
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; A.forEach(q => (q.p || []).forEach(([x, y]) => { if (Number.isFinite(x + y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }));
    const BA = Math.max(1e-6, (x1 - x0) * (y1 - y0)), ar = p => { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += (p[j][0] + p[i][0]) * (p[j][1] - p[i][1]); return Math.abs(a / 2); };
    const isRed = c => { const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(c || ''); if (!m) return false; const r = parseInt(m[1], 16), gg = parseInt(m[2], 16), b = parseInt(m[3], 16); return r > 180 && gg < 120 && b < 120; };
    const D2 = Math.hypot(x1 - x0, y1 - y0) || 1, small = p => { const xs = p.map(v => v[0]), ys = p.map(v => v[1]); return Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) < D2 * 0.12; };
    return A.filter(q => q.p && q.p.length >= 2).map(q => { const red = isRed(q.c) && small(q.p);
      if (!q.cl) return { p: q.p, cl: false, m: red ? 'steel' : 'line' }; const a = ar(q.p); return { p: q.p, cl: true, m: red ? 'steel' : (a < BA * 0.02 && q.p.length >= 5 ? 'stone' : (q.f ? 'conc' : 'line')) }; });
  }
  if (it.kind === 'st') {
    const st = stNorm({ type: it.type }), g = stGeo(st), L = (g._sltLines || g.lines).sect || [], F = (g.fills && g.fills.sect) || [];
    return F.map(p => ({ p, cl: true, m: 'conc' })).concat(L.map(l => ({ p: l.p, cl: false, m: 'line' })));
  }
  return null;
}
const V132_STY = { conc: ['#334155', 'rgba(100,116,139,0.22)'], stone: ['#9a3412', 'rgba(194,65,12,0.10)'], gab: ['#475569', 'rgba(100,116,139,0.06)'], grav: ['#a16207', 'rgba(202,138,4,0.10)'],
  wood: ['#854d0e', 'rgba(161,98,7,0.22)'], veg: ['#15803d', 'rgba(22,163,74,0.14)'], steel: ['#dc2626', 'rgba(220,38,38,0.16)'], line: ['#334155', null] };
function v132Draw(P) {
  const c = document.createElement('canvas'); c.width = 220; c.height = 120; const g = c.getContext('2d'); g.fillStyle = '#f8fafc'; g.fillRect(0, 0, 220, 120);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; P.forEach(q => q.p.forEach(([x, y]) => { if (!Number.isFinite(x + y)) return; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }));
  if (!Number.isFinite(x0)) return '';
  const s = Math.min(200 / ((x1 - x0) || 1), 100 / ((y1 - y0) || 1)), ox = 110 - (x0 + x1) / 2 * s, oy = 60 + (y0 + y1) / 2 * s, X = x => ox + x * s, Y = y => oy - y * s;
  const path = q => { g.beginPath(); q.p.forEach(([x, y], i) => i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))); if (q.cl) g.closePath(); };
  const order = { conc: 0, grav: 1, gab: 2, wood: 3, veg: 4, stone: 5, steel: 6, line: 7 };
  P.slice().sort((a, b) => (order[a.m] || 0) - (order[b.m] || 0)).forEach(q => {
    const [sc, fc] = V132_STY[q.m] || V132_STY.line; path(q);
    if (q.cl && fc) { g.fillStyle = fc; g.fill(); }
    if (q.cl && ['stone', 'gab', 'grav'].includes(q.m)) {   // 材料填樣（塊石橢圓、籠格網、碎石點）
      let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity; q.p.forEach(([x, y]) => { bx0 = Math.min(bx0, X(x)); bx1 = Math.max(bx1, X(x)); by0 = Math.min(by0, Y(y)); by1 = Math.max(by1, Y(y)); });
      if ((bx1 - bx0) > 10 && (by1 - by0) > 6) {
        g.save(); path(q); g.clip(); g.lineWidth = 0.6; g.strokeStyle = sc;
        if (q.m === 'stone') for (let yy = by0 + 3, r = 0; yy < by1; yy += 6, r++) for (let xx = bx0 + (r % 2 ? 2 : 6); xx < bx1; xx += 8) { g.beginPath(); g.ellipse(xx, yy, 3.2, 2.2, 0, 0, Math.PI * 2); g.stroke(); }
        if (q.m === 'gab') { for (let xx = bx0; xx < bx1; xx += 6) { g.beginPath(); g.moveTo(xx, by0); g.lineTo(xx, by1); g.stroke(); } for (let yy = by0; yy < by1; yy += 6) { g.beginPath(); g.moveTo(bx0, yy); g.lineTo(bx1, yy); g.stroke(); } }
        if (q.m === 'grav') { g.fillStyle = sc; for (let yy = by0 + 2, r = 0; yy < by1; yy += 4, r++) for (let xx = bx0 + (r % 2 ? 1 : 3); xx < bx1; xx += 4) g.fillRect(xx, yy, 1, 1); }
        g.restore(); path(q);
      }
    }
    g.lineWidth = q.m === 'steel' ? 1.2 : 1; g.strokeStyle = sc; g.stroke();
  });
  try { return c.toDataURL('image/png'); } catch (e) { return ''; }
}
{
  const _ct = catThumb;
  catThumb = function (it) {
    if (!V132.on() || !it || it.pend || !['st', 'rv', 'dn'].includes(it.kind)) return _ct.apply(this, arguments);
    if (V132.TH.has(it.id)) return V132.TH.get(it.id);
    let url = '';
    try { const P = (v132Prims(it) || []).filter(q => q.p && q.p.length >= 2); if (P.length) url = v132Draw(P); } catch (e) { console.warn('v132Thumb', it.id, e); }
    if (!url) return _ct.apply(this, arguments);
    V132.TH.set(it.id, url); return url;
  };
}
