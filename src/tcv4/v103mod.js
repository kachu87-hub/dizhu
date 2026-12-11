/* ============================================================================
   v103mod.js（v10.3）80～82 號整批修改
   一、復原靜音（更換型式只留一筆復原）、設計條件範圍檢查、全線數量總表入口
   二、護岸拆成獨立段（保留與壩／固床工連動、參數同步、壩刪除自動合併）
   三、既有物：地物碼對照、方向判斷、地形取高程
   四、gsp 自動排樁預設、翼頂平放提醒
   五、中心線置中到兩岸中間
   六、其他：U2 把手落在其他結構物上警告
   ============================================================================ */
var V103 = { mute: 0 };

/* ---------- 一、復原靜音：整個動作只留一筆復原（B3） ---------- */
{ const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { if (V103.mute > 0) return; return _pu.apply(this, arguments); };
  V103.push = _pu; }
function v103Once(fn) { V103.push(); V103.mute++; try { return fn(); } finally { V103.mute--; } }
if (typeof stChangeType === 'function') { const _c = stChangeType; stChangeType = function () { if (V103.mute > 0) return _c.apply(this, arguments); const a = arguments; return v103Once(() => _c.apply(this, a)); }; }
if (typeof catPick === 'function') { const _c = catPick; catPick = function () { const a = arguments; if (typeof CAT !== 'undefined' && CAT && CAT.mode === 'swap' && V103.mute === 0) return v103Once(() => _c.apply(this, a)); return _c.apply(this, arguments); }; }

/* ---------- 設計條件範圍檢查（B6） ---------- */
const V103_DCR = { gc: [1.5, 3.0], gcr: [2.0, 3.0], gw: [0.8, 1.5], gt: [1.0, 2.5], gsat: [1.2, 2.8], phi: [15, 45], q: [0, 20], beta: [0, 10], hwr: [0, 1], kh: [0, 1], sGsub: [0.5, 2.0], sPhi: [15, 45], sDl: [0, 45],
  'crit.wOn': [0.5, 10], 'crit.wOe': [0.5, 10], 'crit.wSn': [0.5, 10], 'crit.wSe': [0.5, 10], 'crit.wEn': [1, 12], 'crit.wEe': [1, 12], 'crit.wBn': [0.5, 10], 'crit.wBe': [0.5, 10], 'crit.dO': [0.5, 10], 'crit.dS1': [0.5, 10], 'crit.dS2': [0.5, 10] };
if (typeof dcSet === 'function') { const _d = dcSet; dcSet = function (k, v) {
    const R = V103_DCR[k], x = parseFloat(v);
    if (R && v !== '' && v !== null && v !== undefined && Number.isFinite(x) && (x < R[0] || x > R[1])) {
      updateStatus(`⚠ 設計條件「${k}」＝${x} 超出合理範圍 ${R[0]}～${R[1]}，未採用（維持原值）。`);
      try { dcRender(); } catch (e) { } return;
    }
    return _d.apply(this, arguments); }; }

/* ---------- 全線數量總表入口（80 號第 4 點） ---------- */
function v103RvTot() {
  const i = state.rvSel >= 0 ? state.rvSel : 0; if (!state.revs[i]) return;
  PG.totOpen = true; pgOpen('rv', i); setTimeout(() => { try { pgExtra(); const d = document.getElementById('pgTot'); if (d) { d.open = true; d.scrollIntoView({ block: 'center' }); } } catch (e) { } }, 120);
}

/* ---------- 二、護岸拆成獨立段（與壩／固床工連動、參數同步、自動合併） ---------- */
{ const _n = rvNorm; rvNorm = function (o) { const r = _n.apply(this, arguments); if (o && o.lk && typeof o.lk === 'object') r.lk = JSON.parse(JSON.stringify(o.lk)); return r; };
  const _c = rvCleanArr; rvCleanArr = function (arr) { const a = _c(arr); a.forEach((o, i) => { const r = (arr || [])[i]; if (r && r.lk) o.lk = JSON.parse(JSON.stringify(r.lk)); }); return a; }; }
function v103LkSig(r) { return JSON.stringify([r.type, r.p, r.pt, r.j0, r.cap]); }
function v103LkEnd(j) {   // 連動端點目前的樁號（由結構物截斷區重算）；找不到結構物回 null
  if (!j) return undefined;
  const z = rvZones().find(q => q.sid === j.sid); if (!z) return null;
  if (j.kind === 'wall' && z.walls) return z.endS;
  if (j.face === 'up') return z.sUp;
  return Math.abs(z.sUp - z.a) < 1e-6 ? z.b : z.a;
}
function v103RvSplit(i) {
  const rv = state.revs[i]; if (!rv || rv.lk) return;
  const pcs = rvPiecesInfo(rv); if (pcs.length < 2) { updateStatus('ℹ 這筆護岸沒有被截成多段，不需拆開。'); return; }
  pushUndoSnapshot();
  const O = { s0: rv.s0, s1: rv.s1, e0: rv.e0, e1: rv.e1 }, g = 'lk' + Date.now().toString(36), mj = j => (j ? { sid: j.sid, kind: j.kind, face: j.face } : null), out = [];
  pcs.forEach((pc, k) => {
    const c = k === 0 ? rv : rvNorm(JSON.parse(JSON.stringify(Object.assign({}, rv, { id: null, raises: rv.raises.slice(), wids: rv.wids.slice() }))));
    c.s0 = pc.ja ? pc.a : O.s0; c.s1 = pc.jb ? pc.b : O.s1;
    if (k > 0) { c.e0 = O.e0; c.e1 = O.e1; if (pc.ja) c.j0 = { m: 'direct', L: rv.j0.L }; }
    c.lk = { g, a: mj(pc.ja), b: mj(pc.jb), sync: true }; c._pck = null; out.push(c);
  });
  const sig = v103LkSig(rv); out.forEach(c => { c.lk.sig = sig; });
  out.slice(1).forEach(c => state.revs.push(c));
  state.rvSel = i; RV_ZDIRTY = true;
  try { rebuildAlignmentAndSections(); } catch (e) { console.warn(e); }
  try { rvRenderUI(); } catch (e) { }
  updateStatus(`✂ 已拆成 ${pcs.length} 筆獨立護岸（仍與壩連動；壩刪除後自動合併回一筆）。`);
}
function v103LkGroup(g) { return state.revs.filter(r => r.lk && r.lk.g === g); }
function v103LkMerge(i, auto) {
  const rv = state.revs[i]; if (!rv || !rv.lk) return;
  const G = v103LkGroup(rv.lk.g).sort((a, b) => (rvLim(a).a - rvLim(b).a)); if (G.length < 2) { delete rv.lk; return; }
  if (!auto) pushUndoSnapshot();
  const f = G[0], l = G[G.length - 1], sigF = v103LkSig(f), diff = G.some(r => v103LkSig(r) !== sigF);
  f.s1 = l.s1; f.e1 = l.e1;
  G.slice(1).forEach(r => { f.raises = f.raises.concat(r.raises); f.wids = f.wids.concat(r.wids); f.cps = (f.cps || []).concat(r.cps || []); });
  f.cps.sort((a, b) => a.s - b.s);
  state.revs = state.revs.filter(r => r === f || !G.includes(r)); delete f.lk; f._pck = null; RV_ZDIRTY = true;
  const ix = state.revs.indexOf(f); state.rvSel = ix; RV_SIG = '';
  if (!auto) { try { rebuildAlignmentAndSections(); } catch (e) { } }
  updateStatus(`⤺ 已合併回一筆護岸（${rvName(f)}）。` + (diff ? '各段參數不同，已以第一段為準（可 Ctrl+Z 復原）。' : ''));
}
function v103LkSyncSet(i, on) { const rv = state.revs[i]; if (!rv || !rv.lk) return; v103LkGroup(rv.lk.g).forEach(r => { r.lk.sync = !!on; r.lk.sig = v103LkSig(rv); if (on) { r.type = rv.type; r.p = Object.assign({}, rv.p); r.pt = JSON.parse(JSON.stringify(rv.pt || {})); r.j0 = Object.assign({}, rv.j0); r.cap = Object.assign({}, rv.cap); r._pck = null; } }); try { rebuildAlignmentAndSections(); rvRenderUI(); } catch (e) { } }
let V103_LKBUSY = false;
function v103LkRun() {   // 端點跟著壩走、參數同步、壩不見就合併
  if (V103_LKBUSY || !state.revs.some(r => r.lk)) return false; V103_LKBUSY = true; let ch = false;
  try {
    RV_ZDIRTY = true;
    const gs = [...new Set(state.revs.filter(r => r.lk).map(r => r.lk.g))];
    gs.forEach(g => {
      const G = v103LkGroup(g); if (!G.length) return;
      let bad = G.length < 2;
      G.forEach(r => ['a', 'b'].forEach(w => { const j = r.lk[w]; if (j) { const s = v103LkEnd(j); if (s === null) bad = true; } }));
      if (!bad) G.forEach(r => { const a = v103LkEnd(r.lk.a), b = v103LkEnd(r.lk.b), L = rvLim(r); const na = a === undefined ? r.s0 : a, nb = b === undefined ? r.s1 : b; if ((na ?? L.a) >= (nb ?? L.b) - 0.05) bad = true; });
      if (bad) { v103LkMerge(state.revs.indexOf(G[0]), true); ch = true; return; }
      G.forEach(r => { const a = v103LkEnd(r.lk.a), b = v103LkEnd(r.lk.b); if (a !== undefined && Math.abs((r.s0 ?? -1e9) - a) > 1e-6) { r.s0 = a; ch = true; } if (b !== undefined && Math.abs((r.s1 ?? 1e9) - b) > 1e-6) { r.s1 = b; ch = true; } r._pck = null; });
      if (G[0].lk.sync) {
        const sigs = G.map(v103LkSig), old = G[0].lk.sig, src = G.findIndex((r, k) => sigs[k] !== old);
        if (src >= 0) { const s = G[src]; G.forEach((r, k) => { if (k !== src) { r.type = s.type; r.p = Object.assign({}, s.p); r.pt = JSON.parse(JSON.stringify(s.pt || {})); r.j0 = Object.assign({}, s.j0); r.cap = Object.assign({}, s.cap); r._pck = null; } }); ch = true; }
        const ns = v103LkSig(G[0]); G.forEach(r => { r.lk.sig = ns; });
      }
    });
    if (ch) { RV_ZDIRTY = true; RV_SIG = ''; }
  } finally { V103_LKBUSY = false; }
  return ch;
}
{ const _rb = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () { try { v103LkRun(); } catch (e) { console.warn(e); } return _rb.apply(this, arguments); }; }

/* ---------- 三、既有物：地物碼對照、方向判斷、地形取高程 ---------- */
var V103EX = { range: 60 };
const V103_CODES = { '00110': ['土坎', 'wall'], '00130': ['駁坎', 'wall'], '00140': ['石砌', 'wall'], '00150': ['PC擋土牆', 'wall'], '00270': ['暗溝', 'culv'], '00303': ['板牆', 'wall'], '00340': ['鬆路面', ''], '00350': ['既有路面（硬路面）', 'road'], '00370': ['疑石區', ''], '00380': ['水溝', 'ditch'] };
function v103Code(m) { const s = String(m.layer || '') + ' ' + [...(m.names || [])].join(' '), r = /\$?(00\d{3})\b/.exec(s); return r ? r[1] : null; }
{ const _g = v100XGuess; v100XGuess = function (m) {
    const mp = (state.exoCodes || {}); if (mp[m.layer] !== undefined) return mp[m.layer];
    const c = v103Code(m); if (c && mp['$' + c] !== undefined) return mp['$' + c];
    let lm = {}; try { lm = JSON.parse(localStorage.getItem('dz_exo_laymap') || '{}'); } catch (e) { } if (lm[m.layer] !== undefined) return lm[m.layer];
    if (c && V103_CODES[c]) return V103_CODES[c][1];
    return _g.apply(this, arguments); }; }
function v103ExDir(pls) {   // 一組線相對中心線的方向：{ls 長邊, os 沿河寬度向範圍, ss 沿溪向範圍, ok 橫向}
  let s0 = Infinity, s1 = -Infinity, o0 = Infinity, o1 = -Infinity;
  pls.forEach(pl => v100XSo(pl).forEach(p => { s0 = Math.min(s0, p.s); s1 = Math.max(s1, p.s); o0 = Math.min(o0, p.o); o1 = Math.max(o1, p.o); }));
  if (!Number.isFinite(s0)) return { ok: false, os: 0, ss: 0, none: true };
  const os = o1 - o0, ss = s1 - s0; return { os, ss, ok: os >= 3 && os >= 1.5 * ss };
}
{ const _t = v100XLayerRun; v100XLayerRun = function (map) {   // 依圖層轉換：壩／橫向排水只取橫向的相連線組；其他照舊
    if (!map) { map = {}; document.querySelectorAll('#v100XDlg .v100x-ly').forEach(s => { map[s.dataset.l] = s.value; }); }
    state.exoCodes = state.exoCodes || {}; Object.keys(map).forEach(L => { state.exoCodes[L] = map[L]; const c = v103Code({ layer: L }); if (c) state.exoCodes['$' + c] = map[L]; });
    const rg = document.getElementById('v103ExRange'); if (rg) V103EX.range = Math.max(10, Math.min(150, +rg.value || 60));
    const dm = {}, rest = {}; Object.keys(map).forEach(L => { if (map[L] === 'dam' || map[L] === 'culv') dm[L] = map[L]; else rest[L] = map[L]; });
    let n = Object.keys(rest).length ? _t.call(this, rest) : 0, sk = 0, out = [];
    Object.keys(dm).forEach(L => { v101Groups(L).forEach(G => { const d = v103ExDir(G); if (!d.ok) { sk++; return; } const q = v101XFromGroup(dm[L], G); if (q && !q.err) out.push(q); else sk++; }); });
    if (out.length) { v100XPush(out); n += out.length; }
    const msg = `已轉成既有物 ${n} 筆` + (sk ? `；壩／橫向排水略過 ${sk} 組（順著溪走＝護岸性質、太短或不在範圍內）` : '') + '。'; const m = document.getElementById('v100XMsg'); if (m) m.textContent = msg; updateStatus('✅ ' + msg); return n; }; }
{ const _u = v100XLayerUI; v100XLayerUI = function () {   // 圖層表加地物碼名稱、取線範圍
    _u.apply(this, arguments); const d = document.getElementById('v100XDlg'); if (!d) return;
    const L = v100XLayers(); d.querySelectorAll('.v100x-ly').forEach(sel => { const m = L.find(x => x.layer === sel.dataset.l), c = m && v103Code(m), td = sel.closest('tr').firstElementChild; if (c && V103_CODES[c]) td.insertAdjacentHTML('beforeend', ` <span style="color:#7c3aed;font-size:10.5px;">〔${V103_CODES[c][0]}〕</span>`); });
    const bar = d.querySelector('div[style*="margin-top:8px"]'); if (bar) bar.insertAdjacentHTML('afterbegin', `<span style="align-self:center;font-size:11px;">取線範圍 ±<input id="v103ExRange" class="input-num" type="number" min="10" max="150" step="10" value="${V103EX.range}" style="width:54px;"> m</span>`);
    const note = d.querySelector('div[style*="font-size:11px;margin-bottom:6px"]'); if (note) note.innerHTML = '系統先依測量地物碼（如 $00350 路面、$00150 擋土牆、$00380 水溝、$00270 暗溝）再依圖層名猜種類，可改；選好會記在這個專案。碼義依圖而異，不對請直接改下拉。防砂壩、橫向排水只轉「橫向（垂直中心線）」的相連線組，順著溪的線視為護岸性質不轉。取線範圍預設 ±60 m，可調 10～150 m。'; }; }
{ const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { o.data.v103 = Object.assign(o.data.v103 || {}, { pgTopo: PG.topo, pgTopoOut: PG.topoOut }); if (state.exoCodes && Object.keys(state.exoCodes).length) o.data.v103.exoCodes = state.exoCodes; } catch (e) { } return o; };
  const _ap = applyProject; applyProject = function (obj) { state.exoCodes = JSON.parse(JSON.stringify((obj && obj.data && obj.data.v103 && obj.data.v103.exoCodes) || {})); try { const V = obj && obj.data && obj.data.v103; if (V && typeof V.pgTopo === 'boolean') PG.topo = V.pgTopo; if (V && typeof V.pgTopoOut === 'boolean') PG.topoOut = V.pgTopoOut; } catch (e) { } return _ap.apply(this, arguments); }; }
function v103DamTop(m) {   // 既有壩：壩軸上的最高地形＝壩頂；河床取壩上、下游 1.5 m 的最低點
  try {
    const q = m.q, secs = state.sections || []; if (!secs.length || typeof sampleGroundAtOffset !== 'function') return null;
    let sc = (m.s0 + m.s1) / 2, sec = secs.reduce((b, s) => (Math.abs(s.sta - sc) < Math.abs(b.sta - sc) ? s : b), secs[0]);
    let o0 = -Infinity, o1 = Infinity; const E = (q.ol && q.ol.length && typeof v101OlExt === 'function') ? v101OlExt(q) : null;
    if (E && Number.isFinite(E.o0)) { o0 = E.o0; o1 = E.o1; } else if (q.kind === 'dam') { o0 = -(q.wL || 5); o1 = q.wR || 5; }
    let top = -Infinity; for (let k = 0; k <= 20; k++) { const o = o0 + (o1 - o0) * k / 20, z = sampleGroundAtOffset(sec, o); if (Number.isFinite(z)) top = Math.max(top, z); }
    const zb = Math.min(...[groundAt(m.s0 - 1.5), groundAt(m.s1 + 1.5)].filter(Number.isFinite));
    if (!Number.isFinite(top) || !Number.isFinite(zb)) return null; return Math.max(top, zb + 0.5);
  } catch (e) { return null; }
}

/* ---------- 四、翼頂緩坡：石籠平放提醒 ---------- */
{ const _q = v99Qty; v99Qty = function (a) {
    const r = _q.apply(this, arguments);
    try { if (typeof v102IsWing === 'function' && v102IsWing(a) && !V102ATT.rng) { const sl = v102WingGeo(a).filter(G => G.slope > 0.05); if (sl.length && r && r.rows && r.rows.length) { const t = `⚠ 翼頂有 ${sl.map(G => (G.slope * 100).toFixed(0)).join('／')} cm 高差（緩坡），石籠底面平放、取翼頂低處；請確認「翼頂要平」，否則下方需回填或調整翼頂。`; r.rows[0] = Object.assign({}, r.rows[0], { fx: r.rows[0].fx + '　' + t });
          const k = a.id + '|' + sl.map(G => G.slope.toFixed(2)).join(','); if (V103.wk !== k) { V103.wk = k; setTimeout(() => updateStatus('⚠ ' + t), 0); } } } } catch (e) { }
    return r; }; }

/* ---------- 五、中心線置中到兩岸中間（按鈕觸發、預覽、可復原） ---------- */
var V103C = { pre: null };
function v103CenEDef(s) { try { return rvEDef0(s, 7); } catch (e) { return 3.5; } }
function v103CenSmoothD(raw, step) {   // raw：[{s,d|null}] → 補洞（≤60 m 內插）、兩端漸變回 0
  const n = raw.length, dd = new Array(n).fill(0), idx = []; raw.forEach((r, k) => { if (r.d !== null) idx.push(k); });
  if (!idx.length) return dd;
  const runs = []; let a = idx[0], p = idx[0];
  for (let i = 1; i < idx.length; i++) { if ((idx[i] - p) * step > 60) { runs.push([a, p]); a = idx[i]; } p = idx[i]; } runs.push([a, p]);
  runs.forEach(([i0, i1]) => {
    let last = i0; dd[i0] = raw[i0].d;
    for (let k = i0 + 1; k <= i1; k++) if (raw[k].d !== null) { for (let j = last + 1; j < k; j++) dd[j] = raw[last].d + (raw[k].d - raw[last].d) * (j - last) / (k - last); dd[k] = raw[k].d; last = k; }
    const Lf = Math.max(15, Math.min(40, 10 * Math.max(Math.abs(raw[i0].d), Math.abs(raw[i1].d)))), nf = Math.round(Lf / step);
    for (let j = 1; j <= nf; j++) { const t = 1 - j / (nf + 1); if (i0 - j >= 0) dd[i0 - j] += raw[i0].d * t; if (i1 + j < n) dd[i1 + j] += raw[i1].d * t; }
  });
  return dd;
}
function v103CenCompute() {
  const al = state.alignment, N0 = (state.axisNodes || []).map(n => ({ x: n.x, y: n.y, r: n.r }));
  if (!al || N0.length < 2 || !al.segments || !al.segments.length) return { err: '請先建立中心線。' };
  if (!state.revs.some(r => r.side === 'L') || !state.revs.some(r => r.side === 'R')) return { err: '左右兩岸都要有護岸才能置中。' };
  const a0 = al.startSta, b0 = al.endSta, step = 1, raw = [], S = [];
  for (let s = a0; s < b0 + 1e-9; s += step) S.push(Math.min(s, b0)); if (S[S.length - 1] < b0 - 1e-6) S.push(b0);
  RV_ZDIRTY = true;
  S.forEach(s => { const A = rvActive('L', s), B = rvActive('R', s); let d = null; if (A && B) { const ed = v103CenEDef(s); d = (rvERaw(B, s, ed) - rvERaw(A, s, ed)) / 2; } raw.push({ s, d }); });
  if (raw.every(r => r.d === null)) return { err: '左右兩岸沒有同時有護岸的範圍。' };
  const dd = v103CenSmoothD(raw, step), dmax = Math.max(...dd.map(Math.abs));
  if (dmax < 0.05) return { err: '中心線已經在兩岸中間（偏差小於 5 cm）。' };
  const G = S.map(s => getPointAndNormalAtStation(s)), dAt = s => { const k = Math.max(0, Math.min(S.length - 1, (s - a0) / step)), i = Math.floor(k), j = Math.min(S.length - 1, i + 1); return dd[i] + (dd[j] - dd[i]) * (k - i); };
  const T = S.map((s, k) => ({ s, d: dd[k], x: G[k].x - G[k].nx * dd[k], y: G[k].y - G[k].ny * dd[k] })).filter((_, k) => k % 3 === 0 || k === S.length - 1);
  const rpos = N0.filter((n, i) => i > 0 && i < N0.length - 1 && n.r > 0).map(n => n.r), rNew = rpos.length ? Math.min(...rpos) : (parseFloat((document.getElementById('defaultIpRadius') || {}).value) || 20);
  const rt = (a, b) => { const L = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.y - a.y) / L, -(b.x - a.x) / L]; };   // 前進方向的右側單位法向
  const nodes = N0.map((n, i) => { const pr = projectWorldPointToAlignment(n.x, n.y), d = pr ? dAt(pr.sta) : 0; if (Math.abs(d) < 1e-6) return { x: n.x, y: n.y, r: n.r };
    const r1 = i > 0 ? rt(N0[i - 1], n) : null, r2 = i < N0.length - 1 ? rt(n, N0[i + 1]) : null; let vx, vy;
    if (r1 && r2) { const dt = 1 + r1[0] * r2[0] + r1[1] * r2[1]; vx = (r1[0] + r2[0]) / Math.max(0.2, dt); vy = (r1[1] + r2[1]) / Math.max(0.2, dt); } else { const q = r1 || r2; vx = q[0]; vy = q[1]; }
    return { x: n.x + vx * d, y: n.y + vy * d, r: n.r }; });
  const saveN = state.axisNodes; let added = 0, resid = 0, pts = null;
  const polyline = () => { computeHorizontalAlignment(); const al2 = state.alignment, out = []; for (let s = al2.startSta; s < al2.endSta + 1e-9; s += 2) { const g = getPointAndNormalAtStation(Math.min(s, al2.endSta)); if (g) out.push([g.x, g.y]); } return out; };
  try {
    const tryAdd = () => {
      let C = []; T.forEach(t => { const pr = projectWorldPointToAlignment(t.x, t.y); if (pr && pr.dist > 0.15) C.push({ dist: pr.dist, t, sta: pr.sta }); });
      C.sort((a, b) => b.dist - a.dist);
      for (const w of C) {
        const g1 = getPointAndNormalAtStation(w.sta - 2), g2 = getPointAndNormalAtStation(w.sta + 2); if (!g1 || !g2) continue;
        if (Math.abs(Math.atan2(g1.nx * g2.ny - g1.ny * g2.nx, g1.nx * g2.nx + g1.ny * g2.ny)) > 0.02) continue;   // 在圓弧上：不加 IP（靠移動既有 IP）
        let at = nodes.length - 1; const ps = nodes.map(n => projectWorldPointToAlignment(n.x, n.y));
        for (let i = 1; i < nodes.length; i++) if (ps[i] && ps[i].sta > w.sta) { at = i; break; }
        if (nodes.some((n, i) => ps[i] && Math.abs(ps[i].sta - w.sta) < 3)) continue;
        const P = nodes[at - 1], Q = nodes[at], tx = w.t.x, ty = w.t.y, a1 = Math.atan2(ty - P.y, tx - P.x), a2 = Math.atan2(Q.y - ty, Q.x - tx); let dl = Math.abs(a2 - a1); if (dl > Math.PI) dl = 2 * Math.PI - dl;
        const sag = rNew * (1 / Math.cos(Math.min(dl, 1.2) / 2) - 1), mx = (P.x + Q.x) / 2 - tx, my = (P.y + Q.y) / 2 - ty, ml = Math.hypot(mx, my) || 1;
        nodes.splice(at, 0, { x: tx - mx / ml * sag, y: ty - my / ml * sag, r: rNew }); added++; return true;
      }
      return false;
    };
    for (let it = 0; it < 16; it++) {
      state.axisNodes = nodes.map(n => ({ x: n.x, y: n.y, r: n.r })); computeHorizontalAlignment(); if (!state.alignment.segments || !state.alignment.segments.length) break;
      let worst = 0; T.forEach(t => { const pr = projectWorldPointToAlignment(t.x, t.y); if (pr && pr.dist > worst) worst = pr.dist; }); resid = worst;
      if (worst <= 0.15 || !tryAdd()) break;
    }
    state.axisNodes = nodes.map(n => ({ x: n.x, y: n.y, r: n.r })); computeHorizontalAlignment();
    pts = polyline();
  } finally { state.axisNodes = saveN; computeHorizontalAlignment(); }
  const oldPts = []; for (let s = a0; s < b0 + 1e-9; s += 2) { const g = getPointAndNormalAtStation(Math.min(s, b0)); if (g) oldPts.push([g.x, g.y]); }
  return { nodes, added, resid, dmax, pts, oldPts, S, dd, rNew };
}
function v103CenterOpen() {
  const c = v103CenCompute(); if (c.err) { updateStatus('⚠ ' + c.err); return; }
  V103C.pre = c; requestRedraw();
  let d = document.getElementById('v103CenDlg'); if (d) d.remove(); d = document.createElement('div'); d.id = 'v103CenDlg'; d.classList.add('dz-light');
  d.style.cssText = 'position:fixed;right:24px;top:90px;z-index:9999;background:var(--bg-panel,#fff);color:var(--text-main,#111);border:1px solid var(--border-dim,#ccc);border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.3);padding:10px 12px;width:min(340px,92vw);font-size:12px;line-height:1.6;';
  d.innerHTML = `<b>⇔ 中心線置中預覽</b><div style="margin-top:4px;">圖面已畫出：灰＝現有中心線、紫＝置中後新線。<br>最大位移 ${c.dmax.toFixed(2)} m；新增 IP ${c.added} 個（半徑沿用現有最小 ${c.rNew} m）；與兩岸中間最大偏差 ${c.resid.toFixed(2)} m。<br><span style="color:var(--text-muted);">只動左右岸都有護岸的區間，兩端各自漸變接回原線；結構物、加樁、護岸範圍、縱斷設計點跟著新線長度重算樁號；左右護岸的 e 值改成兩邊一樣。套用後可 Ctrl＋Z 一次還原。</span></div>
    <div style="display:flex;gap:6px;margin-top:8px;"><button class="btn primary" onclick="v103CenterApply()">套用</button><button class="btn" onclick="v103CenterCancel()">取消</button></div>`;
  document.body.appendChild(d); updateStatus('⇔ 中心線置中預覽：確認後按「套用」。');
}
function v103CenterCancel() { V103C.pre = null; const d = document.getElementById('v103CenDlg'); if (d) d.remove(); requestRedraw(); }
function v103Remap(M, keyOf) {   // 依對應函式 M(舊樁號→新樁號) 換算所有以樁號記錄的資料
  const F = v => (Number.isFinite(+v) && v !== null && v !== '' ? +(+M(+v)).toFixed(3) : v), R = (o, a, b) => { if (o) { if (Number.isFinite(o[a]) && o[a] !== null) o[a] = F(o[a]); if (Number.isFinite(o[b]) && o[b] !== null) o[b] = F(o[b]); } };
  (state.structs || []).forEach(s => { s.sta = F(s.sta); });
  (state.revs || []).forEach(rv => { R(rv, 's0', 's1'); (rv.raises || []).forEach(q => R(q, 's0', 's1')); (rv.wids || []).forEach(q => R(q, 's0', 's1')); (rv.cps || []).forEach(q => { q.s = F(q.s); }); (rv.bios || []).forEach(q => { if (Number.isFinite(+q.sta)) q.sta = F(q.sta); }); rv._pck = null; });
  (state.dns || []).forEach(d => { if (d.mode === 'A') R(d, 's0', 's1'); });
  (state.grades || []).forEach(G => { if (G.src !== 'cl') return; R(G, 's0', 's1'); (G.segs || []).forEach(q => R(q, 'a', 'b')); if (G.ov) { const n = {}; Object.keys(G.ov).forEach(k => { n[F(parseFloat(k)).toFixed(2)] = G.ov[k]; }); G.ov = n; } G._r = null; });
  (state.tfrs || []).forEach(t => R(t, 's0', 's1'));
  const P = state.profile; (P.vips || []).forEach(v => { v.sta = F(v.sta); }); P.vips.sort((a, b) => a.sta - b.sta); (P.drops || []).forEach(d => { if (Number.isFinite(+d.sta)) d.sta = F(d.sta); });
  (state.pf.lines || []).forEach(ln => { Object.keys(ln).forEach(k => { if (Array.isArray(ln[k]) && ln[k].length && ln[k][0] && Number.isFinite(+ln[k][0].sta)) { ln[k].forEach(q => { q.sta = F(q.sta); }); ln[k].sort((a, b) => a.sta - b.sta); } }); });
  (state.customStations || []).forEach(c => { if (!c.cf) c.s = F(c.s); });
  const rk = key => { const p = String(key).split('|'), s = parseFloat(p[0]); return Number.isFinite(s) ? (+M(s)).toFixed(2) + (p.length > 1 ? '|' + p.slice(1).join('|') : '') : key; };
  const nsp = {}; Object.keys(state.splits || {}).forEach(k => { const o = state.splits[k]; if (o && Number.isFinite(+o.sta)) o.sta = F(o.sta); nsp[rk(k)] = o; }); state.splits = nsp;
  ['secParams', 'secExt', 'secGround'].forEach(f => { const n = {}; Object.keys(state[f] || {}).forEach(k => { n[rk(k)] = state[f][k]; }); state[f] = n; });
  const nD = {}; Object.keys(state.pf.sideData || {}).forEach(k => { nD[rk(k)] = state.pf.sideData[k]; }); state.pf.sideData = nD;
  (state.att || []).forEach(q => R(q, 's0', 's1'));
  (state.exo || []).forEach(q => { R(q, 's0', 's1'); if (Array.isArray(q.pr)) q.pr.forEach(r => { r[0] = F(r[0]); }); if (Array.isArray(q.ol)) q.ol.forEach(L => L.forEach(p => { p[0] = F(p[0]); })); });
  (state.paves || []).forEach(q => R(q, 's0', 's1'));
}
function v103CenterApply() {
  const c = V103C.pre; if (!c) return; const d = document.getElementById('v103CenDlg'); if (d) d.remove(); V103C.pre = null;
  pushUndoSnapshot(); V103.mute++;
  try {
    const al = state.alignment, a0 = al.startSta, b0 = al.endSta, S = c.S, dd = c.dd, ed = s => v103CenEDef(s), oldAl = al;
    // 1) 各護岸新的 e（舊樁號取樣，之後換成新樁號）
    const dAt = s => { const k = Math.max(0, Math.min(S.length - 1, (s - a0))), i = Math.floor(k), j = Math.min(S.length - 1, i + 1); return dd[i] + (dd[j] - dd[i]) * (k - i); };
    const eNew = new Map(); RV_ZDIRTY = true;
    state.revs.forEach(rv => { const L = rvLim(rv), sg = rv.side === 'L' ? 1 : -1, pts = []; const n = Math.max(2, Math.ceil((L.b - L.a) / 2));
      for (let k = 0; k <= n; k++) { const s = L.a + (L.b - L.a) * k / n, base = rvERaw(rv, s, ed(s)) - rvWiden(rv, s); pts.push([s, Math.max(0.05, base + sg * (rvActive(rv.side, s) === rv ? dAt(s) : 0))]); }
      eNew.set(rv, pts); });
    // 2) 舊樁號 → 世界座標，新中心線建好後投影得新樁號
    const old = []; for (let s = a0; s < b0 + 1e-9; s += 1) { const ss = Math.min(s, b0), g = getPointAndNormalAtStation(ss); if (g) old.push([ss, g.x, g.y]); }
    state.axisNodes = c.nodes.map(n => ({ x: n.x, y: n.y, r: n.r })); computeHorizontalAlignment();
    const knots = old.map(([s, x, y]) => { const pr = projectWorldPointToAlignment(x, y); return [s, pr ? pr.sta : s]; });
    for (let i = 1; i < knots.length; i++) if (knots[i][1] < knots[i - 1][1]) knots[i][1] = knots[i - 1][1];
    const M = v => { if (v <= knots[0][0]) return v + (knots[0][1] - knots[0][0]); const K = knots[knots.length - 1]; if (v >= K[0]) return v + (K[1] - K[0]); const i = Math.max(0, Math.min(knots.length - 2, Math.floor(v - knots[0][0]))), A = knots[i], B = knots[i + 1], t = B[0] > A[0] ? (v - A[0]) / (B[0] - A[0]) : 0; return A[1] + (B[1] - A[1]) * t; };
    const m0 = state.revs.map(rv => ({ rv, L: rvLim(rv), nl: rv.s0 === null && rv.s1 === null }));
    v103Remap(M);
    // 3) 護岸 e：以控制點寫回（簡化後），起迄用新樁號
    m0.forEach(({ rv, L }) => { const pts = eNew.get(rv).map(([s, e]) => ({ s: M(s), e })); if (pts.length < 2) return;
      const keep = [pts[0], pts[pts.length - 1]];   // 端點＝e0／e1；其餘依 pchip 誤差逐點加入控制點
      for (let it = 0; it < 80; it++) { const P = keep.slice().sort((a, b) => a.s - b.s); let w = null, wd = 0.02; pts.forEach(p => { const d = Math.abs(rvPchip(P, p.s) - p.e); if (d > wd) { wd = d; w = p; } }); if (!w) break; keep.push(w); }
      keep.sort((a, b) => a.s - b.s); rv.e0 = +keep[0].e.toFixed(3); rv.e1 = +keep[keep.length - 1].e.toFixed(3);
      rv.cps = keep.slice(1, -1).map(q => ({ s: +q.s.toFixed(3), e: +q.e.toFixed(3) })); rv._pck = null; });
    RV_ZDIRTY = true; ST_SIG = ''; RV_SIG = '';
  } finally { V103.mute--; }
  rebuildAlignmentAndSections();
  const al2 = state.alignment; updateStatus(`✅ 中心線已置中到兩岸中間：長度 ${(+al2.totalLength).toFixed(2)} m，新增 IP ${c.added} 個。Ctrl＋Z 可一次還原。`);
}
{ const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try { const c = V103C.pre; if (!c || state.viewMode !== '2D') return; const S = p => worldToScreen2D(p[0], p[1]);
      ctx.save(); ctx.lineWidth = 2.2; ctx.setLineDash([]); ctx.strokeStyle = '#94a3b8'; ctx.beginPath(); c.oldPts.forEach((p, i) => { const q = S(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke();
      ctx.strokeStyle = '#a855f7'; ctx.setLineDash([8, 4]); ctx.lineWidth = 2.6; ctx.beginPath(); c.pts.forEach((p, i) => { const q = S(p); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = '#a855f7'; c.nodes.forEach(n => { const q = S([n.x, n.y]); ctx.fillRect(q.x - 3, q.y - 3, 6, 6); }); ctx.restore(); } catch (e) { }
  }; }

/* ---------- 六、平面分頁：既有物卡移到第二個；IP 表卡不撐高 ---------- */
window.addEventListener('load', () => setTimeout(() => { try {
  const tab = document.getElementById('tab-align'); if (!tab) return;
  const ip = [...tab.querySelectorAll('.sec-card')].find(c => /IP 要素表/.test((c.querySelector('.sec-title') || {}).textContent || '')); if (ip) { ip.style.flex = '0 0 auto'; ip.style.display = 'block'; }
  const ex = v101ExCard(), kids = [...tab.children].filter(c => c.classList && c.classList.contains('sec-card'));
  if (ex && kids.length > 1 && kids[1] !== ex) tab.insertBefore(ex, kids[1]);
} catch (e) { console.warn('v103 layout', e); } }, 400));

/* ---------- U2：把手拖放後落在其他結構物上 → 警告 ---------- */
function v103DropCheck(st, D) {
  RV_ZDIRTY = true; const Z = rvZones(), me = Z.find(z => z.sid === st.id); if (!me) return;
  const hit = Z.filter(z => z.sid !== st.id && z.a < me.b - 0.05 && z.b > me.a + 0.05);
  if (hit.length) updateStatus(`⚠ 「${st.name}」現在與「${hit.map(z => z.name).join('、')}」的範圍重疊（${formatStation(me.a)}～${formatStation(me.b)}）；若不是要疊在一起，請再拖開或 Ctrl＋Z 復原。`);
}

/* ---------- U3：1366 專頁左欄下拉被截字、頂列換行 → 允許換行、下拉撐滿 ---------- */
function v103PgFix() {
  try { const L = document.getElementById('pgLeft'); if (!L) return;
    L.querySelectorAll('select').forEach(s => { const p = s.parentElement; if (p && getComputedStyle(p).display.indexOf('flex') >= 0) { p.style.flexWrap = 'wrap'; } s.style.minWidth = '118px'; s.style.maxWidth = '100%'; s.style.flex = '1 1 118px'; s.style.textOverflow = 'clip'; });
    const h = document.getElementById('pgHead'); if (h) { h.style.flexWrap = 'wrap'; h.style.rowGap = '4px'; } } catch (e) { }
}
['pgOpen', 'pgExtra'].forEach(n => { if (typeof window[n] === 'function') { const _f = window[n]; window[n] = function () { const r = _f.apply(this, arguments); setTimeout(v103PgFix, 60); setTimeout(v103PgFix, 400); return r; }; } });
