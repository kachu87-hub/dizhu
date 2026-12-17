/* ============================================================================
   v12.7（2026-12-17）
   77 不合理等高線過濾（137 號）：隱藏線／圖框、高程超出測點範圍、軸向矩形框不當等高線；
      等高線範圍外改用三角網高程；檢核列出地面高異常的斷面
   74 新卡片預設摺疊（135 號 3.1）：坡度分析、特徵線、地形分析加入手風琴
   75 左側面板鑽入式（135 號 3.2 方案 A）：第 1 層＝卡片標題清單，點標題只剩該卡＋「← 回上層」
   76 縮放後彈出面板重新定位、視窗太窄自動暫縮介面、Ctrl+Alt+0 重設（136 號）
   ============================================================================ */
const V127 = { placed: new Set(), gmSkip: [], dd: true, last: {}, scroll: {}, multiT: 0, sync: 0, mo: null };

/* ---------------- 77 等高線過濾 ---------------- */
const V127_BADLY = /隱藏|圖框|圖廓|FRAME|BORDER|VPORT|VIEWPORT|DEFPOINTS|TITLE|標題欄/i;
function v127IsRect(p) {   // 軸向矩形封閉框（4 個不同頂點、邊平行座標軸）
  const q = []; p.forEach(a => { if (!q.some(b => Math.hypot(a.x - b.x, a.y - b.y) < 1e-3)) q.push(a); });
  if (q.length !== 4) return false;
  const xs = [...new Set(q.map(a => Math.round(a.x * 100)))], ys = [...new Set(q.map(a => Math.round(a.y * 100)))];
  return xs.length === 2 && ys.length === 2;
}
function v127ZRange(cand) {   // 合理高程範圍：有測點用測點範圍 ±50 m；沒有測點用候選等高線 P5～P95 再放寬
  const P = (state.points || []).map(p => p.z).filter(z => Number.isFinite(z) && Math.abs(z) >= 0.5);
  if (P.length >= 3) { let lo = Infinity, hi = -Infinity; P.forEach(z => { if (z < lo) lo = z; if (z > hi) hi = z; }); return [lo - 50, hi + 50]; }
  const Z = cand.slice().sort((a, b) => a - b); if (Z.length < 5) return [-Infinity, Infinity];
  const a = Z[Math.floor(Z.length * 0.05)], b = Z[Math.floor(Z.length * 0.95)], m = Math.max(50, b - a);
  return [a - m, b + m];
}
function v127GmFilter(polys) {
  const flat = polys.filter(pl => { const p = pl.pts; if (!p || p.length < 2) return false; const z0 = p[0].z; return isFinite(z0) && Math.abs(z0) >= 0.5 && !p.some(q => Math.abs((q.z ?? z0) - z0) > 0.01); });
  const [lo, hi] = v127ZRange(flat.map(pl => pl.pts[0].z)), skip = [];
  const keep = polys.filter(pl => {
    if (!flat.includes(pl)) return true;
    const z = pl.pts[0].z, why = V127_BADLY.test(pl.layer || '') ? '圖層' : (z < lo || z > hi) ? '高程超出測點範圍' : v127IsRect(pl.pts) ? '矩形框' : '';
    if (why) { skip.push({ layer: pl.layer || '0', z, why }); return false; }
    return true;
  });
  return { keep, skip };
}
if (typeof buildGroundContours === 'function') {
  const _bgc = buildGroundContours;
  buildGroundContours = function () {
    const raw = state.rawCadPolys || [];
    const F = v127GmFilter(raw); V127.gmSkip = F.skip;
    state.rawCadPolys = F.keep;
    try { return _bgc.apply(this, arguments); }
    finally {
      state.rawCadPolys = raw;
      const inf = document.getElementById('gmInfo');
      if (inf && F.skip.length) {
        const g = {}; F.skip.forEach(s => { const k = `${s.layer}（${s.why}${Number.isFinite(s.z) ? '，Z=' + (+s.z.toFixed(2)) : ''}）`; g[k] = (g[k] || 0) + 1; });
        inf.textContent += ` 已略過 ${F.skip.length} 條不合理的線：` + Object.entries(g).slice(0, 4).map(([k, n]) => `${k}${n > 1 ? '×' + n : ''}`).join('、') + (Object.keys(g).length > 4 ? '…' : '') + '。';
      }
    }
  };
}
/* 縱向地面線（沿中心線）在等高線範圍外：端點交點 ±1 等高距夾三角網值只用在端點附近 5 m 內；再往外 15 m 內漸變成三角網值。
   橫斷方向不改（維持 v12.6 數量） */
if (typeof gmEval === 'function') {
  const _ge = gmEval;
  gmEval = function (list, q, interval, tinAt) {
    const z = _ge.apply(this, arguments), n = list.length;
    if (!V127.inSta || !n || (q > list[0].p && q < list[n - 1].p)) return z;
    const z0 = q <= list[0].p ? list[0].z : list[n - 1].z, d = q <= list[0].p ? list[0].p - q : q - list[n - 1].p;
    const zt = tinAt(q); if (zt === null || !Number.isFinite(zt) || Math.abs(zt - z0) <= interval + 1e-9) return z;
    const w = Math.max(0, Math.min(1, (d - 5) / 15)); return z === null ? zt : z * (1 - w) + zt * w;
  };
}
if (typeof gmGroundAtSta === 'function') { const _gs = gmGroundAtSta; gmGroundAtSta = function () { V127.inSta = true; try { return _gs.apply(this, arguments); } finally { V127.inSta = false; } }; }
if (typeof chkCollect === 'function') {
  const _ck = chkCollect;
  chkCollect = function () {
    const out = _ck.apply(this, arguments);
    try {
      const P = (state.points || []).map(p => p.z).filter(z => Number.isFinite(z) && Math.abs(z) >= 0.5);
      if (P.length >= 3) {
        let lo = Infinity, hi = -Infinity; P.forEach(z => { if (z < lo) lo = z; if (z > hi) hi = z; });
        const bad = (state.sections || []).filter(s => Number.isFinite(s.groundCenter) && (s.groundCenter < lo - 100 || s.groundCenter > hi + 100));
        bad.slice(0, 30).forEach(s => out.push({ sev: 'err', cat: '橫斷面', obj: s.staLabel, msg: `地面高程 ${s.groundCenter.toFixed(2)} m 超出測點範圍（${lo.toFixed(1)}～${hi.toFixed(1)} m）100 m 以上，請檢查 DXF 等高線或地面高程模型`, go: { view: 'CROSS', sta: s.sta } }));
        if (bad.length > 30) out.push({ sev: 'err', cat: '橫斷面', obj: '其他', msg: `另有 ${bad.length - 30} 個斷面地面高程異常`, go: { view: 'CROSS' } });
      }
      if (V127.gmSkip.length) out.push({ sev: 'info', cat: '橫斷面', obj: '地面高程模型', msg: `等高線已略過 ${V127.gmSkip.length} 條不合理的線（圖框／隱藏線／高程超出測點範圍）`, go: { tab: 'tab-tin', view: '2D' } });
    } catch (e) { }
    return out;
  };
}

/* ---------------- 74 新卡片加入手風琴 ---------------- */
function v127TT(e, t) {   // 坡度分析、特徵線、地形分析卡標題
  if (e && e.target && e.target.closest('button, input, select, a, textarea')) return;
  const c = t.parentNode; if (typeof clAccToggle === 'function') clAccToggle(c.parentNode, c, !!(e && (e.ctrlKey || e.shiftKey || e.metaKey)));
  else c.classList.toggle('folded');
  if (e && (e.ctrlKey || e.shiftKey || e.metaKey)) V127.multiT = Date.now();
  v127SyncOpen();
}
function v127SyncOpen() {
  const o = id => { const c = document.getElementById(id); return !!(c && !c.classList.contains('folded')); };
  if (typeof V123 !== 'undefined') V123.open = o('v123card');
  if (typeof V126 !== 'undefined') V126.open = o('v126card');
}

/* ---------------- 75 左側面板鑽入式 ---------------- */
(function () { try { const s = localStorage.getItem('dizhu.v127dd'); if (s === '0') V127.dd = false; } catch (e) { } })();
const V127_TABS = ['tab-data', 'tab-align', 'tab-tin', 'tab-earth', 'tab-dz', 'tab-dn', 'tab-pv', 'tab-hy', 'tab-3dc', 'tab-3dv'];
function v127Tab() { return V127_TABS.map(id => document.getElementById(id)).find(e => e && e.style.display !== 'none' && getComputedStyle(e).display !== 'none') || null; }
function v127Cards(tab) {   // 第 1 層卡片：有標題、不在其他卡片裡
  if (!tab) return [];
  return [...tab.querySelectorAll('.sec-card')].filter(c => {
    if (!(c.querySelector(':scope > .sec-title') || c.querySelector(':scope > details > summary.sec-title'))) return false;
    const p = c.parentElement && c.parentElement.closest('.sec-card'); return !p || !tab.contains(p);
  });
}
function v127IsOpen(c) { const d = c.querySelector(':scope > details'); return d ? d.open : !c.classList.contains('folded'); }
function v127Fold(c) {
  const d = c.querySelector(':scope > details');
  if (d) d.open = false; else c.classList.add('folded');
}
function v127Title(c) {
  const t = c.querySelector(':scope > .sec-title > span, :scope > .sec-title, :scope > details > summary.sec-title > span');
  return t ? t.textContent.replace(/\s+/g, ' ').trim().slice(0, 30) : '';
}
function v127TabName() { const h = document.getElementById('uimHeadT'); if (!h) return ''; const c = h.cloneNode(true); c.querySelectorAll('.uim-hv').forEach(x => x.remove()); return c.textContent.trim(); }
function v127Back(tab) {
  tab = tab || v127Tab(); if (!tab) return;
  v127Cards(tab).forEach(c => { if (v127IsOpen(c)) v127Fold(c); });
  v127SyncOpen(); v127Apply();
  const k = tab.id + '|' + (tab.id === 'tab-earth' && typeof earthGrp !== 'undefined' ? earthGrp : '');
  const y = V127.scroll[k]; requestAnimationFrame(() => { tab.scrollTop = y || 0; });
}
function v127FoldAll() { V127_TABS.forEach(id => { const t = document.getElementById(id); v127Cards(t).forEach(c => { if (v127IsOpen(c)) v127Fold(c); }); }); v127SyncOpen(); v127Apply(); }
function v127Nav(tab) {
  let n = document.getElementById('v127Nav');
  if (!n) {
    n = document.createElement('div'); n.id = 'v127Nav';
    n.innerHTML = '<button class="btn" id="v127Back" title="回到卡片清單（Esc 或再點左側目前的圖示也可以）">← 回上層</button><span id="v127Crumb"></span>';
    n.querySelector('#v127Back').addEventListener('click', e => { e.stopPropagation(); v127Back(); });
  }
  if (tab && n.parentNode !== tab) tab.insertBefore(n, tab.firstChild);
  return n;
}
function v127Apply() {
  if (V127.mo) V127.mo.disconnect();
  try {
    document.querySelectorAll('.v127x').forEach(e => e.classList.remove('v127x'));
    const tab = v127Tab(), nav = document.getElementById('v127Nav');
    document.body.classList.toggle('v127dd', V127.dd);
    if (!V127.dd || !tab) { if (nav) nav.style.display = 'none'; return; }
    const C = v127Cards(tab).filter(c => c.getClientRects().length > 0);
    let open = C.filter(v127IsOpen);
    // 程式打開了一張新卡（不是 Ctrl／Shift 多開、不是全部展開）→ 只留新的那張
    const prev = V127.last[tab.id] || [];
    if (open.length > 1 && Date.now() - V127.multiT > 600) {
      const fresh = open.filter(c => !prev.includes(c));
      if (fresh.length) { open.filter(c => !fresh.includes(c)).forEach(v127Fold); fresh.slice(1).forEach(v127Fold); open = [fresh[0]]; v127SyncOpen(); }
    }
    V127.last[tab.id] = open;
    if (!open.length) { if (nav) nav.style.display = 'none'; return; }
    C.forEach(c => { if (!open.includes(c)) c.classList.add('v127x'); });
    const n = v127Nav(tab); n.style.display = '';
    const cr = n.querySelector('#v127Crumb'), tn = v127TabName();
    cr.textContent = (tn ? tn + ' › ' : '') + open.map(v127Title).join('、');
    cr.title = cr.textContent;
  } finally {
    if (V127.mo) { V127.mo.takeRecords(); v127Observe(); }
  }
}
function v127Kick() { if (V127.sync) return; V127.sync = requestAnimationFrame(() => { V127.sync = 0; v127Apply(); }); }
function v127Observe() {
  const sp = document.getElementById('uimContent') || document.querySelector('.side-panel'); if (!sp || !V127.mo) return;
  V127.mo.observe(sp, { attributes: true, attributeFilter: ['class', 'style', 'open'], subtree: true, childList: true });
}
/* 第 1 層→第 2 層時記下清單捲動位置，進去後捲到頂 */
document.addEventListener('click', e => {
  if (!V127.dd) return;
  const t = e.target.closest && e.target.closest('.sec-title'); if (!t) return;
  const tab = v127Tab(); if (!tab || !tab.contains(t)) return;
  const c = t.closest('.sec-card'); if (!c || !v127Cards(tab).includes(c)) return;
  if (e.ctrlKey || e.shiftKey || e.metaKey) { V127.multiT = Date.now(); return; }
  const wasOpen = (V127.last[tab.id] || []).length > 0;
  if (!wasOpen) { const k = tab.id + '|' + (tab.id === 'tab-earth' && typeof earthGrp !== 'undefined' ? earthGrp : ''); V127.scroll[k] = tab.scrollTop; }
  setTimeout(() => { if (v127IsOpen(c) && !wasOpen) tab.scrollTop = 0; }, 0);
}, true);
/* 再點左側目前的圖示＝回上層（已在第 1 層才照舊收合面板） */
window.addEventListener('click', e => {
  if (!V127.dd) return;
  const b = e.target.closest && e.target.closest('.panel-tab'); if (!b || !b.classList.contains('active')) return;
  if (typeof UIM !== 'undefined' && UIM.col) return;
  const tab = v127Tab(); if (!tab || !(V127.last[tab.id] || []).length) return;
  e.stopImmediatePropagation(); e.preventDefault(); v127Back(tab);
}, true);
/* Esc＝回上層（滑鼠在左側面板上或焦點在面板內，且不在輸入框） */
window.addEventListener('keydown', e => {
  if (!V127.dd || e.key !== 'Escape' || e.ctrlKey || e.altKey || e.metaKey) return;
  const a = document.activeElement; if (a && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return;
  const sp = document.querySelector('.side-panel'); if (!sp) return;
  if (!(sp.matches(':hover') || (a && sp.contains(a) && a !== document.body))) return;
  const tab = v127Tab(); if (!tab || !(V127.last[tab.id] || []).length) return;
  e.preventDefault(); e.stopImmediatePropagation(); v127Back(tab);
}, true);
function v127SetDD(on) {
  V127.dd = !!on; try { localStorage.setItem('dizhu.v127dd', on ? '1' : '0'); } catch (e) { }
  const cb = document.getElementById('v127DDcb'); if (cb) cb.checked = V127.dd;
  v127Apply(); updateStatus(on ? '左側面板：鑽入式（點卡片標題進入，← 回上層返回）' : '左側面板：傳統手風琴');
}
/* 全部展開（多卡同時顯示） */
if (typeof uimFoldAll === 'function') { const _fa = uimFoldAll; uimFoldAll = function (fold) { if (!fold) V127.multiT = Date.now() + 400; const r = _fa.apply(this, arguments); v127SyncOpen(); v127Kick(); return r; }; }
/* Ctrl＋K 搜尋前往：先回該分頁清單，再打開目標卡（避免兩張卡同時開） */
if (typeof v91Go === 'function') {
  const _go = v91Go;
  v91Go = function (x) {
    if (x && x.fn) { x.fn(); return; }
    try { if (V127.dd && x && x.tab) { const t = document.getElementById(x.tab); const c = x.card; v127Cards(t).forEach(k => { if (k !== c && v127IsOpen(k) && !(c && k.contains(c))) v127Fold(k); }); } } catch (e) { }
    return _go.apply(this, arguments);
  };
}
if (typeof v91Search === 'function') {
  const _vs = v91Search;
  v91Search = function (q) {
    const R = _vs.apply(this, arguments), n = String(q || '').replace(/\s+/g, '');
    if (n && /重設|重置|介面大小|介面倍率|縮放|reset/i.test(n)) R.unshift({ s: -1, t: '重設介面大小（Ctrl+Alt+0）', kind: '按鈕', tab: '__set', g: null, card: null, ct: '', el: document.body, fn: () => v127ResetScale() });
    return R.slice(0, 14);
  };
}
if (typeof v91TabName === 'function') { const _tn = v91TabName; v91TabName = function (tab) { return tab === '__set' ? '設定' : _tn.apply(this, arguments); }; }
/* 開專案後一律回第 1 層（全部先收） */
if (typeof applyProject === 'function') { const _ap = applyProject; applyProject = function () { const r = _ap.apply(this, arguments); setTimeout(() => { try { v127FoldAll(); } catch (e) { } }, 600); return r; }; }

/* ---------------- 76 縮放後彈出面板 ---------------- */
if (typeof v101Place === 'function') {
  const _vp = v101Place;
  v101Place = function (el, r, mode) {
    try {
      if (el && r && !el._v127re) {
        const x = (r.left + r.right) / 2, y = (r.top + r.bottom) / 2, h = Number.isFinite(x) && Number.isFinite(y) ? document.elementFromPoint(x, y) : null;
        const b = h && !el.contains(h) ? (h.closest('button, .btn, .panel-tab, [onclick]') || h) : null;
        el._v127btn = b; el._v127mode = mode; if (b) V127.placed.add(el);
      }
    } catch (e) { }
    return _vp.apply(this, arguments);
  };
}
function v127Replace() {
  [...V127.placed].forEach(el => {
    if (!el.isConnected) { V127.placed.delete(el); return; }
    if (!el._v127btn || !el._v127btn.isConnected) return;
    const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return;
    el._v127re = true; try { v101Place(el, el._v127btn.getBoundingClientRect(), el._v127mode); } finally { el._v127re = false; }
  });
}
if (typeof applyUIScale === 'function') {
  const _as = applyUIScale;
  applyUIScale = function (v, save) { const r = _as.apply(this, arguments); if (save) V127.tmpTs = 0; requestAnimationFrame(() => requestAnimationFrame(() => { v127FitTop(); v127Replace(); })); return r; };
}
function v127FitTop() {   // 「設定」鈕超出視窗 → 本次自動降低介面倍率（不存檔）
  const b = document.getElementById('uimSetBtn'); if (!b || typeof applyUIScale !== 'function') return;
  const over = () => { const r = b.getBoundingClientRect(); return r.width > 0 && r.right > window.innerWidth - 2; };
  if (!over()) return;
  const v0 = state.uiScale; let v = v0;
  while (over() && v > 1.001) { v = Math.max(1, Math.round((v - 0.05) * 100) / 100); applyUIScale(v, false); b.getBoundingClientRect(); }
  if (v < v0 - 1e-6) { V127.tmpTs = v; updateStatus(`視窗太窄，介面暫縮為 ${v.toFixed(2).replace(/0$/, '')}×（不存檔；Ctrl+Alt+0 重設）`); }
}
function v127ResetScale() {
  try { localStorage.removeItem('tc_ui2'); localStorage.removeItem('tc_cv2'); } catch (e) { }
  applyUIScale(1.4, true); applyCanvasScale(1.3, true);
  setTimeout(v127FitTop, 60);
  updateStatus('介面大小已重設（介面 1.4×、圖面 1.3×）');
}
window.addEventListener('keydown', e => {
  if (e.ctrlKey && e.altKey && !e.metaKey && (e.code === 'Digit0' || e.code === 'Numpad0' || e.key === '0')) { e.preventDefault(); e.stopPropagation(); v127ResetScale(); }
}, true);
{ let tm = 0; window.addEventListener('resize', () => { clearTimeout(tm); tm = setTimeout(v127FitTop, 200); }); }

/* ---------------- 設定面板：重設鈕＋左側面板模式 ---------------- */
function v127SetUI() {
  const p = document.getElementById('uimSetPop'); if (!p || document.getElementById('v127SetRow')) return;
  const d = document.createElement('div'); d.id = 'v127SetRow'; d.style.cssText = 'display:flex;flex-direction:column;gap:4px;border-top:1px solid #d7dde6;padding-top:4px;margin-top:2px;';
  d.innerHTML = '<button class="btn" id="v127Reset" onclick="v127ResetScale()" title="介面 1.4×、圖面 1.3×（Ctrl+Alt+0）">↺ 重設介面大小</button>'
    + `<label style="display:flex;align-items:center;gap:5px;font-size:12px;color:#1e293b;cursor:pointer;white-space:nowrap;"><input type="checkbox" id="v127DDcb"${V127.dd ? ' checked' : ''} onchange="v127SetDD(this.checked)"> 左側面板鑽入式（取消＝傳統手風琴）</label>`;
  p.appendChild(d);
}

if (typeof uimPop === 'function') { const _up = uimPop; uimPop = function (id) { if (id === 'uimSetPop') { try { v127SetUI(); } catch (e) { } } return _up.apply(this, arguments); }; }
(function () {
  const s = document.createElement('style');
  s.textContent = `
  body.v127dd .v127x { display:none !important; }
  #v127Nav { position:sticky; top:0; z-index:5; display:flex; align-items:center; gap:6px; margin:-2px 0 6px; padding:5px 4px; background:#ffffff; border-bottom:1px solid #d7dde6; }
  #v127Nav #v127Back { flex:0 0 auto; padding:2px 8px; font-weight:700; color:#0e7490; background:#ffffff; border:1px solid #0e7490; border-radius:5px; }
  #v127Nav #v127Back:hover { background:#ecfeff; }
  #v127Crumb { flex:1 1 auto; min-width:0; font-size:12px; color:#475569; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  body:not(.v127dd) #v127Nav { display:none !important; }
  `;
  document.head.appendChild(s);
})();
window.addEventListener('load', () => setTimeout(() => {
  try { v127SetUI(); } catch (e) { }
  try { V127.mo = new MutationObserver(muts => { if (muts.some(m => !(m.type === 'attributes' && m.target.id === 'v127Nav'))) v127Kick(); }); v127Observe(); } catch (e) { }
  try { v127FoldAll(); } catch (e) { }
  try { v127FitTop(); } catch (e) { }
  [1100, 2500].forEach(t => setTimeout(() => { try { v127SetUI(); v127FitTop(); } catch (e) { } }, t));
}, 400));
