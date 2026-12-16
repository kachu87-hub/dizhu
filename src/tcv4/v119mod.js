/* ============================================================================
   v11.9（2026-12-14）下一步清單 53～58
   53 安定／設計檢核只留壩類（防砂壩、副壩、原圖壩型）與擋土牆類（rwg、rwsg、rwc、木排樁 lwp、木構柵 wcf）
   54 中心線置中、建議 R、平滑化後，橫斷面停在原來的樁號（依新樁號找最近斷面）
   55 護岸控制點表移到畫面下方資料表（仿 IP 要素表）；護岸專頁卡片手風琴（Shift／Ctrl 點標題可多開）
   56 護岸專頁改數字不整塊跳動：保留捲動位置、焦點、游標；Tab／Shift+Tab 移到下一格
   57 背填面坡度預設 0（舊專案未改過的 5% 一併改 0，見 applyProject）
   58 三處按鈕統一「⇔ 中心線置中」（s119.py 字串替換）
   ============================================================================ */
const V119 = { keepSta: null, tab: null, md: 0, mdKey: null, fz: 0 };

/* ---------- 53 檢核範圍 ---------- */
(function () { const i = WC_TYPES.indexOf('grav'); if (i >= 0) WC_TYPES.splice(i, 1); })();   // 重力式護岸不再做穩定檢核（卡片、檢核清單、計算書分頁一起消失）
function v119StKeep(st) { const c = typeof stCls === 'function' ? stCls(st) : ((st && st.type) || 'dam'); return c === 'dam' || c === 'sub'; }
function v119RvKeep(rv) { try { return !!rv && TC_TYPES[rv.type] && TC_TYPES[rv.type].cat === 'wall'; } catch (e) { return false; } }
{ const _rs = ruleStruct; ruleStruct = function (st) { if (!v119StKeep(st)) return []; return _rs.apply(this, arguments); }; }   // 固床工等：不再列手冊規定提示
{ const _rr = ruleRev; ruleRev = function (rv) { if (!v119RvKeep(rv)) return []; return _rr.apply(this, arguments); }; }      // 護岸：不再列手冊規定提示
{ const _vc = v97Checks; v97Checks = function (d) { if (!d || (d.type !== 'lwp' && d.type !== 'wcf')) return []; return _vc.apply(this, arguments); }; }   // 道路邊坡設施：只留木排樁擋土牆、木構擋土柵

/* ---------- 54 套用後保留目前樁號 ---------- */
function v119SelNear(t) {
  const S = state.sections || []; if (!S.length || !Number.isFinite(t)) return; let k = -1, d = Infinity;
  S.forEach((s, i) => { const e = Math.abs(s.sta - t); if (e < d - 1e-9) { d = e; k = i; } });
  if (k < 0) return; if (k !== state.selectedStaIdx) { try { selectStationIndex(k); } catch (e) { state.selectedStaIdx = k; } } else { try { document.getElementById('stationSelect').value = k; } catch (e) { } }
}
{ const _rm = v103Remap; v103Remap = function (M) { try { const s = (state.sections || [])[state.selectedStaIdx]; if (s && Number.isFinite(s.sta)) V119.keepSta = +M(s.sta); } catch (e) { } return _rm.apply(this, arguments); }; }
if (typeof v105Smooth === 'function') { const _sm = v105Smooth; v105Smooth = function () { try { const s = (state.sections || [])[state.selectedStaIdx]; if (s) V119.keepSta = s.sta; } catch (e) { } const r = _sm.apply(this, arguments); if (V119.keepSta !== null) { const t = V119.keepSta; V119.keepSta = null; v119SelNear(t); } return r; }; }
{ const _rb = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () {
    const r = _rb.apply(this, arguments);
    if (V119.keepSta !== null) { const t = V119.keepSta; V119.keepSta = null; try { v119SelNear(t); } catch (e) { console.warn('v119 keepSta', e); } }
    return r;
  }; }

/* ---------- 55a 護岸控制點表：畫面下方資料表 ---------- */
if (typeof V83_PG !== 'undefined' && !V83_PG.some(q => q[0] === 'rvcp')) V83_PG.push(['rvcp', 'ip', '護岸控制點', null]);
function v119CpRv() { if (typeof PG !== 'undefined' && PG.on && PG.kind === 'rv') { const o = pgObj(); if (o) return o; } return (state.revs || [])[state.rvSel] || null; }
function v119CpOpen() { try { if (typeof PG !== 'undefined' && PG.on && PG.kind === 'rv' && PG.view !== '2D') pgView('2D'); } catch (e) { } try { v83DrOpen('rvcp'); } catch (e) { } v119CpRender(); }
function v119CpSum(rv) {
  const n = (rv.cps || []).length, rg = n ? `（${formatStation(rv.cps[0].s)}～${formatStation(rv.cps[n - 1].s)}）` : '';
  return `<div class="v119-cpsum" style="font-size:11px;margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap;"><b style="color:#0369a1;">控制點</b><span>${n ? `${n} 點${rg}` : '無（起迄之間直線漸變）'}</span><button class="btn" style="padding:0 6px;" onclick="v119CpOpen()" title="控制點表在平面圖下方的資料表（加點、圖上加點、平滑化、改樁號／e、刪除）">▦ 開啟控制點表</button></div>`;
}
function v119CpRender() {
  const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'); if (!pg) return;
  try { const n = document.getElementById('v83N_rvcp'), rv0 = v119CpRv(); if (n) n.textContent = rv0 ? ((rv0.cps || []).length + ' 點') : ''; } catch (e) { }
  if (typeof V83D === 'undefined' || !V83D.open || V83D.pg !== 'rvcp') return;
  const rv = v119CpRv();
  if (!rv) { pg.innerHTML = '<div class="v83-ph" style="padding:8px;">請先在平面圖或左側清單選取一段護岸。</div>'; return; }
  const i = state.revs.indexOf(rv), L = rvLim(rv), cps = rv.cps || [];
  if (state.rvSel !== i) { state.rvSel = i; }
  const B = (oc, t, tip) => `<button class="btn" style="padding:1px 7px;font-size:11px;" onclick="${oc}" title="${tip}">${t}</button>`;
  pg.innerHTML = `<div class="v119-cp" style="padding:4px 8px;">
    <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11.5px;margin-bottom:4px;"><b style="color:${rv.side === 'L' ? '#22d3ee' : '#f472b6'};">${rvName(rv)}</b><span style="color:#94a3b8;">${formatStation(L.a)}～${formatStation(L.b)}　e 起 ${rv.e0 === null ? 'W/2' : rvF(rv.e0)}／迄 ${rv.e1 === null ? 'W/2' : rvF(rv.e1)}　控制點 ${cps.length} 點（點與點之間自然曲線連接，e 不受河寬限制）</span><span style="flex:1"></span>
      ${B('rvCpAdd()', '＋ 於目前樁號加點', '在目前橫斷面樁號加控制點，之後可在平面圖拖曳')}${B('v109CpPickPg()', '＋ 圖上加點', '在平面圖點位置加控制點（點的位置＝新的牆線）')}${cps.length ? B(`v105Smooth(${i})`, '〰 平滑化', '控制點多、牆線折來折去時，重新取點讓牆線順') : ''}</div>
    ${cps.length ? `<div class="pt-table-wrap" style="max-height:none;border:none;"><table class="pt-table" style="font-size:11px;width:auto;min-width:420px;"><thead><tr><th>#</th><th>樁號</th><th>樁號 (m)</th><th>e (m)</th><th></th></tr></thead><tbody>${cps.map((c, k) => `<tr><td>${k + 1}</td><td style="color:#94a3b8;">${formatStation(c.s)}</td><td><input class="input-num" style="width:88px" type="number" step="0.5" data-v119cp="${k}|s" value="${c.s}" onchange="rvCpSet(${k},'s',this.value)"></td><td><input class="input-num" style="width:78px" type="number" step="0.1" data-v119cp="${k}|e" value="${c.e}" onchange="rvCpSet(${k},'e',this.value)"></td><td><button class="btn" style="padding:0 6px;color:#f87171;" onclick="rvCpDel(${k})" title="刪除這個控制點">✕</button></td></tr>`).join('')}</tbody></table></div>`
      : '<div style="font-size:11px;color:#94a3b8;">無控制點：起迄之間直線漸變。加點後在平面圖拖曳青色圓點即可移動。</div>'}</div>`;
}
if (typeof v83DrApply === 'function') { const _da = v83DrApply; v83DrApply = function () { const r = _da.apply(this, arguments); try { v119CpRender(); } catch (e) { } return r; }; }
if (typeof v83DrCount === 'function') { const _dc = v83DrCount; v83DrCount = function () { const r = _dc.apply(this, arguments); try { const n = document.getElementById('v83N_rvcp'), rv = v119CpRv(); if (n) n.textContent = rv ? ((rv.cps || []).length + ' 點') : ''; } catch (e) { } return r; }; }
/* 專頁（護岸）也顯示下方資料表，但只留控制點分頁 */
(function () {
  const s = document.createElement('style');
  s.textContent = `body.pg-on.v119-pgrv #v83Drawer { display:flex !important; }
  body.pg-on #v83Drawer .v83-tab:not([data-pg="rvcp"]) { display:none; }
  #v83Drawer .v119-cp .pt-table th { position:sticky; top:0; }
  #pgBody, #v83Drawer .v83-pg { overflow-anchor:none; }   /* 56：重建時不讓瀏覽器自動捲動（位置由 v119 還原） */`;
  document.head.appendChild(s);
})();
function v119PgCls() { try { const on = typeof PG !== 'undefined' && PG.on && PG.kind === 'rv'; document.body.classList.toggle('v119-pgrv', !!on); if (on && V83D.pg !== 'rvcp') { V83D.pg = 'rvcp'; v83DrApply(true); } } catch (e) { } }
if (typeof pgOpen === 'function') { const _o = pgOpen; pgOpen = function () { const r = _o.apply(this, arguments); v119PgCls(); try { resizeCanvases(); } catch (e) { } return r; }; }
if (typeof pgClose === 'function') { const _c = pgClose; pgClose = function () { const r = _c.apply(this, arguments); v119PgCls(); try { resizeCanvases(); } catch (e) { } return r; }; }

/* ---------- 55b 護岸專頁卡片手風琴 ---------- */
RV_OPEN.b = false;   // 預設只開「① 起迄與距離」
document.addEventListener('click', e => {
  const sm = e.target && e.target.closest && e.target.closest('summary'); if (!sm) return;
  const d = sm.parentElement; if (!d || d.tagName !== 'DETAILS' || !d.classList.contains('rvacc')) return;
  const host = d.closest('.rv-detail'); if (!host || d.parentElement !== host) return;   // 只管專頁內 ①～⑨ 這一層
  if (e.shiftKey || e.ctrlKey || e.metaKey) { if (e.shiftKey) e.preventDefault(), d.open = !d.open; return; }   // 多開：Shift／Ctrl 點標題
  if (d.open) return;   // 點已開的＝收合（預設行為）
  host.querySelectorAll(':scope > details.rvacc[open]').forEach(o => { if (o !== d) o.open = false; });
}, true);

/* ---------- 56 專頁重建時保留捲動、焦點、游標；Tab 移到下一格 ---------- */
function v119Key(el) {
  if (!el || !el.getAttribute) return null; const ds = el.dataset || {};
  if (ds.rv) return 'rv:' + ds.rv + '|' + (ds.rvi || ''); if (ds.v119cp) return 'cp:' + ds.v119cp;
  const oc = el.getAttribute('onchange') || el.getAttribute('oninput'); if (oc && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return 'oc:' + oc;
  return null;
}
function v119Hosts() { return [document.getElementById('pgBody'), document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]')].filter(Boolean); }
function v119Focusables(host) { return [...host.querySelectorAll('input:not([type=hidden]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), summary')].filter(e => e.offsetParent !== null); }
function v119Find(key) { if (!key) return null; for (const h of v119Hosts()) { const el = [...h.querySelectorAll('input,select,textarea')].find(e => v119Key(e) === key); if (el) return el; } return null; }
document.addEventListener('mousedown', e => { const t = e.target && e.target.closest ? e.target.closest('input,select,textarea') : null; if (t && t === document.activeElement) return; V119.md = Date.now(); V119.mdKey = v119Key(t); }, true);   // 只記「點到別處」
document.addEventListener('focusin', () => { V119.fz = Date.now(); }, true);
document.addEventListener('input', () => { V119.selAll = null; }, true);
document.addEventListener('keydown', e => {
  if (e.key !== 'Tab' || e.altKey || e.ctrlKey) return; const t = e.target; if (!t || t.tagName !== 'INPUT') return;
  const host = v119Hosts().find(h => h.contains(t)); if (!host || t.value === t.defaultValue) return;
  e.preventDefault(); const key = v119Key(t); V119.tab = { key, back: e.shiftKey, done: false };
  t.dispatchEvent(new Event('change', { bubbles: true }));
  if (V119.tab && !V119.tab.done) v119TabMove(t);   // 值沒造成重建：照常移到下一格
  V119.tab = null;
}, true);
function v119TabMove(from) {
  const back = V119.tab && V119.tab.back, host = v119Hosts().find(h => h.contains(from)); if (V119.tab) V119.tab.done = true; if (!host) return;
  const F = v119Focusables(host), i = F.indexOf(from), nx = F[i + (back ? -1 : 1)];
  if (nx) { nx.focus({ preventScroll: false }); try { if (nx.select) { nx.select(); V119.selAll = v119Key(nx); } } catch (e) { } }
}
{ const _r = rvRenderUI; rvRenderUI = function () {
    const H = v119Hosts().map(h => ({ h, top: h.scrollTop })), a = document.activeElement, inH = a && H.some(o => o.h.contains(a));
    const key = inH ? v119Key(a) : null; let ss = null, se = null; try { ss = a.selectionStart; se = a.selectionEnd; } catch (e) { }
    const x = _r.apply(this, arguments);
    try { v119CpRender(); } catch (e) { console.warn('v119CpRender', e); }
    try {
      H.forEach(o => { if (o.h.isConnected) o.h.scrollTop = o.top; });
      if (key && !(a && a.isConnected)) {
        const el = v119Find(key);
        if (V119.tab && !V119.tab.done && V119.tab.key === key) { if (el) v119TabMove(el); }
        else if (Date.now() - V119.md < 400 && V119.md > V119.fz) { const m = V119.mdKey && V119.mdKey !== key ? v119Find(V119.mdKey) : null; if (m) m.focus({ preventScroll: true }); }   // 改完值後點了另一格（點到格子以外就不搶焦點）
        else if (el) { el.focus({ preventScroll: true }); try { if ((V119.selAll === key || ss === null) && el.select) el.select(); else if (el.setSelectionRange) el.setSelectionRange(ss, se); /* 數字欄（無游標 API）＝全選，接著打字即取代 */ } catch (e) { } }
        H.forEach(o => { if (o.h.isConnected) o.h.scrollTop = o.top; });
      }
    } catch (e) { console.warn('v119 focus', e); }
    return x;
  }; }

/* ---------- 57 背填面坡度預設 0：舊專案未改過的 0.05 改 0（只在載入沒有 v119g 標記的專案時） ---------- */
{ const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { o.data.v119g = 1; } catch (e) { } return o; }; }
{ const _ap = applyProject; applyProject = function (obj) {
    try { const D = obj && obj.data; if (D && !D.v119g && Array.isArray(D.revs)) { let n = 0;
        D.revs.forEach(r => { if (r && r.p && Math.abs(+r.p.g - 0.05) < 1e-9) { r.p.g = 0; n++; } if (r && r.pt && typeof r.pt === 'object') Object.values(r.pt).forEach(q => { if (q && Math.abs(+q.g - 0.05) < 1e-9) q.g = 0; }); });
        if (n) V119.gMig = n; } } catch (e) { console.warn('v119 g', e); }
    const r = _ap.apply(this, arguments);
    if (V119.gMig) { const n = V119.gMig; V119.gMig = 0; setTimeout(() => { try { updateStatus(`ℹ v11.9：${n} 段護岸／擋土牆的背填面坡度由舊預設 5% 改為 0（拉高後水平）；自訂值不變。`); } catch (e) { } }, 1200); }
    return r;
  }; }

/* ---------- 52 剩：出圖包「匯入 DXF」補讀圖塊 INSERT（含巢狀、旋轉、縮放、MINSERT）、尺寸 DIMENSION（其圖塊）、填充 HATCH（只畫邊界）、SOLID 箭頭 ---------- */
function v119DxfPrims(txt) {
  const L = String(txt).replace(/\r/g, '').split('\n'), blocks = {}, ents = []; let i = 0, sec = null, blk = null, cur = null, pl = null;
  const push = e => { if (blk) blk.ents.push(e); else if (sec === 'ENTITIES') ents.push(e); };
  for (; i + 1 < L.length; i += 2) {
    const c = +L[i].trim(), v = L[i + 1]; if (!Number.isFinite(c)) continue;
    if (c === 0) { const t = v.trim();
      if (t === 'SECTION') { cur = { t: 'SECTION', pairs: [] }; continue; }
      if (t === 'ENDSEC') { sec = null; blk = null; cur = null; pl = null; continue; }
      if (sec === 'BLOCKS' && t === 'BLOCK') { blk = { name: '', bx: 0, by: 0, ents: [] }; cur = { t: 'BLOCK', pairs: [], blk }; continue; }
      if (sec === 'BLOCKS' && t === 'ENDBLK') { if (blk && blk.name) blocks[blk.name] = blk; blk = null; cur = { t: 'ENDBLK', pairs: [] }; pl = null; continue; }
      if (t === 'VERTEX' && pl) { cur = { t, pairs: [] }; pl.verts.push(cur); continue; }
      if (t === 'SEQEND') { pl = null; cur = { t, pairs: [] }; continue; }
      cur = { t, pairs: [] }; if (t === 'POLYLINE') { cur.verts = []; pl = cur; } else pl = null;
      if (sec === 'ENTITIES' || blk) push(cur); continue; }
    if (!cur) continue;
    if (cur.t === 'SECTION' && c === 2) { sec = v.trim(); continue; }
    if (cur.t === 'BLOCK') { if (c === 2) cur.blk.name = v.trim(); else if (c === 10) cur.blk.bx = +v; else if (c === 20) cur.blk.by = +v; continue; }
    cur.pairs.push([c, v]);
  }
  const P = [], g1 = (e, c, d) => { const q = e.pairs.find(p => p[0] === c); return q ? (c === 1 || c === 2 || c === 3 || c === 8 ? q[1] : +q[1]) : d; };
  const mul = (A, B) => ({ a: A.a * B.a + A.c * B.b, b: A.b * B.a + A.d * B.b, c: A.a * B.c + A.c * B.d, d: A.b * B.c + A.d * B.d, e: A.a * B.e + A.c * B.f + A.e, f: A.b * B.e + A.d * B.f + A.f });
  const I = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }, ap = (T, x, y) => [T.a * x + T.c * y + T.e, T.b * x + T.d * y + T.f];
  const ocs = e => (g1(e, 230, 1) < 0 ? { a: -1, b: 0, c: 0, d: 1, e: 0, f: 0 } : I);   // 擠出方向 (0,0,-1)：鏡射 x
  const arcPts = (cx, cy, r, a0, a1) => { let s = a1 - a0; if (s <= 0) s += 360; const m = Math.max(8, Math.round(s / 10)), p = []; for (let j = 0; j <= m; j++) { const a = (a0 + s * j / m) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; };
  const bulgePts = (a, b, bu) => { if (!bu) return [b]; const th = 4 * Math.atan(bu), dx = b[0] - a[0], dy = b[1] - a[1], ch = Math.hypot(dx, dy); if (ch < 1e-12) return [b]; const r = ch / (2 * Math.sin(th / 2)), h = r * Math.cos(th / 2), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, cx = mx - h * dy / ch, cy = my + h * dx / ch;
    const s0 = Math.atan2(a[1] - cy, a[0] - cx), m = Math.max(4, Math.ceil(Math.abs(th) / (Math.PI / 18))), out = []; for (let j = 1; j <= m; j++) { const t = s0 + th * j / m; out.push([cx + Math.abs(r) * Math.cos(t), cy + Math.abs(r) * Math.sin(t)]); } return out; };
  const txt1 = s => String(s).replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '').replace(/\\U\+([0-9A-Fa-f]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16))).replace(/%%[cC]/g, 'Ø').replace(/%%[dD]/g, '°').replace(/%%[pP]/g, '±');
  const line = (T, pts, cl) => { const q = pts.map(p => ap(T, p[0], p[1])); if (q.length > 1) P.push({ t: 'l', p: q, cl: !!cl }); };
  const draw = (e, T0, depth) => {
    const T = mul(T0, ocs(e)), t = e.t;
    if (t === 'LINE') line(T0, [[g1(e, 10), g1(e, 20)], [g1(e, 11), g1(e, 21)]]);
    else if (t === 'LWPOLYLINE') { const v = []; let bu = 0; e.pairs.forEach(([c, s]) => { if (c === 10) v.push({ x: +s, y: 0, b: 0 }); else if (c === 20 && v.length) v[v.length - 1].y = +s; else if (c === 42 && v.length) v[v.length - 1].b = +s; });
      const cl = (g1(e, 70, 0) & 1) === 1, pts = []; v.forEach((q, j) => { if (!j) pts.push([q.x, q.y]); else pts.push(...bulgePts([v[j - 1].x, v[j - 1].y], [q.x, q.y], v[j - 1].b)); }); if (cl && v.length > 2 && v[v.length - 1].b) pts.push(...bulgePts([v[v.length - 1].x, v[v.length - 1].y], [v[0].x, v[0].y], v[v.length - 1].b)); void bu; line(T, pts, cl); }
    else if (t === 'POLYLINE') { const v = (e.verts || []).map(q => ({ x: g1(q, 10), y: g1(q, 20), b: g1(q, 42, 0) })), cl = (g1(e, 70, 0) & 1) === 1, pts = []; v.forEach((q, j) => { if (!j) pts.push([q.x, q.y]); else pts.push(...bulgePts([v[j - 1].x, v[j - 1].y], [q.x, q.y], v[j - 1].b)); }); line(T, pts, cl); }
    else if (t === 'SOLID' || t === 'TRACE' || t === '3DFACE') { const q = [[g1(e, 10), g1(e, 20)], [g1(e, 11), g1(e, 21)], [g1(e, 13, g1(e, 12)), g1(e, 23, g1(e, 22))], [g1(e, 12), g1(e, 22)]]; line(t === '3DFACE' ? T0 : T, q, true); }
    else if (t === 'CIRCLE' || t === 'ARC') line(T, arcPts(g1(e, 10), g1(e, 20), g1(e, 40), t === 'ARC' ? g1(e, 50) : 0, t === 'ARC' ? g1(e, 51) : 360));
    else if (t === 'TEXT' || t === 'MTEXT' || t === 'ATTRIB') { const s = txt1(e.pairs.filter(p => p[0] === 3).map(p => p[1]).join('') + (g1(e, 1, '') || '')); if (!s.trim()) return;
      const al = g1(e, 72, 0), va = g1(e, 73, 0), useB = t !== 'MTEXT' && (al || va) && e.pairs.some(p => p[0] === 11), x = useB ? g1(e, 11) : g1(e, 10), y = useB ? g1(e, 21) : g1(e, 20), [X, Y] = ap(T, x, y), sc = Math.sqrt(Math.abs(T.a * T.d - T.b * T.c)) || 1;
      let rot = t === 'MTEXT' ? (e.pairs.some(p => p[0] === 11) ? Math.atan2(g1(e, 21, 0), g1(e, 11, 1)) * 180 / Math.PI : g1(e, 50, 0)) : g1(e, 50, 0); rot += Math.atan2(T.b, T.a) * 180 / Math.PI;
      P.push({ t: 't', x: X, y: Y, h: (g1(e, 40, 2.5) || 2.5) * sc, s, rot }); }
    else if (t === 'INSERT' || t === 'DIMENSION') { if (depth > 6) return; const B = blocks[g1(e, 2, '')]; if (!B) return;
      if (t === 'DIMENSION') { B.ents.forEach(q => draw(q, T0, depth + 1)); return; }   // 尺寸圖塊已是世界座標
      const sx = g1(e, 41, 1) || 1, sy = g1(e, 42, 1) || 1, r = g1(e, 50, 0) * Math.PI / 180, co = Math.cos(r), si = Math.sin(r), nc = Math.max(1, g1(e, 70, 1) | 0), nr = Math.max(1, g1(e, 71, 1) | 0), dc = g1(e, 44, 0), dr = g1(e, 45, 0);
      for (let a = 0; a < nc; a++) for (let b2 = 0; b2 < nr; b2++) {
        const ox = g1(e, 10, 0) + co * a * dc - si * b2 * dr, oy = g1(e, 20, 0) + si * a * dc + co * b2 * dr;
        const M = mul(T, { a: co * sx, b: si * sx, c: -si * sy, d: co * sy, e: ox - (co * sx * B.bx - si * sy * B.by), f: oy - (si * sx * B.bx + co * sy * B.by) });
        B.ents.forEach(q => { if (q.t !== 'ATTDEF') draw(q, M, depth + 1); }); } }
    else if (t === 'HATCH') {   // 只畫邊界（多段線邊界、直線／圓弧邊）
      const pr = e.pairs; let k = pr.findIndex(p => p[0] === 91); if (k < 0) return; const nLoop = +pr[k][1]; k++;
      for (let lp = 0; lp < nLoop && k < pr.length; lp++) {
        while (k < pr.length && pr[k][0] !== 92) k++; if (k >= pr.length) break; const fl = +pr[k][1]; k++;
        if (fl & 2) { let hb = 0, cl = 1, n = 0; while (k < pr.length && pr[k][0] !== 93) { if (pr[k][0] === 72) hb = +pr[k][1]; if (pr[k][0] === 73) cl = +pr[k][1]; k++; } n = +pr[k][1]; k++; const v = [];
          while (k < pr.length && v.length <= n) { const c = pr[k][0]; if (c === 10) { if (v.length === n) break; v.push({ x: +pr[k][1], y: 0, b: 0 }); } else if (c === 20 && v.length) v[v.length - 1].y = +pr[k][1]; else if (c === 42 && hb && v.length) v[v.length - 1].b = +pr[k][1]; else if (c === 97 || c === 92 || c === 75) break; k++; }
          const pts = []; v.forEach((q, j) => { if (!j) pts.push([q.x, q.y]); else pts.push(...bulgePts([v[j - 1].x, v[j - 1].y], [q.x, q.y], v[j - 1].b)); }); if (v.length > 1 && v[v.length - 1].b) pts.push(...bulgePts([v[v.length - 1].x, v[v.length - 1].y], [v[0].x, v[0].y], v[v.length - 1].b)); line(T, pts, cl || true); }
        else { while (k < pr.length && pr[k][0] !== 93) k++; const ne = +pr[k][1]; k++;
          for (let ed = 0; ed < ne && k < pr.length; ed++) { while (k < pr.length && pr[k][0] !== 72) k++; const et = +pr[k][1]; k++; const G = {}; while (k < pr.length && ![72, 97, 92, 75].includes(pr[k][0])) { if (G[pr[k][0]] === undefined) G[pr[k][0]] = +pr[k][1]; k++; }
            if (et === 1) line(T, [[G[10], G[20]], [G[11], G[21]]]);
            else if (et === 2) { const ccw = G[73] !== 0; const pts = ccw ? arcPts(G[10], G[20], G[40], G[50], G[51]) : arcPts(G[10], G[20], G[40], -G[51], -G[50]).reverse(); line(T, pts); } } }
      } }
  };
  ents.forEach(e => { try { draw(e, I, 0); } catch (er) { console.warn('v119 dxf', e.t, er); } });
  return P.filter(o => o.t === 't' ? Number.isFinite(o.x) && Number.isFinite(o.y) && o.s : o.p.length > 1 && o.p.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1])));
}
if (typeof v118DxfPrims === 'function') v118DxfPrims = v119DxfPrims;
function v119StMat(st) {   // 防砂壩主材料（數量表第一個混凝土項目，去掉括號說明）
  try { const r = ((st._q && st._q.rows) || []).find(x => /混凝土/.test(x.it) && x.u === 'm³'); if (!r) return ''; return String(r.it).replace(/[（(].*$/, '').replace(/^附屬：/, '').trim(); } catch (e) { return ''; }
}
