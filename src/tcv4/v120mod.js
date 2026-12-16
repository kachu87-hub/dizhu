/* ============ v12.0：59 平面控制點不標文字／60 控制點表緊湊多欄 ============ */
const V120 = { hov: -1, foc: -1, cols: 0, lastRv: null, lastOpen: false };

/* ---------- 59 平面：選取的護岸才畫小空心點；太密只畫線；懸停／拖曳／表格選取那一點才顯示標籤 ---------- */
function v120CpDraw(ctx, rv) {
  const cps = rv.cps || []; if (!cps.length) return;
  const D = state.rvDrag, drag = D && state.revs[D.i] === rv && Number.isInteger(D.cp) ? D.cp : -1;
  const hot = k => k === V120.hov || k === V120.foc || k === drag;
  const Q = cps.map(c => { const hp = rvCpPt(rv, c); return hp ? worldToScreen2D(hp.x, hp.y) : null; });
  ctx.save(); let last = null;
  Q.forEach((q, k) => {
    if (!q) return; const h = hot(k);
    if (!h && last && Math.hypot(q.x - last.x, q.y - last.y) < 10) return;   // 太密：只畫線不畫點
    last = q; ctx.beginPath(); ctx.arc(q.x, q.y, h ? 5.5 : 3.5, 0, Math.PI * 2);
    ctx.fillStyle = h ? '#22d3ee' : 'rgba(11,16,24,.85)'; ctx.fill(); ctx.lineWidth = h ? 2 : 1.4; ctx.strokeStyle = h ? '#0b1018' : '#22d3ee'; ctx.stroke();
    if (h) { ctx.beginPath(); ctx.arc(q.x, q.y, 7.5, 0, Math.PI * 2); ctx.lineWidth = 1.2; ctx.strokeStyle = '#22d3ee'; ctx.stroke(); }
  });
  [V120.hov, V120.foc, drag].filter((k, i, a) => k >= 0 && k < cps.length && a.indexOf(k) === i).forEach(k => {
    const q = Q[k]; if (!q) return; const c = cps[k];
    ctx.font = 'bold 10.5px "Noto Sans TC"'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    const t = `控${k + 1} ${formatStation(c.s)} e=${rvF(c.e)}`, w = ctx.measureText(t).width + 8;
    ctx.fillStyle = 'rgba(11,16,24,.92)'; ctx.fillRect(q.x + 9, q.y + 4, w, 15); ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1; ctx.strokeRect(q.x + 9, q.y + 4, w, 15);
    ctx.fillStyle = '#22d3ee'; ctx.fillText(t, q.x + 13, q.y + 15);
  });
  ctx.restore();
}
/* 懸停：滑鼠移到控制點上才亮＋標籤 */
window.addEventListener('mousemove', e => {
  try {
    let k = -1;
    if (e.target && (e.target.id === 'cadCanvas' || e.target.id === 'axisOverlay') && state.viewMode === '2D' && typeof v109RvHandleHit === 'function') {
      const { mx, my } = v109CvXY(e), h = v109RvHandleHit(mx, my); if (h && h.t === 'cp') k = h.k;
    }
    if (k !== V120.hov) { V120.hov = k; requestRedraw(); }
  } catch (er) { }
}, true);
/* 表格：焦點在某點的欄位時，圖上只亮那一點 */
document.addEventListener('focusin', e => { const t = e.target; const m = t && t.dataset && /^(\d+)\|/.exec(t.dataset.v119cp || ''); const k = m ? +m[1] : -1; if (k !== V120.foc) { V120.foc = k; v120RowHi(); requestRedraw(); } });
document.addEventListener('focusout', e => { const t = e.target; if (t && t.dataset && t.dataset.v119cp !== undefined) setTimeout(() => { const a = document.activeElement; if (!(a && a.dataset && a.dataset.v119cp !== undefined) && V120.foc !== -1) { V120.foc = -1; v120RowHi(); requestRedraw(); } }, 0); });
function v120RowHi() { document.querySelectorAll('#v83Drawer .v120-cp tr[data-k]').forEach(r => r.classList.toggle('v120-on', +r.dataset.k === V120.foc)); }
/* 換護岸／刪點後索引失效 */
{ const _s = rvSel; rvSel = function () { V120.foc = -1; V120.hov = -1; return _s.apply(this, arguments); }; }

/* ---------- 60 控制點表：緊湊列、依抽屜寬自動分多欄（先上下再左右）、開啟時捲到目前樁號附近 ---------- */
(function () {
  const st = document.createElement('style');
  st.textContent = `
  #v83Drawer .v120-cols { display:flex; gap:10px; align-items:flex-start; }
  #v83Drawer .v120-cp table.pt-table { font-size:11px; width:100%; border-collapse:collapse; table-layout:fixed; }
  #v83Drawer .v120-cp .v120-bar { position:sticky; top:0; z-index:2; padding:3px 0; }
  #v83Drawer .v120-cp table.pt-table th { position:sticky; top:var(--v120-bh, 26px); z-index:1; padding:2px 4px; height:20px; }
  #v83Drawer .v120-cp table.pt-table td { padding:1px 4px; height:24px; }
  #v83Drawer .v120-cp table.pt-table input.input-num { height:20px; min-height:0; padding:0 4px; width:100%; box-sizing:border-box; font-size:11px; }
  #v83Drawer .v120-cp table.pt-table button.btn { padding:0 5px; height:20px; min-height:0; line-height:18px; }
  #v83Drawer .v120-cp tr.v120-on td { background:rgba(34,211,238,.16); }
  #v83Drawer .v120-cp tr.v120-near td:first-child { color:#22d3ee; font-weight:700; }
  `;
  document.head.appendChild(st);
})();
const V120_COLW = 300;
function v120Bg() { let el = document.getElementById('v83Drawer'); while (el) { const c = getComputedStyle(el).backgroundColor; if (c && !/rgba\(0, 0, 0, 0\)|transparent/.test(c)) return c; el = el.parentElement; } return '#0b1018'; }
function v120Cols(pg) { const w = (pg && pg.clientWidth) || 600; return Math.max(1, Math.floor((w - 16 + 10) / (V120_COLW + 10))); }
v119CpRender = function () {
  const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'); if (!pg) return;
  try { const n = document.getElementById('v83N_rvcp'), rv0 = v119CpRv(); if (n) n.textContent = rv0 ? ((rv0.cps || []).length + ' 點') : ''; } catch (e) { }
  const open = typeof V83D !== 'undefined' && V83D.open && V83D.pg === 'rvcp';
  if (!open) { V120.lastOpen = false; return; }
  const rv = v119CpRv();
  if (!rv) { pg.innerHTML = '<div class="v83-ph" style="padding:8px;">請先在平面圖或左側清單選取一段護岸。</div>'; V120.lastRv = null; return; }
  const i = state.revs.indexOf(rv), L = rvLim(rv), cps = rv.cps || [];
  if (state.rvSel !== i) { state.rvSel = i; }
  const B = (oc, t, tip) => `<button class="btn" style="padding:1px 7px;font-size:11px;" onclick="${oc}" title="${tip}">${t}</button>`;
  const nc = Math.min(v120Cols(pg), Math.max(1, cps.length)); V120.cols = v120Cols(pg);
  const per = Math.ceil(cps.length / nc) || 1;
  const sec = state.sections && state.sections[state.selectedStaIdx], s0 = sec ? sec.sta : null;
  let near = -1; if (s0 !== null && cps.length) { let bd = 1e9; cps.forEach((c, k) => { const d = Math.abs(c.s - s0); if (d < bd) { bd = d; near = k; } }); }
  const row = (c, k) => `<tr data-k="${k}" class="${k === V120.foc ? 'v120-on' : ''}${k === near ? ' v120-near' : ''}"><td>${k + 1}</td><td style="color:#94a3b8;">${formatStation(c.s)}</td><td><input class="input-num" type="number" step="0.5" data-v119cp="${k}|s" value="${c.s}" onchange="rvCpSet(${k},'s',this.value)"></td><td><input class="input-num" type="number" step="0.1" data-v119cp="${k}|e" value="${c.e}" onchange="rvCpSet(${k},'e',this.value)"></td><td><button class="btn" style="color:#f87171;" onclick="rvCpDel(${k})" title="刪除這個控制點">✕</button></td></tr>`;
  const tbl = (a, b) => `<div style="flex:1 1 0;min-width:0;max-width:${V120_COLW + 60}px;"><table class="pt-table"><colgroup><col style="width:26px"><col style="width:72px"><col><col style="width:66px"><col style="width:30px"></colgroup><thead><tr><th>#</th><th>樁號</th><th>樁號 (m)</th><th>e (m)</th><th></th></tr></thead><tbody>${cps.slice(a, b).map((c, j) => row(c, a + j)).join('')}</tbody></table></div>`;
  let cols = ''; for (let j = 0; j < nc; j++) { const a = j * per, b = Math.min(cps.length, a + per); if (a < b) cols += tbl(a, b); }
  pg.innerHTML = `<div class="v119-cp v120-cp" style="padding:0 8px 4px;">
    <div class="v120-bar" style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:11.5px;margin-bottom:2px;background:${v120Bg()};"><b style="color:${rv.side === 'L' ? '#22d3ee' : '#f472b6'};">${rvName(rv)}</b><span style="color:#94a3b8;">${formatStation(L.a)}～${formatStation(L.b)}　e 起 ${rv.e0 === null ? 'W/2' : rvF(rv.e0)}／迄 ${rv.e1 === null ? 'W/2' : rvF(rv.e1)}　控制點 ${cps.length} 點</span><span title="點與點之間自然曲線連接，e 不受河寬限制；滑鼠移到平面圖的點上才顯示樁號與 e" style="color:#64748b;cursor:help;">ⓘ</span><span style="flex:1"></span>
      ${B('rvCpAdd()', '＋ 於目前樁號加點', '在目前橫斷面樁號加控制點，之後可在平面圖拖曳')}${B('v109CpPickPg()', '＋ 圖上加點', '在平面圖點位置加控制點（點的位置＝新的牆線）')}${cps.length ? B(`v105Smooth(${i})`, '〰 平滑化', '控制點多、牆線折來折去時，重新取點讓牆線順') : ''}</div>
    ${cps.length ? `<div class="v120-cols">${cols}</div>`
      : '<div style="font-size:11px;color:#94a3b8;">無控制點：起迄之間直線漸變。加點後在平面圖拖曳青色圓點即可移動（滑鼠移到點上才顯示樁號與 e）。</div>'}</div>`;
  try { const bar = pg.querySelector('.v120-bar'); if (bar) pg.querySelector('.v120-cp').style.setProperty('--v120-bh', bar.offsetHeight + 'px'); } catch (e) { }
  /* 剛打開或換護岸：捲到目前樁號附近的點 */
  if ((!V120.lastOpen || V120.lastRv !== rv) && near >= 0) {
    const tr = pg.querySelector(`tr[data-k="${near}"]`);
    if (tr) { const pr = pg.getBoundingClientRect(), r = tr.getBoundingClientRect(); pg.scrollTop += (r.top - pr.top) - pg.clientHeight / 2 + r.height / 2; }
  }
  V120.lastOpen = true; V120.lastRv = rv;
};
/* 抽屜寬度變了（拖拉、視窗縮放）→ 欄數不同才重排（不在輸入中時） */
(function () {
  let t = null;
  const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => { try {
    const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'); if (!pg || !pg.classList.contains('on')) return;
    const a = document.activeElement; if (a && pg.contains(a)) return;
    if (v120Cols(pg) !== V120.cols) { const sc = pg.scrollTop; v119CpRender(); pg.scrollTop = sc; }
  } catch (e) { } }, 120); });
  const hook = () => { const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'); if (pg) ro.observe(pg); else setTimeout(hook, 500); };
  window.addEventListener('load', () => setTimeout(hook, 800));
})();
