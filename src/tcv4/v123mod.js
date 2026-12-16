/* v12.3 特徵線（Breakline）約束三角網＋地形編輯＋最小化平坦區域（126／127 號）
   - 特徵線 V123.brk：std 標準、wall 壁面、bndOut 外邊界、bndHide 挖空邊界
   - 頂點高程：線本身 Z → 最近測點（容許 tol，轉為標準）→ 原三角網內插 → 手動
   - 約束：Bowyer-Watson 後逐段強制成邊（刪穿越三角形，兩側以 Anglada 偽多邊形法重三角化）
   - 特徵線頂點（含補點）以 brk:1 暫加在 state.points 尾端；每次重建三角網先剝除，存檔不寫入
   - 地形編輯 V123.ed：flip 交換邊、hide 刪三角形（重建後重放）、z 改高程、del 刪點（直接改測點，可還原）
   - 最小化平坦區域：等高線點（CONT／DENS）三點同高的三角形，先換邊、再於形心加點（n2:1）
*/
const V123 = { brk: [], ed: [], opt: null, segs: [], stat: null, sel: -1, draw: null, mouse: null, us: [], open: false, nid: 1 };
function v123Def() { return { on: true, cross: true, xz: 'avg', minFlat: true, dSup: 2, tol: 2, gap: 30 }; }
function v123Opt() { if (!V123.opt) V123.opt = v123Def(); return V123.opt; }
const V123_TYPES = { std: '標準', wall: '壁面', bndOut: '外邊界', bndHide: '挖空邊界' };
const V123_ZS = { own: '線Z', pt: '測點', tin: '三角網', man: '手動', none: '無' };
function v123Key(x, y) { return Math.round(x * 1000) + ',' + Math.round(y * 1000); }
function v123IsBnd(L) { return L.type === 'bndOut' || L.type === 'bndHide'; }
function v123Survey() { return (state.points || []).filter(p => !p.brk && !p.n2); }

/* ---------- 頂點高程 ---------- */
function v123NearPt(x, y, tol) {
  let best = null, bd = tol;
  for (const p of state.points) { if (p.brk || p.n2) continue; const d = Math.hypot(p.x - x, p.y - y); if (d <= bd) { bd = d; best = p; } }
  return best;
}
function v123ResolveZ(L, force) {   // 依序：線Z → 最近測點 → 三角網 → 無
  const tol = Math.max(0, +v123Opt().tol || 2);
  if (v123IsBnd(L)) return;
  L.pts.forEach(q => {
    if (!force && (q.zs === 'man' || q.zs === 'own' || q.zs === 'pt' || q.zs === 'tin')) return;
    if (q.zs === 'man' && force) return;
    if (Number.isFinite(q.z0) && Math.abs(q.z0) > 1e-6) { q.z = q.z0; q.zs = 'own'; return; }
    const p = v123NearPt(q.x, q.y, tol);
    if (p) { q.x = p.x; q.y = p.y; q.z = p.z; q.zs = 'pt'; return; }
    let z = null; try { z = v123TinZ(q.x, q.y); } catch (e) { }
    if (Number.isFinite(z)) { q.z = +z.toFixed(3); q.zs = 'tin'; } else { q.z = null; q.zs = 'none'; }
  });
}
function v123TinZ(x, y) {   // 只用測點三角形（不含特徵線點）的內插；沒有就用一般內插
  const P = state.points;
  for (const t of state.triangles) {
    const a = P[t.a], b = P[t.b], c = P[t.c]; if (!a || !b || !c || a.brk || b.brk || c.brk) continue;
    const det = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(det) < 1e-9) continue;
    const l1 = ((b.y - c.y) * (x - c.x) + (c.x - b.x) * (y - c.y)) / det, l2 = ((c.y - a.y) * (x - c.x) + (a.x - c.x) * (y - c.y)) / det, l3 = 1 - l1 - l2;
    if (l1 >= -1e-6 && l2 >= -1e-6 && l3 >= -1e-6) return l1 * a.z + l2 * b.z + l3 * c.z;
  }
  return sampleTINElevationRobust(x, y);
}
function v123NewLine(pts, o) {
  const L = Object.assign({ id: V123.nid++, name: '', type: 'std', on: true, src: 'draw', closed: false, wall: { side: 'L', dz: -1 } }, o || {});
  L.pts = pts.map(p => ({ x: +(+p.x).toFixed(3), y: +(+p.y).toFixed(3), z0: Number.isFinite(p.z) && Math.abs(p.z) > 1e-6 ? +p.z : null, z: null, zs: '' }));
  if (!L.name) L.name = (v123IsBnd(L) ? V123_TYPES[L.type] : '特徵線') + L.id;
  v123ResolveZ(L, false);
  return L;
}

/* ---------- 幾何 ---------- */
function v123Orient(ax, ay, bx, by, cx, cy) { return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); }
function v123SegX(a, b, c, d) {   // 兩線段交點參數（嚴格內部），回 {t,u} 或 null
  const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx;
  if (Math.abs(den) < 1e-12) return null;
  const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den;
  if (t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9) return { t, u };
  return null;
}
function v123InPoly(x, y, P) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j]; if (((a.y > y) !== (b.y > y)) && (x < (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1e-12) + a.x)) c = !c; } return c; }
function v123Offset(pts, side, d) {   // 折線平移（左＋）
  const s = side === 'R' ? -1 : 1;
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    return { x: p.x - dy / L * d * s, y: p.y + dx / L * d * s, z: p.z };
  });
}

/* ---------- 重建前：剝除舊特徵線點，加入新點並記下約束段 ---------- */
function v123Strip() { if (state.points && state.points.some(p => p.brk || p.n2)) state.points = state.points.filter(p => !p.brk && !p.n2); }
function v123Before() {
  v123Strip(); V123.segs = []; V123.prep = null;
  const O = v123Opt(), st = { ok: 0, skip: [], warn: [], ptsAdd: 0, n2: 0, ed: 0 }; V123.stat = st;
  if (!O.on || !V123.brk.length || (state.points || []).length < 3) return;
  const dSup = Math.max(0.2, +O.dSup || 2);
  // 1. 各線（含壁面另一條）→ 折線 [{x,y,z}]
  const lines = [];
  V123.brk.forEach((L, li) => {
    if (!L.on) return; if (v123IsBnd(L)) return;
    if (L.pts.length < 2) { st.skip.push(`${L.name}：少於 2 點`); return; }
    if (L.pts.some(q => !Number.isFinite(q.z))) { st.skip.push(`${L.name}：有頂點沒有高程（按「重新取高程」或手動輸入）`); return; }
    const P = L.pts.map(q => ({ x: q.x, y: q.y, z: q.z })); if (L.closed) P.push(Object.assign({}, P[0]));
    lines.push({ li, L, P });
    if (L.type === 'wall') { const W = v123Offset(P, L.wall.side, 0.05).map(p => Object.assign(p, { z: p.z + (+L.wall.dz || 0) })); lines.push({ li, L, P: W, wall: 1 }); }
  });
  // 2. 補點（dSup）
  lines.forEach(ln => {
    const out = [];
    for (let i = 0; i < ln.P.length - 1; i++) {
      const a = ln.P[i], b = ln.P[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(d / dSup));
      for (let k = 0; k < n; k++) { const t = k / n; out.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t }); }
    }
    out.push(ln.P[ln.P.length - 1]); ln.P = out.filter((p, i) => i === 0 || Math.hypot(p.x - out[i - 1].x, p.y - out[i - 1].y) > 1e-3);
  });
  // 3. 線與線交叉（含交在頂點上）：交點加頂點（高程依規則），不允許時略過後加的線
  const segXi = (a, b, c, d) => { const rx = b.x - a.x, ry = b.y - a.y, sx = d.x - c.x, sy = d.y - c.y, den = rx * sy - ry * sx; if (Math.abs(den) < 1e-12) return null; const t = ((c.x - a.x) * sy - (c.y - a.y) * sx) / den, u = ((c.x - a.x) * ry - (c.y - a.y) * rx) / den, e = 1e-7; return t > -e && t < 1 + e && u > -e && u < 1 + e ? { t: Math.min(1, Math.max(0, t)), u: Math.min(1, Math.max(0, u)) } : null; };
  const putV = (P, i, t, x, y) => { if (t < 1e-6) return i; if (t > 1 - 1e-6) return i + 1; P.splice(i + 1, 0, { x, y, z: P[i].z + (P[i + 1].z - P[i].z) * t }); return i + 1; };
  const keep = [];
  lines.forEach(ln => {
    let bad = false; const done = new Set();
    for (const kp of keep) {
      if (kp.li === ln.li) continue;
      for (let i = 0; i < ln.P.length - 1 && !bad; i++) for (let j = 0; j < kp.P.length - 1; j++) {
        const X = segXi(ln.P[i], ln.P[i + 1], kp.P[j], kp.P[j + 1]); if (!X) continue;
        const a = ln.P[i], b = ln.P[i + 1], x = a.x + (b.x - a.x) * X.t, y = a.y + (b.y - a.y) * X.t, key = keep.indexOf(kp) + ':' + Math.round(x * 1000) + ',' + Math.round(y * 1000);
        if (done.has(key)) continue; done.add(key);
        if (!O.cross) { bad = true; break; }
        const zn = a.z + (b.z - a.z) * X.t, c = kp.P[j], d = kp.P[j + 1], zk = c.z + (d.z - c.z) * X.u, z = O.xz === 'first' ? zk : (O.xz === 'last' ? zn : (zn + zk) / 2);
        if (Math.abs(zn - zk) > 0.05) st.warn.push(`${ln.L.name} × ${kp.L.name}：交點高差 ${Math.abs(zn - zk).toFixed(2)} m（${x.toFixed(1)}, ${y.toFixed(1)}）`);
        const ii = putV(ln.P, i, X.t, x, y), jj = putV(kp.P, j, X.u, x, y); ln.P[ii].z = z; kp.P[jj].z = z; if (ii > i) i = ii - 1; break;
      }
      if (bad) break;
    }
    if (bad) st.skip.push(`${ln.L.name}：與其他特徵線交叉（「允許十字特徵線」已關）`); else keep.push(ln);
  });
  // 4. 頂點對應到測點（1 cm 內共用）或新增 brk 點
  const grid = new Map(), G = 0.5, gk = (x, y) => Math.floor(x / G) + ':' + Math.floor(y / G);
  state.points.forEach((p, i) => { const k = gk(p.x, p.y); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); });
  const find = (x, y, r) => { const gx = Math.floor(x / G), gy = Math.floor(y / G); let best = -1, bd = r; for (let ix = gx - 1; ix <= gx + 1; ix++) for (let iy = gy - 1; iy <= gy + 1; iy++) { const A = grid.get(ix + ':' + iy); if (!A) continue; for (const i of A) { const p = state.points[i], d = Math.hypot(p.x - x, p.y - y); if (d <= bd) { bd = d; best = i; } } } return best; };
  const used = new Set();
  keep.forEach(ln => {
    const idx = ln.P.map((q, k) => {
      const end = k === 0 || k === ln.P.length - 1;
      let i = find(q.x, q.y, end ? 0.01 : 0.05);
      if (i < 0) { i = state.points.length; state.points.push({ id: '', x: q.x, y: q.y, z: +q.z.toFixed(3), code: 'BRK', brk: 1 }); const g = gk(q.x, q.y); if (!grid.has(g)) grid.set(g, []); grid.get(g).push(i); st.ptsAdd++; }
      return i;
    });
    for (let k = 0; k < idx.length - 1; k++) if (idx[k] !== idx[k + 1]) V123.segs.push([idx[k], idx[k + 1]]);
    if (!used.has(ln.li)) { used.add(ln.li); st.ok++; }
  });
}

/* ---------- 三角網後：強制約束邊、最小化平坦、邊界、重放編輯 ---------- */
function v123EdgeKey(u, v) { return u < v ? u + '_' + v : v + '_' + u; }
function v123FixTri(t, hs, ma, me) { const P = state.points, pa = P[t.a], pb = P[t.b], pc = P[t.c]; if ((pb.x - pa.x) * (pc.y - pa.y) - (pb.y - pa.y) * (pc.x - pa.x) < 0) { const k = t.b; t.b = t.c; t.c = k; } updateTriangleMetrics(t, hs, ma, me); return t; }
function v123Enforce(hs, ma, me) {
  const T = state.triangles, P = state.points, cons = new Set();
  if (!V123.segs.length) return cons;
  const edges = new Map();   // 邊 → 三角形數（只判斷是否存在）
  const addE = t => [[t.a, t.b], [t.b, t.c], [t.c, t.a]].forEach(([u, v]) => { const k = v123EdgeKey(u, v); edges.set(k, (edges.get(k) || 0) + 1); });
  const delE = t => [[t.a, t.b], [t.b, t.c], [t.c, t.a]].forEach(([u, v]) => { const k = v123EdgeKey(u, v), n = (edges.get(k) || 0) - 1; if (n > 0) edges.set(k, n); else edges.delete(k); });
  T.forEach(addE);
  const inCirc = (p, a, b, c) => inCircumcircle(p, a, b, c);
  let fail = 0;
  const one = (u, v, depth) => {
    if (u === v) return; const key = v123EdgeKey(u, v);
    if (edges.has(key)) { cons.add(key); return; }
    const A = P[u], B = P[v], minx = Math.min(A.x, B.x), maxx = Math.max(A.x, B.x), miny = Math.min(A.y, B.y), maxy = Math.max(A.y, B.y), len = Math.hypot(B.x - A.x, B.y - A.y);
    // 線段上剛好有其他頂點 → 拆成兩段
    const R = [];
    for (let i = 0; i < T.length; i++) {
      const t = T[i]; const a = P[t.a], b = P[t.b], c = P[t.c];
      if (Math.max(a.x, b.x, c.x) < minx || Math.min(a.x, b.x, c.x) > maxx || Math.max(a.y, b.y, c.y) < miny || Math.min(a.y, b.y, c.y) > maxy) continue;
      for (const w of [t.a, t.b, t.c]) { if (w === u || w === v) continue; const W = P[w]; const o = v123Orient(A.x, A.y, B.x, B.y, W.x, W.y) / len; if (Math.abs(o) < 1e-4) { const s = ((W.x - A.x) * (B.x - A.x) + (W.y - A.y) * (B.y - A.y)) / (len * len); if (s > 1e-6 && s < 1 - 1e-6) { if (depth < 50) { one(u, w, depth + 1); one(w, v, depth + 1); } return; } } }
      let hit = false;
      for (const [p, q] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { if (p === u || p === v || q === u || q === v) continue; if (v123SegX(A, B, P[p], P[q])) { hit = true; break; } }
      if (hit) R.push(i);
    }
    if (!R.length) { fail++; return; }
    // 邊界：只出現一次的邊
    const cnt = new Map(), dir = new Map();
    R.forEach(i => { const t = T[i]; [[t.a, t.b], [t.b, t.c], [t.c, t.a]].forEach(([p, q]) => { const k = v123EdgeKey(p, q); cnt.set(k, (cnt.get(k) || 0) + 1); dir.set(k, [p, q]); }); });
    const adj = new Map(); const link = (p, q) => { if (!adj.has(p)) adj.set(p, []); adj.get(p).push(q); };
    cnt.forEach((n, k) => { if (n === 1) { const [p, q] = dir.get(k); link(p, q); link(q, p); } });
    if (!adj.has(u) || !adj.has(v) || adj.get(u).length !== 2) { fail++; return; }
    const walk = first => { const ch = [u]; let prev = u, cur = first, g = 0; while (cur !== v && g++ < 100000) { ch.push(cur); const nx = adj.get(cur); if (!nx || nx.length !== 2) return null; const nn = nx[0] === prev ? nx[1] : nx[0]; prev = cur; cur = nn; } return ch.slice(1); };
    const c1 = walk(adj.get(u)[0]), c2 = walk(adj.get(u)[1]);
    if (!c1 || !c2) { fail++; return; }
    const out = [];
    const tri = (a, b, L) => {
      if (!L.length) return; let ci = 0;
      for (let i = 1; i < L.length; i++) if (inCirc(P[L[i]], P[a], P[b], P[L[ci]])) ci = i;
      tri(a, L[ci], L.slice(0, ci)); tri(L[ci], b, L.slice(ci + 1)); out.push({ a, b, c: L[ci] });
    };
    tri(u, v, c1); tri(u, v, c2);
    if (out.length !== R.length) { fail++; return; }
    R.forEach((i, k) => { delE(T[i]); const nt = v123FixTri(out[k], hs, ma, me); T[i] = nt; addE(nt); });
    if (edges.has(key)) cons.add(key); else fail++;
  };
  V123.segs.forEach(([u, v]) => one(u, v, 0));
  if (fail) V123.stat.warn.push(`有 ${fail} 段特徵線無法強制成三角形邊（重疊或太接近的點），已略過該段`);
  return cons;
}
function v123Adj() { const m = new Map(); state.triangles.forEach((t, i) => [[t.a, t.b, t.c], [t.b, t.c, t.a], [t.c, t.a, t.b]].forEach(([u, v, o]) => { const k = v123EdgeKey(u, v); if (!m.has(k)) m.set(k, []); m.get(k).push({ i, o }); })); return m; }
function v123TryFlip(u, v, hs, ma, me, cons, okFn, adj, dirty) {   // 對調 u-v 共邊；okFn(新兩三角形) 為假則不翻；adj/dirty 可共用（批次）
  adj = adj || v123Adj(); const L = adj.get(v123EdgeKey(u, v)); if (!L || L.length !== 2 || (cons && cons.has(v123EdgeKey(u, v)))) return false;
  if (dirty && (dirty.has(L[0].i) || dirty.has(L[1].i))) return false;
  const P = state.points, o1 = L[0].o, o2 = L[1].o, A = P[o1], B = P[o2], U = P[u], V = P[v];
  const c1 = v123Orient(A.x, A.y, B.x, B.y, U.x, U.y), c2 = v123Orient(A.x, A.y, B.x, B.y, V.x, V.y); if (c1 * c2 >= 0) return false;
  const t1 = { a: o1, b: o2, c: u }, t2 = { a: o2, b: o1, c: v }; if (okFn && !okFn(t1, t2)) return false;
  const T = state.triangles, keep1 = T[L[0].i], keep2 = T[L[1].i];
  Object.assign(keep1, v123FixTri(t1, hs, ma, me)); Object.assign(keep2, v123FixTri(t2, hs, ma, me)); if (dirty) { dirty.add(L[0].i); dirty.add(L[1].i); } return true;
}
function v123MinFlat(hs, ma, me, cons) {
  const P = state.points, C = p => p && (p.code === 'CONT' || p.code === 'DENS') && !p.brk;
  const flat = t => { const a = P[t.a], b = P[t.b], c = P[t.c]; return C(a) && C(b) && C(c) && Math.abs(a.z - b.z) < 1e-6 && Math.abs(a.z - c.z) < 1e-6; };
  const isF = t => { const a = P[t.a], b = P[t.b], c = P[t.c]; return Math.abs(a.z - b.z) < 1e-6 && Math.abs(a.z - c.z) < 1e-6; };
  let flips = 0;
  for (let pass = 0; pass < 3; pass++) {
    let any = false;
    const F = state.triangles.filter(t => !t.hidden && flat(t));
    if (!F.length) break;
    const adj = v123Adj(), dirty = new Set();
    for (const t of F) {
      if (!flat(t)) continue;
      for (const [u, v] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) { if (v123TryFlip(u, v, hs, ma, me, cons, (x, y) => !isF(x) && !isF(y), adj, dirty)) { flips++; any = true; break; } }
    }
    if (!any) break;
  }
  // 剩下的平三角形：形心加點，高程由相鄰非平三角形的平面外插（限 ±1 個等高距）
  const iv = Math.max(0.2, parseFloat((document.getElementById('contMinor') || {}).value) || 1);
  const adj = v123Adj(), add = [];
  state.triangles.forEach((t, ti) => {
    if (t.hidden || !flat(t)) return;
    const a = P[t.a], b = P[t.b], c = P[t.c], gx = (a.x + b.x + c.x) / 3, gy = (a.y + b.y + c.y) / 3, z0 = a.z; let s = 0, n = 0;
    [[t.a, t.b], [t.b, t.c], [t.c, t.a]].forEach(([u, v]) => { const L = adj.get(v123EdgeKey(u, v)) || []; L.forEach(e => { if (e.i === ti) return; const q = state.triangles[e.i]; if (isF(q)) return; const A = P[q.a], B = P[q.b], Cc = P[q.c]; const ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = Cc.x - A.x, vy = Cc.y - A.y, vz = Cc.z - A.z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (Math.abs(nz) < 1e-12) return; s += A.z - (nx * (gx - A.x) + ny * (gy - A.y)) / nz; n++; }); });
    if (!n) return; let z = s / n; z = Math.max(z0 - iv, Math.min(z0 + iv, z)); if (Math.abs(z - z0) < 0.01) return;
    add.push({ ti, x: gx, y: gy, z });
  });
  add.forEach(q => {
    const t = state.triangles[q.ti], i = P.length; P.push({ id: '', x: +q.x.toFixed(3), y: +q.y.toFixed(3), z: +q.z.toFixed(3), code: 'N2', n2: 1 });
    const A = t.a, B = t.b, Cc = t.c; Object.assign(t, v123FixTri({ a: A, b: B, c: i }, hs, ma, me));
    state.triangles.push(v123FixTri({ a: B, b: Cc, c: i }, hs, ma, me), v123FixTri({ a: Cc, b: A, c: i }, hs, ma, me));
  });
  V123.stat.n2 = add.length; V123.stat.n2f = flips;
}
function v123Bounds() {
  const B = V123.brk.filter(L => L.on && v123IsBnd(L) && L.pts.length >= 3); if (!B.length) return;
  const outs = B.filter(L => L.type === 'bndOut'), hides = B.filter(L => L.type === 'bndHide'), P = state.points; let n = 0;
  state.triangles.forEach(t => { const x = (P[t.a].x + P[t.b].x + P[t.c].x) / 3, y = (P[t.a].y + P[t.b].y + P[t.c].y) / 3;
    if ((outs.length && !outs.some(L => v123InPoly(x, y, L.pts))) || hides.some(L => v123InPoly(x, y, L.pts))) { if (!t.hidden) n++; t.hidden = true; t.bnd = 1; } });
  V123.stat.bnd = n;
}
function v123PtIdx(k) { const P = state.points; for (let i = 0; i < P.length; i++) if (v123Key(P[i].x, P[i].y) === k) return i; return -1; }
function v123Replay(hs, ma, me, cons) {
  let n = 0, miss = 0;
  V123.ed.forEach(E => {
    if (!E.on) return;
    if (E.t === 'flip') { const u = v123PtIdx(E.a), v = v123PtIdx(E.b); if (u < 0 || v < 0) { miss++; return; } if (v123TryFlip(u, v, hs, ma, me, cons)) n++; else miss++; }
    else if (E.t === 'hide') { const P = state.points; let hit = false; for (const t of state.triangles) { const a = P[t.a], b = P[t.b], c = P[t.c]; const det = (b.y - c.y) * (a.x - c.x) + (c.x - b.x) * (a.y - c.y); if (Math.abs(det) < 1e-12) continue; const l1 = ((b.y - c.y) * (E.x - c.x) + (c.x - b.x) * (E.y - c.y)) / det, l2 = ((c.y - a.y) * (E.x - c.x) + (a.x - c.x) * (E.y - c.y)) / det; if (l1 >= 0 && l2 >= 0 && l1 + l2 <= 1) { t.hidden = true; t.ed = 1; hit = true; break; } } if (hit) n++; else miss++; }
  });
  V123.stat.ed = n; if (miss) V123.stat.warn.push(`地形編輯有 ${miss} 筆找不到對應的邊／三角形（測點或特徵線已改），未套用`);
}
function v123After(hs, ma, me) {
  const O = v123Opt(); if (!V123.stat) V123.stat = { ok: 0, skip: [], warn: [], ptsAdd: 0, n2: 0, ed: 0 };
  let cons = new Set();
  try { cons = v123Enforce(hs, ma, me); } catch (e) { console.error('v123 enforce', e); V123.stat.warn.push('約束三角網發生錯誤：' + e.message); }
  V123.cons = cons;
  try { if (O.minFlat) v123MinFlat(hs, ma, me, cons); } catch (e) { console.error('v123 minflat', e); }
  try { v123Bounds(); } catch (e) { console.error('v123 bnd', e); }
  try { v123Replay(hs, ma, me, cons); } catch (e) { console.error('v123 replay', e); }
  try { v123UI(); } catch (e) { }
}

/* ---------- 斷面：特徵線交點（offset：左負右正） ---------- */
function v123SecHits(cx, cy, nx, ny, halfL, halfR) {
  const out = []; if (!v123Opt().on) return out;
  const A = { x: cx + nx * halfL, y: cy + ny * halfL }, B = { x: cx - nx * halfR, y: cy - ny * halfR };
  V123.brk.forEach(L => { if (!L.on || v123IsBnd(L) || L.pts.length < 2) return; const P = L.closed ? L.pts.concat([L.pts[0]]) : L.pts;
    for (let i = 0; i < P.length - 1; i++) { const X = v123SegX(A, B, P[i], P[i + 1]); if (!X) continue; const z = Number.isFinite(P[i].z) && Number.isFinite(P[i + 1].z) ? P[i].z + (P[i + 1].z - P[i].z) * X.u : null; out.push({ o: -halfL + X.t * (halfL + halfR), z, L }); } });
  return out;
}
function v123SecOffs(cx, cy, nx, ny, halfL, halfR) { return v123SecHits(cx, cy, nx, ny, halfL, halfR).map(h => h.o); }

/* ---------- 平面繪圖 ---------- */
function v123DrawPlan() {
  if (!V123.brk.length && !V123.draw) return;
  const O = v123Opt();
  ctx.save();
  V123.brk.forEach((L, i) => {
    if (L.pts.length < 1) return; const sel = i === V123.sel;
    ctx.strokeStyle = !L.on || !O.on ? '#64748b' : (L.type === 'wall' ? '#ef4444' : (v123IsBnd(L) ? '#c084fc' : '#fb923c'));
    ctx.lineWidth = sel ? 3 : 1.8; ctx.setLineDash(v123IsBnd(L) ? [8, 4] : [6, 3]);
    ctx.beginPath(); L.pts.forEach((q, k) => { const s = worldToScreen2D(q.x, q.y); if (k === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); }); if (L.closed || v123IsBnd(L)) ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
    if (sel) { ctx.fillStyle = ctx.strokeStyle; ctx.font = '10px "JetBrains Mono"'; L.pts.forEach(q => { const s = worldToScreen2D(q.x, q.y); ctx.fillRect(s.x - 2.5, s.y - 2.5, 5, 5); if (Number.isFinite(q.z)) ctx.fillText(q.z.toFixed(2), s.x + 4, s.y - 4); }); }
  });
  if (V123.draw && V123.draw.pts.length) {
    const D = V123.draw; ctx.strokeStyle = '#fde047'; ctx.lineWidth = 2; ctx.setLineDash([5, 3]); ctx.beginPath();
    D.pts.forEach((q, k) => { const s = worldToScreen2D(q.x, q.y); if (k === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
    if (V123.mouse) { const s = worldToScreen2D(V123.mouse.x, V123.mouse.y); ctx.lineTo(s.x, s.y); } ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#fde047'; D.pts.forEach(q => { const s = worldToScreen2D(q.x, q.y); ctx.beginPath(); ctx.arc(s.x, s.y, 3.5, 0, Math.PI * 2); ctx.fill(); });
  }
  // 地形編輯：刪三角形以紅叉標示
  ctx.strokeStyle = '#f87171'; ctx.lineWidth = 1.4;
  V123.ed.forEach(E => { if (E.t !== 'hide' || !E.on) return; const s = worldToScreen2D(E.x, E.y); ctx.beginPath(); ctx.moveTo(s.x - 4, s.y - 4); ctx.lineTo(s.x + 4, s.y + 4); ctx.moveTo(s.x + 4, s.y - 4); ctx.lineTo(s.x - 4, s.y + 4); ctx.stroke(); });
  ctx.restore();
}

/* ---------- 工具（滑鼠） ---------- */
const V123_TIPS = {
  V123_DRAW: '✏️【畫特徵線】左鍵依序點頂點（靠近測點 8 px 內自動鎖點取高程），右鍵／Enter／雙擊完成，Esc 取消。',
  V123_BND: '⬡【畫邊界】左鍵依序點封閉邊界頂點，右鍵／Enter 完成。',
  V123_PICK: '🎯【點選 DXF 線】點一下 DXF 底圖上的線，轉成特徵線（Z＝0 的線自動取最近測點高程）。',
  V123_TRI: '✂【刪三角形】點一下要刪除（隱藏）的三角形；重建三角網後仍會保留。',
  V123_PT: '📍【改測點】點一下測點：輸入新高程，或清空後確定＝刪除此點。'
};
function v123Tool(t, o) {
  V123.draw = null; setTool(t); V123.toolOpt = o || {};
  if (t === 'V123_DRAW' || t === 'V123_BND') V123.draw = { pts: [], type: t === 'V123_BND' ? (o && o.type) || 'bndOut' : 'std' };
  const el = document.getElementById('hudToolTip'); if (el) el.innerHTML = V123_TIPS[t] || ''; requestRedraw();
}
function v123SnapPt(w, px) { const P = state.points; let best = null, bd = px; for (const p of P) { if (p.brk || p.n2) continue; const s = worldToScreen2D(p.x, p.y), m = worldToScreen2D(w.x, w.y), d = Math.hypot(s.x - m.x, s.y - m.y); if (d < bd) { bd = d; best = p; } } return best; }
function v123Finish() {
  const D = V123.draw; if (!D) return; const need = D.type === 'std' ? 2 : 3;
  if (D.pts.length >= need) { pushUndoSnapshot(); const L = v123NewLine(D.pts, { type: D.type, src: 'draw', closed: false }); V123.brk.push(L); V123.sel = V123.brk.length - 1; updateStatus(`已加入 ${L.name}（${L.pts.length} 點）。`); v123Rebuild(); }
  V123.draw = { pts: [], type: D.type }; requestRedraw();
}
function v123WorldFromEvent(e) { const cv = document.getElementById('cadCanvas'), r = cv.getBoundingClientRect(); return screenToWorld2D(e.clientX - r.left, e.clientY - r.top); }
function v123PickCad(w) {
  let best = null, bd = 8; const m = worldToScreen2D(w.x, w.y);
  (state.rawCadPolys || []).forEach(poly => { const P = poly.pts; for (let k = 0; k < P.length - 1; k++) { const a = worldToScreen2D(P[k].x, P[k].y), b = worldToScreen2D(P[k + 1].x, P[k + 1].y), d = distToSegment(m.x, m.y, a.x, a.y, b.x, b.y); if (d < bd) { bd = d; best = poly; } } });
  return best;
}
function v123Down(e) {
  const t = state.activeTool; if (!/^V123_/.test(t) || state.viewMode !== '2D') return;
  const cv = document.getElementById('cadCanvas'); if (e.target !== cv || e.button === 1) return;
  e.stopImmediatePropagation(); e.preventDefault();
  const w = v123WorldFromEvent(e);
  if (e.button === 2) { if (V123.draw) v123Finish(); return; }
  if (t === 'V123_DRAW' || t === 'V123_BND') { const p = t === 'V123_DRAW' ? v123SnapPt(w, 8) : null; V123.draw.pts.push(p ? { x: p.x, y: p.y, z: p.z } : { x: w.x, y: w.y, z: null }); if (e.detail >= 2) v123Finish(); requestRedraw(); return; }
  if (t === 'V123_PICK') { const poly = v123PickCad(w); if (!poly) { updateStatus('附近沒有 DXF 線（8 px 內）。'); return; } v123AddPolys([poly], 'dxf:' + poly.layer); return; }
  if (t === 'V123_TRI') { const z = sampleTINElevation(w.x, w.y); if (z === null) { updateStatus('這裡沒有三角形。'); return; } pushUndoSnapshot(); V123.ed.push({ t: 'hide', x: +w.x.toFixed(3), y: +w.y.toFixed(3), on: true }); v123Rebuild(); updateStatus('已刪除（隱藏）此三角形，記入地形編輯清單。'); return; }
  if (t === 'V123_PT') { const p = v123SnapPt(w, 10); if (!p) { updateStatus('附近沒有測點（10 px 內）。'); return; } const s = prompt(`測點 ${p.id || ''}（${p.x.toFixed(2)}, ${p.y.toFixed(2)}）高程 ${p.z.toFixed(3)}\n輸入新高程；清空後按確定＝刪除此點：`, p.z.toFixed(3)); if (s === null) return;
    pushUndoSnapshot(); const k = v123Key(p.x, p.y);
    if (s.trim() === '') { V123.ed.push({ t: 'del', k, p: Object.assign({}, p), on: true }); state.points = state.points.filter(q => q !== p); onPointsUpdated(`已刪除測點 ${p.id || ''}（地形編輯清單可還原）。`); }
    else { const z = parseFloat(s); if (!Number.isFinite(z)) return; V123.ed.push({ t: 'z', k, z0: p.z, z, on: true }); p.z = +z.toFixed(3); onPointsUpdated(`已改測點高程 ${z.toFixed(3)}（地形編輯清單可還原）。`); }
    return; }
}
function v123Rebuild() { try { onPointsUpdated(); } catch (e) { console.error(e); } requestRedraw(); }

/* ---------- 新增特徵線的各種來源 ---------- */
function v123AddPolys(polys, src, type) {
  if (!polys.length) return; pushUndoSnapshot(); let n = 0;
  polys.forEach(poly => { const P = poly.pts.filter((q, i) => i === 0 || Math.hypot(q.x - poly.pts[i - 1].x, q.y - poly.pts[i - 1].y) > 1e-3); if (P.length < 2) return;
    const closed = P.length > 2 && Math.hypot(P[0].x - P[P.length - 1].x, P[0].y - P[P.length - 1].y) < 1e-3; if (closed) P.pop();
    const L = v123NewLine(P, { type: type || 'std', src, closed: closed && !v123IsBnd({ type }), name: (src.replace(/^dxf:/, '') + '-' + V123.nid) }); V123.brk.push(L); n++; });
  V123.sel = V123.brk.length - 1; v123Rebuild(); updateStatus(`已加入 ${n} 條特徵線（${src}）。`);
}
function v123AddLayer(lyr, type) { const P = (state.rawCadPolys || []).filter(p => p.layer === lyr && p.pts.length >= 2); if (!P.length) { updateStatus('此圖層沒有線。'); return; } v123AddPolys(P, 'dxf:' + lyr, type); }
function v123Codes() { const S = new Map(); v123Survey().forEach(p => { const c = p.code; if (!c || /^(CONT|DENS|TEXT_Z|BRK|N2|ADD|PT)$/.test(c)) return; S.set(c, (S.get(c) || 0) + 1); }); return [...S.entries()].filter(e => e[1] >= 2); }
function v123AddCode(code) {
  const gap = Math.max(1, +v123Opt().gap || 30), num = p => { const m = String(p.id || '').match(/\d+/); return m ? +m[0] : NaN; };
  const P = v123Survey().map((p, i) => ({ p, i })).filter(o => o.p.code === code).sort((a, b) => { const x = num(a.p), y = num(b.p); return Number.isFinite(x) && Number.isFinite(y) && x !== y ? x - y : a.i - b.i; }).map(o => o.p);
  const groups = []; let cur = [];
  P.forEach(p => { if (cur.length && Math.hypot(p.x - cur[cur.length - 1].x, p.y - cur[cur.length - 1].y) > gap) { groups.push(cur); cur = []; } cur.push(p); }); if (cur.length) groups.push(cur);
  const polys = groups.filter(g => g.length >= 2).map(g => ({ pts: g.map(p => ({ x: p.x, y: p.y, z: p.z })) }));
  if (!polys.length) { updateStatus('此代碼的測點不足以連線。'); return; } v123AddPolys(polys, 'code:' + code);
}
function v123ForceFlat(ia, ib) {   // 兩條路邊線強制橫向水平：同斷面兩邊取平均
  const A = V123.brk[ia], B = V123.brk[ib]; if (!A || !B || ia === ib) { updateStatus('請選兩條不同的特徵線。'); return; }
  pushUndoSnapshot();
  const proj = (q, L) => { let best = null; for (let i = 0; i < L.pts.length - 1; i++) { const a = L.pts[i], b = L.pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)), d = Math.hypot(a.x + dx * t - q.x, a.y + dy * t - q.y); if (!best || d < best.d) best = { d, z: a.z + (b.z - a.z) * t }; } return best; };
  const za = A.pts.map(q => { const r = proj(q, B); return r && Number.isFinite(r.z) && Number.isFinite(q.z) ? (q.z + r.z) / 2 : q.z; });
  const zb = B.pts.map(q => { const r = proj(q, A); return r && Number.isFinite(r.z) && Number.isFinite(q.z) ? (q.z + r.z) / 2 : q.z; });
  A.pts.forEach((q, i) => { q.z = +za[i].toFixed(3); q.zs = 'man'; }); B.pts.forEach((q, i) => { q.z = +zb[i].toFixed(3); q.zs = 'man'; });
  v123Rebuild(); updateStatus(`已將 ${A.name}、${B.name} 同斷面高程取平均（強制橫向水平）。`);
}

/* ---------- 側欄卡片 ---------- */
function v123Set(k, v) { const O = v123Opt(); pushUndoSnapshot(); if (k === 'dSup' || k === 'tol' || k === 'gap') O[k] = Math.max(0.1, +v || v123Def()[k]); else if (k === 'xz') O.xz = v; else O[k] = !!v; v123Rebuild(); }
function v123LSet(i, k, v) { const L = V123.brk[i]; if (!L) return; pushUndoSnapshot();
  if (k === 'on') L.on = !!v; else if (k === 'name') L.name = String(v).slice(0, 40) || L.name; else if (k === 'type') { L.type = v; v123ResolveZ(L, false); } else if (k === 'side') L.wall.side = v; else if (k === 'dz') L.wall.dz = +v || 0; else if (k === 'del') { V123.brk.splice(i, 1); V123.sel = -1; }
  v123Rebuild(); }
function v123PSet(i, j, v) { const L = V123.brk[i]; if (!L || !L.pts[j]) return; pushUndoSnapshot(); const z = parseFloat(v); if (Number.isFinite(z)) { L.pts[j].z = z; L.pts[j].zs = 'man'; } else { L.pts[j].zs = ''; v123ResolveZ(L, false); } v123Rebuild(); }
function v123ReZ(i) { const L = V123.brk[i]; if (!L) return; pushUndoSnapshot(); L.pts.forEach(q => { if (q.zs !== 'man') q.zs = ''; }); v123ResolveZ(L, true); v123Rebuild(); updateStatus(`${L.name} 已重新取高程。`); }
function v123EdSet(i, k) { const E = V123.ed[i]; if (!E) return; pushUndoSnapshot();
  if (k === 'on' && (E.t === 'flip' || E.t === 'hide')) E.on = !E.on;
  else if (k === 'undo' || k === 'del') {
    if (E.t === 'z' && E.on) { const j = v123PtIdx(E.k); if (j >= 0) state.points[j].z = E.z0; }
    if (E.t === 'del' && E.on) state.points.push(Object.assign({}, E.p));
    V123.ed.splice(i, 1);
  }
  v123Rebuild(); }
function v123Sel(i) { V123.sel = V123.sel === i ? -1 : i; const L = V123.brk[i]; if (L && V123.sel === i && L.pts.length) { let x = 0, y = 0; L.pts.forEach(q => { x += q.x; y += q.y; }); try { focusWorldPos(x / L.pts.length, y / L.pts.length); } catch (e) { } } v123UI(); requestRedraw(); }
function v123UI() {
  const host = document.getElementById('tab-tin'); if (!host) return;
  let box = document.getElementById('v123card'); if (!box) { box = document.createElement('div'); box.id = 'v123card'; box.className = 'sec-card folded'; host.appendChild(box); }
  const wasOpen = !box.classList.contains('folded'), O = v123Opt(), S = V123.stat || { ok: 0, skip: [], warn: [] }, esc = s => (typeof escAttr === 'function' ? escAttr(s) : String(s));
  const layers = [...new Set((state.rawCadPolys || []).map(p => p.layer))].sort(), codes = v123Codes();
  const lines = V123.brk.filter(L => !v123IsBnd(L));
  const rows = V123.brk.map((L, i) => {
    const zs = {}; L.pts.forEach(q => zs[q.zs || 'none'] = (zs[q.zs || 'none'] || 0) + 1);
    const zsTxt = v123IsBnd(L) ? '—' : Object.entries(zs).map(([k, n]) => `${V123_ZS[k] || k}${n}`).join(' ');
    const sel = i === V123.sel;
    return `<tr style="${sel ? 'background:rgba(251,146,60,.18);' : ''}"><td><input type="checkbox"${L.on ? ' checked' : ''} onchange="v123LSet(${i},'on',this.checked)"></td>
      <td><a href="#" onclick="v123Sel(${i});return false;" style="color:var(--cad-amber);">${esc(L.name)}</a></td>
      <td><select class="input-select" style="font-size:10px;" onchange="v123LSet(${i},'type',this.value)">${Object.entries(V123_TYPES).map(([k, t]) => `<option value="${k}"${k === L.type ? ' selected' : ''}>${t}</option>`).join('')}</select></td>
      <td>${L.pts.length}</td><td style="font-size:9.5px;">${zsTxt}</td>
      <td style="white-space:nowrap;">${v123IsBnd(L) ? '' : `<button class="btn" style="padding:0 4px;" title="重新取高程（線Z→最近測點→三角網；手動值保留）" onclick="v123ReZ(${i})">Z</button>`}<button class="btn" style="padding:0 4px;" title="刪除" onclick="v123LSet(${i},'del')">✕</button></td></tr>
      ${sel && L.type === 'wall' ? `<tr><td></td><td colspan="5">牆腳在 <select class="input-select" onchange="v123LSet(${i},'side',this.value)"><option value="L"${L.wall.side === 'L' ? ' selected' : ''}>左側</option><option value="R"${L.wall.side === 'R' ? ' selected' : ''}>右側</option></select>（沿畫線方向），高差 <input class="input-num" type="number" step="0.1" style="width:52px;" value="${L.wall.dz}" onchange="v123LSet(${i},'dz',this.value)"> m（牆腳－牆頂，負＝往下）</td></tr>` : ''}
      ${sel && !v123IsBnd(L) ? `<tr><td></td><td colspan="5"><div style="max-height:150px;overflow:auto;"><table style="width:100%;font-size:10px;"><tr><th>#</th><th>X</th><th>Y</th><th>Z</th><th>來源</th></tr>${L.pts.map((q, j) => `<tr><td>${j + 1}</td><td>${q.x.toFixed(2)}</td><td>${q.y.toFixed(2)}</td><td><input class="vip-in" style="width:62px;${q.zs === 'man' ? 'color:var(--cad-amber);' : ''}" value="${Number.isFinite(q.z) ? q.z.toFixed(3) : ''}" onchange="v123PSet(${i},${j},this.value)"></td><td>${V123_ZS[q.zs] || '—'}</td></tr>`).join('')}</table></div></td></tr>` : ''}`;
  }).join('');
  const edRows = V123.ed.map((E, i) => { const T = { flip: '交換邊', hide: '刪三角形', z: '改高程', del: '刪點' }[E.t]; const d = E.t === 'z' ? `${(+E.z0).toFixed(3)} → ${(+E.z).toFixed(3)}` : (E.t === 'del' ? `${E.p.id || ''} z=${(+E.p.z).toFixed(2)}` : (E.t === 'hide' ? `(${E.x.toFixed(1)}, ${E.y.toFixed(1)})` : ''));
    return `<tr><td>${E.t === 'flip' || E.t === 'hide' ? `<input type="checkbox"${E.on ? ' checked' : ''} onchange="v123EdSet(${i},'on')">` : ''}</td><td>${i + 1}. ${T}</td><td style="font-size:9.5px;">${d}</td><td><button class="btn" style="padding:0 4px;" title="${E.t === 'z' || E.t === 'del' ? '還原並移除' : '移除'}" onclick="v123EdSet(${i},'del')">${E.t === 'z' || E.t === 'del' ? '↩' : '✕'}</button></td></tr>`; }).join('');
  const lineOpts = V123.brk.map((L, i) => v123IsBnd(L) ? '' : `<option value="${i}">${esc(L.name)}</option>`).join('');
  box.innerHTML = `<div class="sec-title" style="cursor:pointer;" onclick="this.parentNode.classList.toggle('folded');V123.open=!this.parentNode.classList.contains('folded');"><span>〰 特徵線／地形編輯</span><span style="font-size:10px;color:var(--text-muted);margin-left:auto;">${V123.brk.length ? `${S.ok || 0} 條套用` : ''}</span></div>
  <div style="font-size:11px;display:flex;flex-direction:column;gap:4px;">
    <div style="color:var(--text-muted);">特徵線（Civil 3D 的 Breakline）：線的每一段強制成為三角形的邊，三角網不會跨過路邊、溝底、坡趾。</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
      <label><input type="checkbox" id="v123On"${O.on ? ' checked' : ''} onchange="v123Set('on',this.checked)"> 套用特徵線</label>
      <label><input type="checkbox" id="v123Cross"${O.cross ? ' checked' : ''} onchange="v123Set('cross',this.checked)"> 允許十字特徵線</label>
      <span>交點高程</span><select class="input-select" onchange="v123Set('xz',this.value)"><option value="avg"${O.xz === 'avg' ? ' selected' : ''}>平均</option><option value="first"${O.xz === 'first' ? ' selected' : ''}>先加入者</option><option value="last"${O.xz === 'last' ? ' selected' : ''}>後加入者</option></select>
    </div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
      <span>補點距離</span><input class="input-num" type="number" step="0.5" style="width:44px;" value="${O.dSup}" onchange="v123Set('dSup',this.value)"><span>m</span>
      <span>鄰近測點容許</span><input class="input-num" type="number" step="0.5" style="width:44px;" value="${O.tol}" onchange="v123Set('tol',this.value)"><span>m</span>
    </div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;">
      <button class="btn amber" onclick="v123Tool('V123_DRAW')" title="平面上畫特徵線，靠近測點自動鎖點">✏️ 畫特徵線</button>
      <button class="btn" onclick="v123Tool('V123_PICK')" title="點一下 DXF 底圖的線">🎯 點選 DXF 線</button>
    </div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
      <span>依圖層</span><select class="input-select" id="v123Lyr" style="max-width:130px;">${layers.map(l => `<option>${esc(l)}</option>`).join('')}</select><button class="btn" onclick="v123AddLayer(document.getElementById('v123Lyr').value)"${layers.length ? '' : ' disabled'}>加入整層</button>
    </div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
      <span>測點代碼連線</span><select class="input-select" id="v123Code">${codes.map(c => `<option value="${esc(c[0])}">${esc(c[0])}（${c[1]}）</option>`).join('')}</select><button class="btn" onclick="v123AddCode(document.getElementById('v123Code').value)"${codes.length ? '' : ' disabled title="測點沒有描述碼"'}>連線</button>
      <span>斷開距離</span><input class="input-num" type="number" style="width:40px;" value="${O.gap}" onchange="v123Set('gap',this.value)"><span>m</span>
    </div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;">
      <button class="btn" onclick="v123Tool('V123_BND',{type:'bndOut'})" title="三角網只保留邊界內">⬡ 畫外邊界</button>
      <button class="btn" onclick="v123Tool('V123_BND',{type:'bndHide'})" title="邊界內的三角形不用（挖空）">⬡ 畫挖空邊界</button>
    </div>
    ${V123.brk.length ? `<table style="width:100%;font-size:10.5px;border-collapse:collapse;"><tr><th></th><th style="text-align:left;">名稱</th><th>種類</th><th>點</th><th style="text-align:left;">高程來源</th><th></th></tr>${rows}</table>` : '<div style="color:var(--text-muted);">尚無特徵線。</div>'}
    ${lines.length >= 2 ? `<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;"><span>強制橫向水平</span><select class="input-select" id="v123FA">${lineOpts}</select><select class="input-select" id="v123FB">${lineOpts.replace('<option value="' + V123.brk.indexOf(lines[1]) + '">', '<option value="' + V123.brk.indexOf(lines[1]) + '" selected>')}</select><button class="btn" onclick="v123ForceFlat(+document.getElementById('v123FA').value,+document.getElementById('v123FB').value)" title="兩條路邊線同斷面高程取平均（預設不做，實測高程優先）">套用</button></div>` : ''}
    ${V123.brk.length ? `<div style="font-size:10.5px;">已套用 <b>${S.ok || 0}</b> 條（加點 ${S.ptsAdd || 0}）${S.skip && S.skip.length ? `、略過 <b style="color:var(--cad-red);">${S.skip.length}</b> 條` : ''}${S.bnd ? `、邊界隱藏 ${S.bnd} 個三角形` : ''}</div>` : ''}
    ${(S.skip || []).concat(S.warn || []).map(t => `<div style="color:var(--cad-red);font-size:10px;">⚠ ${esc(t)}</div>`).join('')}
    <div style="border-top:1px solid var(--border-color,#334155);margin-top:2px;padding-top:4px;font-weight:600;">地形編輯</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;">
      <button class="btn" onclick="setTool('FLIP')" title="點兩三角形共邊對調對角線（特徵線邊不可換）">🔄 交換邊</button>
      <button class="btn" onclick="v123Tool('V123_TRI')">✂ 刪三角形</button>
      <button class="btn" onclick="v123Tool('V123_PT')">📍 改測點高程／刪點</button>
      <button class="btn" onclick="setTool('ADD_PT')">➕ 補高程點</button>
    </div>
    <label title="等高線轉地形時，溪谷與山脊三點同高的平三角形：先換邊，再於形心加點（高程由兩側坡面外插）"><input type="checkbox" id="v123MinFlat"${O.minFlat ? ' checked' : ''} onchange="v123Set('minFlat',this.checked)"> 最小化平坦區域${O.minFlat && V123.stat ? `（換邊 ${V123.stat.n2f || 0}、加點 ${V123.stat.n2 || 0}）` : ''}</label>
    ${V123.ed.length ? `<table style="width:100%;font-size:10.5px;">${edRows}</table><div style="color:var(--text-muted);font-size:10px;">交換邊、刪三角形在每次重建三角網後依序重放，可取消勾選；改高程、刪點直接改測點，按 ↩ 還原。</div>` : ''}
  </div>`;
  if (wasOpen || V123.open) box.classList.remove('folded');
}

/* ---------- DXF ---------- */
function v123Dxf(D) {
  if (V123.pkg || !v123Opt().on) return;
  V123.brk.forEach(L => { if (!L.on || L.pts.length < 2) return; const lay = v123IsBnd(L) ? 'TIN_BOUNDARY' : 'TIN_BREAKLINE', col = v123IsBnd(L) ? 6 : (L.type === 'wall' ? 1 : 30);
    const P = (L.closed || v123IsBnd(L)) ? L.pts.concat([L.pts[0]]) : L.pts;
    for (let i = 0; i < P.length - 1; i++) D.line(P[i].x, P[i].y, Number.isFinite(P[i].z) ? P[i].z : 0, P[i + 1].x, P[i + 1].y, Number.isFinite(P[i + 1].z) ? P[i + 1].z : 0, lay, col); });
}

/* ---------- 掛上 ---------- */
// 專案存讀（載入時立即掛上，自動存檔基準才會包含 v123）：特徵線點不寫入 points
  try { const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { if (o.data && Array.isArray(o.data.points)) o.data.points = o.data.points.filter(p => !p.brk && !p.n2); o.data.v123 = { brk: JSON.parse(JSON.stringify(V123.brk)), ed: JSON.parse(JSON.stringify(V123.ed)), opt: Object.assign({}, v123Opt()), nid: V123.nid }; } catch (e) { } return o; };
    const _ap = applyProject; applyProject = function (obj) { try { const Z = obj && obj.data && obj.data.v123; V123.brk = Z && Z.brk ? Z.brk : []; V123.ed = Z && Z.ed ? Z.ed : []; V123.opt = Object.assign(v123Def(), Z && Z.opt ? Z.opt : { minFlat: false }); V123.nid = (Z && Z.nid) || (V123.brk.length + 1); V123.sel = -1; V123.draw = null; if (obj && obj.data && Array.isArray(obj.data.points)) obj.data.points = obj.data.points.filter(p => !p.brk && !p.n2); } catch (e) { } return _ap.apply(this, arguments); }; } catch (e) { console.error('v123 proj', e); }
window.addEventListener('load', () => {
  try { const _op = onPointsUpdated; onPointsUpdated = function () { v123Strip(); return _op.apply(this, arguments); }; } catch (e) { console.error('v123 opu', e); }
  try { const _dp = dzDrawPlan; dzDrawPlan = function () { const r = _dp.apply(this, arguments); try { v123DrawPlan(); } catch (e) { console.error('v123 draw', e); } return r; }; } catch (e) { console.error('v123 plan', e); }
  try { const _dd = dzDxfPlan; dzDxfPlan = function (D) { const r = _dd.apply(this, arguments); try { v123Dxf(D); } catch (e) { console.error('v123 dxf', e); } return r; }; } catch (e) { }
  try { const _bf = buildFullDXF; buildFullDXF = function () { const o = arguments[0], was = V123.pkg; V123.pkg = !!(o && (o.only || o.hook)); try { return _bf.apply(this, arguments); } finally { V123.pkg = was; } }; } catch (e) { }
  // 交換邊：特徵線邊不可換；成功的記入編輯清單（重建後重放）
  try { const _fl = flipSharedEdge; flipSharedEdge = function (E) {
      if (V123.cons && V123.cons.has(v123EdgeKey(E.u, E.v))) { updateStatus('⚠️ 這條邊是特徵線，不能交換。'); return; }
      const t1 = state.triangles[E.t1Idx], before = t1 ? [t1.a, t1.b, t1.c].join() : ''; const P = state.points, ka = v123Key(P[E.u].x, P[E.u].y), kb = v123Key(P[E.v].x, P[E.v].y);
      pushUndoSnapshot(); const r = _fl.apply(this, arguments);
      if (t1 && [t1.a, t1.b, t1.c].join() !== before) { V123.ed.push({ t: 'flip', a: ka, b: kb, on: true }); try { v123UI(); } catch (e) { } }
      return r; }; } catch (e) { console.error('v123 flip', e); }
  // 橫斷面：特徵線交點小三角＋高程
  try { const _dc = rvDrawCross; rvDrawCross = function (sec, sx, sy) { const r = _dc.apply(this, arguments);
      try { if (!V123.brk.length || !sec.samples || sec.samples.length < 2) return r; const S = sec.samples, hl = -S[0].offset, hr = S[S.length - 1].offset, hw = Math.max(1e-6, hl), nx = (sec.lx - sec.cx) / hw, ny = (sec.ly - sec.cy) / hw;
        const H = v123SecHits(sec.cx, sec.cy, nx, ny, hl, hr); if (!H.length) return r; const m = ctx.getTransform(), u = 1 / Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1));
        ctx.save(); ctx.font = `${9.5 * u}px "JetBrains Mono"`; ctx.textAlign = 'center';
        H.forEach(h => { const z = Number.isFinite(h.z) ? h.z : secInterp(sec, h.o, 'groundZ'); if (!Number.isFinite(z)) return; const x = sx(h.o), y = sy(z); ctx.fillStyle = h.L.type === 'wall' ? '#ef4444' : '#fb923c'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4 * u, y + 7 * u); ctx.lineTo(x + 4 * u, y + 7 * u); ctx.closePath(); ctx.fill(); ctx.fillText(z.toFixed(2), x, y + 17 * u); });
        ctx.restore(); } catch (e) { console.error('v123 cross', e); } return r; }; } catch (e) { console.error('v123 cross hook', e); }
  // 復原
  try { const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { const r = _pu.apply(this, arguments); V123.us.push(JSON.stringify({ brk: V123.brk, ed: V123.ed, opt: v123Opt() })); if (V123.us.length > state.undoStack.length) V123.us.splice(0, V123.us.length - state.undoStack.length); return r; };
    const _un = undoLastAction; undoLastAction = function () { const had = state.undoStack.length > 0, s = had && V123.us.length ? V123.us.pop() : undefined; if (s !== undefined) { const o = JSON.parse(s); V123.brk = o.brk; V123.ed = o.ed; V123.opt = o.opt; V123.sel = -1; } return _un.apply(this, arguments); }; } catch (e) { console.error('v123 undo', e); }
  try { const _s = switchSideTab; switchSideTab = function (id) { const r = _s.apply(this, arguments); if (id === 'tab-tin') try { v123UI(); } catch (e) { } return r; }; } catch (e) { }
  try { const _st = setTool; setTool = function (t) { if (!/^V123_/.test(t)) V123.draw = null; return _st.apply(this, arguments); }; } catch (e) { }
  window.addEventListener('mousedown', v123Down, true);
  window.addEventListener('contextmenu', e => { if (/^V123_/.test(state.activeTool) && e.target && e.target.id === 'cadCanvas') e.preventDefault(); }, true);
  window.addEventListener('mousemove', e => { if (!V123.draw) return; const cv = document.getElementById('cadCanvas'); if (e.target !== cv) return; V123.mouse = v123WorldFromEvent(e); requestRedraw(); }, true);
  window.addEventListener('keydown', e => { if (!/^V123_/.test(state.activeTool)) return; if (e.key === 'Enter' && V123.draw) { e.preventDefault(); v123Finish(); } else if (e.key === 'Escape') { V123.draw = null; setTool('PAN'); } }, true);
  setTimeout(() => { try { v123UI(); } catch (e) { } }, 350);
});
