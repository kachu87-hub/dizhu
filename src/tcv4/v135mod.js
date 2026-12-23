/* ============================================================================
   v13.5（2026-12-23）下一步 92～97 一次修
   92  護岸卡片／專頁左側小預覽圖：有標準圖斷面線的型式改畫標準圖線條（不畫計算外形）
   93  畫完特徵線等重建動作後，左側不再自己跳到「套地圖」卡（重建保留收合狀態、回上層時旗標同步）
   94  護岸測試：溪流檔 DXF 匯出失敗（端頭收邊各線取自己的末點）、全線數量總表件數改用各段取整後數字、
       寫死參數改成有作用（三明治排水管間距、A 型橫筋間距、土石籠袋尺寸、B 型立椿間距／長）、只影響圖面的欄位標示、
       新增或換成被隱藏類別（擋土牆／護岸顯示關）時自動打開並提示、主材料鍵對不到數量列修正
   95  工項型式圖卡縮圖：建置時預先畫好嵌入（第一次開不再停頓）；壩、副壩、固床工改用立面（順水流長形型式留斷面）
   96  鋼構壩縱斷面改畫側視（切在主管上，含上下游主管、橫管層、底版、打底）；鋼構中心對齊樁號；
       縱斷面挖填陰影在落差樁號依前後斷面垂直切開
   97  壩體測試：同樁號落差前／後斷面一律保留（不被護岸接壩樁號取代）、階梯式固床工趾到壩軸設計線拉平到頂高、
       丁壩／砌石階梯／防汛階梯新放時頂高貼設計河床、橫斷單樁標題不壓「右岸／面向上游」行
   localStorage dizhu.v135='0' 關閉本版所有改變（除錯比對用）
   ============================================================================ */
const V135 = {
  on() { try { return localStorage.getItem('dizhu.v135') !== '0'; } catch (e) { return true; } },
  INTU: ['支', '塊', '片', '個', '組', '只', '袋', '處', '孔', '座', '籠', '根'],
  rvSeen: null,
  TH: (typeof V135_TH !== 'undefined') ? V135_TH : {}
};

/* ---------------- 93 特徵線後跳到套地圖卡 ---------------- */
function v135DemKey(c) { const t = c && c.querySelector(':scope > .sec-title'); return t ? (t.dataset.demk || (/DEM/.test(t.textContent) ? 'dem' : /底圖/.test(t.textContent) ? 'bm' : '')) : ''; }
if (typeof v127Fold === 'function') {
  const _f = v127Fold;
  v127Fold = function (c) {
    const r = _f.apply(this, arguments);
    try { if (V135.on() && c && c.classList.contains('demfold') && typeof DEM !== 'undefined') { const k = v135DemKey(c); if (k && DEM.open[k]) { DEM.open[k] = false; demSaveOpen(); } } } catch (e) { }
    return r;
  };
}
if (typeof dzMapUI === 'function') {
  const _m = dzMapUI;
  dzMapUI = function () {
    if (!V135.on()) return _m.apply(this, arguments);
    const box = document.getElementById('dzMapBox'), was = {};
    try { if (box) box.querySelectorAll(':scope > .sec-card').forEach(c => { const k = v135DemKey(c); if (k) was[k] = c.classList.contains('folded'); }); } catch (e) { }
    const r = _m.apply(this, arguments);
    try {
      const b2 = document.getElementById('dzMapBox');
      if (b2) b2.querySelectorAll(':scope > .sec-card').forEach(c => { const k = v135DemKey(c); if (k && k in was) { c.classList.toggle('folded', was[k]); if (typeof DEM !== 'undefined' && was[k] && DEM.open[k]) { DEM.open[k] = false; demSaveOpen(); } } });
    } catch (e) { }
    return r;
  };
}

/* ---------------- 94 B1 平面 DXF 端頭收邊（三線點數不同時各取自己的末點） ---------------- */
function v135Ends(pc) {
  const L = a => (a && a.length ? a[a.length - 1] : null), F = a => (a && a.length ? a[0] : null);
  return { a: [F(pc.toe), F(pc.top), F(pc.back)].filter(Boolean), b: [L(pc.toe), L(pc.top), L(pc.back)].filter(Boolean) };
}

/* ---------------- 94 B2 全線數量總表：件數用各段取整後的數字 ---------------- */
{
  const _t = rvTotals;
  rvTotals = function (side) {
    const T = _t.apply(this, arguments); T.R = {};
    try { state.revs.forEach(rv => { if ((side && rv.side !== side) || !rv._q) return; (rv._q.rows || []).forEach(x => { const k = x.k + '|' + x.u; T.R[k] = (T.R[k] || 0) + (+x.v || 0); }); }); } catch (e) { }
    return T;
  };
}
function v135TotVal(t, k) {   // 總表格子：有各段數量列就用列的加總（件數已取整），否則照舊
  if (V135.on() && t.R && t.R[k.k + '|' + k.u] !== undefined && !['EX', 'BF'].includes(k.k)) return t.R[k.k + '|' + k.u];
  return (k.k === 'EX' ? t.EX : k.k === 'BF' ? t.BF : k.k === 'nP' ? t.nP : k.k === 'nJ' ? t.nJ : k.k === 'nW' ? t.nW : (t.I[k.k] || 0));
}
function v135Dec(u, d) { return V135.on() && V135.INTU.includes(u) ? 0 : d; }

/* ---------------- 94 B3 寫死參數改成有作用 ---------------- */
function v135WrapModel(key, fn) {
  if (typeof TCO_T === 'undefined' || !TCO_T[key]) return;
  const _m = TCO_T[key].model;
  TCO_T[key].model = function (R) { const m = _m.apply(this, arguments); try { if (V135.on() && m) fn(m, R || {}); } catch (e) { console.warn('v135 ' + key, e); } return m; };
}
// 三明治砌石 s406：排水管支數＝ceil(臨水面面積／(S²/2))（梅花交錯；預設 S＝2.0 m → 2.0 m²，與原圖相同）
v135WrapModel('s406', (m, R) => {
  const S = Math.max(0.5, (+R.S_weep || 200) / 100), A = S * S / 2, q = (m.quantities || []).find(x => /排水管/.test(x.name)); if (!q || !m.ptFrontToe || !m.ptFrontTop) return;
  const Ls = Math.hypot(m.ptFrontTop[0] - m.ptFrontToe[0], m.ptFrontTop[1] - m.ptFrontToe[1]) / 100, Lm = m.Lm || 10, Af = Ls * Lm, n = Math.max(4, Math.ceil(Af / A)), one = m.n_weeps ? q.total / m.n_weeps : 0;
  if (!(one > 0)) return;
  m.n_weeps = n; q.total = n * one; q.perM = q.total / Lm;
  q.formula = `ceil(斜面 ${Ls.toFixed(2)}m × ${Lm.toFixed(1)}m ÷ (間距 ${S.toFixed(2)}² / 2 ＝ ${A.toFixed(2)}m²)) = ${n}支 * ${one.toFixed(2)}m`;
  q.name = q.name.replace(/@[\d.]+m²/, `@${A.toFixed(2)}m²`); q.note = `共 ${n} 支（間距 ${S.toFixed(2)} m 梅花交錯）`;
});
// 土石籠 g404：每袋有效容積＝(袋寬−5)²×(袋高−10)（回摺 10 cm、黏扣帶 5 cm；預設 105×110 → 1.00 m³，與原圖「每 m³ 1 只」相同）
v135WrapModel('g404', (m, R) => {
  const bw = +R.bag_w || 105, bh = +R.bag_h || 110, V = Math.max(0.05, Math.max(1, bw - 5) ** 2 * Math.max(1, bh - 10) / 1e6), q = (m.quantities || []).find(x => /織布.*袋/.test(x.name)), g = (m.quantities || []).find(x => /土石籠網/.test(x.name)); if (!q || !g) return;
  const Lm = m.Lm || 10; q.perM = g.perM / V; q.total = q.perM * Lm;
  q.formula = `${g.perM.toFixed(2)} m³/m ÷ 每袋有效容積 ${V.toFixed(3)} m³（(${bw}−5)²×(${bh}−10)/10⁶）* ${Lm.toFixed(1)}m`;
  q.note = `每袋有效容積＝(袋寬−回摺 5)²×(袋高−回摺 10)；預設 105×110＝1.00 m³（原圖每 1 m³ 籠體 1 袋）`;
});
// A 型 arev：②橫筋支數 — 間距維持原圖預設 50 cm 時依原圖配筋表，改了間距就依 H／間距
v135WrapModel('arev', (m) => {
  const p = m.p; if (!p || !(p.sp2 > 0) || Math.abs(p.sp2 - 50) < 1e-9) return;
  const noRc = m.H <= p.hRc, n = Math.max(4, Math.round(p.H_cm / p.sp2)), r2 = noRc ? 0 : p.w13 * p.r2_len_m * n;
  p.r2_cnt = n; m.Q.r2 = r2; m.OV.r2_wt = +r2.toFixed(2); m.OV.formula_r2 = `${rvF(p.r2_len_m)} × ${p.w13} × ${n} 支（H ${p.H_cm} ÷ 間距 ${p.sp2} cm）`;
  m.OV.q_rebar = +((m.Q.r1 || 0) + r2).toFixed(2);
});
// B 型 bty：坡頂疏伐木立椿依間距、長度計支數與總長（原只列「生態護坡 每公尺 1 m」）
v135WrapModel('bty', (m) => {
  const sp = Math.max(5, +(m.p && m.p.stake_sp) || 38), L = Math.max(1, +(m.p && m.p.L_stake) || 100);
  m.Q.stk = 100 / sp; m.Q.stkL = m.Q.stk * L / 100;
});
if (typeof TC_TYPES !== 'undefined' && TC_TYPES.bty) {
  const T = TC_TYPES.bty;
  if (!T.items.some(x => x.k === 'stk')) T.items.push(
    { k: 'stk', it: '坡頂疏伐木立椿', u: '支', opt: false, fx: p => { try { const m = TCO_T.bty.model(p); return `100 ÷ 立椿間距 ${rvF(m.p.stake_sp, 0)} cm ＝ ${rvF(m.Q.stk, 2)} 支/m`; } catch (e) { return ''; } } },
    { k: 'stkL', it: '坡頂疏伐木立椿總長', u: 'm', opt: false, fx: p => { try { const m = TCO_T.bty.model(p); return `${rvF(m.Q.stk, 2)} 支/m × 椿長 ${rvF(m.p.L_stake / 100)} m`; } catch (e) { return ''; } } });
  const _q = T.qty; T.qty = function (G) { const o = _q.apply(this, arguments); try { if (V135.on() && G && G.M && G.M.Q) { o.stk = G.M.Q.stk || 0; o.stkL = G.M.Q.stkL || 0; } } catch (e) { } return o; };
}
// 只影響標準圖（或渠底示意、註記）的欄位：卡片上淡色斜體＋說明，不再像「改了沒反應」
const V135_NOTE = {
  hcell: { N_cell_pin: '標準圖註記用（錨釘支數依斜距、縱向間距計）', L_draw_cm: '只影響標準圖' },
  bty: { kbd: '渠底拋石／底版不計入護岸，只影響標準圖', D_bed_sub: '渠底拋石／底版不計入護岸，只影響標準圖', sd_dry: '只影響標準圖', sd_wet: '只影響標準圖', sd_bed: '只影響標準圖', N_bay: '只影響標準圖', L_draw: '只影響標準圖' },
  b403: { X_key: '只移止滑榫位置，體積不變' }
};
(function () {
  if (typeof TC_TYPES === 'undefined') return;
  Object.keys(TC_TYPES).forEach(k => {
    const T = TC_TYPES[k]; if (!T || !T.params) return;
    T.params.forEach(q => { const n = (V135_NOTE[k] || {})[q.k] || (q.g === 'draw' ? '只影響標準圖' : (/^(L_draw|L_draw_cm|N_bay|N_col)$/.test(q.k) ? '只影響標準圖' : '')); if (n && !q.v135n) q.v135n = n; });
  });
  // 94 U2：主材料鍵對不到數量列時改用第一個數量列
  Object.keys(TC_TYPES).forEach(k => { const T = TC_TYPES[k]; if (T && T.items && T.items.length && T.prim && !T.items.some(x => x.k === T.prim)) T.prim = T.items[0].k; });
})();
{
  const _pi = rvParamIn;
  rvParamIn = function (q, p) {
    const h = _pi.apply(this, arguments);
    if (!V135.on() || !q || !q.v135n) return h;
    return h.replace(/^<span title="([^"]*)">([^<]*)<\/span>/, (s, t, nm) => `<span class="v135n" title="${rvEsc(q.v135n)}${t ? '｜' + t : ''}" style="color:var(--text-muted);font-style:italic;">${nm} <span style="font-size:9px;">（圖）</span></span>`);
  };
}

/* ---------------- 94 U1 新增或換成被隱藏的類別：自動打開顯示並提示 ---------------- */
{
  const _r = rvRecalc;
  rvRecalc = function () {
    const r = _r.apply(this, arguments);
    try {
      if (!V135.on()) return r;
      const cur = new Map((state.revs || []).map(rv => [rv.id, rv.type]));
      if (V135.rvSeen) {
        const hit = new Set();
        cur.forEach((t, id) => { if (V135.rvSeen.get(id) === t) return; const c = tcType(t).cat; if ((state.rvCatShow || {})[c] === false) hit.add(c); });
        if (hit.size) {
          hit.forEach(c => { state.rvCatShow[c] = true; });
          const nm = [...hit].map(c => (TC_CATS.find(x => x.id === c) || {}).label || c).join('、');
          RV_SIG = ''; setTimeout(() => { try { rvRenderUI(); requestRedraw(); updateStatus(`👁 「${nm}」顯示原本是關閉的，已自動打開（剛新增或換型式的${nm}才看得到）。`); } catch (e) { } }, 0);
        }
      }
      V135.rvSeen = cur;
    } catch (e) { }
    return r;
  };
  const _ap = applyProject;
  applyProject = function () { V135.rvSeen = null; const r = _ap.apply(this, arguments); V135.rvSeen = null; try { V135.rvSeen = new Map((state.revs || []).map(rv => [rv.id, rv.type])); } catch (e) { } return r; };
}

/* ---------------- 92 護岸卡片／專頁小預覽：畫標準圖斷面線 ---------------- */
function v135WizSec(R) { try { return V135.on() && typeof v133SecFor === 'function' ? v133SecFor(R) : null; } catch (e) { return null; } }
function v135DrawO(c, O, map, kpx, thumb) {   // 原圖圖元畫到任意 canvas（tcoCanvas 只能畫主畫面 ctx）
  const lw = w => Math.max(0.5, Math.min(1.2, (w || 1) * (thumb ? 0.35 : 0.5)));
  const path = (pts, cl) => { c.beginPath(); pts.forEach((p, i) => { const s = map(p[0], p[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); if (cl) c.closePath(); };
  let clipN = 0;
  O.forEach(o => {
    if (o.k === 'CB') { c.save(); clipN++; path(o.p, true); c.clip(); return; }
    if (o.k === 'CE') { if (clipN) { c.restore(); clipN--; } return; }
    c.save(); c.setLineDash(o.d && o.d.length ? o.d : []);
    if (o.k === 'L' && o.p && o.p.length > 1) { path(o.p, false); c.strokeStyle = o.c || '#e2e8f0'; c.lineWidth = lw(o.w); c.stroke(); }
    else if (o.k === 'P' && o.p && o.p.length > 1) { path(o.p, !!o.cl); if (o.f) { c.fillStyle = o.f; c.fill(); } if (o.c) { c.strokeStyle = o.c; c.lineWidth = lw(o.w); c.stroke(); } }
    else if (o.k === 'C' && !thumb) { const s = map(o.x, o.y), r = Math.max(0.8, o.r * kpx); c.beginPath(); c.arc(s[0], s[1], r, 0, Math.PI * 2); if (o.f) { c.fillStyle = o.f; c.fill(); } c.strokeStyle = o.c || '#e2e8f0'; c.lineWidth = 0.6; c.stroke(); }
    c.restore();
  });
  while (clipN-- > 0) c.restore();
}

function v135WizA(c, T, R, G, X, Y, thumb) {   // A 類（乾砌石、箱籠、土石籠、三明治、堆疊蜂巢）：同橫斷面，計算外形上疊原圖細部
  try { if (!V135.on() || !T.orig || !G.A || typeof tcoSecPrims !== 'function') return; const S = tcoSecPrims(T, R); if (!S || !S.O) return;
    const k = Math.abs(X(G.A(100)) - X(G.A(0))) / 100; v135DrawO(c, S.O, (x, y) => [X(G.A(x)), Y(G.Z(y))], k, thumb); } catch (e) { }
}

/* ---------------- 97 B1 斷面樁號去重：同樁號有落差前／後就一律保留 ---------------- */
function v135Unique(all) {
  if (!V135.on()) return null;
  const out = []; let i = 0;
  while (i < all.length) {
    let j = i + 1; while (j < all.length && Math.abs(all[j].s - all[i].s) <= 0.02) j++;
    const G = all.slice(i, j), pp = G.filter(x => ['pre', 'post', 'up', 'dn'].includes(x.side));
    if (pp.length) { const seen = new Set(); pp.slice().sort((a, b) => (a.sideOrd || 0) - (b.sideOrd || 0)).forEach(x => { if (seen.has(x.side)) return; seen.add(x.side); out.push(x); }); }
    else { let b = G[0]; G.forEach(x => { if (x.priority > b.priority) b = x; }); out.push(b); }
    i = j;
  }
  return out;
}

/* ---------------- 97 B2 階梯式固床工 stf：趾（落差）到壩軸之間設計線拉平到頂高，壩軸上游接回原設計線 ---------------- */
V135.stfL = null; V135.stfK = '';
function v135StfList() {
  const S = state.structs || []; let k = '';
  for (const st of S) if (st && st.sty === 'stf') k += st.id + ':' + st.sta + ':' + st.dir + ':' + ((st.p || {}).d1) + ';';
  if (!k) return null;
  const P = state.profile;
  if (k === V135.stfK && V135.stfC === P.calc && V135.stfD === P.drops && V135.stfDs === (P.drops || []).map(d => d.sta + ':' + d.dz).join(',')) return V135.stfL;
  const dk = k;
  const L = [];
  S.forEach(st => {
    if (!st || st.sty !== 'stf' || typeof v100DropOff !== 'function') return; const off = v100DropOff(st); if (!(off > 0.01)) return;
    const d = (P.drops || []).find(q => q.sid === st.id); if (!d) return;
    const a = st.sta, t = d.sta, u = Math.sign(a - t) || 1;   // u：由趾往壩軸的方向
    const zT = V135._gz(t + u * 1e-4);   // 趾的壩軸側＝固床工頂
    // 壩軸往外接回原設計線：到下一個 VIP 或落差（取較近者），沒有就延 20 m
    let v = null; (P.calc || []).forEach(c => { if ((c.sta - a) * u > 0.5 && (v === null || Math.abs(c.sta - a) < Math.abs(v - a))) v = c.sta; });
    (P.drops || []).forEach(q => { if (q !== d && (q.sta - a) * u > 0.05 && (v === null || Math.abs(q.sta - a) < Math.abs(v - a))) v = q.sta - u * 1e-3; });
    if (v === null) v = a + u * 20;
    L.push({ a, t, u, zT, v, zV: V135._gz(v) });
  });
  V135.stfK = dk; V135.stfC = P.calc; V135.stfD = P.drops; V135.stfDs = (P.drops || []).map(d => d.sta + ':' + d.dz).join(','); V135.stfL = L; return L;
}
function v135StfZ(s, z0) {
  if (!V135.on() || V135._busy) return z0;
  V135._busy = 1;
  try {
    const L = v135StfList(); if (!L || !L.length) return z0;
    for (const o of L) {
      const ds = (s - o.t) * o.u, da = (s - o.a) * o.u, dv = (s - o.v) * o.u;
      if (ds > 1e-6 && da <= 0) return o.zT;                       // 趾～壩軸
      if (da > 0 && dv <= 0) { const k = (s - o.a) / (o.v - o.a); return o.zT + (o.zV - o.zT) * k; }   // 壩軸～下一點
    }
    return z0;
  } catch (e) { return z0; } finally { V135._busy = 0; }
}
{
  const _a = getDesignZ, _b = getDesignZBefore;
  V135._gz = s => _a(s);
  getDesignZ = function (s) { return v135StfZ(s, _a(s)); };
  getDesignZBefore = function (s) { return v135StfZ(s, _b(s)); };
}

/* ---------------- 97 B3 丁壩／砌石階梯／防汛階梯（連動關閉）新放或換型式時：頂高貼設計河床 ---------------- */
{
  const _sd = stSyncDrops;
  stSyncDrops = function () {
    try {
      if (V135.on()) (state.structs || []).forEach(st => { if (st && st.type === 'sill' && ['gro', 'sst', 'fst'].includes(st.sty) && st.link) st._v135z = 1; });
    } catch (e) { }
    const r = _sd.apply(this, arguments);
    try {
      (state.structs || []).forEach(st => {
        if (!st || !st._v135z) return; delete st._v135z;
        const up = stDesign(st).up; if (Number.isFinite(up)) st.zB = +(up - (+st.p.h2 || 0) - (+st.p.h3 || 0)).toFixed(4);
      });
    } catch (e) { console.warn('v135 B3', e); }
    return r;
  };
}

/* ---------------- 96 鋼構壩：鋼構中心對齊樁號、縱斷面側視（切在主管上） ---------------- */
if (typeof TCO_S !== 'undefined' && TCO_S.scd && typeof v98Views === 'function') {
  const _run = TCO_S.scd.run;
  TCO_S.scd.run = function (R, opt) {
    const out = _run.apply(this, arguments);
    try {
      if (!V135.on() || !out || !out.L || !out.L.S) return out;
      const P = out.P, m = P.__m, S0 = m && m.S0; if (!S0) return out;
      const B = P.B_slab / 100, sh = B / 2, Sd = out.L.S.map(s => {
        const q = Object.assign({}, s);
        if (s.t === 'pz' || s.t === 'sx') q.P = s.P.map(([u, x]) => [u - sh, x]);
        if (s.t === 'su' || s.t === 'bx') { q.u0 = s.u0 - sh; q.u1 = s.u1 - sh; }
        return q;
      });
      const xc = P.W_wing_L + S0.W_slope + S0.W_main / 2, nT = P.N_left + P.N_mid + P.N_right, span = (2 * nT - 1) * P.S_col, c0 = P.W_wing_L + S0.W_slope + (S0.W_main - span) / 2;
      const kM = Math.min(nT - 1, P.N_left), xs = (c0 + 2 * kM * P.S_col - xc) / 100;   // 溢流段第一座的上游側主管
      const V = v98Views(Sd, xs);
      // 中間橫管層（實體只有頂層橫管）：溢流段 N 層，由頂往下等分
      const zs = -P.H_mid / 100, H = P.H_mid / 100, dC = P.D_cross / 100, uU = -0.99 - 0.1, uD = 0.99 + 0.1, nb = Math.max(1, Math.round(P.N_bar_mid || 1));
      for (let i = 1; i < nb; i++) { const z1 = zs + H * i / nb; V.sect.push({ p: [[uU, z1 - dC], [uD, z1 - dC], [uD, z1], [uU, z1]], cl: true, c: V98.col.rock, f: null, d: false }); }
      // 主管埋入底版段（虛線）
      const d = P.D_main / 100, emb = P.H_embed / 100;
      [-0.99, 0.99].forEach(u => V.sect.push({ p: [[u - d / 2, zs - emb], [u + d / 2, zs - emb], [u + d / 2, zs], [u - d / 2, zs]], cl: true, c: V98.col.rock, f: null, d: true }));
      out.L = { S: Sd, V };
    } catch (e) { console.warn('v135 scd', e); }
    return out;
  };
  if (SLT.scd) SLT.scd.note = (SLT.scd.note || '').replace('鋼構段中心置於此樁號（左翼在左）', '鋼構段中心置於此樁號（左翼在左；順水流方向鋼構中心＝底版中心對齊樁號，v13.5）');
}

/* ---------------- 95 工項縮圖：預先畫好＋壩類用立面 ---------------- */
const V135_SECT = ['stepgs', 'sgs2', 'stf', 'fw', 'still', 'tro', 'gro', 'sst', 'fst', 'tdr', 'e606'];
if (typeof v132Prims === 'function') {
  const _p = v132Prims;
  v132Prims = function (it) {
    if (!V135.on() || !it || it.kind !== 'st') return _p.apply(this, arguments);
    try {
      if (it.sty && it.sty !== 'gen') {
        if (V135_SECT.includes(it.sty)) return _p.apply(this, arguments);
        const V = sltViews({ type: 'sill', sty: it.sty, sp: {} }); if (!V) return _p.apply(this, arguments);
        const A = [V.delev, V.elev].find(a => a && a.length); if (!A) return _p.apply(this, arguments);
        // 借用 v13.2 的材料判斷：暫時把立面當成斷面餵進去
        const V2 = Object.assign({}, V, { dsect: A, sect: A }); const sv = sltViews; let r;
        try { sltViews = () => V2; r = _p.apply(this, arguments); } finally { sltViews = sv; }
        return r;
      }
      const st = stNorm({ type: it.type }), g = stGeo(st), L = (g._sltLines || g.lines).elev || [], F = (g.fills && g.fills.elev) || [];
      if (!L.length && !F.length) return _p.apply(this, arguments);
      return F.map(p => ({ p, cl: true, m: 'conc' })).concat(L.map(l => ({ p: l.p, cl: false, m: 'line' })));
    } catch (e) { return _p.apply(this, arguments); }
  };
}
if (typeof catThumb === 'function') {
  const _ct = catThumb;
  catThumb = function (it) {
    try { if (V135.on() && it && !it.pend && V135.TH[it.id]) return V135.TH[it.id]; } catch (e) { }
    return _ct.apply(this, arguments);
  };
  // 沒嵌入的（我的型式、自訂）：開檔後閒置時分批先畫好
  const idle = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 200));
  setTimeout(() => { try {
    if (!V135.on() || typeof catItems !== 'function') return; const L = catItems().filter(it => it && !it.pend && !V135.TH[it.id]); let i = 0;
    const step = dl => { while (i < L.length && dl.timeRemaining() > 4) { try { catThumb(L[i]); } catch (e) { } i++; } if (i < L.length) idle(step); };
    idle(step);
  } catch (e) { } }, 4000);
}

/* ---------------- 97 B5 橫斷單樁：岸別／面向那一行不壓到圖框標題列 ---------------- */
V135.hdr = null;
if (typeof drawSingleCrossSectionBox === 'function') {
  const _d = drawSingleCrossSectionBox;
  drawSingleCrossSectionBox = function (sec, bx, by, bw, bh, isLarge) {
    try { if (isLarge) { const m = ctx.getTransform(), d = devicePixelRatio || 1; V135.hdr = [(m.b * bx + m.d * by + m.f) / d, (m.b * bx + m.d * (by + 24) + m.f) / d]; } } catch (e) { }
    return _d.apply(this, arguments);
  };
}
function v135LblY(y) {
  try { if (!V135.on() || !V135.hdr) return y; const [a, b] = V135.hdr; if (y + 15 < a - 1 || y > b + 1) return y;   // 沒重疊
    return a - 18 >= 40 ? a - 18 : b + 3; } catch (e) { return y; }
}
