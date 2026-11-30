/* ============================================================================
   v9.5 3D 補齊：系統中每一種結構物都要能在 3D 顯示
   一、排水溝與路面（state.dns，14 型式）：dnSec 斷面沿 dnSamples 放樣
   二、鋪面（state.paves）、既有物（state.exo）：沿橫斷面放樣
   三、生物通道（斜坡式、開口式）
   四、護坡基礎補強（state.tfrs）：RC 格框梁＋格室漿砌塊石
   五、自由梁護坡（崩塌地 c.frb）：依地形鋪設的格梁
   六、固床工型式補強：石樑／嵌石／格框式改用平面構件柱體（原本只畫外包方塊）；
       場鑄箱涵畫出箱涵孔；攔石工 H 型鋼、鋼格框潛壩鋼格框畫出
   只畫圖，不改任何數量與 DXF
   ============================================================================ */
Object.assign(V3D.show, { dn: true, bio: true, slp: true, ex: true });
try { const o = JSON.parse(localStorage.getItem('tc_v3d') || 'null'); if (o && o.show) ['dn', 'bio', 'slp', 'ex'].forEach(k => { if (typeof o.show[k] === 'boolean') V3D.show[k] = o.show[k]; }); } catch (e) { }
Object.assign(V3D_COL, { dn: [150, 196, 210], road: [128, 128, 134], bio: [208, 200, 182], tread: [176, 160, 130], tfr: [206, 206, 200], tfrS: [160, 140, 112], frb: [214, 214, 204], steel: [110, 132, 168], stoneB: [168, 146, 118], exo: [150, 150, 150], pave: [118, 118, 124], gpave: [150, 138, 112] });
const V95_EDGE = V3D_EDGE;

/* ---- 共用 ---- */
function v95Ring(P) { const Q = (P || []).filter(p => p && Number.isFinite(p[0]) && Number.isFinite(p[1])); if (Q.length > 1) { const a = Q[0], b = Q[Q.length - 1]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) Q.pop(); } return Q; }
function v95Loft(M, E, rings, col) {   // 連續可用的環分段放樣（遇到 null 斷開）
  let run = []; const flush = () => { if (run.length >= 2) v3dLoft(M, E, run, col); run = []; };
  rings.forEach(r => { if (!r || r.w.some(v => !v || !v.every(Number.isFinite))) { flush(); return; } if (run.length && run[0].w.length !== r.w.length) flush(); run.push(r); });
  flush();
}
function v95Box(M, E, Wf, u0, u1, v0, v1, z0, z1, col, du) {   // 局部 (u 沿線, v 橫向, z) 長方體，沿 u 細分以貼合曲線
  if (!(u1 > u0) || !(v1 > v0) || !(z1 > z0)) return; const k = Math.max(1, Math.ceil((u1 - u0) / (du || 1))), xz = [[v0, z0], [v1, z0], [v1, z1], [v0, z1]], R = [];
  for (let i = 0; i <= k; i++) { const u = u0 + (u1 - u0) * i / k; R.push({ xz, w: xz.map(([v, z]) => Wf(u, v, z)) }); }
  v95Loft(M, E, R, col);
}
function v95Prism(M, E, P, z0, z1, W, col) {   // 平面多邊形 (u,x) 垂直擠出 z0～z1
  P = v95Ring(P); if (P.length < 3 || !(z1 > z0)) return false;
  const A = P.map(([u, x]) => W(u, x, z0)), B = P.map(([u, x]) => W(u, x, z1)); if (A.some(v => !v) || B.some(v => !v)) return false;
  v3dLoft(M, E, [{ xz: P, w: A }, { xz: P, w: B }], col); return true;
}
function v95SweepHoles(M, E, outer, holes, ur, W, col) {   // 正視外形（含孔）× 順水流範圍：前後面以水平帶狀分割補面（可含孔），外框與孔壁各自放樣
  const L = [outer].concat(holes).map(v95Ring).filter(P => P.length >= 3); if (!L.length) return;
  const zs = [...new Set(L.flatMap(P => P.map(p => +p[1].toFixed(6))))].sort((a, b) => a - b), Fz = (x, z) => W(ur(z)[1], x, z), Bz = (x, z) => W(ur(z)[0], x, z);
  for (let i = 0; i + 1 < zs.length; i++) {
    const za = zs[i], zb = zs[i + 1]; if (!(zb - za > 1e-6)) continue; const zm = (za + zb) / 2, X = [];
    L.forEach(P => { for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; if ((p[1] - zm) * (q[1] - zm) >= 0) continue; const f = z => p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]); X.push([f(zm), f(za), f(zb)]); } });
    X.sort((a, b) => a[0] - b[0]);
    for (let k = 0; k + 1 < X.length; k += 2) { const a = X[k], b = X[k + 1];
      v3dQuad(M, Fz(a[1], za), Fz(b[1], za), Fz(b[2], zb), Fz(a[2], zb), col); v3dQuad(M, Bz(a[1], za), Bz(a[2], zb), Bz(b[2], zb), Bz(b[1], za), col); }
  }
  L.forEach(P => { const n = P.length, F = P.map(([x, z]) => Fz(x, z)), B = P.map(([x, z]) => Bz(x, z)); if (F.some(v => !v) || B.some(v => !v)) return;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; v3dQuad(M, F[i], F[j], B[j], B[i], col); if (E) { v3dLine(E, F[i], F[j], V95_EDGE); v3dLine(E, B[i], B[j], V95_EDGE); v3dLine(E, F[i], B[i], V95_EDGE); } } });
}
const v95Rng = (P, i) => { let a = Infinity, b = -Infinity; P.forEach(q => { a = Math.min(a, q[i]); b = Math.max(b, q[i]); }); return [a, b]; };
const v95Ov = (A, B) => { const o = Math.min(A[1], B[1]) - Math.max(A[0], B[0]), w = Math.min(A[1] - A[0], B[1] - B[0]); return w > 1e-9 ? o / w : (o >= -1e-6 ? 1 : -1); };

/* ---- 一、排水溝與路面 ---- */
function v95Dns(O, M, E) {
  let n = 0; if (typeof dnSec !== 'function') return 0;
  (state.dns || []).forEach(d => {
    try {
      if (typeof dnOn === 'function' && !dnOn(d)) return; const S = dnSec(d), L = dnLen(d); if (!S || !(L > 0.05)) return;
      const polys = S.polys.map(v95Ring).filter(P => P.length >= 3); if (!polys.length) return;
      const nP = polys.reduce((a, P) => a + P.length, 0), nMax = Math.max(8, Math.floor(150000 / nP)), step = Math.max(d.mode === 'B' ? 0.5 : 0.5, L / Math.min(400, nMax));
      const Q = dnSamples(d, step); if (Q.length < 2) return; const rd = typeof dnIsRd === 'function' && dnIsRd(d), col = rd ? V3D_COL.road : V3D_COL.dn, EE = nP <= 48 ? E : null;
      polys.forEach(P => v95Loft(M, EE, Q.map(q => Number.isFinite(q.zi) ? { xz: P, w: P.map(([x, z]) => [q.x + q.nx * x - O[0], q.y + q.ny * x - O[1], q.zi + z - O[2]]) } : null), col));
      n++;
    } catch (e) { console.error('v95Dns', d && d.name, e); }
  });
  return n;
}

/* ---- 二、鋪面、既有物（沿橫斷面） ---- */
function v95SecsIn(a, b) { return (state.sections || []).filter(s => s.sta >= a - 1e-6 && s.sta <= b + 1e-6).slice().sort((p, q) => p.sta - q.sta); }
function v95Paves(O, M, E) {
  let n = 0; (state.paves || []).forEach(p => {
    const S = v95SecsIn(v90Lo(p), v90Hi(p)); if (S.length < 2) return; const N = 12, t = (p.t || 0) / 100; if (!(t > 0)) return;
    const col = p.cls === 'RC' || p.cls === 'AC' ? V3D_COL.pave : V3D_COL.gpave;
    v95Loft(M, E, S.map(sec => { const f = v3dSecW(sec, O); if (!f) return null; const top = []; for (let i = 0; i <= N; i++) { const o = -p.wL + (p.wL + p.wR) * i / N, z = secInterp(sec, o, 'desZ'); if (!Number.isFinite(z)) return null; top.push([o, z]); }
      const xz = top.concat(top.slice().reverse().map(q => [q[0], q[1] - t])); return { xz, w: xz.map(([x, z]) => f(x, z)) }; }), col); n++; });
  return n;
}
function v95Exo(O, M, E) {
  let n = 0; (state.exo || []).forEach(q => {
    if (typeof v90ExPoly !== 'function') return; const cv = q.kind === 'culv', S = v95SecsIn(v90Lo(q) - (cv ? 0.5 : 0), v90Hi(q) + (cv ? 0.5 : 0));
    const R = S.map(sec => { const f = v3dSecW(sec, O), G = f && v90ExPoly(sec, q); if (!G) return null; const xz = v95Ring(G.poly); return { xz, w: xz.map(([x, z]) => f(x, z)) }; });
    if (cv && R.filter(Boolean).length === 1) { const r = R.find(Boolean), sec = S[R.indexOf(r)], g = getPointAndNormalAtStation(sec.sta); if (g) { const sh = (w, d) => [w[0] + g.tx * d, w[1] + g.ty * d, w[2]]; R.splice(0, R.length, { xz: r.xz, w: r.w.map(w => sh(w, -0.5)) }, { xz: r.xz, w: r.w.map(w => sh(w, 0.5)) }); } }
    v95Loft(M, E, R, V3D_COL.exo); n++; });
  return n;
}

/* ---- 三、生物通道 ---- */
function v95Bios(O, M, E) {
  let n = 0; if (typeof bioAll !== 'function' || typeof bioGeo !== 'function') return 0;
  bioAll().forEach(({ rv, b }) => {
    try {
      const g = bioGeo(rv, b), sg = rvSg(rv), Wd = (s, a, z) => { const q = getPointAndNormalAtStation(s); return q ? [q.x - q.nx * sg * a - O[0], q.y - q.ny * sg * a - O[1], z - O[2]] : null; }, zc = s => getDesignZ(s);
      const S = (s0, s1, k) => { const o = []; for (let i = 0; i <= k; i++) o.push(s0 + (s1 - s0) * i / k); return o; };
      if (g.gap) {   // 開口式：兩側牆（斷面 m.wall 沿樁號擠出牆厚）＋坡面踏板
        const m = g.m, tw = g.tw / 100, X = x => g.e + x / 100, Z = (s, y) => zc(s) + (y - g.P.H_base) / 100, wall = v95Ring(m.wall);
        [[g.a, g.a + tw], [g.b - tw, g.b]].forEach(([s0, s1]) => v95Loft(M, E, S(s0, s1, 2).map(s => ({ xz: wall, w: wall.map(([x, y]) => Wd(s, X(x), Z(s, y))) })), V3D_COL.bio));
        const tr = [[0, m.yBT], [m.sRE, m.ySL], [m.sRE, m.ySL - 15], [0, m.yBT - 15]];
        if (g.b - g.a > 2 * tw + 0.05) v95Loft(M, E, S(g.a + tw, g.b - tw, 4).map(s => ({ xz: tr, w: tr.map(([x, y]) => Wd(s, X(x), Z(s, y))) })), V3D_COL.tread);
      } else {   // 斜坡式：沿樁號取坡面頂高 zr(s)，斷面貼護岸面（1:n）
        const p = b.p, W = p.W_ramp / 100, zb = (p.h_exp - p.H_base) / 100, us = new Set(S(g.a, g.b, 24)); (g.brk || []).forEach(v => { if (v >= g.a - 1e-6 && v <= g.b + 1e-6) { us.add(Math.max(g.a, v - 1e-3)); us.add(Math.min(g.b, v + 1e-3)); } });
        v95Loft(M, E, [...us].sort((a, c) => a - c).map(s => { const R = rvAt(rv, s, rvEDefAt(s)), e = R.e, af = z => e + g.n * z, zt = Math.max(zb + 0.02, g.zr(s) / 100), z0 = zc(s);
          const xz = [[af(zb), zb], [af(zb) + W, zb], [af(zt) + W, zt], [af(zt), zt]]; return { xz, w: xz.map(([x, z]) => Wd(s, x, z0 + z)) }; }), V3D_COL.bio);
      }
      n++;
    } catch (e) { console.error('v95Bios', b && b.name, e); }
  });
  return n;
}

/* ---- 四、護坡基礎補強 ---- */
function v95Tfr(O, M, E) {
  let n = 0; if (typeof tfrList !== 'function') return 0;
  tfrList().forEach(t => {
    try {
      const U = tfrUnits(t), P = U.P, T = P.T_wall / 100, Wc = P.W_cell / 100, Lc = P.L_cell / 100, H = P.H_beam / 100;
      U.units.forEach(un => {
        const Wf = (u, v, z) => { const s = un.a + u, B = tfrBase(t.side, s), q = tfrPt(t.side, s, B.e - U.gap - v), zt = getDesignZ(s); return q && Number.isFinite(zt) ? [q[0] - O[0], q[1] - O[1], zt + z - O[2]] : null; };
        for (let j = 0; j <= P.N_row; j++) { const u0 = j * (Lc + T); v95Box(M, E, Wf, u0, u0 + T, 0, U.W, -H, 0, V3D_COL.tfr); }
        for (let j = 0; j < P.N_row; j++) { const u0 = j * (Lc + T) + T, u1 = u0 + Lc;
          for (let i = 0; i <= P.N_col; i++) { const v0 = i * (Wc + T); v95Box(M, E, Wf, u0, u1, v0, v0 + T, -H, 0, V3D_COL.tfr); }
          for (let i = 0; i < P.N_col; i++) { const v0 = i * (Wc + T) + T; v95Box(M, null, Wf, u0, u1, v0, v0 + Wc, -H, -0.03, V3D_COL.tfrS); } }
        n++;
      });
    } catch (e) { console.error('v95Tfr', t && t.name, e); }
  });
  return n;
}

/* ---- 五、自由梁護坡（貼地形的格梁） ---- */
function v95ClipLine(P, p0, d) {   // 直線 p0＋t·d 與多邊形 P 的交段 [[t0,t1],...]
  const T = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ex = b[0] - a[0], ey = b[1] - a[1], den = d[0] * ey - d[1] * ex; if (Math.abs(den) < 1e-12) continue;
    const wx = a[0] - p0[0], wy = a[1] - p0[1], t = (wx * ey - wy * ex) / den, s = (wx * d[1] - wy * d[0]) / den; if (s >= 0 && s < 1) T.push(t); }
  T.sort((a, b) => a - b); const o = []; for (let k = 0; k + 1 < T.length; k += 2) if (T[k + 1] - T[k] > 1e-3) o.push([T[k], T[k + 1]]); return o;
}
function v95Frb(O, M, E) {
  let n = 0; if (typeof frbCalc !== 'function' || typeof dzZn !== 'function') return 0;
  (state.dzCases || []).forEach(c => {
    try {
      const r = frbCalc(c); if (!r || !r.P || !r.U) return; const P = v95Ring(r.P); if (P.length < 3) return; const F = c.frb.p, pitch = r.U.pitch, B3 = F.B3_cm / 100, Hb = F.H_beam_cm / 100;
      let dir = null; const bl = c.bl && c.bl.length > 1 ? c.bl : null;
      if (bl) { const a = bl[0], b = bl[bl.length - 1]; dir = [b[0] - a[0], b[1] - a[1]]; }
      if (!dir || Math.hypot(...dir) < 1e-6) { let best = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > best) { best = L; dir = [b[0] - a[0], b[1] - a[1]]; } } }
      const L0 = Math.hypot(...dir); dir = [dir[0] / L0, dir[1] / L0]; const nrm = [-dir[1], dir[0]];
      const area = Math.abs(v3dArea(P)), step = Math.max(0.5, pitch / 3, Math.sqrt(area) / 120), cx = P.reduce((a, q) => a + q[0], 0) / P.length, cy = P.reduce((a, q) => a + q[1], 0) / P.length;
      [[dir, nrm], [nrm, dir]].forEach(([d, side]) => {
        const pr = P.map(q => (q[0] - cx) * side[0] + (q[1] - cy) * side[1]), lo = Math.min(...pr), hi = Math.max(...pr);
        for (let o = Math.ceil(lo / pitch) * pitch; o <= hi; o += pitch) {
          const p0 = [cx + side[0] * o, cy + side[1] * o];
          v95ClipLine(P, p0, d).forEach(([t0, t1]) => { const k = Math.max(1, Math.ceil((t1 - t0) / step)), xz = [[-B3 / 2, 0], [B3 / 2, 0], [B3 / 2, Hb], [-B3 / 2, Hb]], R = [];
            for (let i = 0; i <= k; i++) { const t = t0 + (t1 - t0) * i / k, x = p0[0] + d[0] * t, y = p0[1] + d[1] * t, zg = dzZn(x, y);
              R.push(Number.isFinite(zg) ? { xz, w: xz.map(([v, z]) => [x + side[0] * v - O[0], y + side[1] * v - O[1], zg + z - O[2]]) } : null); }
            v95Loft(M, null, R, V3D_COL.frb); });
        }
      });
      n++;
    } catch (e) { console.error('v95Frb', c && c.name, e); }
  });
  return n;
}

/* ---- 六、固床工型式補強 ---- */
const V95_PRISM = new Set(['r0607', 'e606', 'f0605']), V95_MEMB = { rockc: /^#22d3ee$/i, steel: /^#fbbf24$/i };
function v95StPrep(st, O) {
  if (!getPointAndNormalAtStation(st.sta)) return null; const pl = stPlace(st);
  const W = (u, x, z) => { const w = stWorld(st, u, x); return w ? [w[0] - O[0], w[1] - O[1], pl.zS + z - O[2]] : null; };
  let V = null; try { V = typeof sltViews === 'function' ? sltViews(st) : null; } catch (e) { V = null; } return { W, V };
}
function v95PlanPrisms(V, W, M, E, test, colF) {   // 平面圖封閉構件 → 依正視／斷面同色構件的高程範圍垂直擠出
  if (!V || !V.plan) return 0; let n = 0; const J = [], C = (L, c) => (L || []).filter(q => q.cl && q.p.length >= 3 && String(q.c).toLowerCase() === c);
  V.plan.filter(q => q.cl && q.p.length >= 3 && test(q.c)).forEach(q => {
    const c = String(q.c).toLowerCase(), P = q.p, ur = v95Rng(P, 0), xr = v95Rng(P, 1), cand = [];
    C(V.sect, c).forEach(s => { const r = v95Ov(ur, v95Rng(s.p, 0)); if (r > 0.3) cand.push([r, v95Rng(s.p, 1), 's']); });
    C(V.elev, c).forEach(s => { const r = v95Ov(xr, v95Rng(s.p, 0)); if (r > 0.3) cand.push([r, v95Rng(s.p, 1), 'e']); });
    if (!cand.length) {   // 同色只有線（原圖以線畫構件）：改取線的範圍
      const O2 = (L, c) => (L || []).filter(q => !q.cl && q.p.length >= 2 && String(q.c).toLowerCase() === c);
      O2(V.sect, c).forEach(s => { const r = v95Ov(ur, v95Rng(s.p, 0)); if (r > 0.3) cand.push([r, v95Rng(s.p, 1), 's']); });
      O2(V.elev, c).forEach(s => { const r = v95Ov(xr, v95Rng(s.p, 0)); if (r > 0.3) cand.push([r, v95Rng(s.p, 1), 'e']); });
      if (cand.length) { const zz = cand.map(k => k[1]); cand.splice(0, cand.length, [1, [Math.min(...zz.map(z => z[0])), Math.max(...zz.map(z => z[1]))], 's']); }
    }
    if (!cand.length) return; const bs = cand.filter(k => k[2] === 's').sort((a, b) => b[0] - a[0])[0], be = cand.filter(k => k[2] === 'e').sort((a, b) => b[0] - a[0])[0];
    let z = bs ? bs[1] : be[1]; if (bs && be) { const z0 = Math.max(bs[1][0], be[1][0]), z1 = Math.min(bs[1][1], be[1][1]); if (z1 > z0) z = [z0, z1]; }
    J.push({ P, c, z, a: Math.abs(v3dArea(P)), cu: (ur[0] + ur[1]) / 2, cx: (xr[0] + xr[1]) / 2 });
  });
  // 同色、同中心的巢狀外框（例：格框式固床工逐層放寬）：依面積由小到大分層，平分高程
  const used = new Set();
  J.forEach((j, i) => { if (used.has(i)) return; const G = J.map((k, t) => t).filter(t => !used.has(t) && J[t].c === j.c && Math.abs(J[t].cu - j.cu) < 0.05 && Math.abs(J[t].cx - j.cx) < 0.05 && Math.abs(J[t].z[0] - j.z[0]) < 1e-3 && Math.abs(J[t].z[1] - j.z[1]) < 1e-3);
    G.forEach(t => used.add(t)); if (G.length > 1) { G.sort((p, q) => J[p].a - J[q].a); const z0 = j.z[0], dz = (j.z[1] - j.z[0]) / G.length; G.forEach((t, k) => { J[t].z = [z0 + dz * k, z0 + dz * (k + 1)]; }); } });
  J.forEach(j => { let z0 = j.z[0]; if (colF(j.c) === V3D_COL.stoneB) { const u = v95Rng(j.P, 0), x = v95Rng(j.P, 1), h = Math.max(0.3, Math.min(u[1] - u[0], x[1] - x[0])); z0 = Math.max(z0, j.z[1] - h); }   // 塊石：高度不超過平面短邊（避免取到整列斷面變成長柱）
    if (v95Prism(M, E, j.P, z0, j.z[1], W, colF(j.c))) n++; });
  return n;
}
function v95ColOf(c) { return /^#f97316$|^#f59e0b$|^#ef4444$/i.test(c) ? V3D_COL.stoneB : V3D_COL.body; }
const _v95vs = v3dStruct; v3dStruct = function (st, O, M, E, MP) {
  const k = st && st.type === 'sill' ? st.sty : '';
  if (k === 'bcul') {   // 場鑄箱涵：正視外框扣箱涵孔
    const S = v95StPrep(st, O); if (!S || !S.V) return _v95vs(st, O, M, E, MP); const V = S.V;
    const EP = (V.elev || []).filter(q => q.cl && v3dWhite(q.c) && q.p.length >= 3), HP = (V.elev || []).filter(q => q.cl && /^#22d3ee$/i.test(String(q.c)) && q.p.length >= 3), SP = (V.sect || []).filter(q => q.cl && v3dWhite(q.c) && q.p.length >= 3);
    if (!EP.length || !SP.length) return _v95vs(st, O, M, E, MP);
    const ur = v3dURange(SP.map(q => q.p)), outer = v3dOuter(EP.map(q => q.p));
    outer.forEach(P => v95SweepHoles(M, E, P, HP.map(q => q.p).filter(H => H.every(h => v3dInPoly(P, h[0], h[1], true))), ur, S.W, V3D_COL.body));
    try { v3dAcc(st, stGeo(st), S.W, M, E); } catch (e) { console.error('v3dAcc', e); }
    V3D.stat.st++; return;
  }
  if (V95_PRISM.has(k)) {   // 石樑／嵌石／格框式：平面構件柱體＋（有的話）底版
    const S = v95StPrep(st, O); let n = 0;
    if (S && S.V) {
      const V = S.V, pc = new Set((V.plan || []).filter(q => q.cl && q.p.length >= 3).map(q => String(q.c).toLowerCase()));
      n += v95PlanPrisms(V, S.W, M, E, () => true, v95ColOf);
      const cols = new Set((V.elev || []).filter(q => q.cl && q.p.length >= 3).map(q => String(q.c).toLowerCase()));
      cols.forEach(c => { if (pc.has(c)) return; const EP = V.elev.filter(q => q.cl && q.p.length >= 3 && String(q.c).toLowerCase() === c), SP = (V.sect || []).filter(q => q.cl && q.p.length >= 3 && String(q.c).toLowerCase() === c); if (!SP.length) return;
        const ur = v3dURange(SP.map(q => q.p)), zb = [...new Set(SP.flatMap(q => q.p.map(a => +a[1].toFixed(4))))]; v3dOuter(EP.map(q => q.p)).forEach(P => { v3dSweep(M, E, P, ur, zb, S.W, V3D_COL.body); n++; }); });
    }
    if (!n) return _v95vs(st, O, M, E, MP);
    try { v3dAcc(st, stGeo(st), S.W, M, E); } catch (e) { console.error('v3dAcc', e); }
    V3D.stat.st++; return;
  }
  _v95vs(st, O, M, E, MP);
  if (V95_MEMB[k]) { const S = v95StPrep(st, O); if (S && S.V) { const re = V95_MEMB[k]; v95PlanPrisms(S.V, S.W, M, E, c => re.test(String(c)), () => V3D_COL.steel); } }
};

/* ---- 組裝：另存一組物件（不動原 v3dBuild 的快取） ---- */
function v95Sig() {
  try {
    return JSON.stringify([(state.dns || []).map(d => typeof dnClean === 'function' ? dnClean(d) : d), typeof dnClId === 'function' ? dnClId() : '', state.paves || [], state.exo || [], state.tfrs || [],
      (state.revs || []).map(r => [r.id, r.side, r.s0, r.s1, r.type, r.p, r.bios]), (state.dzCases || []).map(c => [c.frb, c.zone, c.bl]), (state.sections || []).length,
      (state.sections || []).reduce((a, s) => a + s.sta * 7 + (s.desCenterZ || 0) + (s.cx || 0) * 1e-4, 0), (state.triangles || []).length, (state.profile.vips || []).map(v => [v.sta, v.z]), state.clCur]);
  } catch (e) { return String(Date.now()); }
}
const _v95build = v3dBuild; v3dBuild = function () {
  const mesh = _v95build(); if (!mesh) return mesh; const X = V3D.x95 || {}, sig = v95Sig() + '|' + mesh.oK;
  if (!X.pc || X.sig !== sig) {
    if (X.pc) Object.values(X.pc).forEach(v3dFree);
    const st = { dn: 0, pv: 0, ex: 0, bio: 0, tfr: 0, frb: 0 }, Ms = {}, Es = {}, run = (k, f) => { Ms[k] = Ms[k] || v3dMesh(); Es[k] = Es[k] || v3dMesh(); try { return f(Ms[k], Es[k]) || 0; } catch (e) { console.error('v95 ' + k, e); return 0; } };
    st.dn = run('dn', (M, E) => v95Dns(mesh.O, M, E)); st.pv = run('dn', (M, E) => v95Paves(mesh.O, M, E)); st.ex = run('ex', (M, E) => v95Exo(mesh.O, M, E));
    st.bio = run('bio', (M, E) => v95Bios(mesh.O, M, E)); st.tfr = run('slp', (M, E) => v95Tfr(mesh.O, M, E)); st.frb = run('slp', (M, E) => v95Frb(mesh.O, M, E));
    const pc = {}; Object.keys(Ms).forEach(k => { Ms[k].lp = Es[k].lp; Ms[k].lc = Es[k].lc; pc[k] = v3dPiece(Ms[k], 'x95' + k); });
    V3D.x95 = { pc, sig, stat: st };
  }
  mesh.x95 = V3D.x95.pc; mesh.stat = Object.assign({}, mesh.stat, { x95: V3D.x95.stat }); return mesh;
};
function v95Extra(mesh) { const X = mesh.x95 || {}, sh = V3D.show, o = []; ['dn', 'bio', 'slp', 'ex'].forEach(k => { if (sh[k] && X[k] && X[k].cnt) o.push(X[k]); }); return o; }
v3dRenderGL = function (gl, mesh, C, w, h) {
  const W = cadCanvas.width, H = cadCanvas.height, c = V3D.glc;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  gl.viewport(0, 0, W, H); gl.clearColor(7 / 255, 10 / 255, 15 / 255, 1); gl.clearDepth(1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.useProgram(V3D.prog); const L = V3D.loc;
  gl.uniformMatrix4fv(L.uM, false, v3dMatrix(C, mesh.O, w, h)); gl.uniform1f(L.uK, C.k);
  const vv = [-C.cP * C.sY, -C.cP * C.cY, C.sP], vl = Math.hypot(...vv); gl.uniform3f(L.uV, vv[0] / vl, vv[1] / vl, vv[2] / vl);
  const sl = [0.36, -0.42, 0.83], sn = Math.hypot(...sl); gl.uniform3f(L.uL, sl[0] / sn, sl[1] / sn, sl[2] / sn);
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(2, 2);
  const sh = V3D.show, T = v3dTerrSet(mesh), XP = v95Extra(mesh);
  if (sh.terr) T.fill.forEach(p => v3dDraw(gl, p));
  gl.polygonOffset(1, 1);
  if (sh.st) v3dDraw(gl, mesh.obj.st);
  if (sh.pile) v3dDraw(gl, mesh.obj.pile);
  if (sh.rv) v3dDraw(gl, mesh.obj.rv);
  XP.forEach(p => v3dDraw(gl, p));
  gl.disable(gl.POLYGON_OFFSET_FILL);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  if (sh.terr && sh.grid) T.line.forEach(p => v3dDraw(gl, p, true));
  if (sh.st) v3dDraw(gl, mesh.obj.st, true);
  if (sh.rv) v3dDraw(gl, mesh.obj.rv, true);
  XP.forEach(p => v3dDraw(gl, p, true));
  if (sh.water && mesh.water.cnt) { gl.depthMask(false); v3dDraw(gl, mesh.water); gl.depthMask(true); }
  if (sh.terr && T.ghost) { gl.depthMask(false); v3dDraw(gl, T.ghost); gl.depthMask(true); }
  gl.disable(gl.BLEND); gl.flush();
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(c, 0, 0); ctx.restore();
};
const _v95rc = v3dRenderCanvas; v3dRenderCanvas = function (mesh, C) {   // 退回繪圖：把補齊的物件併入結構物一起排序
  const XP = v95Extra(mesh); if (!XP.length) return _v95rc(mesh, C);
  const st = mesh.obj.st, cat = k => { const a = [st].concat(XP); let n = 0; a.forEach(p => n += p[k].length); const o = new a[0][k].constructor(n); let i = 0; a.forEach(p => { o.set(p[k], i); i += p[k].length; }); return o; };
  const m2 = Object.assign({}, mesh, { obj: Object.assign({}, mesh.obj, { st: { p: cat('p'), n: cat('n'), c: cat('c'), cnt: st.cnt + XP.reduce((a, p) => a + p.cnt, 0) } }) });
  const sv = V3D.show.st; V3D.show.st = true; try { _v95rc(m2, C); } finally { V3D.show.st = sv; }
};
const _v95ph = v3dPanelHTML; v3dPanelHTML = function () {
  const r = _v95ph(), ck = (k, lab, tip) => `<label class="v3d-ck" title="${tip || ''}"><input type="checkbox" data-v3dk="${k}" ${V3D.show[k] ? 'checked' : ''} onchange="v3dSet('${k}',this.checked)"> ${lab}</label>`;
  const add = ck('dn', '排水溝／路面／鋪面') + ck('bio', '生物通道') + ck('slp', '護坡（基礎補強、自由梁、固定框、格框）') + ck('ex', '既有物');
  r.dis = r.dis.replace(/(data-v3dk="rv"[^<]*<\/label>)/, '$1' + add); return r;
};
const _v95inf = v3dInfo; v3dInfo = function () {
  _v95inf(); const s = document.getElementById('v3dStat'), x = V3D.mesh && V3D.mesh.stat && V3D.mesh.stat.x95; if (!s || !x) return;
  const L = [['排水溝／路面', x.dn, '條'], ['鋪面', x.pv, '段'], ['生物通道', x.bio, '座'], ['護坡基礎補強', x.tfr, '座'], ['崩塌地護坡', x.frb, '處'], ['既有物', x.ex, '處']].filter(q => q[1] > 0).map(q => `${q[0]} ${q[1]} ${q[2]}`);
  if (!L.length) return; const t = s.textContent.replace(/；(排水溝|鋪面|生物通道|護坡基礎補強|崩塌地護坡|自由梁護坡|既有物).*$/, ''), m = t.match(/^(.*?護岸 \d+ 段)(.*)$/), nt = m ? `${m[1]}、${L.join('、')}${m[2]}` : `${t}；${L.join('、')}`; if (s.textContent !== nt) s.textContent = nt;
};
