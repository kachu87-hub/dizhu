/* ===================== v11.3 =====================
   41 依地面產生設計線：扣除結構物落差，全線貼地（既有物不加 h2）
   42 所有壩型／固床工壩翼參數比照防砂壩（統一左右壩翼卡、拆左右、依地面自動、翼頂把手、gen 開 r1～r4）
   43 工項分頁可收回（× 與右鍵、排水／水力依真資料、還原預設、n 筆）
   =================================================== */

/* ---------------- 41 依地面產生設計線 ---------------- */
function v113Drops() { return ((state.profile && state.profile.drops) || []).filter(d => Number.isFinite(d.dz) && Math.abs(d.dz) > 1e-6); }
{ const _g = v90ProfileFromGround; v90ProfileFromGround = function (tol, dz) {
    const D = v113Drops();
    if (!D.length) return _g.apply(this, arguments);
    const cuts = [...new Set(D.map(d => +d.sta))].sort((a, b) => a - b);
    const _gp = v90GroundPts, _dp = v90DP, _us = updateStatus;
    const nSt = new Set(D.map(d => d.sid || d.name || d.sta)).size;
    v90GroundPts = function () { return _gp.apply(this, arguments).map(p => ({ sta: p.sta, z: p.z + dropShiftAt(p.sta, false) })); };
    v90DP = function (P, t) {   // 在落差處切段，各段分別簡化：落差兩側的點都保留
      const segs = []; let cur = [], ci = 0;
      for (const p of P) { while (ci < cuts.length && p.sta >= cuts[ci] - 1e-6) { if (cur.length) segs.push(cur); cur = []; ci++; } cur.push(p); }
      if (cur.length) segs.push(cur);
      return [].concat(...segs.map(s => s.length > 2 ? _dp(s, t) : s));
    };
    updateStatus = function (m) { if (typeof m === 'string' && /^📈/.test(m)) m = m.replace(/需要結構物處再自行調整設計高程。?$/, '') + `已扣除 ${nSt} 座結構物落差，設計線貼地（既有壩請用平面「🧱 既有物」指認，不產生落差、不計數量）。`; return _us.call(this, m); };
    try { return _g.apply(this, arguments); }
    finally { v90GroundPts = _gp; v90DP = _dp; updateStatus = _us; }
  }; }

/* ---------------- 43 工項分頁收回 ---------------- */
const V113W = {
  st: () => (state.structs || []).length,
  rv: () => (state.revs || []).length + (state.att || []).length,
  grd: () => (state.grades || []).length,
  dz: () => (state.dzCases || []).length,
  dn: () => (state.dns || []).filter(d => !(typeof v101DnIsPv === 'function' && v101DnIsPv(d))).length,
  pv: () => (state.dns || []).filter(d => typeof v101DnIsPv === 'function' && v101DnIsPv(d)).length + (state.paves || []).length,
  tfr: () => (state.tfrs || []).length,
  bio: () => (state.revs || []).reduce((a, r) => a + (r.bios || []).length, 0),
  hy: () => { const H = state.hy || {}; return (state.hyRes ? 1 : 0) + (H.Q || []).filter(q => q && Object.keys(q).some(k => /^q/.test(k) && Number.isFinite(q[k]))).length + ((state.hec && state.hec.xs && state.hec.xs.length) ? 1 : 0); }
};
function v113WCnt(w) { const f = V113W[w.k]; try { return f ? f() : (w.has() ? 1 : 0); } catch (e) { return 0; } }
window.addEventListener('load', () => {
  try {   // B：排水＝真的有排水溝；水力＝有流量或計算結果（不再看中心線、護岸、結構物）
    const dn = V91W.find(w => w.k === 'dn'); if (dn) dn.has = () => V113W.dn() > 0;
    const hy = V91W.find(w => w.k === 'hy'); if (hy) hy.has = () => V113W.hy() > 0;
    v91RailApply();
  } catch (e) { console.error('v113 has', e); }
});
function v113WOff(k) {
  const w = V91W.find(x => x.k === k); if (!w) return;
  if (w.has()) { updateStatus(`「${w.name}」有 ${v113WCnt(w)} 筆資料，刪除後才能收回。`); return; }
  V91.work.delete(k); uimRail(); updateStatus(`已收回「${w.name}」分頁（從「＋ 工項」可再加入）。`);
}
function v113WReset() { [...V91.work].forEach(k => V91.work.delete(k)); uimRail(); v91Menu(true); updateStatus('工項分頁已還原預設：只顯示有資料的工項。'); }
// A：分頁上的 ×（滑鼠移上才出現）
{ const _ra = v91RailApply; v91RailApply = function () {
    const r = _ra.apply(this, arguments);
    try { V91W.forEach(w => { const has = w.has(); v91RailBtns(w).forEach(b => {
        b.classList.add('v113-wt'); let x = b.querySelector(':scope > .v113x');
        if (has) { if (x) x.remove(); b.dataset.v113k = w.k; return; }
        if (!x) { x = document.createElement('span'); x.className = 'v113x';   /* × 用 CSS 產生，不改分頁文字（innerText） */ x.title = '收回此分頁（沒有資料；從「＋ 工項」可再加入）';
          x.addEventListener('click', e => { e.stopPropagation(); e.preventDefault(); v113WOff(w.k); }); x.addEventListener('mousedown', e => e.stopPropagation()); b.appendChild(x); }
        b.dataset.v113k = w.k; }); }); } catch (e) { console.error('v113 x', e); }
    return r; }; }
// A：右鍵選單
document.addEventListener('contextmenu', e => {
  const b = e.target.closest && e.target.closest('.side-panel > .panel-tabs > .panel-tab[data-v113k]'); if (!b) return;
  const w = V91W.find(x => x.k === b.dataset.v113k); if (!w) return;
  e.preventDefault(); v113CtxClose();
  const has = w.has(), n = v113WCnt(w), m = document.createElement('div'); m.id = 'v113Ctx';
  m.innerHTML = has ? `<div class="v113ci dis">收回此分頁</div><div class="v113cs">有 ${n} 筆資料，刪除後才能收回</div>` : `<div class="v113ci" onclick="v113CtxClose();v113WOff('${w.k}')">收回「${w.name}」分頁</div>`;
  m.innerHTML += `<div class="v113ci" onclick="v113CtxClose();v91Menu()">顯示／收回工項分頁…</div>`;
  document.body.appendChild(m);
  const z = parseFloat(getComputedStyle(m).zoom) || 1; m.style.left = (e.clientX / z + 2) + 'px'; m.style.top = (e.clientY / z + 2) + 'px';
}, true);
function v113CtxClose() { const m = document.getElementById('v113Ctx'); if (m) m.remove(); }
document.addEventListener('mousedown', e => { const m = document.getElementById('v113Ctx'); if (m && !m.contains(e.target)) m.remove(); }, true);
// C：選單改名、n 筆、還原預設
{ const _m = v91Menu; v91Menu = function (keep) {
    const r = _m.apply(this, arguments);
    try { const m = document.getElementById('v91Menu'); if (!m) return r;
      const h = m.querySelector('.v91-mh'); if (h) h.textContent = '顯示／收回工項分頁';
      m.querySelectorAll('.v91-mi').forEach((lb, i) => { const w = V91W[i]; if (!w) return; const sp = lb.querySelector('span'); if (sp) { const n = v113WCnt(w); sp.textContent = `有資料 ${n} 筆`; lb.title = `有 ${n} 筆資料，一律顯示（刪除資料後才能收回）`; } });
      const f = m.querySelector('.v91-mf'); if (f) f.innerHTML = '勾選＝顯示、取消勾選＝收回；分頁上的 × 或右鍵也可收回。有資料的工項一律顯示。<br><button class="btn" style="margin-top:4px;font-size:11px;padding:2px 8px;" onclick="v113WReset()">↺ 還原預設（只顯示有資料的工項）</button>';
      const b = document.getElementById('v91Add'), rr = b ? b.getBoundingClientRect() : { right: 60, top: 200, bottom: 240 }; v101Place(m, rr, 'right');
    } catch (e) { console.error('v113 menu', e); }
    return r; }; }
window.addEventListener('load', () => { try { const b = document.getElementById('v91Add'); if (b) b.title = '顯示或收回工項分頁（分頁上的 × 或右鍵也可收回；有資料的工項一律顯示）'; } catch (e) { } });
(function () { const s = document.createElement('style'); s.textContent = `
  .side-panel > .panel-tabs > .panel-tab.v113-wt { position:relative; }
  .panel-tab > .v113x { position:absolute; top:1px; right:2px; width:14px; height:14px; line-height:13px; text-align:center; font-size:12px; font-weight:700; border-radius:50%; color:#64748b; background:rgba(255,255,255,.85); display:none; cursor:pointer; z-index:2; }
  .panel-tab:hover > .v113x { display:block; }
  .panel-tab > .v113x::before { content:'×'; }
  .panel-tab > .v113x:hover { background:#dc2626; color:#fff; }
  #v113Ctx { position:fixed; z-index:10000; background:#fff; color:#1e293b; border:1px solid #cbd5e1; border-radius:6px; box-shadow:0 6px 18px rgba(15,23,42,.18); padding:4px 0; font-size:12px; zoom:var(--ts); min-width:170px; }
  #v113Ctx .v113ci { padding:4px 12px; cursor:pointer; } #v113Ctx .v113ci:hover { background:#e0f2fe; }
  #v113Ctx .v113ci.dis { color:#94a3b8; cursor:default; } #v113Ctx .v113ci.dis:hover { background:none; }
  #v113Ctx .v113cs { padding:0 12px 4px; font-size:10.5px; color:#b45309; }`; document.head.appendChild(s); })();

/* ---------------- 42 壩翼參數統一（方案 C） ---------------- */
// 每型式：統一欄位 → 原工具參數（cm；'r'＝比值不換算）。R 為 null＝左右共用。eq＝原工具自帶的「左右相同」選項
const V113ROWS = [['r1', '壩翼上斜長度 r1', 'm'], ['rs', '壩翼斜率 rs　1:', ''], ['r2', '壩翼水平長度 r2', 'm'], ['r3', '壩翼開挖深度 r3', 'm'], ['r4', '壩翼退階長度 r4', 'm'], ['r5', '壩體退階長度 r5', 'm'], ['ns', '端面坡 1:ns', ''], ['wh', '溢洪口半寬（自中心線）', 'm']];
const LRQ = { k: 'p_LReq', on: '1', off: '0' };
const V113WM = {
  cdam: { eq: LRQ, r1: ['cdamR1'], rs: ['cdamRs'], r2: ['p_WtL', 'p_WtR'], X: [['翼端頂部高', 'p_htL', 'p_htR'], ['翼端段寬（只剩翼牆）', 'p_WeL', 'p_WeR'], ['翼牆頂寬', 'p_twt', 'p_twtR']], hk: ['p_HuL', 'p_HuR'], ak: 'r1',
    note: 'r1＝翼牆加高 H_u × 斜坡 1:m（水平長）；rs＝斜坡 1:m。改 r1 時保持 rs、換算 H_u。' },
  comb: { r1: ['p_W_slope_L', 'p_W_slope_R'], r2: ['p_W_wing_L', 'p_W_wing_R'], r5: ['p_W_cut_L', 'p_W_cut_R'], X: [['翼牆頂端加高', 'p_H_wing_rise', null], ['翼牆最高頂寬', 'p_B_wing_top', null]], hk: ['p_H_wing_rise', null], ak: 'r1',
    note: 'r1＝斜坡翼牆水平寬；r2＝翼牆頂水平長；r5＝壩底斜坡縮減。翼牆頂端加高左右共用。' },
  steel: { r1: ['p_L_slpL', 'p_L_slpR'], r2: ['p_L_wL', 'p_L_wR'], X: [['冠部垂直高', 'p_H_crestL', 'p_H_crestR'], ['上段溢流翼牆高', 'p_H_upperL', 'p_H_upperR'], ['下部基礎長（自基準）', 'p_L_fndL', 'p_L_fndR']], hk: ['p_H_upperL', 'p_H_upperR'], ak: 'r1',
    note: 'r1＝溢流口斜坡水平寬；r2＝翼水平頂長；拖翼頂把手＝改上段溢流翼牆高。' },
  rockc: { r1: ['p_L_slpL', 'p_L_slpR'], r2: ['p_L_wingL', 'p_L_wingR'], ak: 'r1', note: 'r1＝斜坡過渡段水平長；r2＝翼水平段長。翼高由 H 型鋼露明高決定（共用）。' },
  dsr: { r1: ['p_g', 'p_gR'], r2: ['p_e', 'p_eR'], X: [['翼頂寬', 'p_wl', 'p_wr'], ['翼牆高（內側）', 'p_hw', null]],
    note: 'r1＝溢洪口漸變段長 g；r2＝兩端平段長 e（v11.3 起左右分開）；翼頂寬原本就分左右。' },
  scd: { r2: ['p_W_wing_L', 'p_W_wing_R'], X: [['翼頂寬', 'p_W_top_L', 'p_W_top_R'], ['翼牆下段高', 'p_H_wing_lo', null], ['翼牆上段高', 'p_H_wing_hi', null]], hk: ['p_H_wing_hi', null],
    note: 'r2＝翼長；翼頂無斜段（無 r1／rs）。翼牆高左右共用，拖翼頂把手＝改上段高。' },
  n1: { eq: LRQ, r2: ['inp_W_wing_L', 'inp_W_wing_R'], r3: ['inp_D_wing_L', 'inp_D_wing_R'], note: 'r2＝翼牆頂寬；r3＝翼牆折深。' },
  gsp: { r1: ['p_W_slope_L', 'p_W_slope_R'], r2: ['p_W_wing_L', 'p_W_wing_R'], r5: ['p_L_ret_L', 'p_L_ret_R'], X: [['翼牆頂高差', 'p_H_wing_drop', null]], hk: ['p_H_wing_drop', null], ak: 'r1',
    note: 'r1＝斜坡翼牆水平；r2＝翼牆頂水平段；r5＝基礎斜退長。翼牆頂高差左右共用。' },
  gcg: { eq: { k: 'p_wSym', on: '1', off: '0' }, r2: ['p_Ls', 'p_Lr'], ns: ['p_me', 'p_meR', 'r'], note: 'r2＝左右側段頂長；ns＝端坡（岩壁面）。' },
  s0603: { eq: LRQ, r2: ['p_eL', 'p_eR'], ns: ['p_nwL', 'p_nwR', 'r'], note: 'r2＝端踏步加寬；ns＝翼坡。' },
  r0607: { eq: LRQ, wh: ['p_WhL', 'p_WhR'] }, e606: { eq: LRQ, wh: ['p_WhL', 'p_WhR'] },
  a0608: { eq: LRQ, X: [['岸邊基座寬', 'p_W0', 'p_W0R'], ['拱內弦長', 'p_L2', 'p_L2R'], ['拱內弦矢高', 'p_Y2', 'p_Y2R']] },
  g604: { eq: LRQ, r4: ['p_extL', 'p_extR'], note: 'r4＝RC 基礎台延伸。' }, f0605: { eq: LRQ, r4: ['p_rcL', 'p_rcR'], note: 'r4＝RC 基礎台外伸。' },
  tro: { wh: ['p_L_L', 'p_L_R'], ns: ['p_m_abut_L', 'p_m_abut_R', 'r'], note: 'wh＝中心線以左／右頂長；ns＝護岸坡。' },
  tzs: { wh: ['p_L_L', 'p_L_R'], note: 'wh＝中心線以左／右長。' },
  cst: { r3: ['p_ov', null], note: 'r3＝嵌入兩岸（水平，左右共用）。' }
};
function v113WM(st) { return st && typeof sltOn === 'function' && sltOn(st) ? V113WM[st.sty] || null : null; }
function v113Q(st, k) { const S = TCO_S[st.sty]; return S && (S.PR || []).find(q => q.k === k); }
function v113Raw(st, k) { const sp = st.sp || {}; if (sp[k] !== undefined && sp[k] !== null && sp[k] !== '') return sp[k]; const q = v113Q(st, k); return q ? q.def : undefined; }
function v113Num(st, k) { const v = parseFloat(v113Raw(st, k)); return Number.isFinite(v) ? v : NaN; }
function v113Eq(st) { const M = v113WM(st); if (!M) return false; if (M.eq) return String(v113Raw(st, M.eq.k)) === M.eq.on; return !!(st.sp && st.sp.__v113eq); }
// 取值（m 或比值）；sd＝'L'|'R'
function v113Get(st, row, sd) {
  const M = v113WM(st), m = M && M[row]; if (!m) return null;
  if (m[0] === 'cdamR1') { const s = v113Eq(st) ? 'L' : sd, Hu = v113Num(st, 'p_Hu' + s), mw = v113Num(st, 'p_mw' + s); return Hu * mw / 100; }
  if (m[0] === 'cdamRs') { const s = v113Eq(st) ? 'L' : sd; return v113Num(st, 'p_mw' + s); }
  let k = sd === 'R' && m[1] ? m[1] : m[0]; if (sd === 'R' && m[1] && v113Eq(st)) k = m[0];
  let v = v113Num(st, k); if (!Number.isFinite(v) && sd === 'R' && m[1]) v = v113Num(st, m[0]);   // 新拆出的右側鍵：舊專案沒有＝同左
  return m[2] === 'r' ? v : v / 100;
}
function v113XGet(st, x, sd) { let k = sd === 'R' && x[2] && !v113Eq(st) ? x[2] : x[1]; let v = v113Num(st, k); if (!Number.isFinite(v)) v = v113Num(st, x[1]); return v / 100; }
function v113Put(sp, st, row, sd, v) {   // v：m 或比值 → 寫入 sp
  const M = v113WM(st), m = M[row];
  if (m[0] === 'cdamR1') { const mw = v113Num(Object.assign({}, st, { sp }), 'p_mw' + sd); if (mw > 1e-6) sp['p_Hu' + sd] = +(v * 100 / mw).toFixed(2); return; }
  if (m[0] === 'cdamRs') { const t = Object.assign({}, st, { sp }), r1 = v113Num(t, 'p_Hu' + sd) * v113Num(t, 'p_mw' + sd); sp['p_mw' + sd] = +v.toFixed(3); if (v > 1e-6) sp['p_Hu' + sd] = +(r1 / v).toFixed(2); return; }
  const k = sd === 'R' && m[1] ? m[1] : m[0]; sp[k] = m[2] === 'r' ? +v.toFixed(4) : +(v * 100).toFixed(2);
}
function v113Commit(st, sp, msg) { pushUndoSnapshot(); st.sp = sp; sltSync(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); if (msg) updateStatus(msg); }
function v113WSet(row, sd, el) {
  const st = state.structs[state.structSel], M = v113WM(st); if (!M) return; let v = parseFloat(el.value); if (!Number.isFinite(v) || v < 0) { el.value = ''; return; }
  const sp = Object.assign({}, st.sp || {}), own = !M.eq && sp.__v113eq;
  v113Put(sp, st, row, sd, v); if (own && sd === 'L' && M[row] && M[row][1]) v113Put(sp, st, row, 'R', v);
  if (row === M.ak) { delete sp['__v113a' + sd]; if (own) delete sp.__v113aR; }
  v113Commit(st, sp);
}
function v113XSet(i, sd, el) {
  const st = state.structs[state.structSel], M = v113WM(st); if (!M) return; const x = M.X[i]; let v = parseFloat(el.value); if (!Number.isFinite(v) || v < 0) { el.value = ''; return; }
  const sp = Object.assign({}, st.sp || {}), own = !M.eq && sp.__v113eq; const k = sd === 'R' && x[2] ? x[2] : x[1]; sp[k] = +(v * 100).toFixed(2); if (own && sd === 'L' && x[2]) sp[x[2]] = sp[k];
  v113Commit(st, sp);
}
function v113EqSet(on) {
  const st = state.structs[state.structSel], M = v113WM(st); if (!M) return; const sp = Object.assign({}, st.sp || {});
  if (M.eq) sp[M.eq.k] = on ? M.eq.on : M.eq.off;
  else { if (on) { sp.__v113eq = 1; V113ROWS.forEach(([r]) => { const m = M[r]; if (m && m[1]) { const t = Object.assign({}, st, { sp }); v113Put(sp, st, r, 'R', v113Get(t, r, 'L')); } }); (M.X || []).forEach(x => { if (x[2]) sp[x[2]] = v113Raw(Object.assign({}, st, { sp }), x[1]); }); if (sp.__v113aL) sp.__v113aR = 1; else delete sp.__v113aR; } else delete sp.__v113eq; }
  v113Commit(st, sp, on ? `🧱 ${st.name}：右翼＝左翼。` : `🧱 ${st.name}：左右壩翼分開設定。`);
}
function v113WingHTML(st) {
  const M = v113WM(st); if (!M) return '';
  const eq = v113Eq(st), f2 = v => Number.isFinite(v) ? +v.toFixed(3) : '', no = '<span style="color:var(--text-muted);font-size:10px;">—（此型式無）</span>';
  const inp = (row, sd, v, st1) => `<input type="number" class="input-num" style="width:62px;" step="${st1}" value="${f2(v)}" data-v113w="${row}${sd}" onchange="v113WSet('${row}','${sd}',this)">`;
  const sameR = '<span style="opacity:.6;font-size:10.5px;color:var(--text-muted);">＝左</span>', share = '<span style="opacity:.7;font-size:10px;color:var(--text-muted);">（左右共用）</span>';
  let rows = V113ROWS.map(([r, nm, u]) => { const m = M[r]; const lab = `${nm.replace(/　.*$/, '')}${u ? ' (' + u + ')' : ''}`;
    if (!m) return `<tr><td>${lab}</td><td colspan="2">${no}</td></tr>`;
    const st1 = u ? 0.05 : 0.05, L = inp(r, 'L', v113Get(st, r, 'L'), st1), R = !m[1] && m[0] !== 'cdamR1' && m[0] !== 'cdamRs' ? share : eq ? sameR : inp(r, 'R', v113Get(st, r, 'R'), st1);
    let h = `<tr><td>${lab}</td><td>${L}</td><td>${R}</td></tr>`;
    if (r === M.ak) { const ck = sd => (eq && sd === 'R') ? '' : `<label style="font-size:10px;color:var(--text-muted);display:flex;gap:3px;align-items:center;"><input type="checkbox" ${st.sp && st.sp['__v113a' + sd] ? 'checked' : ''} onchange="v113AutoSet('${sd}',this.checked)">自動</label>`;
      h += `<tr><td style="font-weight:400;">r1 依地面</td><td>${ck('L')}</td><td>${ck('R')}</td></tr>`; }
    return h; }).join('');
  if (M.X && M.X.length) rows += `<tr><td colspan="3" style="font-size:10px;color:#0369a1;padding-top:4px;">此型式另有的翼參數</td></tr>` + M.X.map((x, i) => {
    const L = `<input type="number" class="input-num" style="width:62px;" step="0.05" value="${f2(v113XGet(st, x, 'L'))}" onchange="v113XSet(${i},'L',this)">`, R = !x[2] ? share : eq ? sameR : `<input type="number" class="input-num" style="width:62px;" step="0.05" value="${f2(v113XGet(st, x, 'R'))}" onchange="v113XSet(${i},'R',this)">`;
    return `<tr><td>${escAttr(x[0])} (m)</td><td>${L}</td><td>${R}</td></tr>`; }).join('');
  return `\u0001wing\u0002③ 左右壩翼（同防砂壩參數）\u0003` +
    `<div style="font-size:10px;color:var(--text-muted);margin:2px 0 3px;">面向下游；與防砂壩同名稱、同單位（m）。原工具沒有的欄位顯示「—」。改這裡＝改上方原圖參數（cm）。</div>` +
    `<label style="font-size:11px;color:var(--text-muted);display:flex;gap:6px;align-items:center;margin-top:3px;"><input type="checkbox" ${eq ? 'checked' : ''} onchange="v113EqSet(this.checked)"> 右翼＝左翼（全部參數同左）</label>` +
    `<table class="v113wt"><tr><th></th><th>左翼</th><th>右翼${eq ? '（同左）' : ''}</th></tr>${rows}</table>` +
    (M.note ? `<div style="font-size:10px;color:var(--text-muted);margin-top:3px;line-height:1.5;">${escAttr(M.note)}${M.hk ? '　橫斷面可拖「左翼頂／右翼頂」把手。' : ''}</div>` : '');
}
{ const _p = sltParamHTML; sltParamHTML = function (st) { const h = _p.apply(this, arguments); try { return h + v113WingHTML(st); } catch (e) { console.error('v113 wing', e); return h; } }; }

/* 依地面自動：解 r1 對應參數，使翼頂斜段終點（x3）處地面＝翼頂高 */
function v113GroundFn(st) {
  const S = stSecAt(st), secs = [S.pre, S.post, S.any].filter(Boolean), d = st.dir < 0 ? -1 : 1, off = +(st.p.off) || 0;
  const at = (sec, o) => { const A = (sec.samples || []).filter(p => Number.isFinite(p.groundZ)); if (A.length < 2) return NaN; for (let i = 0; i + 1 < A.length; i++) { const a = A[i], b = A[i + 1]; if ((o - a.offset) * (o - b.offset) <= 0) return a.groundZ + (b.groundZ - a.groundZ) * (o - a.offset) / ((b.offset - a.offset) || 1); } return NaN; };
  return (sd, x) => { const o = d * ((sd === 'L' ? -1 : 1) * x + off); const z = secs.map(s => at(s, o)).filter(Number.isFinite); return z.length ? Math.min(...z) : NaN; };
}
function v113WingAt(st, sp) { const t = Object.assign(Object.create(Object.getPrototypeOf(st)), st, { sp }); try { return v102SltWing(t); } catch (e) { return null; } }
function v113Top(st, sp, sd) {   // 正視圖結構線上緣 z(x)（x＝距溢洪口中心的水平距，取該側；z 相對 zS），與 v102SltWing 同座標
  const t = Object.assign(Object.create(Object.getPrototypeOf(st)), st, { sp }); let V = null; try { V = sltViews(t); } catch (e) { } const W = v113WingAt(st, sp); if (!V || !V.elev || !W || !W[sd]) return null;
  const A = V.elev.filter(q => !q.c || /^#fff(fff)?$/i.test(q.c)), segs = []; (A.length ? A : V.elev).forEach(q => { const P = q.p || []; for (let i = 0; i + 1 < P.length; i++) segs.push([P[i], P[i + 1]]); if (q.cl && P.length > 2) segs.push([P[P.length - 1], P[0]]); });
  let x0 = Infinity, x1 = -Infinity; segs.forEach(([a, b]) => { x0 = Math.min(x0, a[0], b[0]); x1 = Math.max(x1, a[0], b[0]); });
  const top = x => { let z = -Infinity; segs.forEach(([p, q]) => { const a = Math.min(p[0], q[0]), b = Math.max(p[0], q[0]); if (x < a - 1e-6 || x > b + 1e-6) return; const zz = b - a < 1e-6 ? Math.max(p[1], q[1]) : p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); z = Math.max(z, zz); }); return z; };
  const S = W[sd];
  return { S, at: xa => top((sd === 'L' ? -1 : 1) * xa) };
}
function v113SolveAuto(st, sd, sp) {
  const M = v113WM(st); if (!M || !M.ak) return null; const G = v113GroundFn(st), pl = stPlace(st);
  const f = v => { const s2 = Object.assign({}, sp); v113Put(s2, st, M.ak, sd, v); const T = v113Top(st, s2, sd); if (!T) return NaN; const x = T.S.x2 + v, zt = T.at(x), g = G(sd, x); return Number.isFinite(g) && Number.isFinite(zt) ? g - (pl.zS + zt) : NaN; };
  let lo = 0.1, hi = Math.max(30, (v113Get(Object.assign({}, st, { sp }), M.ak, sd) || 0) * 3), flo = f(lo), fhi = f(hi);
  if (!Number.isFinite(flo) || !Number.isFinite(fhi) || flo * fhi > 0) return null;
  for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2, fm = f(m); if (!Number.isFinite(fm)) return null; if (fm * flo > 0) { lo = m; flo = fm; } else { hi = m; fhi = fm; } }
  return +((lo + hi) / 2).toFixed(2);
}
function v113ApplyAuto(st, quiet) {
  const M = v113WM(st); if (!M || !M.ak || !st.sp) return false; const sp = Object.assign({}, st.sp), eq = v113Eq(st), msg = []; let ch = false;
  ['L', 'R'].forEach(sd => { if (!sp['__v113a' + sd] || (eq && sd === 'R')) return; const v = v113SolveAuto(st, sd, sp); if (v === null) { msg.push(`${sd === 'L' ? '左' : '右'}翼找不到與地面的交點`); return; }
    const old = v113Get(Object.assign({}, st, { sp }), M.ak, sd); if (Math.abs(old - v) > 0.005) { v113Put(sp, st, M.ak, sd, v); if (eq || (!M.eq && sp.__v113eq)) { if (M[M.ak][1]) v113Put(sp, st, M.ak, 'R', v); } ch = true; } msg.push(`${sd === 'L' ? '左' : '右'}翼 r1＝${v} m`); });
  if (ch) { st.sp = sp; sltSync(st); st._it = 0; }
  if (!quiet && msg.length) updateStatus(`🧱 ${st.name}：r1 依地面 ${msg.join('；')}。`);
  return ch;
}
function v113AutoSet(sd, on) {
  const st = state.structs[state.structSel]; if (!v113WM(st)) return; pushUndoSnapshot(); st.sp = Object.assign({}, st.sp); if (on) st.sp['__v113a' + sd] = 1; else delete st.sp['__v113a' + sd];
  if (on) v113ApplyAuto(st); ST_SIG = ''; rebuildAlignmentAndSections();
}
{ const _rb = rebuildAlignmentAndSections; let busy = false; rebuildAlignmentAndSections = function () {
    const r = _rb.apply(this, arguments); if (busy) return r;
    try { const L = (state.structs || []).filter(st => st.sp && (st.sp.__v113aL || st.sp.__v113aR) && v113WM(st));
      if (L.length) { let ch = false; L.forEach(st => { const G = v113GroundFn(st), sig = [st.sta, stPlace(st).zS, G('L', 3), G('L', 10), G('R', 3), G('R', 10), JSON.stringify(st.sp)].map(v => typeof v === 'number' ? v.toFixed(3) : v).join('|'); if (st._v113sig === sig) return; if (v113ApplyAuto(st, true)) ch = true; st._v113sig = [st.sta, stPlace(st).zS, G('L', 3), G('L', 10), G('R', 3), G('R', 10), JSON.stringify(st.sp)].map(v => typeof v === 'number' ? v.toFixed(3) : v).join('|'); });
        if (ch) { busy = true; try { ST_SIG = ''; _rb.apply(this, arguments); } finally { busy = false; } } }
    } catch (e) { console.error('v113 auto', e); }
    return r; }; }

/* 翼頂把手（橫斷面）：拖高程＝改該型式的翼高參數（hk），以正視圖翼頂包絡反算 */
{ const _d = stDrawCross; stDrawCross = function (sec, sx, sy, isLarge) {
    const r = _d.apply(this, arguments);
    if (!isLarge) return r;
    try { stAtSec(sec).forEach(st => { const M = v113WM(st); if (!M || !M.hk) return; const W = v102SltWing(st); if (!W) return; const pl = stPlace(st), d = st.dir, X = x => sx(d * (x + (st.p.off || 0))), za = stZAt(pl.zB, sy);
        [['L', -1, '#7dd3fc'], ['R', 1, '#38bdf8']].forEach(([sd, sg, c]) => { const S = W[sd]; if (!S) return; const x = X(sg * S.x3), y = sy(pl.zS + S.zW);
          stHandle({ view: 'CROSS', st, kind: 'v113w' + sd, x, y, zAtY: za }, x, y, `${sd === 'L' ? '左' : '右'}翼頂 ${stf(pl.zS + S.zW)}${M.hk[1] ? '' : '（共用）'}`, c); }); });
    } catch (e) { console.error('v113 handle', e); }
    return r; }; }
{ const _a = stApplyDrag; stApplyDrag = function (hd, z) {
    if (!/^v113w[LR]$/.test(hd.kind)) return _a.apply(this, arguments);
    const st = hd.st, M = v113WM(st); if (!M || !M.hk) return; const sd = hd.kind.slice(-1), eq = v113Eq(st), s0 = eq ? 'L' : sd, k = M.hk[1] && s0 === 'R' ? M.hk[1] : M.hk[0];
    if (!hd._v113) { const pl = stPlace(st), W = v102SltWing(st); hd._v113 = { zS: pl.zS, zW0: W && W[sd] ? W[sd].zW : 0, v0: v113Num(st, k) }; }
    const H = hd._v113, tgt = Math.round((z - H.zS) / 0.05) * 0.05, sp = Object.assign({}, st.sp);
    let v = H.v0 + (tgt - H.zW0) * 100;
    for (let i = 0; i < 6; i++) { sp[k] = Math.max(0, Math.round(v)); const W = v113WingAt(st, sp), S = W && W[sd]; if (!S) break; const e = tgt - S.zW; if (Math.abs(e) < 0.01) break; v = sp[k] + e * 100; }
    if (eq && !M.eq && M.hk[1]) sp[M.hk[1]] = sp[k]; if (!M.eq && sp.__v113eq && M.hk[1] && sd === 'L') sp[M.hk[1]] = sp[k];
    st.sp = sp; sltSync(st); st._it = 0;
  }; }

/* 一般固床工：打開 r1～r4（引擎原本支援，預設 0）；有翼時橫斷面顯示翼頂把手 */
{ const _nw = stNoWing; stNoWing = function (st, g) { if (st && st.type === 'sill' && !(typeof sltOn === 'function' && sltOn(st)) && st.w && ['L', 'R'].some(s => (+st.w[s].r1 || 0) > 1e-6 || (+st.w[s].r2 || 0) > 1e-6)) return false; return _nw.apply(this, arguments); }; }
(function () { const s = document.createElement('style'); s.textContent = `
  table.v113wt { width:100%; border-collapse:collapse; font-size:11px; margin-top:3px; }
  table.v113wt th { font-weight:600; color:var(--text-muted); font-size:10.5px; text-align:left; padding:1px 2px; }
  table.v113wt td { padding:1px 2px; vertical-align:middle; }
  table.v113wt td:first-child { white-space:normal; line-height:1.25; }`; document.head.appendChild(s); })();
