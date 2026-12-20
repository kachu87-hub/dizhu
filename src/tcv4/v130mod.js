/* ============================================================================
   v13.0（148 號第一版：護岸、擋土牆圖面比照標準圖）＋下一步 85、控制點修正、踏步式總高
   85  攔石工 rockc（及丁壩 gro、砌石階梯 sst、防汛階梯 fst）：出露高不再當成「上下游落差」
       → 外包 h2＝0：開挖底＝原圖基礎底−10 cm、上下游設計線同高；舊專案（獨立高程）zB 加回原 h2，圖面位置不變
   控制點 專案座標像 TWD97 時預設只檢核、不套合（可勾「依控制點套合」）；套合時原座標差 >50 m 的點自動排除；
       地圖小視窗開在紫色◇原位置、青色（套合後）可關、畫測量範圍框與 0K+000；健康檢查框加「清除控制點」「DEM 檢查」鈕
   83  踏步式固床工 s0603：① 加「總高」欄（＝踏步高 h1＋H），H 欄名寫清楚
   86  縱斷面護岸頂線／基礎底線預設打開（舊專案載入時打開一次）；
       平面圖護岸／擋土牆 18 型式放大才畫細節（階梯線、格框、砌石、拋石、木樁、伸縮縫），縮小只畫外框；DXF 圖層 REV_PLAN_DET；
       堆疊式蜂巢 hc13 橫斷面：網格、加勁材、背側顆粒性回填、拋石塊、植生；數量拿掉伸縮縫、加「背側顆粒性回填材料」
   ============================================================================ */
const V130 = { rock: ['rockc', 'gro', 'sst', 'fst'], gk: '', G: null, rawK: '', rawV: false, det: new WeakMap(), PX: 4 };

/* ---------------- 85 攔石工：出露高不當落差 ---------------- */
V130.rock.forEach(k => {
  const T = typeof SLT !== 'undefined' && SLT[k]; if (!T || typeof T.env !== 'function') return;
  const _e = T.env; T.env = function () { const e = _e.apply(this, arguments); if (e) e.h2 = 0; return e; };
});
if (SLT.rockc) SLT.rockc.note = '以中央溢流段中心為界：左寬＝左翼段＋左斜坡＋溢流段/2，右寬同理（左右可不同）；上游設計高＝溢流段基礎頂；H 型鋼露明段在設計線以上、不形成上下游落差（v13.0）；基礎深＝基礎高＋打底（開挖底＝基礎底−10 cm）；順水流厚＝基礎寬';
{
  const _n = stNorm;
  stNorm = function (o) {
    const st = _n.apply(this, arguments);
    try {
      if (o && st && st.type === 'sill' && V130.rock.includes(st.sty)) {
        const h0 = +((o.p || {}).h2) || 0;
        if (h0 > 1e-6 && !st.link && Number.isFinite(st.zB)) st.zB = +(st.zB + h0).toFixed(4);   // 舊專案獨立高程：基礎底上移原 h2，結構物位置不變
        if (h0 > 1e-6 && st.link) st.dz = 0;
        st.p.h2 = 0;
      }
    } catch (e) { console.warn(e); }
    return st;
  };
}

/* ---------------- 83（已定案部分）踏步式固床工：總高欄 ---------------- */
try { const q = TCO_S.s0603.PR.find(x => x.k === 'p_H'); if (q) q.nm = '下游河床以下深度 H (cm)（總高＝踏步高 h1＋H）'; } catch (e) { }
function v130SetTot(el) {
  const st = state.structs[state.structSel]; if (!st || st.sty !== 's0603' || !sltOn(st)) return;
  const v = parseFloat(el.value), P = sltRun(st).P; if (!Number.isFinite(v)) { el.value = ((P.h1 + P.H) / 100).toFixed(2); return; }
  const q = TCO_S.s0603.PR.find(x => x.k === 'p_H') || {}, lo = +q.min || 0, hi = +q.max || 1e9;
  const H = Math.max(lo, Math.min(hi, Math.round(v * 100 - P.h1)));
  pushUndoSnapshot(); st.sp = Object.assign({}, st.sp, { p_H: H }); sltSync(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections();
  const inp = document.querySelector(`input[onchange="sltSet('p_H',this)"]`); if (inp) inp.value = H;
  el.value = ((P.h1 + H) / 100).toFixed(2);
  updateStatus(`🧱 ${st.name}：總高 ${((P.h1 + H) / 100).toFixed(2)} m（踏步高 h1 ${P.h1} cm＋H ${H} cm）。`);
}
{
  const _u = stUpdDyn;
  stUpdDyn = function () {
    const r = _u.apply(this, arguments);
    try {
      const st = state.structs[state.structSel], e = document.getElementById('stElev'); let row = document.getElementById('v130TotRow');
      if (!st || !e || st.sty !== 's0603' || !sltOn(st)) { if (row) row.remove(); return r; }
      const P = sltRun(st).P, tot = ((P.h1 + P.H) / 100).toFixed(2);
      if (!row) { row = document.createElement('div'); row.id = 'v130TotRow'; row.style.cssText = 'font-size:11px;margin-top:4px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;'; e.after(row); }
      const inp = row.querySelector('#v130Tot');
      if (inp && document.activeElement === inp) return r;
      row.innerHTML = `<span title="踏步式固床工全高＝踏步高 h1（出露於下游河床以上）＋H（下游河床以下深度，含打底）">總高（h1＋H）</span><input id="v130Tot" class="input-num" type="number" step="0.05" style="width:70px;" value="${tot}" onchange="v130SetTot(this)"> m　<span style="color:var(--text-muted);">＝踏步高 h1 ${P.h1} cm＋H ${P.H} cm</span>`;
    } catch (err) { console.warn(err); }
    return r;
  };
}

/* ---------------- 控制點 ---------------- */
ctlRawOK = function () {   // 專案座標像 TWD97（快取：測點數與頭尾座標沒變就沿用）
  const P = state.points || [], A = state.axisNodes || [], p0 = P[0] || {}, p1 = P[P.length - 1] || {};
  const k = [P.length, A.length, p0.x, p0.y, p1.x, p1.y, P.length ? '' : A.map(a => a.x + ',' + a.y).join(';')].join('|');
  if (k === V130.rawK) return V130.rawV;
  const B = ctlBox(); V130.rawK = k; V130.rawV = !!B && ctlLooksTW((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2); return V130.rawV;
};
const v130RawD = c => { try { const T = dzCtrlTW(c); return T && Number.isFinite(T.E) ? Math.hypot(T.E - c.px, T.N - c.py) : NaN; } catch (e) { return NaN; } };
function v130FitTW(v) { state.dzBm = state.dzBm || {}; state.dzBm.fitTW = !!v; ctlChanged(); updateStatus(v ? '🗺 已改為依控制點套合（原座標差 >50 m 的點自動排除）。' : '🗺 專案座標像 TWD97：控制點只檢核、不套合，底圖與 DEM 用專案原座標。'); }
{
  const _g = dzGeo;
  dzGeo = function () {
    if (!ctlRawOK()) return _g.apply(this, arguments);
    const fit = !!(state.dzBm && state.dzBm.fitTW), key = (fit ? 'F' : 'C') + ctlKeyNow();
    if (key === V130.gk && V130.G) return V130.G;
    const all = (state.dzCtrl || []).map((c, k) => ({ c, k, T: c && Number.isFinite(c.px) && Number.isFinite(c.py) ? dzCtrlTW(c) : null })).filter(o => o.T && Number.isFinite(o.T.E) && Number.isFinite(o.T.N));
    let G;
    if (!fit) {   // 只檢核：底圖、DEM 用原座標；誤差＝真實座標與原座標差
      const use = all.filter(o => !o.c.off), id = { f: (x, y) => ({ E: x, N: y }), g: (E, N) => ({ x: E, y: N }) };
      let ss = 0; const rd = {}; all.forEach(o => { rd[o.k] = Math.hypot(o.T.E - o.c.px, o.T.N - o.c.py); }); use.forEach(o => { ss += rd[o.k] * rd[o.k]; });
      G = Object.assign({ ok: false, chk: true, fix: true, n: use.length, all, res: {}, rd, rms: use.length ? Math.sqrt(ss / use.length) : 0, warn: [] }, id);
    } else {      // 套合：原座標差 >50 m 的點自動排除
      let ex = all.filter(o => !o.c.off && v130RawD(o.c) > 50); if (!all.some(o => !o.c.off && !ex.includes(o))) ex = [];   // 全部都差很多＝專案座標其實不是 TWD97，不排除
      ex.forEach(o => { o.c.off = true; }); try { CTL.key = ''; G = _g.apply(this, arguments); } finally { ex.forEach(o => { o.c.off = false; }); CTL.key = ''; }
      G = Object.assign({}, G, { auto: ex.map(o => ({ k: o.k, d: v130RawD(o.c) })) });
    }
    V130.gk = key; V130.G = G; return G;
  };
}
{
  const _s = ctlSummaryHTML;
  ctlSummaryHTML = function () {
    let h = _s.apply(this, arguments);
    try {
      if (!ctlRawOK()) return h;
      const G = dzGeo(), fit = !!(state.dzBm && state.dzBm.fitTW);
      if (G.chk && G.n) h = h.replace(/未設定控制點時，專案座標視為 TWD97[^<]*?依此套合。/, `✔ 只檢核、不套合（${G.n} 點）：真實座標與專案原座標差均方根 ${G.rms.toFixed(2)} m。專案座標已像 TWD97，底圖與 DEM 直接用專案座標（差超過 5 m 的點多半點錯）。`);
      const auto = (G.auto || []).map(o => `點${o.k + 1}（原座標差 ${o.d.toFixed(1)} m）`);
      const box = `<div id="v130Fit" style="font-size:11px;margin-top:4px;padding:3px 6px;border-left:3px solid #a855f7;background:rgba(168,85,247,.08);"><label class="chk-item" title="專案座標像 TWD97 時，預設控制點只拿來檢核、不移動底圖；勾選後才依控制點平移旋轉底圖與 DEM"><input type="checkbox" id="v130FitTW" ${fit ? 'checked' : ''} onchange="v130FitTW(this.checked)"> 依控制點套合底圖（預設只檢核）</label>${fit && auto.length ? `<div style="color:#b45309;font-weight:700;margin-top:2px;">⚠ ${auto.join('、')} 與原座標差超過 50 m，已自動排除、不參與套合</div>` : ''}</div>`;
      const i = h.indexOf('<div id="ctlNote"'); h = i >= 0 ? h.slice(0, i) + box + h.slice(i) : h + box;
    } catch (e) { console.warn(e); }
    return h;
  };
}
{
  const _h = v128Health;
  v128Health = function (why) {
    const r = _h.apply(this, arguments);
    try {
      const el = document.getElementById('v128Hc'); if (!el || !V128.hcLast || !V128.hcLast.items.some(t => /^基本資料｜控制點/.test(t))) return r;
      const ft = el.querySelector('#v128HcAll'); if (!ft || el.querySelector('#v130HcClr')) return r;
      const n = (state.dzCtrl || []).filter(c => c && Object.keys(c).length).length;
      const b1 = document.createElement('button'); b1.className = 'btn'; b1.id = 'v130HcClr'; b1.textContent = '🗑 清除控制點'; b1.title = '刪除全部控制點：專案座標直接當 TWD97（會先確認，可復原）'; b1.disabled = !n;
      b1.onclick = () => { v128CtlClear(); if (!(state.dzCtrl || []).some(c => c && Object.keys(c).length)) v128Health(why); };
      const b2 = document.createElement('button'); b2.className = 'btn'; b2.id = 'v130HcDem'; b2.textContent = '🛰 DEM 檢查'; b2.title = '下載公開 DEM 比對測點高程，判斷專案座標是否已是 TWD97（結果顯示在狀態列與底圖卡）';
      b2.onclick = async () => { b2.disabled = true; b2.textContent = '⏳ 比對中…'; try { await v128DemCheck(); } finally { b2.disabled = false; b2.textContent = '🛰 DEM 檢查'; } };
      ft.after(b1, b2);
    } catch (e) { console.warn(e); }
    return r;
  };
}

/* ---------------- 86 縱斷面：岸頂、基礎底線預設打開 ---------------- */
{
  const PF = ['pfRvTL', 'pfRvTR', 'pfRvBL', 'pfRvBR'], on = d => { if (!d || (d.pf && d.pf.v130rv)) return; if (d.ui) PF.forEach(k => { d.ui[k] = true; }); d.pf = d.pf || {}; d.pf.v130rv = 1; };
  const _ap = applyProject;
  applyProject = function (obj) {
    try { const D = obj && obj.data; if (D) { V130.pfForce = !(D.pf && D.pf.v130rv); if (V130.pfForce && obj.ui) PF.forEach(k => { obj.ui[k] = true; }); on(D); (D.cls || []).forEach(c => on(c && c.d)); } } catch (e) { console.warn(e); }
    const r = _ap.apply(this, arguments);
    try { if (V130.pfForce) { PF.forEach(k => { const el = document.getElementById(k); if (el) el.checked = true; }); pfRead(); } V130.pfForce = false; if (state.pf) state.pf.v130rv = 1; } catch (e) { }
    return r;
  };
  try { if (state.pf) state.pf.v130rv = 1; } catch (e) { }
}

/* ---------------- 86 平面圖細節（放大才畫） ---------------- */
// 型式 → 平面花紋：j＝混凝土伸縮縫、s＝砌石、g＝格框／網格（格長 m）、p＝木樁
const V130_PAT = { grav: ['j'], rwg: ['j'], rwsg: ['j'], rwc: ['j'], dry0402: ['s'], s406: ['s'], arev: ['s'], bty: ['s'], rcb: ['g', 1.0], b403: ['g', 1.0], g404: ['g', 1.0], crib: ['g', 1.5],
  hcell: ['g', 0.25], hc13: ['g', 0.2], rcbox: ['g', 1.0], p405: ['g', 1.0], coir: ['p', 1.0], wpr: ['p', 0.5] };
function v130Det(rv) {   // 世界座標細節：[{sp, L:[[ [x,y]... ]], C:[[x,y,r]]}]，sp＝線距（m），畫面上 sp×像素/m ≥ V130.PX 才畫
  const al = state.alignment; if (!al || !al.segments || !al.segments.length) return [];
  const key = [rv.type, rv.side, rv.s0, rv.s1, rv.e0, rv.e1, JSON.stringify(rv.p), JSON.stringify(rv.cps || []), rv._q, al.totalLength, al.startSta, (state.alignment.segments || []).length, state.revs.length].join('|');
  const c0 = V130.det.get(rv); if (c0 && c0.key === key && c0.q === rv._q) return c0.D;
  const D = [], sg = rvSg(rv), T = tcType(rv.type), pat = V130_PAT[rv.type] || [], P = (g, o) => [g.x - g.nx * sg * o, g.y - g.ny * sg * o];
  const step = { sp: 1e9, L: [] }, tick = { sp: pat[1] || 1, L: [] }, ston = { sp: 0.5, L: [], C: [] }, rip = { sp: 0.6, C: [] }, pile = { sp: pat[1] || 0.5, C: [] }, jnt = { sp: 1, L: [] };
  try {
    rvPiecesInfo(rv).forEach(pc => {
      const a = Math.max(pc.a, al.startSta), b = Math.min(pc.b, al.endSta); if (!(b > a)) return;
      const n = Math.max(1, Math.ceil(b - a)), eA = rvEDefAt(a), eB = rvEDefAt(b), S = [];
      for (let i = 0; i <= n; i++) {
        const s = a + (b - a) * i / n, g = getPointAndNormalAtStation(s); if (!g) continue;
        const R = rvAt(rv, s, eA + (eB - eA) * i / n), G = rvGeo(R, 0), e = R.e, top = G.a0, bk = G.a0b; if (![e, top, bk].every(Number.isFinite)) continue;
        const F = (G.face || []).filter(q => q && Number.isFinite(q[0])), off = [], piles = [];
        F.forEach(q => { const x = q[0]; if (x > e + 0.02 && x < top - 0.02 && !off.some(o => Math.abs(o - x) < 0.02)) off.push(x); });
        for (let k = 1; k < F.length; k++) if (Math.abs(F[k][0] - F[k - 1][0]) < 1e-3 && F[k][1] > F[k - 1][1] + 0.05 && !piles.some(o => Math.abs(o - F[k][0]) < 0.05)) piles.push(F[k][0]);
        const rp = (G.polys || []).filter(pg => pg.m === 'stone' && pg.pts.length >= 3 && pg.pts.every(q => q[0] <= e + 0.01)).map(pg => { const xs = pg.pts.map(q => q[0]); return [Math.min(...xs), Math.max(...xs)]; });
        off.sort((u, v) => u - v); S.push({ s, g, e, top, bk, off, piles, rp });
      }
      if (S.length < 2) return;
      // 階梯／折線：各頂點偏距沿樁號連線（頂點數相同才連）
      let run = [];
      const flush = () => { if (run.length < 2) { run = []; return; } const m = run[0].off.length; for (let k = 0; k < m; k++) step.L.push(run.map(q => P(q.g, q.off[k]))); run = []; };
      S.forEach(q => { if (run.length && run[0].off.length !== q.off.length) flush(); run.push(q); }); flush();
      { const gp = []; S.forEach(q => { const xs = [q.e].concat(q.off, [q.top]); for (let k = 1; k < xs.length; k++) gp.push(xs[k] - xs[k - 1]); }); gp.sort((u, v) => u - v); if (gp.length) step.sp = Math.min(step.sp, gp[gp.length >> 1]); }   // 線距取中位數（階梯的小錯縫不影響）
      const at = s => { let k = 0; while (k < S.length - 2 && S[k + 1].s < s) k++; const u = S[k], v = S[k + 1], t = Math.max(0, Math.min(1, (s - u.s) / ((v.s - u.s) || 1))), lerp = (x, y) => x + (y - x) * t, g = getPointAndNormalAtStation(s);
        return g ? { g, e: lerp(u.e, v.e), top: lerp(u.top, v.top), bk: lerp(u.bk, v.bk), piles: u.piles.length === v.piles.length ? u.piles.map((p, i) => lerp(p, v.piles[i])) : u.piles, rp: u.rp } : null; };
      const along = (sp, fn) => { for (let j = 1; a + j * sp < b - 0.01; j++) { const q = at(a + j * sp); if (q) fn(q, j); } };
      if (pat[0] === 'g') along(tick.sp, q => tick.L.push([P(q.g, q.e), P(q.g, q.top)]));
      if (pat[0] === 'j') { const sp = Math.max(1, +rv.p.jsp || 10); along(sp, q => jnt.L.push([P(q.g, q.e), P(q.g, q.bk)])); }
      if (pat[0] === 's') { const d = 0.5; along(0.6, (q, j) => { for (let o = q.e + d * (j % 2 ? 0.5 : 1); o < q.top - 0.15; o += d) { const c = P(q.g, o); ston.C.push([c[0], c[1], 0.2]); } }); }
      if (pat[0] === 'p') along(pile.sp, q => q.piles.forEach(o => { const c = P(q.g, o); pile.C.push([c[0], c[1], 0.08]); }));
      along(0.6, q => q.rp.forEach(([x0, x1]) => { const w = x1 - x0, r = Math.max(0.12, Math.min(0.35, w / 4)); for (let o = x0 + r; o <= x1 - r * 0.6 + 1e-6; o += 2.2 * r) { const c = P(q.g, o); rip.C.push([c[0], c[1], r]); } }));
    });
  } catch (err) { console.warn(err); }
  if (step.L.length) D.push(step); [tick, ston, rip, pile, jnt].forEach(x => { if ((x.L && x.L.length) || (x.C && x.C.length)) D.push(x); });
  V130.det.set(rv, { key, q: rv._q, D }); return D;
}
function v130PxM() { const a = worldToScreen2D(0, 0), b = worldToScreen2D(1, 0); return Math.hypot(b.x - a.x, b.y - a.y); }
{
  const _dp = rvDrawPlan;
  rvDrawPlan = function () {
    try {
      if (state.revs && state.revs.length && state.viewMode === '2D' && localStorage.getItem('dizhu.v130det') !== '0') {
        const k = v130PxM(), S1 = p => worldToScreen2D(p[0], p[1]);
        ctx.save(); ctx.setLineDash([]); ctx.strokeStyle = RV_PLAN_COL; ctx.lineWidth = 0.7; ctx.globalAlpha = 0.75;
        state.revs.forEach(rv => {
          if (!rvVis(rv)) return;
          v130Det(rv).forEach(gp => {
            if (gp.sp * k < V130.PX) return;
            (gp.L || []).forEach(l => { ctx.beginPath(); l.forEach((p, i) => { const s = S1(p); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); });
            (gp.C || []).forEach(c => { const s = S1(c); ctx.beginPath(); ctx.ellipse(s.x, s.y, Math.max(0.8, c[2] * k), Math.max(0.6, c[2] * k * 0.7), 0, 0, Math.PI * 2); ctx.stroke(); });
          });
        });
        ctx.restore();
      }
    } catch (e) { console.warn(e); }
    return _dp.apply(this, arguments);
  };
}
{
  const _dx = rvDxfPlan;
  rvDxfPlan = function (D) {
    const r = _dx.apply(this, arguments);
    try {
      if (localStorage.getItem('dizhu.v130det') !== '0') state.revs.forEach(rv => {
        if (!rvVis(rv)) return;
        v130Det(rv).forEach(gp => {
          if (gp.sp < 0.05) return;
          (gp.L || []).forEach(l => D.poly(l, 'REV_PLAN_DET', 8));
          (gp.C || []).forEach(c => { const n = 10, pts = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI * 2; pts.push([c[0] + c[2] * Math.cos(t), c[1] + c[2] * 0.7 * Math.sin(t)]); } D.poly(pts, 'REV_PLAN_DET', 8, 0, true); });
        });
      });
    } catch (e) { console.warn(e); }
    return r;
  };
}

/* ---------------- 86 堆疊式蜂巢 hc13：橫斷面細節、背側顆粒性回填、數量 ---------------- */
(function () {
  const T = typeof TC_TYPES !== 'undefined' && TC_TYPES.hc13; if (!T || !T.orig) return;
  const WBF = R => { const v = +(R && (R.W_bf ?? (R.p && R.p.W_bf))); return Number.isFinite(v) && v >= 0 ? v : 170; };
  const bfPoly = m => {   // 背側顆粒性回填：牆頂背角 → 水平 W_bf → 斜向牆身最下層背角（設計河床高），沿牆背階梯封閉
    const W = m.Wbf ?? 170; if (!(W > 0)) return null;
    const S = m.L.filter(q => q.r >= m.p.N_emb).sort((a, b) => b.r - a.r); if (!S.length) return null;
    const P = [[m.top.x1 + W, m.top.z1]]; S.forEach(q => P.push([q.x1, q.z1], [q.x1, q.z0])); return P;
  };
  const area = P => { let s = 0; for (let i = 0, n = P.length; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; };
  const _m = T.orig.model; T.orig.model = function (R) { const m = _m.apply(this, arguments); m.Wbf = WBF(R); return m; };
  const _geo = T.geo;
  T.geo = function (R, zc) {
    const G = _geo.apply(this, arguments);
    try {
      const m = G.M; m.Wbf = WBF(R); const bf = bfPoly(m);
      m.Q.gbf = bf ? area(bf) / 1e4 : 0;
      m.OV.formula_gbf = bf ? `牆頂背角起水平 ${rvF(m.Wbf / 100)} m，斜向牆身最下層背角（設計河床高），圖面面積 ${rvF(m.Q.gbf, 3)} m² × 1.00 m` : '不設（寬 0）';
      if (bf) { G.polys = G.polys.concat([{ m: 'gravel', pts: bf.map(([x, z]) => [G.A(x), G.Z(z)]), gbf: 1 }]); G.aB0 = Math.max(G.aB0, G.A(m.top.x1 + m.Wbf)); }
    } catch (e) { console.warn(e); }
    return G;
  };
  if (!T.params.some(q => q.k === 'W_bf')) T.params.push({ k: 'W_bf', nm: '背側顆粒性回填頂寬', u: 'cm', st: 1, def: 170, g: 'toe', tip: '標準圖 1.70 m：牆頂背角起水平寬，斜向牆身最下層背角；開挖背側線外推到回填外緣' });
  if (T.def && T.def.W_bf === undefined) T.def.W_bf = 170;
  if (!T.items.some(x => x.k === 'gbf')) { const i = T.items.findIndex(x => x.k === 'rip'); T.items.splice(i < 0 ? T.items.length : i + 1, 0, { k: 'gbf', it: '背側顆粒性回填材料', u: 'm³', opt: false, fx: p => { try { const R = Object.assign({}, p); const m = T.geo(R, 0).M; return m.OV.formula_gbf || ''; } catch (e) { return ''; } } }); }
  const _q = T.qty; T.qty = function (G) { const o = _q.apply(this, arguments); o.gbf = (G.M && G.M.Q && G.M.Q.gbf) || 0; return o; };
  const Y = '#ffe600', PK = '#d946ef', GR = '#84cc16';
  T.orig.sec = function (m) {
    const O = [], d = m.p.d_cell, P = (q, c, f, w, dd) => ({ k: 'P', p: q, c, w: w || 1.2, f: f || null, cl: true, d: dd || [] }), Ln = (q, c, w, dd) => ({ k: 'L', p: q, c, w: w || 0.6, d: dd || [] });
    const bf = bfPoly(m); if (bf) O.push({ k: 'G', outer: bf, holes: [], tile: 40, c: PK }, P(bf, PK, null, 1.0), { k: 'T', x: m.top.x1 + (m.Wbf || 0) / 2, y: m.top.z1 - 25, s: '顆粒性回填', h: 9, c: PK, al: 'center', bl: 'middle' });
    m.conc.forEach(q => O.push(P(q, Y, 'rgba(255,230,0,0.14)', 1.2))); m.grav.forEach(q => O.push(P(q, PK, 'rgba(217,70,239,0.10)', 1.2)));
    m.L.forEach(q => { for (let i = 1; i < q.n; i++) O.push(Ln([[q.x0 + i * d, q.z0], [q.x0 + i * d, q.z1]], i <= q.cc ? Y : PK, 0.5)); O.push(Ln([[q.x0, q.z1], [q.x1, q.z1]], Y, 0.5)); });
    m.rf.forEach(f => O.push(Ln([[f.x0, f.z], [f.x0 + f.len, f.z]], '#22c55e', 1.4, [7, 3])));
    { const wb = m.p.nCells_W2 * d, a = (m.p.matAdd || 0) / 2; O.push(Ln([[-a, -3], [wb + a, -3]], '#94a3b8', 1.0, [4, 2])); }
    { const [A, B, C] = m.rip, w = B[0] - A[0], hR = B[1] - C[1]; O.push(P(m.rip, '#e2e8f0', null, 0.6, [3, 2]));
      const r0 = Math.max(6, hR / 4); for (let x = A[0] + r0; x < B[0] - r0 * 0.5; x += r0 * 1.9) { const r = Math.max(4, r0 * Math.min(1, (x - A[0]) / (w * 0.6))); O.push({ k: 'C', x, y: m.zBed, r, c: '#e2e8f0', f: 'rgba(226,232,240,0.18)' }); } }
    { const x0 = m.top.x0, x1 = m.top.x1 + (bf ? m.Wbf : 0); for (let x = x0 + 8; x < x1 - 4; x += 16) O.push(Ln([[x, m.top.z1], [x - 4, m.top.z1 + 10]], GR, 0.6), Ln([[x, m.top.z1], [x + 4, m.top.z1 + 10]], GR, 0.6)); }
    return O;
  };
})();
{   // 堆疊式蜂巢：不計伸縮縫（標準圖無伸縮縫）
  const _rc = rvRecalc;
  rvRecalc = function () {
    const r = _rc.apply(this, arguments);
    try { (state.revs || []).forEach(rv => { if (rv.type !== 'hc13' || !rv._q || !rv._q.rows) return; rv._q.rows = rv._q.rows.filter(x => x.k !== 'nJ'); rv._q.nJ = 0; }); } catch (e) { console.warn(e); }
    return r;
  };
}
