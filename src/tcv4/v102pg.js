/* ============================================================================
   v10.2 結構物參數專頁（77 號方案 A）＋左側摘要卡（第九節）＋全系統 CAD 細線（L1）
   - 專頁：全畫面（頂列換成專頁工具列、左側換成參數欄），右側沿用主畫布（同一份 state，所以把手、亮點、復原都照舊）
     圖幅按鈕：橫斷（現場）／縱斷／平面／標準圖；地形線裁切（橫向翼端外 max(5 m,20%)、縱向上下游 10 m、平面外推 10 m）＋範圍 ±
     匯出：DXF（標準圖＋現場斷面；地形線放 TOPO_REF 圖層，可不含）、PNG
   - 入口：圖上雙擊結構物／護岸、左側摘要卡、物件清單「專頁」鈕、快捷鍵 E、Ctrl＋K 搜到專頁內欄位
   - 左側：結構物、護岸（含擋土牆）只留摘要卡；完整參數在專頁（第 1 期：壩類、擋土牆、護岸；排水溝等維持舊卡片）
   - 細線：畫線時依螢幕像素換算線寬（不隨縮放、不乘字級），設定可關；亮點固定 2.4 px＋光暈（78 號 R6）
   ============================================================================ */
var PG = { on: false, kind: null, id: null, view: 'CROSS', save: null, k0: {}, pad: 1, topo: true, topoOut: true, fs: 1, std: null };
try { PG.topo = localStorage.getItem('dizhu.pgTopo') !== '0'; PG.topoOut = localStorage.getItem('dizhu.pgTopoOut') !== '0'; } catch (e) { }
var V102T = { on: true, skip: 0 };
try { V102T.on = localStorage.getItem('dizhu.thin') !== '0'; } catch (e) { }

/* ---------------- 細線模式（L1）＋亮點（R6） ---------------- */
function v102ThinMap(ws) { return ws <= 0.6 ? ws : Math.min(1.6, 0.45 + 0.55 * Math.sqrt(ws)); }
function v102ThinSet(on) { V102T.on = !!on; try { localStorage.setItem('dizhu.thin', on ? '1' : '0'); } catch (e) { } document.querySelectorAll('.v102-thin').forEach(c => { c.checked = V102T.on; }); requestRedraw(); }
function v102ThinInstall() {
  const cv = document.getElementById('cadCanvas'); if (!cv || cv._v102) return; cv._v102 = 1;
  const c = cv.getContext('2d'), P = CanvasRenderingContext2D.prototype, st = P.stroke, d0 = Object.getOwnPropertyDescriptor(P, 'font');
  c.stroke = function () {
    if (V102T.skip) return st.apply(this, arguments);
    const T = this.getTransform(), d = window.devicePixelRatio || 1, s = Math.hypot(T.a, T.b) / d; if (!(s > 0)) return st.apply(this, arguments);
    const lw = this.lineWidth, ss = this.strokeStyle, hl = ss === '#ff4fd8' && !this.getLineDash().length && lw * s >= 1.2;
    if (hl) {   // R6：亮線固定 2.4 px＋光暈（與細線模式的「強調」級一致）
      const sb = this.shadowBlur, sc = this.shadowColor; this.lineWidth = 2.4 / s; this.shadowColor = '#ff4fd8'; this.shadowBlur = 5;
      st.apply(this, arguments); this.lineWidth = lw; this.shadowBlur = sb; this.shadowColor = sc; return;
    }
    if (!V102T.on || state.viewMode === '3D') return st.apply(this, arguments);
    const ws = lw * s; if (ws <= 0.6) return st.apply(this, arguments);
    this.lineWidth = v102ThinMap(ws) / s; const wh = ss === '#ffffff'; if (wh) this.strokeStyle = '#e2e8f0';
    st.apply(this, arguments); this.lineWidth = lw; if (wh) this.strokeStyle = ss;
  };
  if (d0 && d0.set) Object.defineProperty(c, 'font', { configurable: true, get() { return d0.get.call(this); },
    set(v) { if (PG.on && PG.view !== '2D' && PG.view !== 'STD' && typeof v === 'string') { const T = this.getTransform(), d = window.devicePixelRatio || 1, s = Math.hypot(T.a, T.b) / d / (state.textScale || 1), f = pgFs() / (s > 1.02 ? s : 1); if (Math.abs(f - 1) > 0.01) v = v.replace(/(\d+(?:\.\d+)?)px/, (m, n) => (n * f).toFixed(2) + 'px'); } d0.set.call(this, v); } });
}
function pgFs() { const c = state.cams && state.cams[state.viewMode], k0 = PG.k0[state.viewMode]; if (!c || !(k0 > 0)) return 1; return Math.max(0.6, Math.min(2.6, c.k / k0)); }
/* 橫斷面地面線（母版白線）：專頁內淡灰、可關（patch.py 把顏色改呼叫此函式） */
function pgGroundCol() { if (typeof PG === 'undefined' || !PG.on) return '#ffffff'; return PG.topo ? '#94a3b8' : 'rgba(0,0,0,0)'; }

/* ---------------- 物件 ---------------- */
function pgObj() { if (PG.kind === 'st') return (state.structs || []).find(s => s.id === PG.id) || null; if (PG.kind === 'rv') return (state.revs || []).find(r => r.id === PG.id) || null; return null; }
function pgIdx() { const o = pgObj(); if (!o) return -1; return PG.kind === 'st' ? state.structs.indexOf(o) : state.revs.indexOf(o); }
function pgName(o, kind) { if (!o) return ''; return kind === 'rv' ? (typeof rvName === 'function' ? rvName(o) : '護岸') : (o.name || '結構物'); }
function pgTypeLab(o, kind) {
  if (!o) return ''; if (kind === 'rv') { try { return tcType(o.type).label; } catch (e) { return o.type; } }
  return typeof v101TypeLabel === 'function' ? v101TypeLabel(o) : stTypeLabel(o.type);
}
function pgIsWall(rv) { try { return typeof wcIs === 'function' && wcIs(rv); } catch (e) { return false; } }

/* ---------------- 版面 ---------------- */
(function () {
  const s = document.createElement('style');
  s.textContent = `
  body.pg-on header.top-ribbon, body.pg-on .workspace > aside.side-panel, body.pg-on #v83Drawer, body.pg-on #crossFloatingBar, body.pg-on #profileFloatingBar, body.pg-on #minimapBox, body.pg-on #hudLegend { display:none !important; }
  #pgBar { display:none; }
  body.pg-on #pgBar { display:flex; align-items:center; gap:6px; flex-wrap:wrap; padding:5px 10px; background:#0f172a; color:#e2e8f0; border-bottom:1px solid #334155; zoom:var(--ts); font-size:12px; position:relative; z-index:40; }
  #pgBar .btn { padding:3px 9px; font-size:12px; }
  #pgBar .btn.on { background:#0e7490; color:#fff; border-color:#22d3ee; }
  #pgBar .pg-ttl { font-weight:700; color:#ffd08a; font-size:14px; }
  #pgBar .pg-sub { color:#94a3b8; font-size:11.5px; }
  #pgBar .pg-gap { flex:1 1 0; min-width:4px; }
  #pgBar label { display:inline-flex; gap:3px; align-items:center; cursor:pointer; white-space:nowrap; }
  #pgBar select { max-width:220px; }
  #pgLeft { display:none; }
  body.pg-on #pgLeft { display:flex; flex-direction:column; flex:0 0 auto; width:min(440px, calc(1000px / var(--ts))); background:#fff; border-right:1px solid #d7dde6; zoom:var(--ts); overflow:hidden; position:relative; }
  #pgLeft { color:#0f172a; }
  #pgLeftHd { padding:8px 10px 6px; border-bottom:1px solid #e2e8f0; background:#f8fafc; }
  #pgBody { flex:1 1 auto; overflow-y:auto; padding:4px 10px 40px; }
  .pg-kpi { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:4px; margin-top:6px; }
  .pg-kpi > div { border:1px solid #e2e8f0; border-radius:5px; padding:3px 5px; background:#fff; }
  .pg-kpi b { display:block; font-size:13px; color:#0f172a; font-family:"JetBrains Mono",monospace; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .pg-kpi span { font-size:10px; color:#64748b; }
  .pg-grp { margin-top:8px; border:1px solid #cbd5e1; border-radius:5px; }
  .pg-grp > .pg-gh { font-size:11.5px; font-weight:700; color:#0369a1; padding:4px 8px; background:rgba(14,116,144,.07); }
  .pg-grp > .pg-gb { padding:5px 8px; font-size:11px; line-height:1.6; }
  #pgBody #stBox > .sthere, #pgBody #stBox > .pt-table-wrap { display:none !important; }
  .side-panel #pgStHost { display:none !important; }
  .side-panel .rv-detail { display:none !important; }
  .pg-sum { border:1px solid #cbd5e1; border-radius:6px; padding:5px 7px; margin-top:5px; cursor:pointer; background:#fff; position:relative; font-size:11px; line-height:1.5; }
  .pg-sum:hover { border-color:#0e7490; box-shadow:0 0 0 1px #22d3ee55; }
  .pg-sum.on { border:2px solid #22d3ee; padding:4px 6px; background:rgba(34,211,238,.07); }
  .pg-sum .pg-sh { display:flex; gap:6px; align-items:center; }
  .pg-sum .pg-th { width:42px; height:30px; flex:0 0 42px; border-radius:4px; background:#0b1018; overflow:hidden; display:flex; align-items:center; justify-content:center; }
  .pg-sum .pg-th img, .pg-sum .pg-th svg, .pg-sum .pg-th canvas { max-width:42px; max-height:30px; }
  .pg-sum .pg-nm { font-weight:700; color:#0f172a; font-size:12px; }
  .pg-sum .pg-ty { color:#b45309; font-size:10.5px; }
  .pg-sum .pg-bd { margin-left:auto; font-size:10.5px; font-weight:700; padding:0 5px; border-radius:8px; }
  .pg-sum .pg-bd.ok { color:#047857; background:#d1fae5; } .pg-sum .pg-bd.ng { color:#b91c1c; background:#fee2e2; } .pg-sum .pg-bd.wn { color:#b45309; background:#fef3c7; }
  .pg-sum .pg-ln { color:#334155; font-family:"JetBrains Mono","Noto Sans TC",monospace; font-size:10.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .pg-sum .pg-bt { position:absolute; right:5px; bottom:4px; display:flex; gap:3px; }
  .pg-sum .pg-bt .btn { padding:0 6px; font-size:10.5px; line-height:1.6; }
  .pg-menu { position:fixed; z-index:9600; background:#fff; border:1px solid #94a3b8; border-radius:5px; box-shadow:0 6px 18px rgba(0,0,0,.25); font-size:12px; min-width:120px; }
  .pg-menu div { padding:5px 10px; cursor:pointer; } .pg-menu div:hover { background:#e0f2fe; }
  #pgStdCv { position:absolute; inset:0; width:100%; height:100%; display:none; z-index:20; cursor:grab; background:#0b1018; }
  body.pg-on.pg-std #pgStdCv { display:block; }
  .pg-hint { font-size:10.5px; color:#64748b; margin:4px 0; }
  .pg-fhl { outline:2px solid #ff4fd8 !important; outline-offset:1px; background:rgba(255,79,216,.08) !important; }
  .rv-row-pg { float:right; padding:0 5px !important; font-size:10px !important; line-height:1.5; }
  `;
  document.head.appendChild(s);
})();

function pgBuild() {
  if (document.getElementById('pgBar')) return;
  const shell = document.querySelector('.app-shell'), ws = document.querySelector('.workspace'), cs = document.querySelector('main.center-stage'); if (!shell || !ws || !cs) return;
  const bar = document.createElement('div'); bar.id = 'pgBar';
  bar.innerHTML = `<button class="btn" onclick="pgClose()" title="回到主畫面（Esc）">← 回圖面</button>
    <span class="pg-ttl" id="pgTtl"></span><span class="pg-sub" id="pgSub"></span>
    <select class="input-select" id="pgSw" onchange="pgSwitch(this.value)" title="切換到其他結構物／護岸"></select>
    <span class="pg-gap"></span>
    <span class="pg-sub">圖幅</span>
    <button class="btn" data-pgv="CROSS" onclick="pgView('CROSS')" title="結構物所在橫斷面（含附近地形線）">橫斷</button>
    <button class="btn" data-pgv="PROFILE" onclick="pgView('PROFILE')" title="縱斷面（上下游各 10 m）">縱斷</button>
    <button class="btn" data-pgv="2D" onclick="pgView('2D')" title="平面（外推 10 m）">平面</button>
    <button class="btn" data-pgv="STD" onclick="pgView('STD')" title="標準圖（平面／立面／剖面／數量表）">標準圖</button>
    <button class="btn" onclick="pgStep(-1)" title="上一個斷面（物件範圍內）">上一樁</button><button class="btn" onclick="pgStep(1)" title="下一個斷面（物件範圍內）">下一樁</button>
    <button class="btn" onclick="pgFit()" title="縮放到物件（依裁切範圍）">全圖</button>
    <span class="pg-gap"></span>
    <label title="專頁畫面顯示附近地形線（每台電腦記住，不存進專案）"><input type="checkbox" id="pgTopoCk" onchange="pgTopo(this.checked)"> 顯示地形線</label>
    <button class="btn" onclick="pgPad(-1)" title="裁切範圍縮小">範圍−</button><button class="btn" onclick="pgPad(1)" title="裁切範圍放大">範圍＋</button>
    <span class="pg-gap"></span>
    <label title="匯出 DXF 時含地形線（獨立圖層 TOPO_REF）"><input type="checkbox" id="pgTopoOutCk" onchange="pgTopoOut(this.checked)"> 出圖含地形線</label>
    <button class="btn amber" onclick="pgDxf()" title="匯出本物件 DXF：標準圖＋現場斷面（m）">匯出 DXF</button><button class="btn" onclick="pgPng()" title="匯出目前畫面 PNG">PNG</button>`;
  shell.insertBefore(bar, ws);
  const lf = document.createElement('aside'); lf.id = 'pgLeft';
  lf.innerHTML = `<div id="pgLeftHd"></div><div id="pgBody"></div>`;
  ws.insertBefore(lf, cs);
  const vw = document.getElementById('viewportWrap'); if (vw) { const cv = document.createElement('canvas'); cv.id = 'pgStdCv'; vw.appendChild(cv); pgStdWire(cv); }
}
function pgResize() { try { window.dispatchEvent(new Event('resize')); } catch (e) { } requestRedraw(); }

/* ---------------- 開啟／關閉 ---------------- */
function pgOpen(kind, i, view) {
  if (kind === 'st') { const st = state.structs[i]; if (!st) return false; if (st.par) { const p = state.structs.find(q => q.id === st.par); if (p) { i = state.structs.indexOf(p); } } state.structSel = i; state.stAccSel = null; PG.id = state.structs[i].id; }
  else if (kind === 'rv') { const rv = state.revs[i]; if (!rv) return false; state.rvSel = i; PG.id = rv.id; }
  else return false;
  pgBuild();
  const first = !PG.on;
  if (first) PG.save = { view: state.viewMode, cdm: state.crossDisplayMode, idx: state.selectedStaIdx, cams: JSON.parse(JSON.stringify(state.cams || {})), cam2D: Object.assign({}, state.cam2D) };
  if (PG.on) pgUnmount();
  PG.kind = kind; PG.on = true; PG.pad = 1;
  document.body.classList.add('pg-on');
  pgMount(); pgHead();
  pgResize();
  setTimeout(() => { pgView(view || (PG.view === 'STD' ? 'STD' : PG.view) || 'CROSS'); }, 30);
  return true;
}
function pgClose() {
  if (!PG.on) return; pgUnmount(); PG.on = false; PG.kind = null; PG.id = null;
  document.body.classList.remove('pg-on', 'pg-std');
  const S = PG.save; PG.save = null;
  if (S) { try { setViewMode(S.view); state.crossDisplayMode = S.cdm; if (S.idx >= 0 && S.idx < state.sections.length) selectStationIndex(S.idx); Object.keys(S.cams).forEach(k => { if (state.cams[k]) Object.assign(state.cams[k], S.cams[k]); }); Object.assign(state.cam2D, S.cam2D); } catch (e) { } }
  ST_SIG = ''; RV_SIG = ''; try { stRenderUI(); } catch (e) { } try { rvRenderUI(); } catch (e) { }
  pgResize(); pgSumAll();
}
function pgMount() {
  const body = document.getElementById('pgBody'); if (!body) return;
  if (PG.kind === 'st') { const h = document.getElementById('pgStHost'); if (h) body.appendChild(h); ST_SIG = ''; stRenderUI(); }
  else { RV_SIG = ''; rvRenderUI(); }
  pgExtra();
}
function pgUnmount() {
  const body = document.getElementById('pgBody'), h = document.getElementById('pgStHost'), card = document.getElementById('stCard');
  if (h && card && h.parentNode !== card) { const sum = document.getElementById('pgSumSt'); card.insertBefore(h, sum ? sum.nextSibling : null); }
  const wc = document.getElementById('v101WcBox'), rb = document.getElementById('rvBox'); if (wc && rb && rb.parentNode) rb.parentNode.insertBefore(wc, rb.nextSibling);
  if (body) body.querySelectorAll('.rv-detail, .pg-x').forEach(e => e.remove());
  const x = document.getElementById('pgX'); if (x) x.remove();
}
function pgSwitch(v) { const [k, id] = String(v).split(':'); const L = k === 'st' ? state.structs : state.revs, i = L.findIndex(o => o.id === id); if (i >= 0) pgOpen(k, i, PG.view); }

/* 左欄表頭：名稱（可改）、型式、樁號、KPI */
function pgKpis(o, kind) {
  const f = (v, d) => Number.isFinite(+v) ? (+v).toFixed(d === undefined ? 2 : d) : '－';
  if (kind === 'st') {
    const q = o._q || {}, rows = q.rows || [], rb = rows.filter(r => r.u === 'kg' || r.u === 't').reduce((a, r) => a + (r.u === 't' ? r.v * 1000 : +r.v || 0), 0);
    const ck = pgChk(o, kind);
    return [[f(q.V), '混凝土 m³'], [f(q.ex), '開挖 m³'], [rb ? f(rb, 0) : '－', '鋼筋 kg'], [ck.t, '檢核']];
  }
  const q = o._q || {}, rows = q.rows || [], V = rows.filter(r => r.u === 'm³' && /混凝土/.test(r.it)).reduce((a, r) => a + (+r.v || 0), 0), ck = pgChk(o, kind);
  return [[f(q.lenB), '實長 m'], [V ? f(V) : '－', '混凝土 m³'], [f(q.EX), '開挖 m³'], [ck.t, '檢核']];
}
function pgChk(o, kind) {   // → { t:'✓'|'✗'|'⚠'|'－', c:'ok'|'ng'|'wn'|'' , tip }
  try {
    if (kind === 'st') {
      if (typeof sbCalc === 'function' && (o.type || 'dam') === 'dam' && o.p.h1 > 0 && !o.par) { const R = sbCalc(o); return R.pass ? { t: '✓', c: 'ok', tip: '安定檢核全部 O.K.' } : { t: '✗', c: 'ng', tip: '安定檢核有 N.G.' }; }
      if (typeof v102StabDam === 'function') { const R = v102StabDam(o); if (R) return R.pass ? { t: '✓', c: 'ok', tip: '安定檢核（原圖型式外包斷面）O.K.' } : { t: '✗', c: 'ng', tip: '安定檢核（原圖型式外包斷面）N.G.' }; }
      const w = typeof ruleStruct === 'function' ? ruleStruct(o) : []; return w.length ? { t: '⚠', c: 'wn', tip: w.join('；') } : { t: '－', c: '', tip: '' };
    }
    if (pgIsWall(o)) { const R = wcCalc(o); if (R && R.miss && R.miss.length) return { t: '缺', c: 'wn', tip: '缺條件：' + R.miss.join('、') }; const ok = typeof v102WcPass === 'function' ? v102WcPass(R) : true; return ok ? { t: '✓', c: 'ok', tip: '擋土牆穩定檢核 O.K.' } : { t: '✗', c: 'ng', tip: '擋土牆穩定檢核有 N.G.' }; }
    const T = tcType(o.type), ck = T.checks ? T.checks(o.p) : []; if (ck.length) return ck.every(c => c.ok) ? { t: '✓', c: 'ok', tip: '設計原則全部符合' } : { t: '⚠', c: 'wn', tip: ck.filter(c => !c.ok).map(c => c.text).join('；') };
  } catch (e) { }
  return { t: '－', c: '', tip: '' };
}
function pgHead() {
  const o = pgObj(), hd = document.getElementById('pgLeftHd'); if (!o || !hd) return;
  const k = PG.kind, i = pgIdx(), K = pgKpis(o, k);
  const pos = k === 'st' ? (() => { const pl = stPlace(o); return `樁號 ${formatStation(o.sta)}　壩底 ${stf(pl.zB)}　口底 ${stf(pl.zS)}`; })() : (() => { const L = rvLim(o); return `${o.side === 'L' ? '左岸' : '右岸'}　${formatStation(L.a)}～${formatStation(L.b)}`; })();
  hd.innerHTML = `<div style="display:flex;gap:6px;align-items:center;">` +
    (k === 'st' ? `<input class="input-text" style="font-weight:700;font-size:14px;width:150px;" value="${escAttr(o.name)}" title="結構物名稱（可改）" onchange="stEditField(${i},'name',this);pgHead()">` : `<b style="font-size:14px;color:${o.side === 'L' ? '#0891b2' : '#db2777'};">${escAttr(pgName(o, k))}</b>`) +
    `<span style="color:#b45309;font-size:12px;font-weight:700;">${escAttr(pgTypeLab(o, k))}</span></div>
    <div style="font-size:11px;color:#334155;margin-top:2px;font-family:'JetBrains Mono','Noto Sans TC',monospace;">${pos}</div>
    <div class="pg-kpi">${K.map(([v, l], j) => `<div ${j === 3 ? `title="${escAttr(pgChk(o, k).tip)}"` : ''}><b style="${j === 3 ? `color:${({ '✓': '#047857', '✗': '#b91c1c', '⚠': '#b45309', '缺': '#b45309' })[v] || '#0f172a'}` : ''}">${v}</b><span>${l}</span></div>`).join('')}</div>` +
    (k === 'st' && !o.par ? `<div style="display:flex;gap:4px;align-items:center;margin-top:5px;font-size:11px;"><span>樁號</span><input type="number" class="input-num" style="width:84px;" step="0.5" value="${o.sta}" onchange="stEditField(${i},'sta',this);pgHead()"><span>水流</span><select class="input-select" style="width:70px;" onchange="stEditField(${i},'dir',this);pgHead()"><option value="1"${o.dir > 0 ? ' selected' : ''}>增→</option><option value="-1"${o.dir < 0 ? ' selected' : ''}>←減</option></select><span class="pg-hint" style="margin:0;">壩底、偏移在下方「① 高程」</span></div>` : '');
  const ttl = document.getElementById('pgTtl'), sub = document.getElementById('pgSub'); if (ttl) ttl.textContent = pgName(o, k) + '　專頁'; if (sub) sub.textContent = pgTypeLab(o, k);
  const sw = document.getElementById('pgSw'); if (sw) {
    const opt = (kk, x) => `<option value="${kk}:${x.id}"${x.id === o.id ? ' selected' : ''}>${escAttr(pgName(x, kk))}</option>`;
    sw.innerHTML = (state.structs.length ? `<optgroup label="結構物">${state.structs.filter(x => !x.par).map(x => opt('st', x)).join('')}</optgroup>` : '') + (state.revs.length ? `<optgroup label="護岸／擋土牆">${state.revs.map(x => opt('rv', x)).join('')}</optgroup>` : '');
  }
  const t1 = document.getElementById('pgTopoCk'), t2 = document.getElementById('pgTopoOutCk'); if (t1) t1.checked = PG.topo; if (t2) t2.checked = PG.topoOut;
  document.querySelectorAll('#pgBar [data-pgv]').forEach(b => b.classList.toggle('on', b.dataset.pgv === PG.view));
}
/* 專頁才有的群組：與護岸銜接（78 號第 6 點） */
function pgExtra() {
  const body = document.getElementById('pgBody'); if (!body || !PG.on) return;
  let x = document.getElementById('pgX'); if (!x) { x = document.createElement('div'); x.id = 'pgX'; x.className = 'pg-x'; }
  const o = pgObj(); if (!o) { x.innerHTML = ''; return; }
  let h = '';
  if (PG.kind === 'st' && typeof v102CutHTML === 'function') h += v102CutHTML(o);
  if (PG.kind === 'rv' && typeof v102RvCutHTML === 'function') h += v102RvCutHTML(o);
  if (x._h !== h) { x.innerHTML = h; x._h = h; }
  if (PG.kind === 'st') { const host = document.getElementById('pgStHost'); if (host && host.parentNode === body) { if (x.parentNode !== body || x.previousSibling !== host) body.insertBefore(x, host.nextSibling); } }
  else { const d = body.querySelector('.rv-detail'); if (d && (x.parentNode !== body || x.previousSibling !== d)) body.insertBefore(x, d.nextSibling); }
}

/* ---------------- 圖幅／視圖 ---------------- */
function pgSecIdx() {
  const o = pgObj(); if (!o) return -1; const S = state.sections;
  if (PG.kind === 'st') { let k = S.findIndex(s => Math.abs(s.sta - o.sta) < 0.03); if (k < 0) { let bd = 1e9; S.forEach((s, j) => { const d = Math.abs(s.sta - o.sta); if (d < bd) { bd = d; k = j; } }); } return k; }
  const L = rvLim(o), pcs = typeof rvPiecesInfo === 'function' ? rvPiecesInfo(o) : [{ a: L.a, b: L.b }], cur = S[state.selectedStaIdx];
  const inP = s => pcs.some(p => s.sta >= p.a - 1e-6 && s.sta <= p.b + 1e-6);
  if (cur && inP(cur)) return state.selectedStaIdx;
  const P = pcs[0] || { a: L.a, b: L.b }, m = (P.a + P.b) / 2; let k = -1, bd = 1e9; S.forEach((s, j) => { if (!inP(s)) return; const d = Math.abs(s.sta - m); if (d < bd) { bd = d; k = j; } }); return k;
}
function pgView(v) {
  if (!PG.on) return; PG.view = v; const o = pgObj(); if (!o) { pgClose(); return; }
  document.body.classList.toggle('pg-std', v === 'STD');
  if (v === 'STD') { pgStdOpen(); pgHead(); return; }
  setViewMode(v);
  if (v === 'CROSS') { state.crossDisplayMode = 'SINGLE'; const k = pgSecIdx(); if (k >= 0) selectStationIndex(k); }
  pgHead();
  requestAnimationFrame(() => requestAnimationFrame(() => { pgFit(); setTimeout(() => pgFit(true), 60); }));
}
function pgStep(d) {
  if (!PG.on || PG.view !== 'CROSS') return; const o = pgObj(); if (!o) return; const S = state.sections;
  let a, b; if (PG.kind === 'st') { a = o.sta - 60; b = o.sta + 60; } else { const L = rvLim(o); a = L.a; b = L.b; }
  let k = state.selectedStaIdx + d; while (k >= 0 && k < S.length && (S[k].sta < a - 1e-6 || S[k].sta > b + 1e-6)) k += d;
  if (k >= 0 && k < S.length) { selectStationIndex(k); requestAnimationFrame(() => pgFit()); }
}
function pgPad(d) { PG.pad = Math.max(0.4, Math.min(4, PG.pad * (d > 0 ? 1.4 : 1 / 1.4))); pgFit(); }
function pgTopo(on) { PG.topo = !!on; try { localStorage.setItem('dizhu.pgTopo', on ? '1' : '0'); } catch (e) { } requestRedraw(); }
function pgTopoOut(on) { PG.topoOut = !!on; try { localStorage.setItem('dizhu.pgTopoOut', on ? '1' : '0'); } catch (e) { } }
/* 裁切範圍（世界座標） */
function pgClip(viewOverride) {
  const o = pgObj(); if (!o) return null; const v = viewOverride || state.viewMode, pad = PG.pad;
  if (v === 'CROSS') {
    const sec = state.sections[state.selectedStaIdx]; if (!sec) return null;
    let F = []; try { const C = v92Ctx(sec, PG.kind); if (C) F = v92Flat(C.polys()); } catch (e) { }
    if (!F.length && PG.kind === 'st') { const hw = (+o.p.w || 10) / 2, pl = stPlace(o); F = [[-hw, pl.zB], [hw, pl.zTop || pl.zS]]; }
    if (!F.length && PG.kind === 'rv') { const z = sec.desCenterZ, e = (sec.W || 10) / 2; F = [[-e - 3, z - 2], [e + 3, z + 4]]; }
    let x0 = Math.min(...F.map(p => p[0])), x1 = Math.max(...F.map(p => p[0])), z0 = Math.min(...F.map(p => p[1])), z1 = Math.max(...F.map(p => p[1]));
    const ex = Math.max(5, 0.2 * (x1 - x0)) * pad; x0 -= ex; x1 += ex; z0 -= 2 * pad; z1 += 2 * pad;
    return { x0, x1, z0, z1, sec };
  }
  if (v === 'PROFILE') {
    let a, b, z0 = Infinity, z1 = -Infinity;
    if (PG.kind === 'st') { let F = []; try { const C = v101ProfCtx(o); if (C) F = v92Flat(C.polys()); } catch (e) { } if (F.length) { a = Math.min(...F.map(p => p[0])); b = Math.max(...F.map(p => p[0])); z0 = Math.min(...F.map(p => p[1])); z1 = Math.max(...F.map(p => p[1])); } else { a = o.sta - 5; b = o.sta + 5; const pl = stPlace(o); z0 = pl.zB; z1 = pl.zTop || pl.zS; } }
    else { const L = rvLim(o); a = L.a; b = L.b; state.sections.forEach(s => { if (s.sta < a - 1e-6 || s.sta > b + 1e-6) return; z0 = Math.min(z0, s.desCenterZ - (+o.p.D || 1) - 1); z1 = Math.max(z1, s.desCenterZ + (+o.p.H || 3) + 1); }); if (!Number.isFinite(z0)) { z0 = 0; z1 = 10; } }
    return { a: a - 10 * pad, b: b + 10 * pad, z0: z0 - 2 * pad, z1: z1 + 2 * pad };
  }
  if (v === '2D') {
    const P = [];
    if (PG.kind === 'st') { const hw = Math.max((+o.p.w || 10) / 2, 3) + 3, u = Math.max(4, (+o.p.d1 || 2) + (+o.p.h2 || 2) * 2); [-u, u].forEach(uu => [-hw, hw].forEach(xx => { try { const w = stWorld(o, uu, xx); if (w) P.push([w.x !== undefined ? w.x : w[0], w.y !== undefined ? w.y : w[1]]); } catch (e) { } })); }
    else { try { const L = rvPlanLines(o, 1); (L.pieces || []).forEach(p => ['toe', 'top', 'back'].forEach(k => (p[k] || []).forEach(q => P.push([q.x !== undefined ? q.x : q[0], q.y !== undefined ? q.y : q[1]])))); } catch (e) { }
      if (!P.length) { const L = rvLim(o); [L.a, L.b].forEach(s => { const g = getPointAndNormalAtStation(s); if (g) P.push([g.x, g.y]); }); } }
    const Q = P.filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])); if (!Q.length) return null;
    const e = 10 * pad; return { x0: Math.min(...Q.map(p => p[0])) - e, x1: Math.max(...Q.map(p => p[0])) + e, y0: Math.min(...Q.map(p => p[1])) - e, y1: Math.max(...Q.map(p => p[1])) + e };
  }
  return null;
}
function pgFit(soft) {
  if (!PG.on) return; const v = state.viewMode; if (PG.view === 'STD') { pgStdFit(); return; } const C = pgClip(); if (!C) return;
  const T = state.textScale, d = window.devicePixelRatio || 1, W = cadCanvas.width / d / T, H = cadCanvas.height / d / T;
  if (v === 'CROSS') {
    const M = v92Map(C.sec); if (!M) return; const c = state.cams.CROSS, m = 16;
    const k = Math.max(0.3, Math.min(40, (W - 2 * m) / ((C.x1 - C.x0) * M.ppm), (H - 2 * m - 40) / ((C.z1 - C.z0) * M.ppm)));
    c.k = k; c.tx = W / 2 - k * M.X((C.x0 + C.x1) / 2); c.ty = (H + 30) / 2 - k * M.Y((C.z0 + C.z1) / 2); if (typeof V88 !== 'undefined') V88.xAuto = null;
    if (!soft || !(PG.k0.CROSS > 0)) PG.k0.CROSS = k;
  } else if (v === 'PROFILE') {
    const M = typeof V101H !== 'undefined' ? V101H.pm : null; if (!M) { requestRedraw(); return; } const c = state.cams.PROFILE;
    const x0 = M.sx(C.a), x1 = M.sx(C.b), y0 = M.sy(C.z1), y1 = M.sy(C.z0), xa = Math.min(x0, x1), xb = Math.max(x0, x1);
    const k = Math.max(0.05, Math.min(60, 0.9 * W / Math.max(1e-6, xb - xa), 0.8 * H / Math.max(1e-6, y1 - y0)));
    c.k = k; c.tx = W / 2 - k * (xa + xb) / 2; c.ty = H / 2 - k * (y0 + y1) / 2; if (!soft || !(PG.k0.PROFILE > 0)) PG.k0.PROFILE = k;
  } else if (v === '2D') {
    const w = cadCanvas.width / d, h = cadCanvas.height / d; state.cam2D.cx = (C.x0 + C.x1) / 2; state.cam2D.cy = (C.y0 + C.y1) / 2;
    state.cam2D.scale = Math.max(0.05, Math.min(400, 0.92 * w / Math.max(1, C.x1 - C.x0), 0.92 * h / Math.max(1, C.y1 - C.y0)));
  }
  requestRedraw();
}
/* 裁切範圍外淡化（畫在主畫布最上層） */
function pgDim() {
  if (!PG.on || PG.view === 'STD') return; const C = pgClip(); if (!C) return;
  const T = state.textScale, d = window.devicePixelRatio || 1, W = cadCanvas.width / d, H = cadCanvas.height / d; let r = null;
  if (state.viewMode === 'CROSS') { const M = v92Map(C.sec), c = state.cams.CROSS; if (!M) return; const X = x => T * (c.tx + c.k * M.X(x)), Y = z => T * (c.ty + c.k * M.Y(z)); r = [X(C.x0), Y(C.z1), X(C.x1), Y(C.z0)]; }
  else if (state.viewMode === 'PROFILE') { const M = V101H.pm, c = state.cams.PROFILE; if (!M) return; const X = x => T * (c.tx + c.k * M.sx(x)), Y = z => T * (c.ty + c.k * M.sy(z)); const xa = X(C.a), xb = X(C.b); r = [Math.min(xa, xb), Y(C.z1), Math.max(xa, xb), Y(C.z0)]; }
  else if (state.viewMode === '2D') { const a = worldToScreen2D(C.x0, C.y1), b = worldToScreen2D(C.x1, C.y0); r = [a.x, a.y, b.x, b.y]; }
  if (!r || !r.every(Number.isFinite)) return;
  ctx.save(); ctx.setTransform(d, 0, 0, d, 0, 0); ctx.fillStyle = 'rgba(7,10,15,0.62)';
  ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.rect(r[0], r[1], r[2] - r[0], r[3] - r[1]); ctx.fill('evenodd');
  V102T.skip++; try { ctx.strokeStyle = 'rgba(148,163,184,.55)'; ctx.lineWidth = 1; ctx.setLineDash([6, 4]); ctx.strokeRect(r[0], r[1], r[2] - r[0], r[3] - r[1]); } finally { V102T.skip--; }
  ctx.restore();
}

/* ---------------- 標準圖幅（附件風格：線寬固定螢幕像素、文字隨縮放） ---------------- */
function pgStdPrims() {
  const o = pgObj(); if (!o) return null;
  try { return PG.kind === 'st' ? stStdPrims(o) : rvStdPrims(o); } catch (e) { console.error('pgStdPrims', e); return null; }
}
function pgStdOpen() { const r = pgStdPrims(); if (!r) return; PG.std = { P: r.P, bb: r.bb, v: { cx: 0, cy: 0, k: 10 } }; requestAnimationFrame(() => { pgStdFit(); }); }
function pgStdFit() { if (!PG.std) return; const cv = document.getElementById('pgStdCv'), r = cv.getBoundingClientRect(), b = PG.std.bb; if (!r.width) return; PG.std.v = { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, k: Math.min((r.width - 40) / Math.max(1, b.x1 - b.x0), (r.height - 40) / Math.max(1, b.y1 - b.y0)) }; pgStdDraw(); }
function pgStdDraw() {
  const S = PG.std; if (!S) return; const cv = document.getElementById('pgStdCv'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; if (!r.width) return;
  if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
  const c = cv.getContext('2d'), V = S.v, W = r.width, H = r.height, X = (x, y) => [W / 2 + (x - V.cx) * V.k, H / 2 - (y - V.cy) * V.k];
  c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#0b1018'; c.fillRect(0, 0, W, H); c.lineJoin = 'round';
  S.P.forEach(o => {
    if (o.t === 'f') return;
    if (o.t === 'l') { c.beginPath(); o.p.forEach((v, i) => { const s = X(v[0], v[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); if (o.cl) c.closePath(); c.strokeStyle = o.c === '#ffffff' ? '#e2e8f0' : o.c; c.lineWidth = /DIM|標註/i.test(o.ly || '') ? 0.8 : (o.w >= 0.5 ? 1.2 : 1.0); c.setLineDash(o.d === 1 ? [6, 4] : (o.d === 2 ? [12, 3, 2, 3] : [])); c.stroke(); return; }
    const px = o.h * V.k; if (px < 2.5) return; const s = X(o.x, o.y);
    c.save(); c.translate(s[0], s[1]); if (o.rot) c.rotate(-o.rot * Math.PI / 180);
    c.font = `${px}px "Noto Sans TC","JetBrains Mono",sans-serif`; c.fillStyle = o.c; c.textAlign = o.al === 'c' ? 'center' : (o.al === 'r' ? 'right' : 'left'); c.textBaseline = o.va === 't' ? 'top' : (o.va === 'm' ? 'middle' : 'bottom'); c.fillText(o.s, 0, 0); c.restore();
  });
  c.setLineDash([]);
}
function pgStdWire(cv) {
  cv.addEventListener('wheel', e => { if (!PG.std) return; e.preventDefault(); const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, V = PG.std.v, wx = V.cx + (mx - r.width / 2) / V.k, wy = V.cy - (my - r.height / 2) / V.k, f = e.deltaY < 0 ? 1.15 : 1 / 1.15; V.k *= f; V.cx = wx - (mx - r.width / 2) / V.k; V.cy = wy + (my - r.height / 2) / V.k; pgStdDraw(); }, { passive: false });
  let dg = null;
  cv.addEventListener('mousedown', e => { if (!PG.std) return; dg = { x: e.clientX, y: e.clientY, cx: PG.std.v.cx, cy: PG.std.v.cy }; cv.style.cursor = 'grabbing'; });
  window.addEventListener('mousemove', e => { if (!dg || !PG.std) return; PG.std.v.cx = dg.cx - (e.clientX - dg.x) / PG.std.v.k; PG.std.v.cy = dg.cy + (e.clientY - dg.y) / PG.std.v.k; pgStdDraw(); });
  window.addEventListener('mouseup', () => { if (dg) { dg = null; cv.style.cursor = 'grab'; } });
  window.addEventListener('resize', () => { if (PG.on && PG.view === 'STD') requestAnimationFrame(pgStdDraw); });
}

/* ---------------- 匯出 ---------------- */
function pgSecSheet(D, x0, y0) {   // 現場斷面（m）：結構物外形＋設計線＋地形線（TOPO_REF）；回傳 {w,h}
  const o = pgObj(), k = pgSecIdx(), sec = state.sections[k]; if (!o || !sec) return null;
  const sv = state.selectedStaIdx; let C = null;
  try { state.selectedStaIdx = k; C = pgClip('CROSS'); } finally { state.selectedStaIdx = sv; }
  if (!C) return null; const X = x => x0 + (x - C.x0), Y = z => y0 + (z - C.z0), inX = s => s.offset >= C.x0 - 1e-6 && s.offset <= C.x1 + 1e-6;
  const S = sec.samples.filter(inX);
  if (PG.topoOut && S.length > 1) D.poly(S.map(s => [X(s.offset), Y(s.groundZ)]), 'TOPO_REF', 8, 0, false);
  if (S.length > 1) D.poly(S.map(s => [X(s.offset), Y(s.desZ)]), 'DESIGN', 5, 0, false);
  let polys = []; try { const Cx = v92Ctx(sec, PG.kind); if (Cx) polys = Cx.polys(); } catch (e) { }
  polys.forEach(P => { if (P.length > 1) D.poly(P.map(p => [X(p[0]), Y(p[1])]), 'STRUCT', 2, 0, true); });
  const w = C.x1 - C.x0, h = C.z1 - C.z0;
  D.poly([[x0, y0], [x0 + w, y0], [x0 + w, y0 + h], [x0, y0 + h]], 'FRAME', 9, 0, true);
  D.text(x0 + w / 2, y0 + h + 0.6, 0.45, `${pgName(o, PG.kind)}　現場斷面 ${formatStation(sec.sta)}（面向下游，左岸在左）`, 'TEXT', 7, { align: 'c' });
  D.text(x0, y0 - 0.6, 0.3, `橫向 ${C.x0.toFixed(1)}～${C.x1.toFixed(1)} m　高程 ${C.z0.toFixed(2)}～${C.z1.toFixed(2)}${PG.topoOut ? '　地形線：TOPO_REF 圖層' : ''}`, 'TEXT', 8, { align: 'l' });
  return { w, h };
}
function pgDxf(noDl) {
  const o = pgObj(); if (!o) return; const D = makeDXFWriter(), r = pgStdPrims();
  let xr = 0; if (r) { stStdEmit(D, r.P, -r.bb.x0, -r.bb.y0); xr = r.bb.x1 - r.bb.x0 + 10; }
  try { pgSecSheet(D, xr, 0); } catch (e) { console.error('pgSecSheet', e); }
  const txt = D.build(); if (noDl) return txt;
  downloadBlob(txt, `${pgName(o, PG.kind)}_專頁.dxf`, 'application/dxf');
  updateStatus(`💾 已匯出「${pgName(o, PG.kind)}」專頁 DXF：標準圖＋現場斷面${PG.topoOut ? '（含地形線，圖層 TOPO_REF）' : '（不含地形線）'}。`);
  return txt;
}
function pgPng() {
  const cv = PG.view === 'STD' ? document.getElementById('pgStdCv') : cadCanvas; const o = pgObj();
  try { cv.toBlob(b => { if (b) downloadBlob(b, `${pgName(o, PG.kind)}_${({ CROSS: '橫斷', PROFILE: '縱斷', '2D': '平面', STD: '標準圖' })[PG.view] || ''}.png`, 'image/png'); }); } catch (e) { }
}

/* ---------------- 左側摘要卡 ---------------- */
function pgSumAll() { try { pgSumSt(); } catch (e) { console.error('pgSumSt', e); } }
function pgThumb(st) {
  try { if (typeof v101PkThumb === 'function') { const t = st.type === 'sill' && st.sty && st.sty !== 'gen' ? v101PkThumb('st', st.sty) : v101PkThumb('st', st.type); if (t) return t; } } catch (e) { }
  return `<span style="color:#ffd08a;font-size:10px;">${escAttr(typeof stAbbr === 'function' ? stAbbr(st) : '')}</span>`;
}
function pgSumSt() {
  const card = document.getElementById('stCard'); if (!card) return; let el = document.getElementById('pgSumSt');
  if (!el) { el = document.createElement('div'); el.id = 'pgSumSt'; const h = document.getElementById('pgStHost'); card.insertBefore(el, h || null); }
  const L = state.structs || [], f = v => Number.isFinite(+v) ? (+v).toFixed(2) : '－';
  const sig = JSON.stringify([L.map(s => [s.id, s.name, s.sta, s.type, s.sty, s.p, s.zB, s._q ? [s._q.V, s._q.ex] : 0]), state.structSel]);
  if (el._sig === sig) return; el._sig = sig;
  el.innerHTML = (L.length ? '' : '<div class="pg-hint">尚未放置結構物。輸入樁號按「加入」，或按「圖面點擊放置」。放置後會直接進專頁選型式。</div>') +
    L.map((s, i) => { if (s.par) return ''; const pl = (() => { try { return stPlace(s); } catch (e) { return {}; } })(), q = s._q || {}, ck = pgChk(s, 'st');
      return `<div class="pg-sum${i === state.structSel ? ' on' : ''}" data-i="${i}" onclick="pgOpen('st',${i})" title="點一下進入「${escAttr(s.name)}」專頁（型式、參數、附屬、數量、檢核都在專頁）">
      <div class="pg-sh"><span class="pg-th">${pgThumb(s)}</span><span><span class="pg-nm">${escAttr(s.name)}</span><br><span class="pg-ty">${escAttr(pgTypeLab(s, 'st'))}</span></span>${ck.t !== '－' ? `<span class="pg-bd ${ck.c}" title="${escAttr(ck.tip)}">${ck.t}</span>` : ''}</div>
      <div class="pg-ln">${formatStation(s.sta)}｜壩底 ${f(pl.zB)}／口底 ${f(pl.zS)}</div>
      <div class="pg-ln">h2=${f(s.p.h2)} w=${f(s.p.w)} d1=${f(s.p.d1)}</div>
      <div class="pg-ln">混凝土 ${f(q.V)} m³｜開挖 ${f(q.ex)} m³</div>
      <div class="pg-bt"><button class="btn" onclick="event.stopPropagation();pgLocate('st',${i})" title="在目前畫面縮放到這座">定位</button><button class="btn" onclick="event.stopPropagation();pgMore(this,${i})" title="複製、刪除">⋯</button></div></div>`; }).join('');
}
function pgLocate(kind, i) {
  if (kind === 'st') { stSelect(i); const st = state.structs[i]; if (!st) return; if (state.viewMode === '2D') { const g = getPointAndNormalAtStation(st.sta); if (g) { state.cam2D.cx = g.x; state.cam2D.cy = g.y; } } else if (state.viewMode === 'CROSS') { try { state.crossDisplayMode = 'SINGLE'; v92Fit('st'); } catch (e) { } } else if (state.viewMode === 'PROFILE') { try { v101FitProf(false); } catch (e) { } } }
  else { try { rvSel(i); } catch (e) { } const rv = state.revs[i]; if (rv && state.viewMode === '2D') { const L = rvLim(rv), g = getPointAndNormalAtStation((L.a + L.b) / 2); if (g) { state.cam2D.cx = g.x; state.cam2D.cy = g.y; } } }
  requestRedraw(); pgSumAll();
}
function pgMore(btn, i) {
  document.querySelectorAll('.pg-menu').forEach(m => m.remove());
  const m = document.createElement('div'); m.className = 'pg-menu';
  m.innerHTML = `<div onclick="pgDup(${i})">複製（往下游 10 m）</div><div onclick="pgOpen('st',${i})">進專頁</div><div style="color:#b91c1c;" onclick="if(confirm('刪除「'+state.structs[${i}].name+'」？'))stDel(${i})">刪除</div>`;
  document.body.appendChild(m); const r = btn.getBoundingClientRect(); m.style.left = Math.max(4, r.right - 130) + 'px'; m.style.top = (r.bottom + 2) + 'px';
  setTimeout(() => document.addEventListener('mousedown', function h(e) { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('mousedown', h, true); } }, true), 0);
  m.addEventListener('click', () => setTimeout(() => m.remove(), 0));
}
function pgDup(i) {
  const s = state.structs[i]; if (!s || s.par) return; pushUndoSnapshot();
  const c = JSON.parse(JSON.stringify(s)); delete c.id; delete c._q; c.sta = +(s.sta + 10 * (s.dir || 1)).toFixed(2);
  const base = String(s.name).replace(/\d+$/, ''), n = state.structs.filter(q => String(q.name).startsWith(base)).length + 1; c.name = base + n;
  const st = stNorm(c); state.structs.push(st); state.structs.sort((a, b) => a.sta - b.sta); state.structSel = state.structs.indexOf(st); ST_SIG = ''; rebuildAlignmentAndSections();
  updateStatus(`📄 已複製「${s.name}」為「${st.name}」（${formatStation(st.sta)}）。`);
}

/* ---------------- 入口：雙擊、快捷鍵 E、物件清單、Ctrl＋K、新增後 ---------------- */
function pgHitAt(cx, cy) {   // → {kind, i} 或 null（cx, cy：畫布 CSS px）
  const v = state.viewMode;
  try { if (typeof ST_PK !== 'undefined') { const c = state.cams && state.cams[v], sc = c ? state.textScale * c.k : 1, tol = 8 / sc, b = camInv(cx, cy); let best = null, bd = tol;
      ST_PK.forEach(o => { if (o.v !== v) return; for (let i = 0; i + 1 < o.p.length; i++) { const a = o.p[i], e = o.p[i + 1], dx = e[0] - a[0], dy = e[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((b.x - a[0]) * dx + (b.y - a[1]) * dy) / L2)) : 0, d = Math.hypot(b.x - a[0] - t * dx, b.y - a[1] - t * dy); if (d < bd) { bd = d; best = o; } } });
      if (best) return { kind: 'st', i: state.structs.indexOf(best.st) }; } } catch (e) { }
  if (v === '2D') {
    const w = screenToWorld2D(cx, cy);
    try { const h = rvHitTest(w); if (h >= 0) return { kind: 'rv', i: h }; } catch (e) { }
    try { let bi = -1, bd = 1e9; state.structs.forEach((s, i) => { if (s.par) return; const hw = Math.max((+s.p.w || 10) / 2, 3) + 2, u = Math.max(3, (+s.p.d1 || 2) + 2); const a = stWorld(s, 0, -hw), b = stWorld(s, 0, hw); if (!a || !b) return; const P = q => [q.x !== undefined ? q.x : q[0], q.y !== undefined ? q.y : q[1]], A = P(a), B = P(b); const dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((w.x - A[0]) * dx + (w.y - A[1]) * dy) / L2)) : 0, d = Math.hypot(w.x - A[0] - t * dx, w.y - A[1] - t * dy); if (d < u && d < bd) { bd = d; bi = i; } }); if (bi >= 0) return { kind: 'st', i: bi }; } catch (e) { }
  }
  if (v === 'CROSS' && state.crossDisplayMode === 'SINGLE') {
    const sec = state.sections[state.selectedStaIdx]; if (!sec) return null;
    const H = (typeof stHereList === 'function' ? stHereList().L : []).map(o => o.st); let off = null;
    try { const M = v92Map(sec), c = state.cams.CROSS, T = state.textScale; const X = V92.lastVec ? (cx / T - c.tx) / c.k : (cx / T - c.tx) / c.k; off = (X - M.X(0)) / M.ppm; } catch (e) { }
    if (H.length) { const st = H[0]; const hw = (+st.p.w || 10) / 2 + 2; if (off === null || Math.abs(off - (+st.p.off || 0) * (st.dir || 1)) <= hw) { const m = st.par ? state.structs.find(q => q.id === st.par) || st : st; return { kind: 'st', i: state.structs.indexOf(m) }; } }
    if (off !== null && Math.abs(off) > 0.5) { const sd = off < 0 ? 'L' : 'R'; let g = null; try { g = rvGeomSec(sec, sd); } catch (e) { } if (g && g.R && g.R.rv) { const i = state.revs.indexOf(g.R.rv); if (i >= 0) return { kind: 'rv', i }; } }
  }
  if (v === 'PROFILE') {
    try { const M = V101H.pm, c = state.cams.PROFILE, T = state.textScale; const X = (cx / T - c.tx) / c.k; let bi = -1, bd = 14 / (c.k); state.structs.forEach((s, i) => { if (s.par) return; const d = Math.abs(M.sx(s.sta) - X); if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) return { kind: 'st', i: bi }; } catch (e) { }
  }
  return null;
}
window.addEventListener('load', () => {
  pgBuild(); v102ThinInstall();
  const cv = document.getElementById('cadCanvas');
  const card = document.getElementById('stCard'), box = document.getElementById('stBox');
  if (card && box && !document.getElementById('pgStHost')) { const h = document.createElement('div'); h.id = 'pgStHost'; box.parentNode.insertBefore(h, box); h.appendChild(box); ['ruleBox', 'sbBox'].forEach(id => { const e = document.getElementById(id); if (e) h.insertBefore(e, box.nextSibling); }); }
  if (cv) cv.addEventListener('dblclick', e => {
    if (state.activeTool && state.activeTool !== 'PAN') return;
    const r = cv.getBoundingClientRect(), hit = pgHitAt(e.clientX - r.left, e.clientY - r.top);
    if (!hit || hit.i < 0) return; e.preventDefault(); e.stopPropagation();
    if (PG.on && PG.kind === hit.kind && pgIdx() === hit.i) return;
    const v = state.viewMode === '3D' ? 'CROSS' : state.viewMode; setTimeout(() => pgOpen(hit.kind, hit.i, PG.on ? PG.view : v), 20);
  }, true);
  window.addEventListener('keydown', e => {
    const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.key === 'Escape' && PG.on) { if (document.getElementById('v92Edit') || document.querySelector('.pg-menu') || (typeof V92 !== 'undefined' && V92.drag)) return; e.preventDefault(); pgClose(); return; }
    if ((e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (PG.on) return;
      const tab = (document.querySelector('.panel-tab.active') || {}).dataset || {}, onRv = tab.tab === 'tab-earth' && typeof earthGrp !== 'undefined' && (EARTH_GROUPS[earthGrp] || {}).name === '護岸';
      if (!onRv && state.structs[state.structSel]) { e.preventDefault(); pgOpen('st', state.structSel); }
      else if (state.revs[state.rvSel]) { e.preventDefault(); pgOpen('rv', state.rvSel); }
    }
  });
  setTimeout(pgSumAll, 400);
});
/* 主畫面每次重繪後：淡化裁切範圍外 */
if (typeof renderLoop === 'function') { const _rl = renderLoop; renderLoop = function () { const nr = typeof needsRedraw !== 'undefined' ? needsRedraw : true; const r = _rl.apply(this, arguments); if (nr && PG.on) { try { pgDim(); } catch (e) { } } return r; }; }
/* 結構物面板：重畫後同步摘要卡、專頁表頭 */
if (typeof stRenderUI === 'function') { const _r = stRenderUI; stRenderUI = function () { const x = _r.apply(this, arguments); try { pgSumSt(); } catch (e) { } if (PG.on) { try { pgHead(); pgExtra(); } catch (e) { } } return x; }; }
if (typeof rvRenderUI === 'function') { const _r = rvRenderUI; rvRenderUI = function () {
    const x = _r.apply(this, arguments);
    try {
      const box = document.getElementById('rvBox'); if (box) {
        [...box.children].forEach(c => { if (c.tagName === 'DIV' && /border:\s*2px solid #22d3ee/.test(c.getAttribute('style') || '')) c.classList.add('rv-detail'); });
        box.querySelectorAll('div[onclick^="rvSel("]').forEach(r => { if (r.querySelector('.rv-row-pg')) return; const m = /rvSel\((\d+)\)/.exec(r.getAttribute('onclick')); if (!m) return; const b = document.createElement('button'); b.className = 'btn rv-row-pg'; b.textContent = '✎ 專頁'; b.title = '進入此段的專頁（全部參數、檢核、數量）'; b.setAttribute('onclick', `event.stopPropagation();pgOpen('rv',${m[1]})`); const f = r.firstElementChild; if (f) f.appendChild(b); r.setAttribute('ondblclick', `pgOpen('rv',${m[1]})`); });
      }
      if (PG.on && PG.kind === 'rv') {
        const body = document.getElementById('pgBody'), d = box && box.querySelector('.rv-detail'), rv = pgObj();
        if (rv && state.revs[state.rvSel] !== rv) { state.rvSel = state.revs.indexOf(rv); RV_SIG = ''; return rvRenderUI(); }
        if (body && d) { body.querySelectorAll('.rv-detail').forEach(o => o.remove()); body.insertBefore(d, body.firstChild); }
        const wc = document.getElementById('v101WcBox'); if (body && wc) { const dd = body.querySelector('.rv-detail'); body.insertBefore(wc, dd ? dd.nextSibling : null); }
        pgHead(); pgExtra();
      }
    } catch (e) { console.error('pg rv', e); }
    return x;
  }; }
if (typeof v86ObjRender === 'function') { const _o = v86ObjRender; v86ObjRender = function () { const x = _o.apply(this, arguments); try { document.querySelectorAll('#v86Obj tr.v86-r').forEach(tr => { const t = tr.dataset.t, i = tr.dataset.i; if ((t !== 'st' && t !== 'rv') || tr.querySelector('.pg-obj')) return; const td = tr.lastElementChild; if (!td) return; const b = document.createElement('button'); b.className = 'btn pg-obj'; b.style.cssText = 'padding:0 6px;margin-left:3px;'; b.textContent = '專頁'; b.title = '進入此物件的參數專頁'; b.setAttribute('onclick', `event.stopPropagation();pgOpen('${t}',${i})`); td.appendChild(b); }); } catch (e) { } return x; }; }
if (typeof v91Go === 'function') { const _g = v91Go; v91Go = function (x) {
    try { if (x && x.el && x.el.isConnected) {
        const inSt = x.el.closest('#pgStHost') && state.structs[state.structSel], inRv = x.el.closest('.rv-detail') && state.revs[state.rvSel];
        if (inSt || inRv) {
          const tag = x.el.tagName, txt = x.el.textContent.replace(/\s+/g, ' ').trim();
          if (inSt) pgOpen('st', state.structSel); else pgOpen('rv', state.rvSel);
          let el = x.el; const body = document.getElementById('pgBody');
          if (!el.isConnected || !body || !body.contains(el)) el = body && [...body.querySelectorAll(tag)].find(e => e.textContent.replace(/\s+/g, ' ').trim() === txt) || el;
          x.el = el;
          let e = el; while (e && e !== body) { if (e.tagName === 'DETAILS' && !e.open) e.open = true; if (e.classList && e.classList.contains('folded')) e.classList.remove('folded'); e = e.parentElement; }
          setTimeout(() => { try { el.scrollIntoView({ block: 'center' }); el.classList.add('v91-flash'); setTimeout(() => el.classList.remove('v91-flash'), 1600); } catch (er) { } }, 120);
          return;
        } } } catch (e) { }
    return _g.apply(this, arguments);
  }; }
/* Ctrl+K：專頁開著時先返回主畫面，再交給搜尋框 */
window.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'k' || e.key === 'K') && typeof PG !== 'undefined' && PG.on) { try { pgClose(); } catch (er) { } } }, true);
if (typeof v91Index === 'function') { const _i = v91Index; v91Index = function () { const out = _i.apply(this, arguments); try { if (PG.on) return out; const seen = new Set(out.map(x => x.el)); document.querySelectorAll('#pgStHost label, #pgStHost summary, #pgStHost .stlr-l, .rv-detail summary, .rv-detail .rvg > span').forEach(el => { if (seen.has(el)) return; const t = el.textContent.replace(/\s+/g, ' ').trim(); if (!t || t.length < 2 || t.length > 60) return; out.push({ el, t, n: v91Norm(t), tab: 'tab-earth', g: null, card: null, ct: '專頁', nc: '', kind: '專頁' }); }); } catch (e) { } return out; }; }
if (typeof stAddFromInputs === 'function') { const _a = stAddFromInputs; stAddFromInputs = function () { const n = state.structs.length, x = _a.apply(this, arguments); if (state.structs.length > n && state.structs[state.structSel]) setTimeout(() => pgOpen('st', state.structSel, 'CROSS'), 60); return x; }; }
/* 圖上單擊結構線：專頁未開時只選取（摘要卡亮框）並提示雙擊；專頁內照舊跳到欄位 */
if (typeof stLocate === 'function') { const _l = stLocate; stLocate = function (st, path) {
    if (!PG.on) { const i = state.structs.indexOf(st); if (i >= 0) { state.structSel = i; state.stAccSel = null; ST_SIG = ''; stRenderUI(); requestRedraw(); updateStatus(`🎯 已選取「${st.name}」。雙擊圖上結構物、點左側摘要卡或按 E 進入專頁修改參數。`); } return; }
    const o = pgObj(); if (PG.kind !== 'st' || (o && o.id !== st.id && !(st.par && o.id === st.par))) { const i = state.structs.indexOf(st); if (i >= 0) pgOpen('st', i, PG.view); }
    return _l.apply(this, arguments);
  }; }
/* 設定選單：CAD 細線開關 */
function v102SetUI() {
  const pop = document.getElementById('uimSetPop'); if (!pop || pop.querySelector('.v102-thin')) return;
  const d = document.createElement('div');
  d.innerHTML = `<label class="uim-row" style="gap:6px;cursor:pointer;padding:2px;color:#0f172a;font-size:13px;" title="線寬依螢幕像素（不隨縮放變粗、不乘字級），結構白線改淡灰；比照 AutoCAD 線寬顯示"><input type="checkbox" class="v102-thin"${V102T.on ? ' checked' : ''} onchange="v102ThinSet(this.checked)"> CAD 細線（平面／縱斷／橫斷）</label>`;
  pop.appendChild(d);
}
window.addEventListener('load', () => { [150, 1300, 3100].forEach(t => setTimeout(() => { try { v102SetUI(); } catch (e) { } }, t)); });
if (typeof uimPop === 'function') { const _up = uimPop; uimPop = function () { try { v102SetUI(); } catch (e) { } return _up.apply(this, arguments); }; }
