/* ============================================================================
   v9.1 左側面板精簡（v91ui.js，接在最後）
   1. 所有卡片預設摺疊、記住開合（存在瀏覽器，不存進專案檔）；可同時展開多張
      ・排水、崩塌地、水力整張卡片（包在 #dnPanel／#dzPanel／#hyPanel 內）也能摺
      ・縱坡規範檢查結果改一行「✖ n 項（點開看）」
   2. 工項分頁依專案內容自動顯示：有資料才出現；沒用到的收進分頁列最下方「＋ 工項」
      （不分河道／道路模式；只是隱藏，資料與計算不變；加入的工項記在專案檔 data.ui.work）
   3. 搜尋框（Ctrl＋K）：打欄位或按鈕名稱，點結果自動切視圖、分頁、展開卡片並捲到該處
   ============================================================================ */
const V91 = { store: 'dizhu.v91fold', fold: {}, ready: false, work: new Set(), inLayout: false, busy: false, sig: '', specOpen: false, hit: [], hi: 0 };
try { V91.fold = JSON.parse(localStorage.getItem(V91.store) || '{}') || {}; } catch (e) { V91.fold = {}; }
function v91SaveFold() { try { localStorage.setItem(V91.store, JSON.stringify(V91.fold)); } catch (e) { } }

/* ---------------- 1. 卡片摺疊：統一一套、記住開合 ---------------- */
const V91_HOSTS = ['dnPanel', 'dzPanel', 'hyPanel'];   // 重畫時整個換掉的卡片容器
function v91Body(el) { return el && el.closest ? el.closest('.side-panel .panel-body') : null; }
function v91IsCard(c) {
  if (!c || !c.classList || !c.classList.contains('sec-card') || c.classList.contains('demfold')) return false;
  if (!c.querySelector(':scope > .sec-title')) return false;
  const p = c.parentElement; if (!p) return false;
  if (p.classList.contains('panel-body') && v91Body(c)) return true;
  return V91_HOSTS.includes(p.id);
}
function v91Title(c) { const t = c.querySelector(':scope > .sec-title'); const s = t && (t.querySelector('span') || t); return s ? s.textContent : ''; }
function v91Key(c) {
  const b = v91Body(c), t = v91Title(c).replace(/[\d.,]+|\s+|[^\p{L}\p{N}／/・]/gu, '').slice(0, 14);
  return (b ? b.id : '?') + '|' + (c.id || t);
}
function v91Cards(root) { return [...(root || document).querySelectorAll('.side-panel .sec-card')].filter(v91IsCard); }
function v91Prep(c) {   // 包在容器內的卡片：加上摺疊行為
  const p = c.parentElement; if (!p || !V91_HOSTS.includes(p.id) || c.classList.contains('v91f')) return;
  c.classList.add('v91f');
  const t = c.querySelector(':scope > .sec-title');
  t.title = t.title || '點擊展開／收合';
  t.addEventListener('click', e => { if (e.target.closest('button, input, select, a, textarea, label')) return; c.classList.toggle('folded'); v91Record(c); });
}
function v91ApplyCard(c) {
  v91Prep(c);
  const k = v91Key(c), open = V91.fold[k] === 1;
  c.dataset.v91k = k; c.classList.toggle('folded', !open);
}
function v91ApplyAll() { v91Cards().forEach(v91ApplyCard); }
function v91Record(c) {
  if (!V91.ready || !c.dataset.v91k) return;
  const k = c.dataset.v91k, v = c.classList.contains('folded') ? 0 : 1;
  if (V91.fold[k] !== v) { if (v) V91.fold[k] = 1; else delete V91.fold[k]; v91SaveFold(); }
}
// 不再限制一次只開一張（Ctrl／Shift 不必按）
if (typeof clAccToggle === 'function') { const _t = clAccToggle; clAccToggle = function (tab, card) { return _t.call(this, tab, card, true); }; }
if (typeof earthToggle === 'function') { const _t = earthToggle; earthToggle = function (card) { return _t.call(this, card, true); }; }
// 標題列的「全部展開／收合」也涵蓋排水、崩塌地、水力卡片
if (typeof uimFoldAll === 'function') { const _f = uimFoldAll; uimFoldAll = function (fold) { const r = _f.apply(this, arguments); try { const id = uimCurTab(), tab = id && document.getElementById(id); if (tab) v91Cards(tab).filter(c => c.classList.contains('v91f')).forEach(c => c.classList.toggle('folded', fold)); } catch (e) { } return r; }; }
// 縱坡規範檢查：多筆時只顯示一行
if (typeof renderSpecReport === 'function') {
  renderSpecReport = function () {
    const el = document.getElementById('specReport'); if (!el) return;
    const R = checkProfileSpec().report, row = t => `<div style="color:${t.startsWith('✔') ? 'var(--cad-green)' : 'var(--cad-red)'}">${t}</div>`;
    if (R.length <= 1) { el.innerHTML = R.map(row).join(''); return; }
    el.innerHTML = `<details${V91.specOpen ? ' open' : ''} ontoggle="V91.specOpen=this.open"><summary style="cursor:pointer;color:var(--cad-red);font-weight:700;">✖ ${R.length} 項不符規範參考值（點開看）</summary>${R.map(row).join('')}</details>`;
  };
}
// 重畫整張卡片的面板：畫完立即套用開合（不等觀察器）
['dnPanelUI', 'dzPanelUI', 'hyPanelUI'].forEach(fn => { try { const f = window[fn]; if (typeof f !== 'function') return; const w = function () { const r = f.apply(this, arguments); try { if (V91.ready) V91_HOSTS.forEach(id => { const h = document.getElementById(id); if (h) [...h.children].forEach(c => { if (v91IsCard(c) && !c.dataset.v91k) v91ApplyCard(c); }); }); } catch (e) { } return r; }; window[fn] = w; } catch (e) { } });
function v91ObsInit() {
  const sp = document.querySelector('.side-panel'); if (!sp || V91.obs) return;
  V91.obs = new MutationObserver(ms => {
    if (!V91.ready) return;
    for (const m of ms) {
      if (m.type === 'attributes') { const c = m.target; if (c.dataset && c.dataset.v91k && v91IsCard(c)) v91Record(c); continue; }
      m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; if (v91IsCard(n)) v91ApplyCard(n); else if (n.querySelectorAll) n.querySelectorAll('.sec-card').forEach(c => { if (v91IsCard(c) && !c.dataset.v91k) v91ApplyCard(c); }); });
    }
  });
  V91.obs.observe(sp, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
}

/* ---------------- 2. 工項分頁依內容自動顯示＋「＋ 工項」選單 ---------------- */
const V91W = [
  { k: 'st', name: '結構物', eg: '結構物', has: () => (state.structs || []).length > 0 },
  { k: 'rv', name: '護岸', eg: '護岸', has: () => (state.revs || []).length > 0 || (state.tfrs || []).length > 0 },
  { k: 'grd', name: '整地', eg: '整地', has: () => (state.grades || []).length > 0 },
  { k: 'dz', name: '崩塌地', tab: 'tab-dz', has: () => (state.dzCases || []).length > 0 },
  { k: 'dn', name: '排水／鋪面', tab: 'tab-dn', has: () => (state.dns || []).length > 0 || (state.paves || []).length > 0 || (state.exo || []).length > 0 },
  { k: 'hy', name: '水力', tab: 'tab-hy', has: () => { const H = state.hy || {}; return !!state.hyRes || (H.Q || []).some(q => q && Object.keys(q).some(k => /^q/.test(k) && Number.isFinite(q[k]))) || !!(state.hec && state.hec.xs && state.hec.xs.length) || (state.revs || []).length > 0 || (state.structs || []).length > 0; } },
];
function v91EgIdx(name) { return typeof EARTH_GROUPS !== 'undefined' ? EARTH_GROUPS.findIndex(g => g.name === name) : -1; }
function v91WOn(w) { return V91.work.has(w.k) || w.has(); }
function v91WOfTab(tab) { return V91W.find(w => w.tab === tab); }
function v91WOfEg(i) { const g = typeof EARTH_GROUPS !== 'undefined' && EARTH_GROUPS[i]; return g ? V91W.find(w => w.eg === g.name) : null; }
function v91RailBtns(w) {
  const tabs = document.querySelector('.side-panel > .panel-tabs'); if (!tabs) return [];
  if (w.tab) return [...tabs.querySelectorAll(`.panel-tab[data-tab="${w.tab}"]`)];
  const i = v91EgIdx(w.eg); return i < 0 ? [] : [...tabs.querySelectorAll(`.panel-tab.uim-eg[data-eg="${i}"]`)];
}
function v91Reveal(w) { if (!w || v91WOn(w)) return; V91.work.add(w.k); }
function v91Fallback() {
  const v = state.viewMode || '2D';
  if (v === 'PROFILE' || v === 'CROSS') { const G = (VIEW_GROUPS[v] || []).filter(i => { const w = v91WOfEg(i); return !w || v91WOn(w); }); if (G.length) earthShowGroup(G[0]); return; }
  const t = v91FirstTab(); if (t) switchSideTab(t, document.querySelector(`.panel-tab[data-tab="${t}"]`));
}
function v91RailApply() {
  V91W.forEach(w => { const on = v91WOn(w); v91RailBtns(w).forEach(b => b.classList.toggle('v91-hid', !on)); });
  v91AddBtn();
  // 目前分頁被藏起來時，改到第一個可見的分頁
  const cur = typeof uimCurTab === 'function' ? uimCurTab() : null;
  let hid = false;
  if (cur === 'tab-earth') { const w = v91WOfEg(earthGrp); hid = !!w && !v91WOn(w); }
  else { const w = v91WOfTab(cur); hid = !!w && !v91WOn(w); }
  if (hid) { v91Fallback(); V91W.forEach(w => { const on = v91WOn(w); v91RailBtns(w).forEach(b => b.classList.toggle('v91-hid', !on)); }); }
  V91.sig = v91Sig();
}
function v91Sig() { return V91W.map(w => v91WOn(w) ? 1 : 0).join(''); }
if (typeof uimRail === 'function') { const _r = uimRail; uimRail = function () { const r = _r.apply(this, arguments); if (!V91.busy) { V91.busy = true; try { v91RailApply(); } catch (e) { console.error('v91Rail', e); } finally { V91.busy = false; } } return r; }; }
if (typeof applyViewLayout === 'function') { const _a = applyViewLayout; applyViewLayout = function () { V91.inLayout = true; try { return _a.apply(this, arguments); } finally { V91.inLayout = false; if (typeof uimRail === 'function') uimRail(); } }; }
// 程式或使用者切到隱藏的工項（檢核「前往」、名冊加入、點樁號…）：自動叫出來；切視圖時的自動選頁則跳過隱藏的
function v91FirstTab() { const v = state.viewMode || '2D'; return (VIEW_TABS[v] || []).find(t => t !== 'tab-earth' && (!v91WOfTab(t) || v91WOn(v91WOfTab(t)))) || null; }
{ const _s = switchSideTab; switchSideTab = function (id) { const w = v91WOfTab(id); if (w && !v91WOn(w)) { if (V91.inLayout || V91.busy) { const t = v91FirstTab(); if (t) return _s.call(this, t, document.querySelector(`.panel-tab[data-tab="${t}"]`)); } else v91Reveal(w); } return _s.apply(this, arguments); }; }
if (typeof earthShowGroup === 'function') { const _e = earthShowGroup; earthShowGroup = function (i) { const w = v91WOfEg(i); if (w && !v91WOn(w)) { if (V91.inLayout || V91.busy) { const v = state.viewMode, G = ((typeof VIEW_GROUPS !== 'undefined' && VIEW_GROUPS[v]) || []).filter(j => { const x = v91WOfEg(j); return !x || v91WOn(x); }); if (G.length && G[0] !== i) return _e.call(this, G[0]); } else v91Reveal(w); } return _e.apply(this, arguments); }; }
// 存檔：記住手動加入的工項
{ const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { o.data.ui = Object.assign({}, o.data.ui || {}, { work: [...V91.work] }); } catch (e) { } return o; }; }
{ const _ap = applyProject; applyProject = function (obj) { const U = obj && obj.data && obj.data.ui; V91.work = new Set(U && Array.isArray(U.work) ? U.work.filter(k => V91W.some(w => w.k === k)) : []); const r = _ap.apply(this, arguments); try { uimRail(); } catch (e) { } return r; }; }
function v91AddBtn() {
  const tabs = document.querySelector('.side-panel > .panel-tabs'); if (!tabs) return;
  let b = document.getElementById('v91Add');
  if (!b) {
    b = document.createElement('div'); b.id = 'v91Add'; b.className = 'v91-add'; b.title = '加入或移除工項分頁（有資料的工項一律顯示）';
    b.innerHTML = '<b>＋</b><span>工項</span>';
    b.addEventListener('click', e => { e.stopPropagation(); v91Menu(); });
  }
  if (b.parentNode !== tabs || tabs.lastElementChild !== b) tabs.appendChild(b);
  const n = V91W.filter(w => !v91WOn(w)).length; b.classList.toggle('v91-none', n === 0);
}
function v91WGo(w) {   // 切到該工項（必要時切視圖）
  if (w.tab) { if (!(VIEW_TABS[state.viewMode] || []).includes(w.tab)) setViewMode('2D'); switchSideTab(w.tab, document.querySelector(`.panel-tab[data-tab="${w.tab}"]`)); return; }
  const i = v91EgIdx(w.eg); if (i < 0) return;
  if (!((VIEW_GROUPS[state.viewMode] || []).includes(i))) setViewMode('2D');
  switchSideTab('tab-earth', document.querySelector('.panel-tab[data-tab="tab-earth"]')); earthShowGroup(i);
}
function v91WSet(k, on) {
  const w = V91W.find(x => x.k === k); if (!w) return;
  if (on) { V91.work.add(k); uimRail(); v91WGo(w); v91MenuClose(); }
  else { V91.work.delete(k); uimRail(); v91Menu(true); }
}
function v91MenuClose() { const m = document.getElementById('v91Menu'); if (m) m.remove(); }
function v91Menu(keep) {
  let m = document.getElementById('v91Menu'); if (m && !keep) { m.remove(); return; }
  if (!m) { m = document.createElement('div'); m.id = 'v91Menu'; document.body.appendChild(m); }
  const b = document.getElementById('v91Add'), r = b ? b.getBoundingClientRect() : { right: 60, top: 200, bottom: 240 };
  m.innerHTML = `<div class="v91-mh">工項分頁</div>` + V91W.map(w => {
    const has = w.has(), on = has || V91.work.has(w.k);
    return `<label class="v91-mi${has ? ' dis' : ''}" title="${has ? '專案已有資料，一律顯示' : on ? '取消勾選＝收回選單（沒有資料才可收）' : '勾選＝顯示這個分頁'}"><input type="checkbox"${on ? ' checked' : ''}${has ? ' disabled' : ''} onchange="v91WSet('${w.k}',this.checked)"> ${w.name}${has ? '<span>有資料</span>' : ''}</label>`;
  }).join('') + `<div class="v91-mf">沒有資料的工項不佔分頁；檢核「前往」或從名冊加入時會自動出現。</div>`;
  const top = Math.min(window.innerHeight - 280, Math.max(8, r.top - 40));
  m.style.left = (r.right + 6) + 'px'; m.style.top = top + 'px';
}
document.addEventListener('mousedown', e => { const m = document.getElementById('v91Menu'); if (m && !m.contains(e.target) && !e.target.closest('#v91Add')) m.remove(); }, true);
setInterval(() => { try { if (V91.ready && v91Sig() !== V91.sig) uimRail(); } catch (e) { } }, 1000);

/* ---------------- 3. 搜尋框 ---------------- */
function v91Norm(t) { return String(t || '').toLowerCase().replace(/[\s:：()（）・,，。、]/g, ''); }
function v91OwnText(el) { let t = ''; el.childNodes.forEach(n => { if (n.nodeType === 3) t += n.nodeValue; }); return t.replace(/\s+/g, ' ').trim(); }
function v91TabName(tab, g) {
  if (tab === 'tab-earth') return (typeof EARTH_GROUPS !== 'undefined' && EARTH_GROUPS[g]) ? EARTH_GROUPS[g].name : '縱橫斷面';
  if (typeof UIM_TABS !== 'undefined' && UIM_TABS[tab]) return UIM_TABS[tab][0];
  const b = document.querySelector(`.panel-tab[data-tab="${tab}"]`); return b ? b.textContent.trim() : tab;
}
function v91TopCard(el) { let c = el.closest('.sec-card'), p; while (c && (p = c.parentElement && c.parentElement.closest('.sec-card'))) c = p; return c; }
function v91Index() {
  const out = [], seen = new Set();
  document.querySelectorAll('.side-panel .panel-body').forEach(body => {
    body.querySelectorAll('label, button, summary, .sec-title > span, .form-label, span, b, div, th').forEach(el => {
      if (el.closest('#v91Find, #earthSubTabs, datalist, select, .pt-table tbody')) return;
      let t = el.matches('.sec-title > span, summary') ? el.textContent.replace(/\s+/g, ' ').trim() : v91OwnText(el);
      if (el.tagName === 'BUTTON' || el.tagName === 'LABEL') t = el.textContent.replace(/\s+/g, ' ').trim();
      if (!t || t.length < 2 || t.length > 60 || /^[\d\s.,:：%~～\-+=/()（）m²³]+$/.test(t)) return;
      const card = v91TopCard(el), ct = card ? v91Title(card).replace(/\s+/g, ' ').trim() : '';
      const g = card && card.dataset.grp != null ? +card.dataset.grp : null;
      const key = body.id + '|' + g + '|' + t; if (seen.has(key)) return; seen.add(key);
      out.push({ el, t, n: v91Norm(t), tab: body.id, g, card, ct, nc: v91Norm(ct), kind: el.tagName === 'BUTTON' ? '按鈕' : el.matches('.sec-title > span') ? '卡片' : '' });
    });
  });
  return out;
}
function v91Search(q) {
  const n = v91Norm(q); if (!n) return [];
  const I = v91Index(), R = [];
  I.forEach(x => { let s = -1; if (x.n === n) s = 0; else if (x.n.startsWith(n)) s = 1; else if (x.n.includes(n)) s = 2; else if (x.nc.includes(n) && x.kind === '卡片') s = 3; if (s >= 0) R.push(Object.assign({ s }, x)); });
  R.sort((a, b) => a.s - b.s || a.t.length - b.t.length);
  return R.slice(0, 14);
}
function v91ViewFor(x) {
  const ok = v => {
    if (x.tab === 'tab-earth') { if (!((VIEW_GROUPS[v] || []).includes(x.g))) return false; }
    else if (!((VIEW_TABS[v] || []).includes(x.tab))) return false;
    const dv = x.card && x.card.dataset.views; if (dv && !dv.split(',').includes(v)) return false;
    let e = x.el; while (e && e !== document.body) { if (e.dataset && e.dataset.views && !e.dataset.views.split(',').includes(v)) return false; e = e.parentElement; }
    return true;
  };
  return [state.viewMode, '2D', 'PROFILE', 'CROSS', '3D'].find(ok) || state.viewMode;
}
function v91Go(x) {
  if (!x || !x.el || !x.el.isConnected) return;
  const v = v91ViewFor(x); if (v !== state.viewMode) setViewMode(v);
  if (typeof UIM !== 'undefined' && UIM.col && typeof uimCollapse === 'function') uimCollapse(false);
  if (x.tab === 'tab-earth') { const w = v91WOfEg(x.g); v91Reveal(w); switchSideTab('tab-earth', document.querySelector('.panel-tab[data-tab="tab-earth"]')); if (x.g != null) earthShowGroup(x.g); }
  else { v91Reveal(v91WOfTab(x.tab)); switchSideTab(x.tab, document.querySelector(`.panel-tab[data-tab="${x.tab}"]`)); }
  uimRail();
  let e = x.el;
  while (e && !e.classList.contains('panel-body')) { if (e.classList && e.classList.contains('sec-card') && e.classList.contains('folded')) e.classList.remove('folded'); if (e.tagName === 'DETAILS' && !e.open) e.open = true; if (e.dataset && e.dataset.v91k) v91Record(e); e = e.parentElement; }
  setTimeout(() => { try { x.el.scrollIntoView({ block: 'center' }); x.el.classList.add('v91-flash'); setTimeout(() => x.el.classList.remove('v91-flash'), 1600); } catch (er) { } }, 80);
}
function v91FindRender() {
  const box = document.getElementById('v91FindRes'), inp = document.getElementById('v91FindIn'); if (!box || !inp) return;
  const q = inp.value.trim(); if (!q) { box.style.display = 'none'; box.innerHTML = ''; V91.hit = []; return; }
  V91.hit = v91Search(q); V91.hi = Math.min(V91.hi, Math.max(0, V91.hit.length - 1));
  box.style.display = 'block';
  box.innerHTML = V91.hit.length ? V91.hit.map((x, i) => `<div class="v91-r${i === V91.hi ? ' on' : ''}" data-i="${i}"><div class="v91-rt">${escAttr(x.t)}${x.kind ? `<span class="v91-rk">${x.kind}</span>` : ''}</div><div class="v91-rp">${escAttr(v91TabName(x.tab, x.g))}${x.ct && x.kind !== '卡片' ? ' › ' + escAttr(x.ct.slice(0, 28)) : ''}</div></div>`).join('')
    : '<div class="v91-r0">找不到「' + escAttr(q) + '」</div>';
}
function v91FindPick(i) { const x = V91.hit[i]; if (!x) return; v91Go(x); const box = document.getElementById('v91FindRes'); if (box) box.style.display = 'none'; }
function v91FindBuild() {
  const c = document.getElementById('uimContent'), h = document.getElementById('uimHead'); if (!c || !h || document.getElementById('v91Find')) return;
  const f = document.createElement('div'); f.id = 'v91Find';
  f.innerHTML = '<input id="v91FindIn" type="search" autocomplete="off" placeholder="🔍 搜尋設定、按鈕（Ctrl＋K）" title="打欄位或按鈕名稱，例如：排水管、封牆、比例、加樁；↑↓ 選擇、Enter 前往、Esc 清除"><div id="v91FindRes"></div>';
  h.after(f);
  const inp = f.querySelector('input'), box = f.querySelector('#v91FindRes');
  inp.addEventListener('input', () => { V91.hi = 0; v91FindRender(); });
  inp.addEventListener('focus', () => { if (inp.value.trim()) v91FindRender(); });
  inp.addEventListener('keydown', e => {
    e.stopPropagation();
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!V91.hit.length) return; V91.hi = (V91.hi + (e.key === 'ArrowDown' ? 1 : -1) + V91.hit.length) % V91.hit.length; v91FindRender(); }
    else if (e.key === 'Enter') { e.preventDefault(); v91FindPick(V91.hi); }
    else if (e.key === 'Escape') { inp.value = ''; v91FindRender(); inp.blur(); }
  });
  inp.addEventListener('keyup', e => e.stopPropagation());
  box.addEventListener('mousedown', e => { const r = e.target.closest('.v91-r'); if (!r) return; e.preventDefault(); v91FindPick(+r.dataset.i); });
  inp.addEventListener('blur', () => setTimeout(() => { box.style.display = 'none'; }, 150));
}
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.key === 'k' || e.key === 'K')) {
    const inp = document.getElementById('v91FindIn'); if (!inp) return;
    e.preventDefault(); e.stopPropagation();
    if (typeof UIM !== 'undefined' && UIM.col && typeof uimCollapse === 'function') uimCollapse(false);
    inp.focus(); inp.select();
  }
}, true);

/* ---------------- 樣式與啟動 ---------------- */
(function () {
  const st = document.createElement('style'); st.id = 'v91css';
  st.textContent = `
  .side-panel .sec-card.v91f > .sec-title { cursor:pointer; user-select:none; }
  .side-panel .sec-card.v91f > .sec-title > span:first-child::before { content:'▾ '; color:var(--text-muted); }
  .side-panel .sec-card.v91f.folded > .sec-title > span:first-child::before { content:'▸ '; }
  .side-panel .sec-card.v91f.folded > .sec-title { margin-bottom:0; }
  .side-panel .sec-card.v91f.folded > :not(.sec-title) { display:none !important; }
  .side-panel.uim > .panel-tabs > .panel-tab.v91-hid { display:none !important; }
  .v91-add { flex:0 0 auto; display:flex; flex-direction:column; align-items:center; justify-content:center; min-height:40px; margin-top:4px; border:1px dashed #94a3b8; border-radius:6px; color:#475569; cursor:pointer; font-size:9.5px; line-height:1.15; user-select:none; }
  .v91-add b { font-size:16px; line-height:1; }
  .v91-add:hover { border-color:#0e7490; color:#0e7490; background:#f1f5f9; }
  .v91-add.v91-none { opacity:.55; }
  #v91Menu { position:fixed; z-index:9999; background:#fff; color:#1e293b; border:1px solid #cbd5e1; border-radius:8px; box-shadow:0 8px 24px rgba(15,23,42,.18); padding:6px 8px; min-width:180px; font-size:12px; zoom:var(--ts); }
  #v91Menu .v91-mh { font-weight:700; color:#0e7490; margin-bottom:4px; }
  #v91Menu .v91-mi { display:flex; align-items:center; gap:6px; padding:3px 2px; cursor:pointer; }
  #v91Menu .v91-mi.dis { color:#64748b; cursor:default; }
  #v91Menu .v91-mi span { margin-left:auto; font-size:10px; color:#16a34a; }
  #v91Menu .v91-mf { font-size:10px; color:#64748b; margin-top:4px; max-width:200px; line-height:1.4; }
  #v91Find { position:relative; padding:4px 8px 6px; border-bottom:1px solid var(--border-dim, #e2e8f0); flex:0 0 auto; }
  #v91FindIn { width:100%; box-sizing:border-box; font-size:12px; padding:4px 8px; border:1px solid #cbd5e1; border-radius:6px; background:#fff; color:#0f172a; }
  #v91FindIn:focus { outline:none; border-color:#0e7490; box-shadow:0 0 0 2px rgba(14,116,144,.15); }
  #v91FindRes { display:none; position:absolute; left:8px; right:8px; top:100%; z-index:60; background:#fff; border:1px solid #cbd5e1; border-radius:6px; box-shadow:0 8px 24px rgba(15,23,42,.18); max-height:360px; overflow-y:auto; }
  #v91FindRes .v91-r { padding:4px 8px; cursor:pointer; border-bottom:1px solid #f1f5f9; }
  #v91FindRes .v91-r.on, #v91FindRes .v91-r:hover { background:#ecfeff; }
  #v91FindRes .v91-rt { font-size:12px; color:#0f172a; }
  #v91FindRes .v91-rk { font-size:10px; color:#0e7490; margin-left:6px; }
  #v91FindRes .v91-rp { font-size:10.5px; color:#64748b; }
  #v91FindRes .v91-r0 { padding:6px 8px; font-size:11px; color:#64748b; }
  .v91-flash { outline:2px solid #f59e0b !important; outline-offset:2px; transition:outline-color .3s; }
  .v91-sumrow:hover { background:rgba(14,116,144,.07); }
  `;
  document.head.appendChild(st);
})();
function v91Init() {
  if (V91.ready) return;
  try { v91FindBuild(); } catch (e) { console.error('v91Find', e); }
  v91ObsInit(); v91ApplyAll(); V91.ready = true;
  try { if (typeof renderSpecReport === 'function') renderSpecReport(); } catch (e) { }
  try { uimRail(); } catch (e) { }
}
window.addEventListener('load', () => setTimeout(v91Init, 250));
