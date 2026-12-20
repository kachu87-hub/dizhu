/* ============================================================================
   v13.4
   一、91（164 號）護岸橫斷面照標準圖修正：
       濾除規則精確化（植生 PLANT、坡腳塊石 TOE_RIPRAP／RIPRAP_STONE、J 型錨釘、坡頂錨定溝不再被濾掉）、
       範圍改「斷面圖區塊」（坡頂覆土、植生不被切掉）、木樁捲包背填砂點照畫、
       有原圖斷面圖線條時不畫計算外形（畫面、DXF；數量照舊）。渠底拋石仍不畫。localStorage dizhu.v134='0' 關。
   二、90 出圖包文字避讓：基本候選位置都撞字時再往外找一圈（加引線）。
   三、控制點（12-20 第二組 80～82）：
       80 選點地圖顯示游標處 DEM 高程（換算專案高程）與控制點專案高程，差 >10 m 紅字；套合說明列測區高程範圍。
       81 專案座標像 TWD97 時預設依控制點套合（取消＝只檢核）；原座標差 ≤20 綠／20～50 黃「請確認」／>50 紅「可能點錯」並排除；
          套合勾選移到控制點表正上方。
       82 兩點相距 < 測區長 1/3 警告「旋轉不可靠」；各點對旋轉的影響（3 點以上逐點拿掉重算；2 點顯示每 10 m 誤差造成的旋轉）。
          （TWD97 專案取消「比例固定 1」要確認：v12.8 已有。）
   ============================================================================ */
const V134 = {
  on() { try { return localStorage.getItem('dizhu.v134') !== '0'; } catch (e) { return true; } },
  KEEP: /^(PLANT|GRASS|TOE_RIPRAP|RIPRAP_STONE|J_ANCHOR_PIN|TOP_ANCHOR_TRENCH|AR_SAND|BACKFILL_ZONE|BACKFILL_CREST|TOP_SOIL_ZONE|TOP_SOIL_DOT|TOP_CREST_LINE)$/i,
  dg: null, dgK: '', dgBusy: false
};

/* ---------------- 一、91 護岸橫斷面 ---------------- */
{
  const _k = v133Keep;
  v133Keep = function (o, sp) {
    if (V134.on() && o && o.k !== 'T' && V134.KEEP.test(o.ly || '')) return v133Pts(o).length > 0;
    return _k.apply(this, arguments);
  };
  if (V133.S && V133.S.coir) { const d0 = V133.S.coir.drop; Object.defineProperty(V133.S.coir, 'drop', { get: () => V134.on() ? null : d0, configurable: true }); }
}

/* ---------------- 二、90 文字避讓：外圈候選 ---------------- */
function v134More(g, h, w, gh, ux, uy, vx, vy, boxes, inE, ttHit, tlHit) {
  const C = [];
  for (let n = 7; n <= 14; n++) { const d = n * h * 1.35 + gh; C.push([vx * d, vy * d], [-vx * d, -vy * d]); }
  for (let n = 3; n <= 5; n++) { const e = n * (w + h * 0.6); C.push([ux * e, uy * e], [-ux * e, -uy * e]); }
  for (const a of [1, 2, 3, 4]) for (const b of [1, 2]) { const d = a * h * 1.35 + gh, e = b * (w + h * 0.6); C.push([vx * d + ux * e, vy * d + uy * e], [vx * d - ux * e, vy * d - uy * e], [-vx * d + ux * e, -vy * d + uy * e], [-vx * d - ux * e, -vy * d - uy * e]); }
  let best = null;
  for (const [dx, dy] of C) {
    if (!inE(boxes(g, dx, dy, 0))) continue; if (ttHit(boxes(g, dx, dy, V124.gap))) continue;
    const nl = tlHit(boxes(g, dx, dy, -V124.shrink)), sc = nl * 10 + Math.hypot(dx, dy) / h;
    if (!best || sc < best.sc) best = { dx, dy, sc, nl }; if (!nl) break;
  }
  return best;
}

/* ---------------- 三、控制點 ---------------- */
function v134Fit() { const b = state.dzBm; return !(b && b.fitTW === false); }   // 81a：沒設過＝套合

// 82：兩點太近、各點對旋轉的影響
function v134RotInfo() {
  const out = { warn: '', infl: [] };
  try {
    if (!ctlRawOK() || !v134Fit()) return out;
    const G = dzGeo(); if (!G || !G.ok) return out;
    const B = ctlBox(); if (!B) return out;
    const auto = new Set((G.auto || []).map(o => o.k));
    const use = (state.dzCtrl || []).map((c, k) => ({ c, k, T: c && Number.isFinite(c.px) ? dzCtrlTW(c) : null })).filter(o => o.T && Number.isFinite(o.T.E) && !o.c.off && !auto.has(o.k));
    if (use.length < 2) return out;
    let L = 0; for (let i = 0; i < use.length; i++) for (let j = i + 1; j < use.length; j++) L = Math.max(L, Math.hypot(use[i].c.px - use[j].c.px, use[i].c.py - use[j].c.py));
    const ext = Math.max(B.x1 - B.x0, B.y1 - B.y0);
    if (L < ext / 3) out.warn = `控制點最遠只相距 ${L.toFixed(0)} m（測區長約 ${ext.toFixed(0)} m，不到 1/3）：兩點太近，旋轉不可靠，手點 10 m 誤差就會轉 ${(Math.atan(10 / Math.max(L, 1)) * 180 / Math.PI).toFixed(1)}°；請在測區另一端加點。`;
    if (use.length === 2) out.infl.push(`兩點距 ${L.toFixed(0)} m：每 10 m 點位誤差約造成旋轉 ${(Math.atan(10 / Math.max(L, 1)) * 180 / Math.PI).toFixed(1)}°`);
    else {
      const r0 = G.rot;
      use.forEach(o => {
        o.c.off = true; let r1 = NaN;
        try { CTL.key = ''; V130.gk = ''; const G1 = dzGeo(); r1 = G1 && G1.ok ? G1.rot : NaN; } finally { o.c.off = false; CTL.key = ''; V130.gk = ''; }
        if (Number.isFinite(r1)) out.infl.push(`點${o.k + 1} ${(r0 - r1) >= 0 ? '+' : ''}${(r0 - r1).toFixed(2)}°`);
      });
      dzGeo();
      if (out.infl.length) out.infl.unshift('拿掉該點後旋轉改變');
    }
  } catch (e) { console.warn(e); }
  return out;
}
function v134ZRange() {
  const P = (state.points || []).filter(p => Number.isFinite(p.z) && Math.abs(p.z) > 0.5); if (!P.length) return null;
  let a = Infinity, b = -Infinity; P.forEach(p => { a = Math.min(a, p.z); b = Math.max(b, p.z); }); return [a, b];
}
{
  const _s = ctlSummaryHTML;
  ctlSummaryHTML = function () {
    let h = _s.apply(this, arguments);
    try {
      if (!ctlRawOK()) return h;
      const I = v134RotInfo(), Z = v134ZRange();
      let x = '';
      if (I.warn) x += `<div id="v134Near" style="color:#b45309;font-weight:700;">⚠ ${escAttr(I.warn)}</div>`;
      if (I.infl.length) x += `<div id="v134Infl" style="color:var(--text-muted);">↻ ${escAttr(I.infl[0])}${I.infl.length > 1 ? '：' + I.infl.slice(1).map(escAttr).join('、') : ''}</div>`;
      if (Z) x += `<div id="v134ZR" style="color:var(--text-muted);">⛰ 測區測點高程 ${Z[0].toFixed(1)}～${Z[1].toFixed(1)} m（地圖上點的位置若 DEM 高程差很多，就不是同一點）</div>`;
      if (x) h += `<div style="font-size:10.5px;line-height:1.55;margin-top:3px;">${x}</div>`;
    } catch (e) { console.warn(e); }
    return h;
  };
}
// 81c：「依控制點套合」勾選移到控制點表正上方
{
  const _u = ctlUI;
  ctlUI = function () {
    const r = _u.apply(this, arguments);
    try {
      const box = document.getElementById('dzMapBox'); const f = box && box.querySelector('#v130Fit'); if (!f) return r;
      const tb = f.closest('.sec-card') && f.closest('.sec-card').querySelector('table.pt-table'); if (!tb) return r;
      f.style.cssText += ';margin:4px 0 6px 0;padding:5px 8px;border:1px solid #a855f7;border-left-width:4px;font-weight:700;';
      tb.before(f);
    } catch (e) { console.warn(e); }
    return r;
  };
}
// 80：選點地圖顯示 DEM 高程與控制點專案高程
async function v134DemGrid() {
  const B = ctlBox(); if (!B || typeof dnetTerrGrid !== 'function') return null;
  const k = [B.x0, B.y0, B.x1, B.y1].map(v => Math.round(v)).join(',');
  if (V134.dgK === k && V134.dg) return V134.dg; if (V134.dgBusy) return null;
  V134.dgBusy = true;
  try {
    const pad = 600, Gd = await dnetTerrGrid({ x0: B.x0 - pad, y0: B.y0 - pad, x1: B.x1 + pad, y1: B.y1 + pad, inside: () => true });
    const P = (state.points || []).filter(p => Number.isFinite(p.z) && Math.abs(p.z) > 0.5), st = Math.max(1, Math.ceil(P.length / 1500));
    const S = v128DemStat(Gd, P.filter((p, i) => i % st === 0), (x, y) => ({ E: x, N: y }));
    V134.dg = { Gd, off: Number.isFinite(S.mean) ? S.mean : 0 }; V134.dgK = k; return V134.dg;
  } catch (e) { console.warn(e); return null; } finally { V134.dgBusy = false; }
}
function v134DemAtTW(E, N) { const D = V134.dg; if (!D) return NaN; const z = v128Bil(D.Gd, E, N); return Number.isFinite(z) ? z + D.off : NaN; }
function v134CtlZ(k) { const c = (state.dzCtrl || [])[k]; if (!c || !Number.isFinite(c.px)) return NaN; try { const r = dzZAt(c.px, c.py); return r && Number.isFinite(r.z) ? r.z : NaN; } catch (e) { return NaN; } }
function v134ZTxt(E, N, k) {
  const zd = v134DemAtTW(E, N), zc = v134CtlZ(k);
  if (!Number.isFinite(zd)) return { t: V134.dg ? 'DEM 高程：範圍外' : 'DEM 高程：載入中…', bad: false };
  let t = `此處 DEM 高程 ≈ ${zd.toFixed(1)} m`, bad = false;
  if (Number.isFinite(zc)) { const d = zd - zc; bad = Math.abs(d) > 10; t += `｜控制點${k + 1} 專案高程 ${zc.toFixed(1)} m｜差 ${d >= 0 ? '+' : ''}${d.toFixed(1)} m${bad ? `　高程差 ${Math.abs(d).toFixed(0)} m，不是同一點` : ''}`; }
  return { t, bad };
}
{
  const _mp = ctlMapPick;
  ctlMapPick = function (k) {
    const r = _mp.apply(this, arguments);
    try {
      const ov = document.getElementById('ctlMapOv'), M = CTL.map, cv = ov && ov.querySelector('#ctlMapCv'), rd = ov && ov.querySelector('#ctlRead'); if (!cv || !M || !rd || !ctlRawOK()) return r;
      const sp = document.createElement('span'); sp.id = 'v134Z'; sp.style.cssText = 'font-size:11.5px;font-weight:700;margin-left:8px;'; rd.after(sp);
      const at = (x, y) => { const a = ctlMercator(M.lat, M.lon, M.z), ll = ctlUnMercator(a.X + x - M.w / 2, a.Y + y - M.h / 2, M.z); return DZ_TM.fwd(ll.lat, ll.lon); };
      const show = (el, t) => { const o = v134ZTxt(t.E, t.N, k); el.textContent = o.t; el.style.color = o.bad ? '#dc2626' : '#047857'; return o; };
      v134DemGrid().then(() => { if (M.pick) show(sp, M.pick); });
      cv.addEventListener('pointermove', e => { const b = cv.getBoundingClientRect(); show(sp, at(e.clientX - b.left, e.clientY - b.top)); });
      cv.addEventListener('pointerup', () => { setTimeout(() => { if (!M.pick) return; const pk = ov.querySelector('#ctlPick'); if (!pk) return; const o = v134ZTxt(M.pick.E, M.pick.N, k); if (!/DEM/.test(pk.textContent)) { const s = document.createElement('span'); s.className = 'v134pk'; pk.appendChild(s); } const s = pk.querySelector('.v134pk'); if (s) { s.textContent = '　' + o.t; s.style.color = o.bad ? '#dc2626' : '#047857'; s.style.fontWeight = '700'; } }, 0); });
    } catch (e) { console.warn(e); }
    return r;
  };
}
