/* ============================================================================
   v9.4 HEC-RAS 對接（hecmod.js，接在最後；讀檔器 h5mini.js 在前）
   A 匯入斷面：讀 *.g01（固定欄寬）→ 主流（預設 River 1，含匯流下游河段）的河道中心線、斷面剖線、地面線、
     糙度 n、岸點、堤點、主槽距離；可「以 HEC 河道中心線建立中心線」「在 HEC 斷面位置加樁（含斜交角）」
     「改用 HEC 地面線」。預設只疊圖參考（另一色虛線），不取代 DiZhu 地形；堤點只標示，不當計畫護岸。
   B 多重現期：讀 *.f02（剖面名稱、流量位置、上下游邊界）→ 水力卡剖面清單、Q 分段、邊界；
     讀 *.p02.hdf（HEC-RAS 計算結果）→ 有結果時以 HEC 水位為準，DiZhu 自算列為對照（差值、統計）。
   座標：TWD97 TM2（與 g01 相同，不轉換）。支流（River 2）不匯入：DiZhu 一次算一條。
   ============================================================================ */
const HEC = { store: {}, id: 0, poly: null, polySig: '' };
state.hec = null;
const HEC_COL = '#f97316', HEC_DXFC = 30;

/* ---------------- 讀檔 ---------------- */
function hecParseG01(txt) {
  const L = String(txt).replace(/\r/g, '').split('\n'), out = { title: '', reaches: [], junc: [] }; let R = null, X = null, J = null;
  const fw = (lines, w, n) => { const v = []; for (const ln of lines) for (let p = 0; p < ln.length; p += w) { const s = ln.substr(p, w).trim(); v.push(s === '' ? NaN : parseFloat(s)); } return v.slice(0, n); };
  const rowsOf = (i, n, per) => L.slice(i + 1, i + 1 + Math.ceil(n / per));
  for (let i = 0; i < L.length; i++) {
    const ln = L[i];
    if (/^Geom Title=/.test(ln)) out.title = ln.slice(11).trim();
    else if (/^Junct Name=/.test(ln)) { J = { name: ln.slice(11).trim(), up: [], dn: null, len: [] }; out.junc.push(J); R = X = null; }
    else if (J && /^Up River,Reach=/.test(ln)) { const a = ln.slice(15).split(','); J.up.push([a[0].trim(), (a[1] || '').trim()]); }
    else if (J && /^Dn River,Reach=/.test(ln)) { const a = ln.slice(15).split(','); J.dn = [a[0].trim(), (a[1] || '').trim()]; }
    else if (J && /^Junc L&A=/.test(ln)) J.len.push(parseFloat(ln.slice(9).split(',')[0]));
    else if (/^River Reach=/.test(ln)) { J = null; const a = ln.slice(12).split(','); R = { river: a[0].trim(), reach: (a[1] || '').trim(), xy: [], xs: [] }; out.reaches.push(R); X = null; }
    else if (R && /^Reach XY=/.test(ln)) { const n = parseInt(ln.slice(9)), rows = rowsOf(i, n * 2, 4), v = fw(rows, 16, n * 2); for (let j = 0; j < n; j++) R.xy.push([v[2 * j], v[2 * j + 1]]); i += rows.length; }
    else if (R && /^Type RM Length L Ch R =/.test(ln)) { const a = ln.split('=')[1].split(','), ty = parseInt(a[0]); X = { type: ty, rs: (a[1] || '').trim(), len: [parseFloat(a[2]), parseFloat(a[3]), parseFloat(a[4])], cut: [], se: [], mann: [], bank: null, levee: {}, exp: 0.3, cntr: 0.1 }; if (ty === 1) R.xs.push(X); else X = null; }
    else if (X && /^XS GIS Cut Line=/.test(ln)) { const n = parseInt(ln.split('=')[1]), rows = rowsOf(i, n * 2, 4), v = fw(rows, 16, n * 2); for (let j = 0; j < n; j++) X.cut.push([v[2 * j], v[2 * j + 1]]); i += rows.length; }
    else if (X && /^#Sta\/Elev=/.test(ln)) { const n = parseInt(ln.split('=')[1]), rows = rowsOf(i, n * 2, 10), v = fw(rows, 8, n * 2); for (let j = 0; j < n; j++) X.se.push([v[2 * j], v[2 * j + 1]]); i += rows.length; }
    else if (X && /^#Mann=/.test(ln)) { const n = parseInt(ln.split('=')[1]), rows = rowsOf(i, n * 3, 9), v = fw(rows, 8, n * 3); for (let j = 0; j < n; j++) X.mann.push([v[3 * j], v[3 * j + 1]]); i += rows.length; }
    else if (X && /^Bank Sta=/.test(ln)) X.bank = ln.slice(9).split(',').map(parseFloat);
    else if (X && /^Levee=/.test(ln)) { const a = ln.slice(6).split(','), f = v => { const x = parseFloat(v); return Number.isFinite(x) ? x : null; }; if ((a[0] || '').trim() === '-1' && f(a[1]) !== null) X.levee.L = { s: f(a[1]), z: f(a[2]) }; if ((a[3] || '').trim() === '-1' && f(a[4]) !== null) X.levee.R = { s: f(a[4]), z: f(a[5]) }; }
    else if (X && /^Exp\/Cntr=/.test(ln)) { const a = ln.slice(9).split(',').map(parseFloat); if (Number.isFinite(a[0])) X.exp = a[0]; if (Number.isFinite(a[1])) X.cntr = a[1]; }
  }
  out.reaches.forEach(r => { r.xs = r.xs.filter(x => x.se.length >= 2 && x.se.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1]))); });
  return out;
}
function hecParseFlow(txt) {
  const L = String(txt).replace(/\r/g, '').split('\n'), out = { title: '', names: [], flows: [], bc: [] }; let B = null;
  for (let i = 0; i < L.length; i++) {
    const ln = L[i];
    if (/^Flow Title=/.test(ln)) out.title = ln.slice(11).trim();
    else if (/^Profile Names=/.test(ln)) out.names = ln.slice(14).split(',').map(s => s.trim()).filter(Boolean);
    else if (/^River Rch & RM=/.test(ln)) { const a = ln.slice(15).split(','), n = out.names.length || 1, rows = L.slice(i + 1, i + 1 + Math.ceil(n / 10)), v = []; rows.forEach(r => { for (let p = 0; p < r.length; p += 8) { const s = r.substr(p, 8).trim(); if (s !== '') v.push(parseFloat(s)); } }); out.flows.push({ river: a[0].trim(), reach: (a[1] || '').trim(), rs: (a[2] || '').trim(), q: v.slice(0, n) }); i += rows.length; }
    else if (/^Boundary for River Rch & Prof#=/.test(ln)) { const a = ln.split('=')[1].split(','); B = { river: a[0].trim(), reach: (a[1] || '').trim(), prof: parseInt(a[2]) || 1, up: { type: 0 }, dn: { type: 0 } }; out.bc.push(B); }
    else if (B && /^(Up|Dn) (Type|Slope|Known WS)=/.test(ln)) { const m = ln.match(/^(Up|Dn) (Type|Slope|Known WS)=\s*(.*)$/), o = m[1] === 'Up' ? B.up : B.dn, v = parseFloat(m[3]); if (m[2] === 'Type') o.type = v | 0; else if (m[2] === 'Slope') o.S = v; else o.w = v; }
  }
  return out;
}
async function hecReadHdf(buf) {
  const f = await h5Open(buf), B = 'Results/Steady/Output/Output Blocks/Base Output/Steady Profiles/', C = B + 'Cross Sections/', AV = C + 'Additional Variables/';
  if (!f.has(C + 'Water Surface')) throw new Error('這個 hdf 沒有恆定流計算結果（請選 *.p##.hdf，不是 *.g##.hdf；且要先在 HEC-RAS 算過）');
  const names = (await f.get(B + 'Profile Names')).data, at = (await f.get('Results/Steady/Output/Geometry Info/Cross Section Attributes')).data, nx = at.length;
  const rd = async (p, nm) => { if (!f.has(p + nm)) return null; const d = await f.get(p + nm); return names.map((_, j) => d.data.slice(j * nx, (j + 1) * nx).map(v => +(+v).toFixed(4))); };
  const out = { names, xs: at.map(a => ({ river: a.River, reach: a.Reach, rs: String(a.Station).trim() })), WS: await rd(C, 'Water Surface'), EG: await rd(C, 'Energy Grade'), Q: await rd(C, 'Flow'),
    Vt: await rd(AV, 'Velocity Total'), Vch: await rd(AV, 'Velocity Channel'), HDch: await rd(AV, 'Hydraulic Depth Channel'), WScr: await rd(AV, 'Critical Water Surface'), TW: await rd(AV, 'Top Width Total') };
  out.Fr = out.Vch && out.HDch ? out.Vch.map((row, j) => row.map((v, i) => { const d = out.HDch[j][i]; return d > 0 ? +(v / Math.sqrt(HY_G * d)).toFixed(3) : NaN; })) : null;
  return out;
}

/* ---------------- 主流河段串接 ---------------- */
function hecMainRiver(G) {
  const len = {}; G.reaches.forEach(r => { let L = 0; for (let i = 1; i < r.xy.length; i++) L += Math.hypot(r.xy[i][0] - r.xy[i - 1][0], r.xy[i][1] - r.xy[i - 1][1]); len[r.river] = (len[r.river] || 0) + L; });
  if (len['River 1'] !== undefined) return 'River 1'; return Object.keys(len).sort((a, b) => len[b] - len[a])[0];
}
function hecChain(G, river) {   // 該河川的河段，依匯流關係排成上游→下游
  const R = G.reaches.filter(r => r.river === river), nm = r => r.river + '|' + r.reach, next = {}, jl = {};
  G.junc.forEach(J => { if (!J.dn) return; J.up.forEach((u, i) => { if (u[0] === river && J.dn[0] === river) { next[u[0] + '|' + u[1]] = J.dn[0] + '|' + J.dn[1]; jl[u[0] + '|' + u[1]] = J.len[i]; } }); });
  const isDn = new Set(Object.values(next)); let cur = R.find(r => !isDn.has(nm(r))) || R[0]; const out = [], seen = new Set();
  while (cur && !seen.has(nm(cur))) { seen.add(nm(cur)); out.push({ r: cur, jl: jl[nm(cur)] }); const n = next[nm(cur)]; cur = n ? R.find(r => nm(r) === n) : null; }
  R.forEach(r => { if (!seen.has(nm(r))) out.push({ r, jl: undefined }); });
  return out;
}
function hecBuild(G, file) {
  const river = hecMainRiver(G), ch = hecChain(G, river), xs = [], xy = [];
  ch.forEach(({ r, jl }, ci) => {
    r.xy.forEach(p => { const q = xy[xy.length - 1]; if (!q || Math.hypot(q[0] - p[0], q[1] - p[1]) > 0.01) xy.push([+p[0].toFixed(3), +p[1].toFixed(3)]); });
    r.xs.forEach((x, i) => { const last = i === r.xs.length - 1; let Ln = x.len[1]; if (last) Ln = ci < ch.length - 1 && Number.isFinite(jl) ? jl : (Number.isFinite(Ln) && Ln > 0 ? Ln : null);
      xs.push({ reach: r.reach, rs: x.rs, Ln: Number.isFinite(Ln) ? Ln : null, cut: x.cut, se: x.se.map(p => [+p[0].toFixed(3), +p[1].toFixed(3)]), mann: x.mann, bank: x.bank, levee: x.levee, exp: x.exp, cntr: x.cntr }); });
  });
  const others = G.reaches.filter(r => r.river !== river).map(r => `${r.river}／${r.reach}（${r.xs.length} 斷面）`);
  return { file, title: G.title, river, reaches: ch.map(c => c.r.reach), xy, xs, skipped: others, f: null, res: null, show: { plan: true, cross: true, prof: true } };
}

/* ---------------- 對應 DiZhu 中心線（不存檔，隨中心線重算） ---------------- */
function hecAlignPoly() {
  const al = state.alignment; if (!al || !al.segments || !al.segments.length) return null;
  const sig = [al.startSta, al.totalLength, (state.axisNodes || []).map(n => [n.x, n.y, n.r].join(',')).join(';')].join('|'); if (HEC.poly && HEC.polySig === sig) return HEC.poly;
  const n = Math.max(50, Math.ceil(al.totalLength / 0.5)), P = []; for (let i = 0; i <= n; i++) { const s = al.startSta + al.totalLength * i / n, g = getPointAndNormalAtStation(s); if (g) P.push({ s, x: g.x, y: g.y }); }
  HEC.poly = P; HEC.polySig = sig; return P;
}
function hecSegX(a, b, c, d) { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], den = r[0] * s[1] - r[1] * s[0]; if (Math.abs(den) < 1e-12) return null; const qp = [c[0] - a[0], c[1] - a[1]], t = (qp[0] * s[1] - qp[1] * s[0]) / den, u = (qp[0] * r[1] - qp[1] * r[0]) / den; return t >= -1e-9 && t <= 1 + 1e-9 && u >= -1e-9 && u <= 1 + 1e-9 ? { t, u } : null; }
function hecCutX(cut, line) {   // 剖線與折線（[[x,y]] 或 [{x,y,s}]）的交點：{o（剖線上量的距離）, d（剖線方向）, i, u, p}
  let acc = 0, best = null;
  for (let k = 0; k + 1 < cut.length; k++) { const a = cut[k], b = cut[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let j = 0; j + 1 < line.length; j++) { const c = Array.isArray(line[j]) ? line[j] : [line[j].x, line[j].y], d = Array.isArray(line[j + 1]) ? line[j + 1] : [line[j + 1].x, line[j + 1].y], X = hecSegX(a, b, c, d);
      if (X && !best) best = { o: acc + X.t * L, d: [(b[0] - a[0]) / L, (b[1] - a[1]) / L], j, u: X.u, p: [a[0] + (b[0] - a[0]) * X.t, a[1] + (b[1] - a[1]) * X.t] }; }
    acc += L; }
  return best;
}
function hecMap() {
  const H = state.hec; if (!H) return; const P = hecAlignPoly(), warn = []; let nOk = 0;
  H.xs.forEach(x => { x.ok = false; x.sta = null; x.o0 = null; x.flip = 1; x.rot = 0;
    let X = P ? hecCutX(x.cut, P) : null;
    if (X) { const a = P[X.j], b = P[X.j + 1]; x.sta = +(a.s + (b.s - a.s) * X.u).toFixed(2); x.o0 = X.o; const g = getPointAndNormalAtStation(x.sta);
      if (g) { const dot = -(g.nx * X.d[0] + g.ny * X.d[1]); x.flip = dot >= 0 ? 1 : -1; const nr = x.flip > 0 ? [-X.d[0], -X.d[1]] : [X.d[0], X.d[1]]; x.rot = +(Math.atan2(g.nx * nr[1] - g.ny * nr[0], g.nx * nr[0] + g.ny * nr[1]) * 180 / Math.PI).toFixed(2); }
      x.ok = true; nOk++; }
    else { const Y = hecCutX(x.cut, H.xy); x.o0 = Y ? Y.o : (x.bank ? (x.bank[0] + x.bank[1]) / 2 : 0); }
  });
  // 未交到中心線的斷面：以主槽距離由相鄰已對應斷面推樁號（若完全沒有中心線＝自上游起算的主槽距離）
  const dirS = (() => { const m = H.xs.filter(x => x.ok); return m.length >= 2 ? Math.sign(m[m.length - 1].sta - m[0].sta) || 1 : 1; })(), cum = [0]; for (let i = 1; i < H.xs.length; i++) cum.push(cum[i - 1] + (H.xs[i - 1].Ln || 0));
  H.xs.forEach((x, i) => { if (x.ok) return; let j = -1; for (let k = i - 1; k >= 0; k--) if (H.xs[k].ok) { j = k; break; } let k2 = -1; for (let k = i + 1; k < H.xs.length; k++) if (H.xs[k].ok) { k2 = k; break; }
    x.sta = j >= 0 ? +(H.xs[j].sta + dirS * (cum[i] - cum[j])).toFixed(2) : k2 >= 0 ? +(H.xs[k2].sta - dirS * (cum[k2] - cum[i])).toFixed(2) : +cum[i].toFixed(2); if (P) warn.push(`RS ${x.rs}`); });
  H.nOk = nOk; H.unmapped = warn;
}
function hecSig() { const H = state.hec; return H ? JSON.stringify([H.file, H.xs.length, H.xs.map(x => [x.sta, x.flip]), H.res ? H.res.file : null, state.hy.src]) : ''; }
function hecReady() { return !!(state.hec && state.hec.xs && state.hec.xs.length); }
function hecHyReady() { return hecReady() && state.hec.xs.length >= 2; }
function hecOff(x, s) { return x.flip * (s - x.o0); }   // HEC 樁距 → DiZhu 偏距（左負右正）
function hecNAt(x, s) { const M = x.mann || []; let n = M.length ? M[0][1] : 0.04; M.forEach(m => { if (s >= m[0] - 1e-9) n = m[1]; }); return Number.isFinite(n) && n > 0 ? n : 0.04; }
function hecGeo(x) {
  let P = x.se.map(p => [hecOff(x, p[0]), p[1]]); if (x.flip < 0) P.reverse(); const off = P.map(p => p[0]), z = P.map(p => p[1]);
  const bk = x.bank && x.bank.length >= 2 ? x.bank : [x.se[0][0], x.se[x.se.length - 1][0]], bo = bk.map(s => hecOff(x, s)), lo = Math.min(...bo), hi = Math.max(...bo);
  const s0 = x.se[0][0], s1 = x.se[x.se.length - 1][0], nA = hecNAt(x, (s0 + Math.min(bk[0], bk[1])) / 2), nB = hecNAt(x, (s1 + Math.max(bk[0], bk[1])) / 2), nM = hecNAt(x, (bk[0] + bk[1]) / 2);   // 左灘／主槽／右灘 n（HEC 樁距由左而右）
  return { sta: x.sta, side: '', off, z, toe: {}, a0: {}, a0b: {}, rn: {}, top: {}, sec: null, nM, nL: x.flip > 0 ? nA : nB, nR: x.flip > 0 ? nB : nA, bl: -lo, br: hi, zmin: Math.min(...z), zmax: Math.max(...z) };
}
function hecSecAt(s) { return (state.sections || []).find(q => !q.side && Math.abs(q.sta - s) < 0.011) || null; }
function hecFlowDir() { const X = state.hec.xs; return X.length >= 2 && X[X.length - 1].sta < X[0].sta ? -1 : 1; }
function hecHyNodes(dir) {
  if (!hecHyReady()) return null; void dir; const X = state.hec.xs, out = [], dx = Math.max(0.5, +state.hy.dx || 5);
  X.forEach((x, i) => { const g = hecGeo(x), sec = hecSecAt(x.sta); g.sec = sec; out.push({ g, sec, sta: x.sta, orig: true, hec: x, Ln: x.Ln });
    const nx = X[i + 1]; if (!nx) return; const L = Number.isFinite(x.Ln) ? x.Ln : Math.abs(nx.sta - x.sta);
    if (state.hy.interp !== false && L > dx * 1.0001) { const n = Math.ceil(L / dx), gB = hecGeo(nx); out[out.length - 1].Ln = L / n; for (let k = 1; k < n; k++) { const t = k / n, s = x.sta + (nx.sta - x.sta) * t; out.push({ g: hyGeoMix(g, gB, t, s), sec: null, sta: s, orig: false, Ln: L / n }); } } });
  out[out.length - 1].Ln = null; return out;
}

/* ---------------- 套用 HEC-RAS 結果（以 HEC 水位為準；DiZhu 自算另存 Wdz 作對照） ---------------- */
function hecResIdx(x) { const R = state.hec && state.hec.res; if (!R) return -1; return R.xs.findIndex(a => a.reach === x.reach && String(a.rs) === String(x.rs) && a.river === state.hec.river); }
function hecPfIdx(k) { const R = state.hec && state.hec.res; if (!R) return -1; const n = String(hyNm(k)).trim().toUpperCase(); return R.names.findIndex(m => String(m).trim().toUpperCase() === n); }
function hecApplyRes(nodes, runs, warns) {
  if (!state.hec || !state.hec.res) return null; const RES = state.hec.res, H = state.hy, rows = [];
  const at = nodes.map(nd => { const x = nd.hec || (nd.orig && nd.sec && !nd.sec.side ? state.hec.xs.find(q => Math.abs(q.sta - nd.sta) < 0.011) : null); return x ? hecResIdx(x) : -1; });
  const xsAt = nodes.map(nd => nd.hec || (nd.orig && nd.sec && !nd.sec.side ? state.hec.xs.find(q => Math.abs(q.sta - nd.sta) < 0.011) : null));
  const miss = [];
  Object.keys(runs).forEach(k => { const r = runs[k], j = hecPfIdx(k); if (j < 0) { miss.push(hyNm(k)); return; }
    nodes.forEach((nd, i) => { const c = at[i]; if (c < 0 || !Number.isFinite(r.W[i])) return; const Wh = RES.WS[j][c], Vh = RES.Vt ? RES.Vt[j][c] : NaN, Fh = RES.Fr ? RES.Fr[j][c] : NaN, x = xsAt[i];
      rows.push({ reach: x.reach, rs: x.rs, sta: nd.sta, k, name: hyNm(k), Q: r.Q[i], Qh: RES.Q ? RES.Q[j][c] : NaN, Wh, Wd: r.W[i], d: r.W[i] - Wh, Vh, Vd: r.V[i], Fh, Fd: r.Fr[i], crh: RES.WScr ? RES.WScr[j][c] : NaN }); });
    if (!H.useHec) return;
    // 以 HEC 水位為準：HEC 斷面直接採用；其他計算斷面依樁號在相鄰 HEC 斷面間線性內插
    const known = []; nodes.forEach((nd, i) => { if (at[i] >= 0) known.push([nd.sta, RES.WS[j][at[i]], i]); }); if (known.length < 1) return; known.sort((a, b) => a[0] - b[0]);
    r.Wdz = r.W.slice(); r.src = 'hec'; r.hecAt = nodes.map((nd, i) => at[i] >= 0);
    nodes.forEach((nd, i) => { let W = NaN; if (at[i] >= 0) W = RES.WS[j][at[i]]; else { const s = nd.sta; if (s < known[0][0] - 1e-6 || s > known[known.length - 1][0] + 1e-6) return; let a = 0; while (a < known.length - 2 && s > known[a + 1][0]) a++; const A = known[a], B = known[Math.min(a + 1, known.length - 1)], t = B[0] > A[0] ? (s - A[0]) / (B[0] - A[0]) : 0; W = A[1] + (B[1] - A[1]) * Math.max(0, Math.min(1, t)); }
      if (!Number.isFinite(W) || !(r.Q[i] > 0)) return; r.W[i] = W; const p = hyProps(nd.g, W); r.A[i] = p.A; r.B[i] = p.B; r.depth[i] = W - nd.g.zmin;
      if (at[i] >= 0 && RES.Vt) { r.V[i] = RES.Vt[j][at[i]]; r.Fr[i] = RES.Fr ? RES.Fr[j][at[i]] : NaN; const cr = RES.WScr ? RES.WScr[j][at[i]] : NaN; r.reg[i] = Number.isFinite(cr) && Math.abs(W - cr) < 0.005 ? 'crit' : r.Fr[i] > 1 ? 'sup' : 'sub'; }
      else { r.V[i] = p.A > 0 ? r.Q[i] / p.A : NaN; r.Fr[i] = p.A > 0 ? Math.sqrt(hyFr2(nd.g, W, r.Q[i])) : NaN; r.reg[i] = r.Fr[i] > 1 ? 'sup' : 'sub'; }
      r.hv[i] = p.al * r.V[i] * r.V[i] / (2 * HY_G); r.ext = null; });
  });
  if (miss.length) warns.push(`HEC-RAS 結果沒有同名剖面：${miss.join('、')}（只列 DiZhu 自算；剖面名稱需與 HEC 相同，如 Q25）`);
  if (!rows.length) return null;
  const qBad = rows.filter(q => Number.isFinite(q.Qh) && Math.abs(q.Qh - q.Q) > Math.max(0.5, 0.005 * q.Qh)); if (qBad.length) warns.push(`有 ${qBad.length} 筆 DiZhu 流量與 HEC-RAS 不同（例：RS ${qBad[0].rs} ${qBad[0].name} DiZhu ${hyF(qBad[0].Q, 1)}、HEC ${hyF(qBad[0].Qh, 1)} m³/s），比對差值含流量差`);
  let mx = rows[0], sum = 0, vm = 0; rows.forEach(q => { if (Math.abs(q.d) > Math.abs(mx.d)) mx = q; sum += q.d; if (Number.isFinite(q.Vh) && Number.isFinite(q.Vd)) vm = Math.max(vm, Math.abs(q.Vd - q.Vh)); });
  return { n: rows.length, mean: sum / rows.length, max: mx.d, at: `RS ${mx.rs} ${mx.name}`, vmax: vm, rows };
}
function hecCmpSheet() {
  const R = state.hyRes; if (!R || !R.cmp) return null; const r3 = v => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : ''), H = a => a.map(v => ({ v, s: 1 }));
  const rows = [[{ v: 'HEC-RAS 對照（DiZhu 自算 與 HEC-RAS 結果）', s: 5 }], [`HEC-RAS：${state.hec.file || ''}${state.hec.res && state.hec.res.file ? '／' + state.hec.res.file : ''}；計算斷面：${state.hy.src === 'hec' ? 'HEC-RAS 斷面（g01）' : 'DiZhu 橫斷面'}；斷面內插：${state.hy.interp !== false ? '每 ' + state.hy.dx + ' m' : '不內插'}`],
    [`比對 ${R.cmp.n} 筆：水位差（DiZhu−HEC）平均 ${hyF(R.cmp.mean, 3)} m、最大 ${hyF(R.cmp.max, 3)} m（${R.cmp.at}）；流速最大差 ${hyF(R.cmp.vmax, 2)} m/s`], [],
    H(['河段', 'RS', 'DiZhu 樁號', '剖面', 'Q m³/s', 'HEC 水位 m', 'DiZhu 水位 m', '差 m', 'HEC 臨界水位 m', 'HEC 流速 m/s', 'DiZhu 流速 m/s', 'HEC Fr', 'DiZhu Fr'])];
  R.cmp.rows.forEach(q => rows.push([q.reach, q.rs, fmtSta(q.sta), q.name, r3(q.Q), r3(q.Wh), r3(q.Wd), r3(q.d), r3(q.crh), r3(q.Vh), r3(q.Vd), r3(q.Fh), r3(q.Fd)]));
  rows.push([], ['HEC 流速＝全斷面平均流速（Velocity Total）；HEC Fr＝主槽流速／√(g×主槽水力深度)。DiZhu 流速＝Q／通水面積。']);
  return { name: 'HEC-RAS 對照', cols: [14, 8, 12, 8, 10, 11, 11, 9, 12, 11, 11, 8, 8], rows, freeze: 5, merges: ['A1:M1'] };
}

/* ---------------- 匯入動作 ---------------- */
function hecSnap() { if (!state.hec) return null; const id = ++HEC.id; HEC.store[id] = state.hec; return id; }
function hecClean(h) { if (!h) return null; const o = JSON.parse(JSON.stringify(h)); (o.xs || []).forEach(x => { delete x.ok; delete x.sta; delete x.o0; delete x.flip; delete x.rot; }); delete o.nOk; delete o.unmapped; return o; }
function hecSetCenterline(force) {
  const H = state.hec; if (!H || H.xy.length < 2) return false;
  if ((state.axisNodes || []).length >= 2 && !force && !confirm('目前已有中心線。要改用 HEC-RAS 河道中心線（Reach XY）取代嗎？已放置的結構物、護岸以樁號定位，位置會跟著移動。')) return false;
  const n0 = state.undoStack.length; setTool('DRAW_AXIS'); state.tempAxisNodes = H.xy.map(p => ({ x: p[0], y: p[1], r: 0 })); finishAxisDrawing();
  if (state.undoStack.length > n0 + 1) state.undoStack.length = n0 + 1; hecMap(); return true;
}
function hecAddStations() {
  const H = state.hec; if (!H) return; const X = H.xs.filter(x => x.ok); if (!X.length) { alert('HEC 斷面沒有與目前中心線相交。請先「以 HEC 河道中心線建立中心線」或調整中心線。'); return; }
  pushUndoSnapshot(); let nA = 0, nR = 0; const big = [], E = state.secExt || (state.secExt = {});
  X.forEach(x => { const s = +x.sta.toFixed(2); if (!(state.customStations || []).some(c => Math.abs((typeof c === 'number' ? c : c.s) - s) < 0.011)) { state.customStations.push({ s, name: 'HEC RS ' + x.rs }); nA++; }
    const k = s.toFixed(2), o = E[k] || (E[k] = {}), offs = x.se.map(p => hecOff(x, p[0])); o.L = +(Math.max(1, -Math.min(...offs)) + 1).toFixed(2); o.R = +(Math.max(1, Math.max(...offs)) + 1).toFixed(2);
    if (Math.abs(x.rot) > 0.05 && !secRotBlocked(s)) { if (Math.abs(x.rot) > SECROT_MAX) big.push(`RS ${x.rs}（${x.rot}°）`); o.rot = Math.max(-SECROT_MAX, Math.min(SECROT_MAX, x.rot)); nR++; } });
  state.customStations.sort((a, b) => a.s - b.s); updateCustomStationListUI(); rebuildAlignmentAndSections(); hecMap(); hecUI(); requestRedraw();
  updateStatus(`📍 已在 ${X.length} 個 HEC 斷面位置加樁（新增 ${nA} 個），${nR} 個依剖線方向設斜交角，讀取寬度涵蓋 HEC 地面線` + (big.length ? `；⚠ ${big.join('、')} 斜交超過 ±${SECROT_MAX}°，以 ±${SECROT_MAX}° 繪製` : '') + '。Ctrl+Z 可復原。');
}
function hecDP(P, eps) {   // 折線簡化（Douglas–Peucker），P＝[[o,z]]
  if (P.length < 3) return P.slice(); const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1; const st = [[0, P.length - 1]];
  while (st.length) { const [a, b] = st.pop(); let mx = -1, mi = -1; const A = P[a], B = P[b], dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1;
    for (let i = a + 1; i < b; i++) { const d = Math.abs(dx * (A[1] - P[i][1]) - dz * (A[0] - P[i][0])) / L; if (d > mx) { mx = d; mi = i; } } if (mx > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
  return P.filter((_, i) => keep[i]);
}
function hecUseGround() {
  const H = state.hec; if (!H) return; const X = H.xs.filter(x => x.ok && hecSecAt(x.sta)); if (!X.length) { alert('目前沒有位在 HEC 斷面位置的橫斷面。請先按「在 HEC 斷面位置加樁」。'); return; }
  if (!confirm(`要把 ${X.length} 個 HEC 斷面位置的橫斷面地面線改成 HEC-RAS 地面線（簡化誤差 5 cm）嗎？\n挖填方會依新地面線重算；可用 Ctrl+Z 或該斷面的「還原地形線」復原。`)) return;
  pushUndoSnapshot(); let n = 0; X.forEach(x => { const sec = hecSecAt(x.sta); if (!sec) return; let P = x.se.map(p => [hecOff(x, p[0]), p[1]]).sort((a, b) => a[0] - b[0]); P = hecDP(P, 0.05); state.secGround[secKey(sec)] = P.map(p => ({ o: +p[0].toFixed(3), z: +p[1].toFixed(3) })); n++; });
  rebuildAlignmentAndSections(); hecMap(); requestRedraw(); hecUI(); updateStatus(`⛰ 已將 ${n} 個橫斷面地面線改用 HEC-RAS 地面線（Ctrl+Z 復原）。`);
}
function hecMakeTerrain(quiet) {   // 專案還沒有地形時：用 HEC 斷面地面線點（簡化 5 cm）建立三角網，讓 DiZhu 能切出橫斷面
  const H = state.hec; if (!H) return 0; if ((state.points || []).length && !quiet && !confirm('目前已有地形測點。要改用 HEC 斷面地面線點取代嗎？')) return 0;
  const pts = []; let id = 1, zl = Infinity, zh = -Infinity;
  H.xs.forEach(x => { const at = s => { let acc = 0; for (let k = 0; k + 1 < x.cut.length; k++) { const a = x.cut[k], b = x.cut[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= acc + L || k === x.cut.length - 2) { const t = L > 0 ? (s - acc) / L : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } acc += L; } return x.cut[0]; };
    hecDP(x.se.map(p => [p[0], p[1]]), 0.05).forEach(p => { const q = at(p[0]); zl = Math.min(zl, p[1]); zh = Math.max(zh, p[1]); pts.push({ id: 'H' + (id++), x: +q[0].toFixed(3), y: +q[1].toFixed(3), z: +p[1].toFixed(3), code: 'HEC' + x.rs }); }); });
  pushUndoSnapshot(); state.points = pts; const set = (i, v) => { const e = document.getElementById(i); if (e) { if (e.type === 'checkbox') e.checked = v; else e.value = v; } };
  set('zValidMin', Math.floor(zl - 50)); set('zValidMax', Math.ceil(zh + 50)); set('maxTriEdge', Math.ceil(Math.max(...H.xs.map(x => x.Ln || 0)) * 1.3 + 20)); set('chkHideSliver', false);
  onPointsUpdated(`⛰ 已用 HEC 斷面地面線建立地形（${pts.length} 點；斷面之間為線性內插，僅供定位與疊圖，不代表實測地形）。`); rebuildAlignmentAndSections(); requestRedraw(); return pts.length;
}
function hecApplyFlow(F) {   // f02 → 剖面清單、Q 分段、邊界
  const H = state.hy, X = state.hec.xs, river = state.hec.river, names = F.names.length ? F.names : ['PF 1'];
  const keyOf = (nm, i) => { const m = /^Q\s*(\d+(?:\.\d+)?)$/i.exec(nm.trim()); return m ? String(+m[1]) : 'p' + (i + 1); }, keys = names.map(keyOf);
  H.pf = names.map((nm, i) => ({ k: keys[i], name: nm.slice(0, 16) })); const old = H.bc || {}; H.bc = {}; keys.forEach(k => { H.bc[k] = Object.assign(hyBcDef(), old[k] || {}); });
  const showK = keys.filter(k => k === '25' || k === '50'); keys.forEach(k => { H.show[k] = showK.length ? showK.includes(k) : keys.slice(-2).includes(k); });
  H.fbK = keys.includes('50') ? '50' : keys[keys.length - 1];
  const dir = hecFlowDir(), flows = F.flows.filter(f => f.river === river).map(f => ({ f, x: X.find(x => x.reach === f.reach && String(x.rs) === String(f.rs)) })).filter(o => o.x);
  flows.sort((a, b) => X.indexOf(a.x) - X.indexOf(b.x)); const Q = [];
  flows.forEach((o, i) => { const g = { s0: null, s1: null }; if (i > 0) { if (dir > 0) g.s0 = o.x.sta; else g.s1 = o.x.sta; } keys.forEach((k, j) => { g['q' + k] = Number.isFinite(o.f.q[j]) ? o.f.q[j] : null; }); Q.push(g); });
  if (Q.length) H.Q = Q;
  const first = state.hec.reaches[0], last = state.hec.reaches[state.hec.reaches.length - 1];
  F.bc.filter(b => b.river === river).forEach(b => { const ks = b.prof > 1 ? [keys[b.prof - 1]].filter(Boolean) : keys;
    ks.forEach(k => { const c = H.bc[k]; if (b.reach === first && b.up.type === 3 && b.up.S > 0) c.Su = b.up.S;
      if (b.reach === last) { if (b.dn.type === 3 && b.dn.S > 0) { c.m = 'normal'; c.S = b.dn.S; } else if (b.dn.type === 1 && Number.isFinite(b.dn.w)) { c.m = 'wse'; c.w = b.dn.w; } else if (b.dn.type === 2) c.m = 'crit'; } }); });
  H.interp = false; state.hyRes = null;
  const skip = F.flows.filter(f => f.river !== river).map(f => `${f.river}／${f.reach}`); return { n: flows.length, skip };
}
function hecApplyResFlows() {   // 只有 hdf（沒讀 f02）時：剖面名稱與流量取自結果檔
  const R = state.hec.res, H = state.hy, X = state.hec.xs, keyOf = (nm, i) => { const m = /^Q\s*(\d+(?:\.\d+)?)$/i.exec(nm.trim()); return m ? String(+m[1]) : 'p' + (i + 1); }, keys = R.names.map(keyOf);
  H.pf = R.names.map((nm, i) => ({ k: keys[i], name: nm.slice(0, 16) })); keys.forEach(k => { if (!H.bc[k]) H.bc[k] = hyBcDef(); if (H.show[k] === undefined) H.show[k] = k === '25' || k === '50'; });
  if (!keys.includes(String(H.fbK))) H.fbK = keys.includes('50') ? '50' : 'all'; const dir = hecFlowDir(), Q = []; let prev = null;
  X.forEach(x => { const c = hecResIdx(x); if (c < 0 || !R.Q) return; const q = keys.map((_, j) => R.Q[j][c]); if (prev && q.every((v, j) => Math.abs(v - prev[j]) < 1e-3)) return; const g = { s0: null, s1: null }; if (Q.length) { if (dir > 0) g.s0 = x.sta; else g.s1 = x.sta; } keys.forEach((k, j) => { g['q' + k] = q[j]; }); Q.push(g); prev = q; });
  if (Q.length) H.Q = Q;
}
async function hecLoadFiles(files) {
  const list = [...files], msg = []; if (!list.length) return;
  const kind = async f => { const b = new Uint8Array(await f.slice(0, 16).arrayBuffer()); if (b[0] === 0x89 && b[1] === 0x48 && b[2] === 0x44 && b[3] === 0x46) return 'hdf'; const t = await f.slice(0, 200).text(); if (/^Geom Title=/.test(t)) return 'g'; if (/^Flow Title=/.test(t)) return 'f'; if (/^Plan Title=/.test(t)) return 'p'; if (/^Proj Title=/.test(t)) return 'prj'; return '?'; };
  const K = []; for (const f of list) K.push({ f, k: await kind(f) }); const ord = { g: 0, f: 1, hdf: 2, p: 3, prj: 3, '?': 4 }; K.sort((a, b) => ord[a.k] - ord[b.k]);
  for (const { f, k } of K) {
    try {
      if (k === 'g') { const G = hecParseG01(await f.text()), B = hecBuild(G, f.name); if (!B.xs.length) throw new Error('檔內沒有可用斷面'); pushUndoSnapshot(); const keep = state.hec; state.hec = B; if (keep && keep.show) B.show = keep.show;
        if (!(state.points || []).length) { const n = hecMakeTerrain(true); msg.push(`專案沒有地形，已用 HEC 斷面點建立地形（${n} 點，斷面間線性內插）`); }
        if ((state.axisNodes || []).length < 2) { hecSetCenterline(true); msg.push('已用 HEC 河道中心線建立 DiZhu 中心線'); } else hecMap();
        state.hy.src = 'hec'; state.hy.interp = false; state.hyRes = null;
        msg.push(`g01「${B.title}」：${B.river}（${B.reaches.join('＋')}）${B.xs.length} 個斷面，${B.nOk} 個交到中心線` + (B.skipped.length ? `；未匯入支流 ${B.skipped.join('、')}` : '')); }
      else if (k === 'f') { if (!hecReady()) throw new Error('請先讀 g01（幾何檔）'); const F = hecParseFlow(await f.text()); pushUndoSnapshot(); state.hec = Object.assign({}, state.hec, { f: { file: f.name, title: F.title, names: F.names, flows: F.flows, bc: F.bc } }); const r = hecApplyFlow(F);
        msg.push(`流量檔「${F.title}」：${F.names.length} 個剖面（${F.names.join('、')}），${r.n} 個流量位置已轉成 Q 分段` + (r.skip.length ? `；支流 ${r.skip.join('、')} 不計` : '')); }
      else if (k === 'hdf') { if (!hecReady()) throw new Error('請先讀 g01（幾何檔）'); const R = await hecReadHdf(await f.arrayBuffer()); R.file = f.name; pushUndoSnapshot(); state.hec = Object.assign({}, state.hec, { res: R }); state.hy.useHec = true;
        const n = state.hec.xs.filter(x => hecResIdx(x) >= 0).length; if (!state.hec.f) hecApplyResFlows();
        msg.push(`HEC-RAS 結果「${f.name}」：${R.names.length} 個剖面（${R.names.join('、')}），對到 ${n}／${state.hec.xs.length} 個斷面`); }
      else if (k === 'p' || k === 'prj') msg.push(`${f.name}：計畫／專案檔不需要匯入（略過）`);
      else msg.push(`${f.name}：看不出是 HEC-RAS 的哪種檔（略過）`);
    } catch (e) { console.error('hecLoad', e); msg.push(`⚠ ${f.name}：${e.message}`); }
  }
  hyCheckStale(); hyPanelUI(); if (K.some(o => o.k === 'g') && typeof focusMainCluster === 'function') { try { focusMainCluster(); } catch (e) { } } requestRedraw();
  if (state.hec && state.hec.f && hecHyReady()) { try { hyRun(); } catch (e) { console.error(e); } }
  updateStatus('🔗 ' + msg.join('；'));
  return msg;
}
function hecPick() { const el = document.createElement('input'); el.type = 'file'; el.multiple = true; el.accept = '.g01,.g02,.g03,.g04,.g05,.g06,.g07,.g08,.g09,.f01,.f02,.f03,.f04,.f05,.f06,.f07,.f08,.f09,.hdf'; el.onchange = () => hecLoadFiles(el.files); el.click(); }
function hecRemove() { if (!state.hec) return; if (!confirm('移除匯入的 HEC-RAS 資料？（已加的樁、改過的地面線與水力卡設定保留；計算斷面改回 DiZhu 橫斷面）')) return; pushUndoSnapshot(); state.hec = null; state.hy.src = 'dz'; state.hyRes = null; hyPanelUI(); requestRedraw(); updateStatus('🗑 已移除 HEC-RAS 資料。'); }
function hecShow(k, v) { if (!state.hec) return; state.hec.show = Object.assign({}, state.hec.show, { [k]: !!v }); requestRedraw(); }
function hecUI() { if (typeof hyPanelUI === 'function') hyPanelUI(); }
function hecPanelHTML() {
  const H = state.hec, b = (t, f, tip) => `<button class="btn" style="margin:2px 4px 0 0;" onclick="${f}" title="${tip || ''}">${t}</button>`;
  let body = `<div style="font-size:10.5px;color:var(--text-muted);line-height:1.55;">讀 HEC-RAS 的幾何檔（*.g01）、恆定流流量檔（*.f02）與計算結果（*.p02.hdf），可一次多選。座標 TWD97，只匯入主流（River 1）；斷面地面線先疊圖參考，不取代 DiZhu 地形。</div>
    <button class="btn primary" style="width:100%;margin-top:5px;" onclick="hecPick()">📂 讀 HEC-RAS 檔（g01、f02、p02.hdf，可多選）</button>`;
  if (H) {
    const X = H.xs, rot = X.filter(x => x.ok && Math.abs(x.rot) > 0.05), hasSta = X.filter(x => x.ok && hecSecAt(x.sta)).length;
    body += `<div style="font-size:11px;line-height:1.6;margin-top:5px;">幾何：<b>${escAttr(H.file || '')}</b>「${escAttr(H.title || '')}」　${escAttr(H.river)}（${H.reaches.map(escAttr).join('＋')}）<br>${X.length} 個斷面（RS ${escAttr(X[0].rs)}～${escAttr(X[X.length - 1].rs)}），交到中心線 <b>${H.nOk || 0}</b> 個${H.unmapped && H.unmapped.length ? `，<span style="color:#b45309;">未交到：${H.unmapped.slice(0, 6).join('、')}${H.unmapped.length > 6 ? '…' : ''}（依主槽距離推樁號）</span>` : ''}；已有橫斷面 ${hasSta} 個${rot.length ? `；${rot.length} 個剖線與中心線法線斜交（最大 ${Math.max(...rot.map(x => Math.abs(x.rot))).toFixed(1)}°）` : ''}
      ${H.skipped && H.skipped.length ? `<br><span style="color:var(--text-muted);">未匯入：${H.skipped.map(escAttr).join('、')}</span>` : ''}
      ${H.f ? `<br>流量：<b>${escAttr(H.f.file)}</b>　${H.f.names.map(escAttr).join('、')}` : '<br><span style="color:var(--text-muted);">流量：未讀（可再選 *.f02）</span>'}
      ${H.res ? `<br>結果：<b>${escAttr(H.res.file || '')}</b>　${H.res.names.map(escAttr).join('、')}，${X.filter(x => hecResIdx(x) >= 0).length} 個斷面有水位` : '<br><span style="color:var(--text-muted);">HEC-RAS 結果：未讀（可再選 *.p02.hdf）</span>'}</div>
      <div style="margin-top:3px;">${b('🧭 以 HEC 河道中心線建立中心線', 'hecSetCenterline()', '用 g01 的 Reach XY（主流各河段接起來，上游→下游）當 DiZhu 中心線，R=0 折線')}${b('📍 在 HEC 斷面位置加樁', 'hecAddStations()', '剖線與中心線交點加樁，並依剖線方向設橫斷面斜交角、讀取寬度涵蓋 HEC 地面線')}${b('⛰ 改用 HEC 地面線', 'hecUseGround()', '把 HEC 斷面位置的橫斷面地面線改成 HEC-RAS 地面線（簡化 5 cm），可 Ctrl+Z')}${(state.points || []).length ? '' : b('🗻 用 HEC 斷面點建立地形', 'hecMakeTerrain()', '專案沒有地形時，用 HEC 斷面地面線點建立三角網')}${b('🗑 移除', 'hecRemove()')}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;font-size:11px;margin-top:4px;"><span style="color:var(--text-muted);">顯示：</span>${[['plan', '平面（河道線、剖線、RS）'], ['cross', '橫斷面疊 HEC 地面線'], ['prof', '縱斷面 HEC 河床點']].map(a => `<label><input type="checkbox" ${H.show[a[0]] ? 'checked' : ''} onchange="hecShow('${a[0]}',this.checked)"> ${a[1]}</label>`).join('')}</div>
      <div style="font-size:10px;color:var(--text-muted);margin-top:3px;line-height:1.5;">橙色虛線＝HEC 地面線（由無人機 DSM 切出，含植生）；▼＝HEC 主槽岸點；■＝堤防點（只標示，不當計畫護岸）。三點折線剖線以剖線里程直接對應偏距。</div>`;
  }
  return `<div class="sec-card" id="hecCard"><div class="sec-title"><span>🔗 HEC-RAS 對接</span></div>${body}</div>`;
}

/* ---------------- 繪圖：平面、橫斷、縱斷（畫面＋DXF） ---------------- */
function hecDrawPlan() {
  const H = state.hec; if (!H || !H.show.plan || state.viewMode !== '2D') return; const S = p => worldToScreen2D(p[0], p[1]);
  ctx.save(); ctx.strokeStyle = 'rgba(56,189,248,.85)'; ctx.lineWidth = 1.2; ctx.setLineDash([8, 4]); ctx.beginPath(); H.xy.forEach((p, i) => { const s = S(p); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = '10.5px "Noto Sans TC","JetBrains Mono"'; ctx.textBaseline = 'middle';
  H.xs.forEach(x => { ctx.strokeStyle = HEC_COL; ctx.lineWidth = 1.3; ctx.beginPath(); x.cut.forEach((p, i) => { const s = S(p); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke();
    const e = S(x.cut[x.cut.length - 1]); ctx.fillStyle = HEC_COL; ctx.textAlign = 'left'; ctx.fillText('RS ' + x.rs, e.x + 4, e.y);
    const at = s => { let acc = 0; for (let k = 0; k + 1 < x.cut.length; k++) { const a = x.cut[k], b = x.cut[k + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (s <= acc + L || k === x.cut.length - 2) { const t = L > 0 ? (s - acc) / L : 0; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; } acc += L; } return x.cut[0]; };
    (x.bank || []).forEach(s => { const p = S(at(s)); ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.moveTo(p.x - 4, p.y - 4); ctx.lineTo(p.x + 4, p.y - 4); ctx.lineTo(p.x, p.y + 3); ctx.closePath(); ctx.fill(); });
    ['L', 'R'].forEach(sd => { const v = x.levee && x.levee[sd]; if (!v) return; const p = S(at(v.s)); ctx.fillStyle = '#a16207'; ctx.fillRect(p.x - 3, p.y - 3, 6, 6); }); });
  ctx.restore();
}
function hecDxfPlan(D) {
  const H = state.hec; if (!H || !H.show.plan) return; D.poly(H.xy, 'HEC_RIVER', 4, 0, false, 'DASHED');
  H.xs.forEach(x => { D.poly(x.cut, 'HEC_XS', HEC_DXFC, 0, false); const e = x.cut[x.cut.length - 1]; D.text(e[0] + 1, e[1], 1.6, 'RS ' + x.rs, 'HEC_TEXT', HEC_DXFC); });
}
function hecXsAtSec(sec) { const H = state.hec; if (!H || !sec || sec.side) return null; return H.xs.find(x => Math.abs(x.sta - sec.sta) < 0.011) || null; }
function hecDrawCross(sec, sx, sy, isLarge) {
  const H = state.hec; if (!H || !H.show.cross) return; const x = hecXsAtSec(sec); if (!x) return; const zAt = s => { const P = x.se; if (s <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (s <= P[i][0]) { const a = P[i - 1], b = P[i], t = (s - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * t; } return P[P.length - 1][1]; };
  ctx.save(); ctx.strokeStyle = HEC_COL; ctx.lineWidth = isLarge ? 1.5 : 1; ctx.setLineDash([6, 3]); ctx.beginPath(); x.se.forEach((p, i) => { const X = sx(hecOff(x, p[0])), Y = sy(p[1]); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.stroke(); ctx.setLineDash([]);
  (x.bank || []).forEach(s => { const X = sx(hecOff(x, s)), Y = sy(zAt(s)); ctx.fillStyle = '#0ea5e9'; ctx.beginPath(); ctx.moveTo(X - 5, Y - 10); ctx.lineTo(X + 5, Y - 10); ctx.lineTo(X, Y - 2); ctx.closePath(); ctx.fill(); });
  ['L', 'R'].forEach(sd => { const v = x.levee && x.levee[sd]; if (!v) return; const z = Number.isFinite(v.z) ? v.z : zAt(v.s), X = sx(hecOff(x, v.s)), Y = sy(z); ctx.fillStyle = '#a16207'; ctx.fillRect(X - 3.5, Y - 3.5, 7, 7); });
  if (isLarge) { const z0 = Math.max(...x.se.map(p => p[1])), s0 = x.se[x.flip > 0 ? 0 : x.se.length - 1][0]; ctx.font = '11px "Noto Sans TC"'; ctx.fillStyle = HEC_COL; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(`HEC-RAS RS ${x.rs} 地面線（${H.file || 'g01'}）` + (Math.abs(x.rot) > 0.05 ? `　剖線斜交 ${x.rot}°` : ''), sx(hecOff(x, s0)) + 4, sy(z0) - 4); }
  ctx.restore();
}
function hecDxfCross(D, sec, sx, sy, TH) {
  const H = state.hec; if (!H || !H.show.cross) return; const x = hecXsAtSec(sec); if (!x) return;
  D.poly(x.se.map(p => [sx(hecOff(x, p[0])), sy(p[1])]), 'HEC_GROUND', HEC_DXFC, 0, false, 'DASHED'); const z0 = Math.max(...x.se.map(p => p[1])), s0 = x.se[x.flip > 0 ? 0 : x.se.length - 1][0];
  D.text(sx(hecOff(x, s0)), sy(z0) + TH * 0.4, TH * 0.6, `HEC-RAS RS ${x.rs} 地面線`, 'HEC_TEXT', HEC_DXFC, { align: 'l', valign: 'b' });
}
function hecDrawProfile(sx, sy, a, b) {
  const H = state.hec; if (!H || !H.show.prof) return; const P = H.xs.filter(x => x.sta >= a - 1e-6 && x.sta <= b + 1e-6).map(x => [x.sta, Math.min(...x.se.map(p => p[1])), x.rs]).sort((p, q) => p[0] - q[0]); if (!P.length) return;
  ctx.save(); ctx.strokeStyle = HEC_COL; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.beginPath(); P.forEach((p, i) => (i ? ctx.lineTo(sx(p[0]), sy(p[1])) : ctx.moveTo(sx(p[0]), sy(p[1])))); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = HEC_COL; ctx.font = '9.5px "Noto Sans TC","JetBrains Mono"'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  P.forEach(p => { const X = sx(p[0]), Y = sy(p[1]); ctx.beginPath(); ctx.moveTo(X, Y - 4); ctx.lineTo(X + 4, Y); ctx.lineTo(X, Y + 4); ctx.lineTo(X - 4, Y); ctx.closePath(); ctx.fill(); ctx.fillText('RS ' + p[2], X, Y + 6); });
  ctx.textAlign = 'left'; ctx.fillText('◆ HEC-RAS 斷面河床最低點', sx(P[0][0]) + 6, sy(P[0][1]) + 18); ctx.restore();
}
function hecDxfProfile(D, X, Y, a, b, th) {
  const H = state.hec; if (!H || !H.show.prof) return; const P = H.xs.filter(x => x.sta >= a - 1e-6 && x.sta <= b + 1e-6).map(x => [x.sta, Math.min(...x.se.map(p => p[1])), x.rs]).sort((p, q) => p[0] - q[0]); if (P.length < 1) return;
  if (P.length > 1) D.poly(P.map(p => [X(p[0]), Y(p[1])]), 'HEC_THALWEG', HEC_DXFC, 0, false, 'DASHED'); P.forEach(p => D.text(X(p[0]), Y(p[1]) - th * 1.2, th * 0.6, 'RS ' + p[2], 'HEC_TEXT', HEC_DXFC, { align: 'c', valign: 't' }));
}

/* ---------------- 掛勾 ---------------- */
(function () {
  const _dp = rvDrawPlan; rvDrawPlan = function () { _dp(); try { hecDrawPlan(); } catch (e) { console.error('hecDrawPlan', e); } };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) { _xp(D); try { hecDxfPlan(D); } catch (e) { console.error('hecDxfPlan', e); } };
  const _dc = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) { try { hecDrawCross(sec, sx, sy, isLarge); } catch (e) { console.error('hecDrawCross', e); } _dc(sec, sx, sy, isLarge); };
  const _xc = rvDxfCross; rvDxfCross = function (D, sec, sx, sy, TH) { try { hecDxfCross(D, sec, sx, sy, TH); } catch (e) { console.error('hecDxfCross', e); } _xc(D, sec, sx, sy, TH); };
  const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) { try { hecDrawProfile(sx, sy, a, b); } catch (e) { console.error('hecDrawProfile', e); } _pp(sx, sy, a, b); };
  const _xpp = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) { try { hecDxfProfile(D, X, Y, a, b, th); } catch (e) { console.error('hecDxfProfile', e); } _xpp(D, X, Y, a, b, th); };
  const _rb = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () { const r = _rb.apply(this, arguments); try { if (state.hec) hecMap(); } catch (e) { console.error('hecMap', e); } return r; };
  const _cp = collectProject; collectProject = function () { const o = _cp(); if (state.hec) o.data.hec = hecClean(state.hec); return o; };
  const _ap = applyProject; applyProject = function (obj, fname) { state.hec = (obj && obj.data && obj.data.hec) ? JSON.parse(JSON.stringify(obj.data.hec)) : null; _ap(obj, fname); try { if (state.hec) { hecMap(); hyPanelUI(); } } catch (e) { console.error('hecMap', e); } };
  const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { _pu(); try { const n = state.undoStack.length - 1, o = JSON.parse(state.undoStack[n]); o.hecId = hecSnap(); state.undoStack[n] = JSON.stringify(o); } catch (e) { } };
  const _un = undoLastAction; undoLastAction = function () { let id = undefined; try { const t = state.undoStack[state.undoStack.length - 1]; if (t) { const o = JSON.parse(t); id = 'hecId' in o ? o.hecId : undefined; } } catch (e) { } _un(); if (id !== undefined) { state.hec = id ? HEC.store[id] || null : null; try { if (state.hec) hecMap(); } catch (e) { } hyCheckStale(); hyPanelUI(); requestRedraw(); } };
  const _bk = stQtyBook; stQtyBook = function () { const B = _bk(); let s = null; try { s = hecCmpSheet(); } catch (e) { console.error('hecCmpSheet', e); } if (s) { B.sheets.push(s); B.n += 1; } return B; };
})();
