/* ============================================================================
   v8.8 首次體驗與版面遮擋（v88mod.js，接在模組鏈最後）
   A1 空狀態提示：提示框內直接放按鈕；載入後同步隱藏（不只靠輪詢）
   A2 缺字框：檢核清單、水力／結構物刪除鈕改內嵌 SVG（v88Ic）；字型備援見 patch.py
   A3 頂部工具列：Google 字型改為 load 後才載入（patch.py），字型到齊後重算工具列
   B1 平面 IP 資料曲線表：預設收成畫布左上角小標籤，點開停靠於角落，拖曳後才自由浮動
   B2 縱斷：第一次進入自動全圖；全圖扣右側按鈕欄；同樁號前／後標籤合併（只改畫面）
   B3 橫斷：矩陣右緣扣右側按鈕欄；單樁自動縮放進安全區（扣浮動列與樁號條）；
      有結構物的斷面下方預留立面圖說明的位置
   B4 左側面板：寬螢幕預設加寬、拖曳把手看得見、結構物卡片改兩行
   C1 安全繪圖區 v88Safe()：浮動列、右側按鈕欄、樁號條
   C2 檢核清單：有樁號的列可直接跳平面／縱斷／橫斷並置中該樁號
   ============================================================================ */
const V88 = { ip: 'dock', xAuto: null, xext: false, pfAuto: false };
const V88_IC = {
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  redo: '<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  err: '<circle cx="12" cy="12" r="9"/><path d="M9 9l6 6M15 9l-6 6"/>',
  warn: '<path d="M12 3.5L22 20H2z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.3" r=".7" fill="black"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.8" r=".7" fill="black"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5-6"/>',
  go: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  plan: '<path d="M3 6.5l6-2.5 6 2.5 6-2.5v13.5l-6 2.5-6-2.5-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/>',
  prof: '<path d="M3 17l5-6 4 3 9-9"/><path d="M3 21h18"/>',
  cross: '<path d="M2 7l5 2.5 3 6.5h4l3-6.5L22 7"/><path d="M12 3v18" stroke-dasharray="2 2"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M3 14h18M9 9v11"/>'
};
function v88Ic(k, sz) {   // 內嵌 SVG 遮罩圖示（顏色跟隨文字）；不依賴系統符號字型
  const d = V88_IC[k] || ''; const u = `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${d}</svg>`)}")`;
  return `<i class="v88-i" style="${sz ? `width:${sz}px;height:${sz}px;` : ''}--ti:${u.replace(/"/g, '&quot;')}"></i>`;
}

/* ---------- C1 安全繪圖區：畫布上被浮動 UI 蓋住的四邊（CSS px） ---------- */
function v88Safe() {
  const out = { l: 0, t: 0, r: 0, b: 0 }; if (typeof cadCanvas === 'undefined' || !cadCanvas) return out;
  const cv = cadCanvas.getBoundingClientRect(); if (!cv.width) return out;
  const vis = e => e && e.offsetParent !== null && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden';
  const vc = document.getElementById('viewCtl');
  if (vis(vc)) { const q = vc.getBoundingClientRect(); if (q.width && q.left > cv.left + cv.width / 2) out.r = Math.max(out.r, cv.right - q.left + 6); }
  document.querySelectorAll('#viewportWrap .view-floating-bar').forEach(e => { if (!vis(e)) return; const q = e.getBoundingClientRect(); if (q.height && q.top < cv.top + cv.height / 3) out.t = Math.max(out.t, q.bottom - cv.top + 6); });
  if (state.viewMode === 'CROSS' && state.crossDisplayMode === 'SINGLE' && typeof ST_STRIP_H !== 'undefined') out.b = Math.max(out.b, (ST_STRIP_H + 6) * (state.textScale || 1));
  return out;
}
function v88SafeR() { const T = state.textScale || 1; return Math.max(24, v88Safe().r / T + 4); }   // 橫斷矩陣右邊界（繪圖單位）

/* ---------- 共用樣式 ---------- */
(function () {
  const s = document.createElement('style');
  s.textContent = `
  .v88-i { display:inline-block; flex:0 0 auto; width:14px; height:14px; background:currentColor; -webkit-mask:var(--ti) center/contain no-repeat; mask:var(--ti) center/contain no-repeat; vertical-align:-2px; }
  #dzStartHint.v88 { pointer-events:none !important; }
  #dzStartHint .v88-hb { display:flex; gap:8px; justify-content:center; flex-wrap:wrap; margin-top:10px; }
  #dzStartHint .v88-hb .btn { pointer-events:auto; }
  #v88IpChip { position:absolute; z-index:6; display:none; align-items:center; gap:5px; height:24px; padding:0 9px; border-radius:12px; border:1px solid #3b82f6; background:rgba(10,18,34,.92); color:#93c5fd; font-size:12px; font-weight:700; cursor:pointer; zoom:var(--ts); }
  #v88IpChip:hover { background:rgba(30,58,138,.9); color:#fff; }
  #chkPanel .chk-ic { display:inline-flex; align-items:center; justify-content:center; padding-top:2px; }
  #chkPanel .chk-hd .btn { display:inline-flex; align-items:center; gap:4px; }
  #chkPanel .chk-f { display:inline-flex; align-items:center; gap:4px; }
  #chkPanel .chk-vw { display:inline-flex; gap:2px; flex:none; }
  #chkPanel .chk-vw button { display:inline-flex; align-items:center; justify-content:center; width:22px; height:20px; padding:0; border:1px solid var(--border-dim,#334155); border-radius:4px; background:transparent; color:var(--text-muted,#94a3b8); cursor:pointer; }
  #chkPanel .chk-vw button:hover { color:#38bdf8; border-color:#38bdf8; }
  .chk-pill { display:inline-flex !important; align-items:center; gap:2px; }
  .chk-pill .v88-i { width:11px; height:11px; }
  /* B4 左側面板：拖曳把手看得見；結構物卡片兩行 */
  .side-panel.uim > .uim-grip::after { content:''; position:absolute; top:50%; left:1px; width:4px; height:36px; margin-top:-18px; border-radius:2px; background:rgba(148,163,184,.45); }
  .side-panel.uim > .uim-grip:hover::after, .side-panel.uim > .uim-grip.on::after { background:#38bdf8; }
  #stCard #stDir { width:auto !important; flex:1 1 150px; min-width:0; }
  #stCard #stSta { flex:0 1 80px; min-width:56px; }
  #stCard #stKindBtn { flex:0 1 auto; }
  #stBox .pt-table-wrap { overflow-x:hidden; }
  #stBox .pt-table thead { display:none; }
  #stBox .pt-table, #stBox .pt-table tbody { display:block; width:100%; }
  #stBox .pt-table tr { display:grid; grid-template-columns:minmax(0,1fr) minmax(0,1fr) 58px; column-gap:4px; row-gap:1px; align-items:center; padding:3px 2px; border-bottom:1px solid var(--border-dim,#334155); }
  #stBox .pt-table td { padding:1px 2px !important; border:none !important; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; font-size:11px; }
  #stBox .pt-table td .input-text { width:calc(100% - 14px) !important; min-width:0; }
  #stBox .pt-table td .input-num, #stBox .pt-table td .input-select { width:100% !important; min-width:0; }
  #stBox .pt-table td[id^="stV_"]::before, #stBox .pt-table td[id^="stAV_"]::before { content:'混凝土 '; color:var(--text-muted,#94a3b8); }
  #stBox .pt-table td[id^="stE_"]::before, #stBox .pt-table td[id^="stAE_"]::before { content:'開挖 '; color:var(--text-muted,#94a3b8); }
  #stBox .pt-table td[id^="stV_"]::after, #stBox .pt-table td[id^="stAV_"]::after, #stBox .pt-table td[id^="stE_"]::after, #stBox .pt-table td[id^="stAE_"]::after { content:' m³'; color:var(--text-muted,#94a3b8); font-size:9.5px; }
  #stBox .pt-table td:last-child { text-align:right; }
  #stBox .pt-table td .btn, .v88-del { display:inline-flex !important; align-items:center; justify-content:center; }`;
  document.head.appendChild(s);
})();

/* ---------- A1 空狀態提示 ---------- */
function v88HintInit() {
  const el = document.getElementById('dzStartHint'); if (!el || el.classList.contains('v88')) return;
  el.classList.add('v88');
  el.innerHTML = '尚未載入地形<br>匯入測量檔、開啟既有專案，或先用示範地形試用：'
    + '<div class="v88-hb"><button class="btn primary" onclick="triggerFileSelect()" title="開啟 AutoCAD 檔 (.DXF / .CSV)">開啟 DXF／CSV</button>'
    + '<button class="btn" onclick="document.getElementById(\'projInput\').click()" title="開啟既有專案 (.tcproj)">載入專案</button>'
    + '<button class="btn amber" id="v88Demo" onclick="loadDemoTerrain()" title="載入示範河道地形與中心線">載入示範地形</button></div>';
}
if (typeof dzStartHint === 'function') { const _dh = dzStartHint; dzStartHint = function () { _dh.apply(this, arguments); const el = document.getElementById('dzStartHint'); if (el && el.style.display !== 'none' && ((state.tempAxisNodes && state.tempAxisNodes.length) || (state.activeTool && state.activeTool !== 'PAN'))) el.style.display = 'none'; }; }   // 正在繪線／使用工具時不擋畫面
if (typeof loadDemoTerrain === 'function') { const _ld = loadDemoTerrain; loadDemoTerrain = function () { const r = _ld.apply(this, arguments); try { dzStartHint(); } catch (e) { } return r; }; }
if (typeof applyProject === 'function') { const _ap = applyProject; applyProject = function () { const r = _ap.apply(this, arguments); try { dzStartHint(); } catch (e) { } return r; }; }
{ const _rq = requestRedraw; requestRedraw = function () { const r = _rq.apply(this, arguments); if (!V88.cq) V88.cq = requestAnimationFrame(() => { V88.cq = 0; try { dzStartHint(); v88Chip(); } catch (e) { } }); return r; }; }

/* ---------- A3 字型到齊後重算工具列（字型在 load 後才載入，見 patch.py） ---------- */
function v88FontsIn() {
  const go = () => { try { if (typeof v83Tight === 'function') v83Tight(); if (typeof v83FitBars === 'function') v83FitBars(); requestRedraw(); } catch (e) { } };
  try { (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 30)); } catch (e) { go(); }
  setTimeout(go, 1500);
}

/* ---------- B1 IP 資料曲線表：收合小標籤／停靠／自由浮動 ---------- */
function v88Chip() {
  let c = document.getElementById('v88IpChip');
  const wrap = document.getElementById('viewportWrap');
  if (!c) { if (!wrap) return; c = document.createElement('div'); c.id = 'v88IpChip'; c.onclick = v88IpToggle; wrap.appendChild(c); }
  const lyr = document.getElementById('lyrCadIpTable');
  const show = state.viewMode === '2D' && (!lyr || lyr.checked) && state.alignment && state.alignment.ipList && state.alignment.ipList.length >= 2;
  if (!show) { if (c.style.display !== 'none') c.style.display = 'none'; return; }
  const s = v88Safe(), T = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ts')) || 1;
  const open = V88.ip !== 'dock';
  const html = v88Ic('table', 13) + (open ? 'IP 曲線表 ▾' : 'IP 曲線表 ▸');
  if (c.dataset.h !== html) { c.innerHTML = html; c.dataset.h = html; c.title = open ? (V88.ip === 'float' ? '點一下收合（表格已拖曳到自訂位置）' : '點一下收合；在平移模式下拖曳表格可移到任意位置') : '點一下展開 IP 資料曲線表（DXF 出圖不受影響）'; }
  c.style.display = 'flex'; c.style.left = (12 / T) + 'px'; c.style.top = ((s.t + 2) / T) + 'px';
}
function v88IpToggle() { V88.ip = V88.ip === 'dock' ? 'open' : 'dock'; v88Chip(); requestRedraw(); }
if (typeof drawDraggableCadIpTable === 'function') {
  const _dt = drawDraggableCadIpTable;
  drawDraggableCadIpTable = function () {
    if (state.draggingIPTable && V88.ip !== 'float') V88.ip = 'float';
    if (V88.ip === 'dock') { state.ipTableScreenRect = null; return; }
    if (V88.ip === 'open') {   // 停靠：表格左上角固定在小標籤下方
      const c = document.getElementById('v88IpChip'), cv = cadCanvas.getBoundingClientRect();
      let ax = 12, ay = v88Safe().t + 32;
      if (c && c.offsetParent) { const q = c.getBoundingClientRect(); ax = q.left - cv.left; ay = q.bottom - cv.top + 4; }
      const p = screenToWorld2D(ax, ay); state.ipTableWorldPos = { x: p.x, y: p.y };
    }
    return _dt.apply(this, arguments);
  };
}
if (typeof resetIPTablePosition === 'function') { const _rp = resetIPTablePosition; resetIPTablePosition = function () { const r = _rp.apply(this, arguments); V88.ip = 'open'; v88Chip(); requestRedraw(); return r; }; }

/* ---------- C1 平面全圖：扣浮動列與右側按鈕欄 ---------- */
if (typeof focusMainCluster === 'function') {
  const _fm = focusMainCluster;
  focusMainCluster = function () {
    const r = _fm.apply(this, arguments);
    try {
      if (state.viewMode === '2D' && state.points.length && state.coreBounds) {
        const cb = state.coreBounds, s = v88Safe(), w = cadCanvas.clientWidth || 900, h = cadCanvas.clientHeight || 650;
        const aw = Math.max(100, w - s.l - s.r), ah = Math.max(100, h - s.t - s.b), sp = Math.max(5, cb.maxX - cb.minX), sq = Math.max(5, cb.maxY - cb.minY);
        const k = Math.min((aw * 0.88) / sp, (ah * 0.88) / sq);
        state.cam2D.scale = k;
        state.cam2D.cx = (cb.minX + cb.maxX) / 2 - ((s.l - s.r) / 2) / k;
        state.cam2D.cy = (cb.minY + cb.maxY) / 2 + ((s.t - s.b) / 2) / k;
        requestRedraw();
      }
    } catch (e) { }
    return r;
  };
}

/* ---------- B2 縱斷：全圖扣右側按鈕欄；第一次進入自動全圖 ---------- */
function v88PfFitK() {
  const P = state.profileView; if (!P) return null;
  const T = state.textScale, dpr = window.devicePixelRatio || 1, w = cadCanvas.width / dpr / T, h = cadCanvas.height / dpr / T, sr = v88Safe().r / T;
  const W = P.padL + P.graphW + 45, H = P.padT + P.graphH + (P.padB || 0), aw = Math.max(100, w - sr);
  const k = Math.min(1, aw / W, h / H);
  return { k, tx: Math.max(0, (aw - W * k) / 2), ty: Math.max(0, (h - H * k) / 2), aw, h };
}
{
  const _vf = viewFit;
  viewFit = function () {
    if (state.viewMode !== 'PROFILE' || !state.profileView || !state.cams.PROFILE) return _vf.apply(this, arguments);
    const f = v88PfFitK(); if (!f) return _vf.apply(this, arguments);
    camSave('PROFILE', true); Object.assign(state.cams.PROFILE, { k: f.k, tx: f.tx, ty: f.ty });
    requestRedraw(); updateStatus(f.k < 1 ? `⛶ 已回到全圖（固定比例，縮放 ${(f.k * 100).toFixed(0)}%）。` : '⛶ 已回到全圖。');
  };
}
function v88PfCenter(sta) {   // 縱斷面鏡頭移到樁號（保持目前縮放；原始比例時先全圖）
  const P = state.profileView, c = state.cams && state.cams.PROFILE; if (!P || !c || !Number.isFinite(sta)) return;
  if (c.k === 1 && c.tx === 0 && c.ty === 0) { const f = v88PfFitK(); if (f) Object.assign(c, { k: f.k, tx: f.tx, ty: f.ty }); }
  const T = state.textScale, dpr = window.devicePixelRatio || 1, w = cadCanvas.width / dpr / T, aw = Math.max(100, w - v88Safe().r / T);
  const bx = P.padL + (sta - P.minSta) / ((P.maxSta - P.minSta) || 1) * P.graphW;
  c.tx = aw / 2 - bx * c.k; requestRedraw();
}
{
  const _sv = setViewMode;
  setViewMode = function (m) {
    const was = state.viewMode, r = _sv.apply(this, arguments);
    try {
      if (m === 'PROFILE' && was !== 'PROFILE') { const c = state.cams && state.cams.PROFILE; if (c && c.k === 1 && c.tx === 0 && c.ty === 0) V88.pfAuto = true; }
      v88Chip();
    } catch (e) { }
    return r;
  };
}
if (typeof renderFullScreenProfile === 'function') {
  const _rp = renderFullScreenProfile;
  renderFullScreenProfile = function () {
    const r = _rp.apply(this, arguments);
    if (V88.pfAuto && state.profileView) { V88.pfAuto = false; const c = state.cams.PROFILE, f = v88PfFitK(); if (c && f && (f.k < 1 || f.tx > 0)) { Object.assign(c, { k: f.k, tx: f.tx, ty: f.ty }); requestRedraw(); } }
    return r;
  };
}
// 里程列：同樁號的前／後（上／下）斷面只寫一個標籤，置於樁號位置（只改畫面，DXF 不變）
function v88Pair(secs, i) {
  const s = secs[i]; if (!s) return '';
  const pre = x => x && (x.side === 'pre' || x.side === 'up'), post = x => x && (x.side === 'post' || x.side === 'dn');
  if (pre(s) && post(secs[i + 1]) && Math.abs(secs[i + 1].sta - s.sta) < 1e-6) return 'pre';
  if (post(s) && pre(secs[i - 1]) && Math.abs(secs[i - 1].sta - s.sta) < 1e-6) return 'post';
  return '';
}
function v88PairLab(s) {
  const nm = String(s.ptName || '').replace(/\s*[（(](前|後|上|下)[)）]\s*$/, '');
  return (nm ? '(' + nm + ')' : '') + s.shortStaLabel;
}

/* ---------- B3 橫斷：單樁自動縮放進安全區、預留結構物說明位置 ---------- */
if (typeof crossRange === 'function') {
  const _cr = crossRange;
  crossRange = function (sec, tight) {
    const r = _cr.apply(this, arguments);
    if (!V88.xext || !tight || !sec || typeof stAtSec !== 'function') return r;
    try {
      const L = stAtSec(sec); if (!L.length) return r;
      const S = parseFloat((document.getElementById('crossScale') || {}).value) || 0; if (!(S > 0)) return r;
      const ppm = 1000 * 3.7795 / S; let kf = Infinity; L.forEach(st => { const pl = stPlace(st); if (Number.isFinite(pl.keyFloor)) kf = Math.min(kf, pl.keyFloor); });
      if (!Number.isFinite(kf)) return r;
      const need = kf - 116 / ppm; if (need < r.minZ) return Object.assign({}, r, { minZ: need });   // 結構物名稱、立面圖說明在 key 底下方約 110 px
    } catch (e) { }
    return r;
  };
}
function v88XFit() {
  const b = state.v88XBox, c = state.cams && state.cams.CROSS; if (!b || !c) return;
  const iden = c.k === 1 && c.tx === 0 && c.ty === 0, mine = V88.xAuto && Math.abs(c.k - V88.xAuto.k) < 1e-9 && Math.abs(c.tx - V88.xAuto.tx) < 1e-6 && Math.abs(c.ty - V88.xAuto.ty) < 1e-6;
  if (!iden && !mine) return;   // 使用者自己縮放過：不動
  const T = state.textScale, dpr = window.devicePixelRatio || 1, w = cadCanvas.width / dpr / T, h = cadCanvas.height / dpr / T, s = v88Safe();
  const L = 4, R = w - s.r / T - 4, Tp = s.t / T + 2, B = h - s.b / T - 2;
  const inside = b.x >= L - 0.5 && b.x + b.w <= R + 0.5 && b.y >= Tp - 0.5 && b.y + b.h <= B + 0.5;
  let k = 1, tx = 0, ty = 0;
  if (!inside) { k = Math.min(1, (R - L) / b.w, (B - Tp) / b.h); tx = L + Math.max(0, (R - L - b.w * k) / 2) - b.x * k; ty = Tp + Math.max(0, (B - Tp - b.h * k) / 2) - b.y * k; }
  if (Math.abs(c.k - k) > 1e-9 || Math.abs(c.tx - tx) > 0.5 || Math.abs(c.ty - ty) > 0.5) { Object.assign(c, { k, tx, ty }); V88.xAuto = { k, tx, ty }; requestRedraw(); }
  else if (!iden) V88.xAuto = { k: c.k, tx: c.tx, ty: c.ty };
}
if (typeof renderFullScreenCrossSections === 'function') {
  const _rx = renderFullScreenCrossSections;
  renderFullScreenCrossSections = function () {
    const single = state.crossDisplayMode === 'SINGLE', c = state.cams && state.cams.CROSS;
    if (!single && c && V88.xAuto && Math.abs(c.k - V88.xAuto.k) < 1e-9 && Math.abs(c.tx - V88.xAuto.tx) < 1e-6) { Object.assign(c, { k: 1, tx: 0, ty: 0 }); V88.xAuto = null; }
    V88.xext = single; state.v88XBox = null;
    try { return _rx.apply(this, arguments); } finally { V88.xext = false; if (single) try { v88XFit(); } catch (e) { } }
  };
}

/* ---------- C2 檢核清單：跳平面／縱斷／橫斷 ---------- */
function v88ChkView(i, vw) {
  const x = CHK.items[i]; if (!x || !x.go) return;
  if (vw === 'CROSS' && typeof setCrossDisplayMode === 'function' && state.crossDisplayMode !== 'SINGLE') { if (state.viewMode !== 'CROSS') setViewMode('CROSS'); setCrossDisplayMode('SINGLE'); }
  chkGo(i, vw);
  const sta = x.go.sta;
  if (Number.isFinite(sta)) {
    const k = chkSecIdx(sta);
    if (vw === 'PROFILE') { if (k >= 0) { state.selectedStaIdx = k; try { document.getElementById('stationSelect').value = k; } catch (e) { } } setTimeout(() => v88PfCenter(sta), 80); }
    if (vw === 'CROSS' && k >= 0) selectStationIndex(k);
  }
}

/* ---------- 初始化 ---------- */
function v88Init() {
  v88HintInit(); try { dzStartHint(); } catch (e) { }
  // B4：寬螢幕預設面板加寬（使用者拖過就照使用者）
  try { if (typeof UIM === 'object' && !localStorage.getItem('tc_uim_pw') && window.innerWidth >= 1366 && UIM.pw === 320) { UIM.pw = 360; document.documentElement.style.setProperty('--uim-pw', '360px'); if (typeof uimFixFixed === 'function') uimFixFixed(); if (typeof resizeCanvases === 'function') resizeCanvases(); } } catch (e) { }
  const g = document.querySelector('.side-panel .uim-grip'); if (g) g.title = '拖曳調整面板寬度（雙擊恢復預設）';
  v88Chip(); requestRedraw();
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => setTimeout(v88Init, 0)); else setTimeout(v88Init, 0);
window.addEventListener('load', () => setTimeout(v88Init, 400));
window.addEventListener('resize', () => { try { v88Chip(); } catch (e) { } });
