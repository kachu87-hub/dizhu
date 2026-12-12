/* ============================================================================
   v11.7（114 號照建議）
   A5 效能：結構物卡片邊打邊更新、縱斷面拖曳結構物高程時，精細開挖（stExcav 網格積分）延後 150 ms；
            停手或放開時一定完整重算一次（數量、DXF 與舊版相同）。延後期間畫面右下角顯示「計算中」。
            （stRecalc 收斂不足時的再次重建改 queueMicrotask，於 s117 字串替換）
   B2 縱坡／結構物分頁不再多出「滯洪沉砂池」「目標線」兩張卡（v11.2 新卡片沒有分頁編號 data-grp）
   B3 縱斷面浮動列加「＋VIP」「＋落差」「✕ 刪 VIP」模式按鈕（快捷鍵 Shift／Alt／右鍵照舊）
   B4 底部資料抽屜（樁號表 1330 px、測點表…）加「⤢ 放大編輯」：抽屜放大成全寬（橫跨左側面板）
   B5 有未存檔的修改時，「另存專案」按鈕右上角顯示紅點（存檔或載入後消失）
   ============================================================================ */
var V117 = { arm: false, light: false, t: 0, pend: false, pm: null, dirty: false, wide: null };

/* ---------------- A5 開挖延後 ---------------- */
function v117Busy(on) {
  let el = document.getElementById('v117Busy');
  if (!el && on) { const host = document.getElementById('viewportWrap') || document.body; el = document.createElement('div'); el.id = 'v117Busy';
    el.style.cssText = 'position:absolute;right:76px;bottom:44px;z-index:30;background:rgba(15,23,42,.88);color:#fde68a;border:1px solid #ca8a04;border-radius:12px;padding:2px 10px;font-size:11.5px;pointer-events:none;';
    el.textContent = '⏳ 開挖與數量計算中…'; host.appendChild(el); }
  if (el) el.style.display = on ? '' : 'none';
}
function v117Sched() {
  clearTimeout(V117.t); V117.pend = true; v117Busy(true);
  V117.t = setTimeout(() => { V117.pend = false; v117Busy(false); try { stRecalc(true); } catch (e) { console.error('v117', e); } requestRedraw();
    try { if (state.viewMode === 'CROSS') renderFullScreenCrossSections(); } catch (e) { } }, 150);
}
{ const _ex = stExcav; stExcav = function (st, noAcc) {
    if (V117.light && st) { const c = noAcc ? st._exD : st._ex; if (c !== undefined && c !== null) return c; }
    return _ex.apply(this, arguments);
  }; }
{ const _rc = stRecalc; stRecalc = function (noUI) {
    if (V117.arm && noUI) { V117.arm = false; V117.light = true; try { return _rc.apply(this, arguments); } finally { V117.light = false; v117Sched(); } }
    V117.arm = false; if (V117.pend) { clearTimeout(V117.t); V117.pend = false; v117Busy(false); }
    return _rc.apply(this, arguments);
  }; }
{ const _sl = stLive; stLive = function () { V117.arm = true; try { return _sl.apply(this, arguments); } finally { V117.arm = false; } }; }
{ const _ad = stApplyDrag; stApplyDrag = function () { const r = _ad.apply(this, arguments); V117.arm = true; return r; }; }

/* ---------------- B2 分頁卡片編號 ---------------- */
function v117FixGrp() {
  if (typeof EARTH_GROUPS === 'undefined' || typeof earthCards !== 'function') return;
  try { if (typeof v116FixEg === 'function') v116FixEg(); } catch (e) { }
  const C = earthCards();
  EARTH_GROUPS.forEach((g, gi) => g.cards.forEach(i => { const c = C[i]; if (c && c.dataset.grp === undefined) {
    c.dataset.grp = gi; const dt = c.querySelector(':scope > details');
    if (!dt) c.classList.add('folded');   // 規定 5：卡片預設摺疊（<details> 卡本身已摺疊）
    const t = c.querySelector('.sec-title'); if (!dt && t && !t.dataset.v117) { t.dataset.v117 = 1; t.style.cursor = 'pointer';
      t.addEventListener('click', e => { if (e.target.closest('button, input, select')) return; earthToggle(c, e.ctrlKey || e.shiftKey || e.metaKey); }); }
    c.classList.toggle('grp-on', gi === earthGrp); } }));
}
{ const _e = earthShowGroup; earthShowGroup = function () { try { v117FixGrp(); } catch (e) { } return _e.apply(this, arguments); }; }

/* ---------------- B3 縱斷面模式按鈕 ---------------- */
function v117PmSet(m) {
  V117.pm = V117.pm === m ? null : m;
  document.querySelectorAll('.v117-pm').forEach(b => b.classList.toggle('active', b.dataset.pm === V117.pm));
  cadCanvas.style.cursor = V117.pm ? 'crosshair' : '';
  const T = { vip: '＋VIP：在縱斷面圖上點一下＝新增變坡點（高程取點擊位置）', drop: '＋落差：點一下樁號位置＝新增垂直跌水落差', del: '✕ 刪 VIP：點 VIP＝刪除（起終點不可刪）' };
  updateStatus(V117.pm ? `📈 ${T[V117.pm]}；再按一次按鈕或 Esc 結束。` : '已結束縱斷面點選模式。');
}
function v117PmUI() {
  const bar = document.getElementById('profileFloatingBar'); if (!bar || bar.querySelector('.v117-pm')) return;
  const hint = [...bar.querySelectorAll('button')].find(x => /show-hint/.test(x.getAttribute('onclick') || ''));   // 放在「說明」前面
  const B = [['vip', '＋VIP', '點選模式：新增變坡點 VIP（同 Shift＋點擊）'], ['drop', '＋落差', '點選模式：新增垂直跌水落差（同 Alt＋點擊）'], ['del', '✕ 刪 VIP', '點選模式：點 VIP 刪除（同右鍵）']];
  B.forEach(([k, t, tip]) => { const b = document.createElement('button'); b.className = 'btn v117-pm'; b.dataset.pm = k; b.textContent = t; b.title = tip;
    b.onclick = () => v117PmSet(k); if (hint) hint.before(b); else bar.appendChild(b); });
  try { if (typeof v83FitBars === 'function') v83FitBars(); } catch (e) { }
}
function v117VipAt(e) {
  const pv = state.profileView; if (!pv) return -1; const r = cadCanvas.getBoundingClientRect(), b = camInv(e.clientX - r.left, e.clientY - r.top);
  let best = -1, bd = 12;
  state.profile.calc.forEach((v, i) => { const x = pv.padL + (v.sta - pv.minSta) / ((pv.maxSta - pv.minSta) || 1) * pv.graphW;
    const y = pv.padT + pv.graphH - (v.z - dropShiftAt(v.sta, false) - pv.minZ) / ((pv.maxZ - pv.minZ) || 1) * pv.graphH;
    const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = i; } });
  return best;
}
window.addEventListener('mousedown', e => {
  if (!V117.pm || e.target !== cadCanvas || e.button !== 0 || state.viewMode !== 'PROFILE' || state.panMode || e.shiftKey || e.altKey) return;
  if (V117.pm === 'del') {
    if (state.dragVip >= 0) { state.dragVip = -1; state.undoStack.pop(); }   // 撤銷前面拖曳 VIP 的起手
    const i = v117VipAt(e), n = state.profile.calc.length; e.stopImmediatePropagation(); e.preventDefault();
    if (i > 0 && i < n - 1 && state.profile.mode === 'VIP') removeVip(i); else updateStatus('✕ 刪 VIP：請點在中間的 VIP 上（起終點不可刪）。');
    return;
  }
  if (state.dragVip >= 0) return;   // 點在既有 VIP 上＝照舊拖曳
  Object.defineProperty(e, V117.pm === 'vip' ? 'shiftKey' : 'altKey', { get: () => true });   // 交給原本的 Shift／Alt＋點擊流程
}, true);
window.addEventListener('keydown', e => { if (e.key === 'Escape' && V117.pm) v117PmSet(V117.pm); });
{ const _sv = setViewMode; setViewMode = function (m) { if (V117.pm && m !== 'PROFILE') v117PmSet(V117.pm); const r = _sv.apply(this, arguments); try { v117PmUI(); v117WideBtns(); } catch (e) { } return r; }; }

/* ---------------- B4 寬表格放大編輯（底部資料抽屜：樁號表 1330 px、測點表…） ---------------- */
function v117WideBtns() {
  const d = document.getElementById('v83Drawer'), dh = d && d.querySelector('.v83-dh'); if (!dh || dh.querySelector('.v117-wb')) return;
  if (!document.getElementById('v117WideCss')) { const c = document.createElement('style'); c.id = 'v117WideCss';
    c.textContent = `#v83Drawer.v117-big { position:fixed !important; left:6px; right:6px; bottom:30px; height:58vh !important; z-index:60; border:1px solid #475569; border-radius:6px; box-shadow:0 -6px 24px rgba(0,0,0,.45); }
#v83Drawer.v117-big .v83-db { flex:1 1 auto; height:auto !important; max-height:none !important; overflow:auto; }
#v83Drawer.v117-big .pt-table-wrap { max-height:none !important; }
@media (max-width:1700px) { #v83Drawer.v117-big { zoom:1; } }
#v83Drawer .v117-wb { height:20px; padding:0 8px; margin-right:4px; background:none; border:1px solid #3b4a63; border-radius:4px; color:#94a3b8; cursor:pointer; font-size:11px; }
#v83Drawer .v117-wb.on, #v83Drawer .v117-wb:hover { color:#e2e8f0; border-color:#22d3ee; }`; document.head.appendChild(c); }
  const b = document.createElement('button'); b.className = 'v117-wb'; b.textContent = '⤢ 放大編輯'; b.title = '把底部資料表放大成全寬（橫跨左側面板），一次看到全部欄位；再按一次或 Esc 還原';
  b.onclick = () => v117Wide(!d.classList.contains('v117-big')); const tg = dh.querySelector('.v83-tg'); tg ? tg.before(b) : dh.appendChild(b);
}
function v117Wide(on) {
  const d = document.getElementById('v83Drawer'); if (!d) return;
  if (on && !d.classList.contains('open')) { const t = d.querySelector('.v83-tab.on') || d.querySelector('.v83-tab'); if (t) t.click(); }
  d.classList.toggle('v117-big', !!on); V117.wide = !!on; const b = d.querySelector('.v117-wb'); if (b) { b.classList.toggle('on', !!on); b.textContent = on ? '⤡ 還原' : '⤢ 放大編輯'; }
  try { if (typeof resizeCanvases === 'function') resizeCanvases(); } catch (e) { }
}
function v117WideClose() { v117Wide(false); }
window.addEventListener('keydown', e => { if (e.key === 'Escape' && V117.wide && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || '')) v117WideClose(); });

/* ---------------- B5 未存檔紅點 ---------------- */
function v117Dot() {
  const b = [...document.querySelectorAll('button')].find(x => /saveProject\(true\)/.test(x.getAttribute('onclick') || '')); if (!b) return;
  b.style.position = 'relative'; let d = b.querySelector('.v117-dot');
  if (!d) { d = document.createElement('span'); d.className = 'v117-dot'; d.style.cssText = 'position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:#ef4444;border:1.5px solid #fff;pointer-events:none;'; b.appendChild(d); }
  d.style.display = V117.dirty ? '' : 'none'; b.title = b.title.replace(/^（有未存檔的修改）/, ''); if (V117.dirty) b.title = '（有未存檔的修改）' + b.title;
}
{ const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { const r = _pu.apply(this, arguments); if (!V117.dirty) { V117.dirty = true; v117Dot(); } return r; }; }
if (typeof asvMarkClean === 'function') { const _mc = asvMarkClean; asvMarkClean = function () { const r = _mc.apply(this, arguments); V117.dirty = false; v117Dot(); return r; }; }

function v117Init() { try { v117PmUI(); v117WideBtns(); v117FixGrp(); v117Dot(); } catch (e) { console.error('v117 init', e); } }
window.addEventListener('load', () => [0, 600, 1500, 3000].forEach(t => setTimeout(v117Init, t)));   // 底部抽屜、浮動列由其他模組在 load 後才建
