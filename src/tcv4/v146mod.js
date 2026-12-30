/* ============================================================================
   v14.6（2026-12-30）整合下一步 122～123：
   122 魚道（附掛工 fish）槽底改由「入口底高程 p_Z0＋斜率 S」決定：
       入口＝下游端槽底；往上游每 m 升 S/100。p_Z0、p_S 解鎖（p_Z0 不限 700～900）。
       第一次（或按「↺ 依護岸基礎頂重設」）取現況：入口＝下游端護岸基礎頂、S＝兩端基礎頂平均坡。
       槽底低於護岸基礎頂：外牆照接、底板貼護岸基礎前緣（提示）；高於基礎頂（底板下懸空）或高過護岸頂：⚠ 警告。
       旗標存在 a.sp.__zfix（隨專案存檔）。多階迴轉仍不做。
   123 附掛工：
       a. 結構物專頁內按「🧩＋附掛工」→ 專頁左欄（結構物卡下方）直接展開這座的附掛工清單＋編輯卡；
          不在專頁時 → 切到護岸分頁、展開護岸卡、捲到附掛工並閃一下。
       b. 同一座、同掛點、同種類已有一筆時，第一次按只選取既有那筆並提示；4 秒內再按一次才新增。
          編輯卡改掛點／種類成重複時狀態列提示。
       c. 掛點下拉只列該型式有的掛點（無側牆、無副壩、無壩翼者不列；目前選的若沒有則標「此型式無」）。
   ============================================================================ */
var V146 = { addT: 0, addK: '' };

/* ======================= 122 魚道：入口底高程＋斜率 ======================= */
delete V145_NA.p_Z0;
(function () {
  const q = TCO_S.fw.PR.find(x => x.k === 'p_Z0'); if (q) { q.min = ''; q.max = ''; q.nm = '入口底高程（下游端槽底）m'; }
  const s = TCO_S.fw.PR.find(x => x.k === 'p_S'); if (s) { s.min = '0'; s.nm = '斜率 S（%，槽底往上游升）'; }
  V145_HL.p_Z0 = ['bot', 'slab', 'wall'];
  V145_HL.p_S = ['bot', 'slab', 'wall'];
})();
function v146Toe(s, sd) { const sec = v144Near(s); if (!sec) return null; const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null; const t = G && G.G && G.G.face && G.G.face[0]; return t ? { z: t[1], sta: sec.sta } : null; }
function v146Init(a, force) {   // 取現況：入口＝下游端基礎頂、S＝兩端基礎頂平均坡
  if (!a || a.kind !== 'fish') return false; if (!a.sp) a.sp = v145SpFrom(a);
  if (!force && +a.sp.__zfix === 1) return true;
  const R = v99Ranges(a), sd = v99Sides(a)[0], dn = v145Dn(a); if (!R.length || !sd || !dn) return false;
  const s0 = Math.min(...R.map(r => r[0])), s1 = Math.max(...R.map(r => r[1])), sUp = dn.d > 0 ? s0 : s1;
  const D = v146Toe(dn.s, sd), U = v146Toe(sUp, sd); if (!D) return false;
  const L = Math.abs(sUp - dn.s), S = U && L > 0.5 ? (U.z - D.z) / L * 100 : 0;
  a.sp = Object.assign({}, a.sp, { p_Z0: Math.round(D.z * 100) / 100, p_S: Math.round(Math.max(0, S) * 100) / 100, __zfix: 1 });
  return true;
}
function v146Bot(a, s) {   // 槽底高程（未含高程微調 dz）；無法決定時回 null（退回跟基礎頂）
  if (!v146Init(a)) return null; const dn = v145Dn(a); if (!dn) return null; const P = v145P(a);
  const Z0 = +P.Z0, S = +P.S; if (!Number.isFinite(Z0) || !Number.isFinite(S)) return null;
  return Z0 + S / 100 * Math.abs(s - dn.s);
}
// 斷面幾何：同 v14.5，只把槽底 z0 改成 入口底高程＋S
v145Geo = function (sec, a, sd) {
  const G = typeof rvGeomSec === 'function' ? rvGeomSec(sec, sd) : null; if (!G || !G.polys || !G.G || !G.G.face || !G.G.face.length) return null;
  const PP = G.polys.map(p => p.pts).filter(p => p && p.length > 2), toe = G.G.face[0]; if (!PP.length || !toe) return null;
  const aI = Z => { let m = Infinity; PP.forEach(p => { for (let i = 0; i < p.length; i++) { const A = p[i], C = p[(i + 1) % p.length]; if ((A[1] - Z) * (C[1] - Z) > 0) continue;
      m = Math.abs(C[1] - A[1]) < 1e-9 ? Math.min(m, A[0], C[0]) : Math.min(m, A[0] + (Z - A[1]) * (C[0] - A[0]) / (C[1] - A[1])); } }); return Number.isFinite(m) ? m : toe[0]; };
  const P = v145P(a), b = P.b / 100, t = P.t / 100, h = P.h / 100, s = P.s / 100, mo = Math.max(0, +P.mo || 0);
  const zb = v146Bot(a, sec.sta), z0 = (zb === null ? toe[1] : zb) + (+a.dz || 0);
  const zTop = Math.max(...PP[0].map(q => q[1])), aT = toe[0], aW = aT - b, zs = z0 - s, zw = Math.max(z0 + 0.05, Math.min(z0 + h, zTop));
  const H = zw - zs, aOt = aW - t, aOb = aOt - mo * H;
  const inner = []; for (let k = 0; k <= V144.NI; k++) { const z = zs + (z0 - zs) * k / V144.NI; inner.push([Math.max(aW + 0.01, aI(z - (k === V144.NI ? 1e-4 : -1e-4))), z]); }
  const slab = [[aW, zs]].concat(inner).concat([[aW, z0]]), wall = [[aOb, zs], [aW, zs], [aW, zw], [aOt, zw]];
  return { aO: aOb, aOb, aOt, aW, aT, z0, zw, zs, zTop, H, slab, wall, aI, G, P, zToe: toe[1] };
};
v144FishGeo = v145Geo;
// 檢核：槽底與護岸基礎頂、護岸頂的關係
{ const _q = v145Qty; v145Qty = function (a) {
    v146Init(a); const Q = _q.apply(this, arguments); if (!(Q.L > 0.05)) return Q; const P = v145P(a);
    let up = 0, lo = 0, over = 0, upS = null, loS = null, ovS = null;
    v99Ranges(a).forEach(([s0, s1]) => v99Sides(a).forEach(sd => v145Secs(s0, s1).forEach(sec => { const F = v145Geo(sec, a, sd); if (!F) return; const d = F.zs - F.zToe, e = F.z0 - F.zToe;
      if (d > up + 1e-9) { up = d; upS = sec.sta; } if (-e > lo + 1e-9) { lo = -e; loS = sec.sta; } if (F.z0 + 0.05 - F.zTop > over) { over = F.z0 + 0.05 - F.zTop; ovS = sec.sta; } })));
    const chk = [{ ok: true, text: `槽底＝入口底高程 ${(+P.Z0).toFixed(2)} m（下游端）＋斜率 S ${P.S}% 往上游升` }];
    if (up > 0.05) chk.push({ ok: false, text: `底板底高於護岸基礎頂最多 ${up.toFixed(2)} m（${formatStation(upS)}）：底板下懸空，請降低入口底高程或斜率，或另做墊底` });
    if (lo > 0.05) chk.push({ ok: true, text: `槽底低於護岸基礎頂最多 ${lo.toFixed(2)} m（${formatStation(loS)}）：外牆照接、底板貼護岸基礎前緣` });
    if (over > 0) chk.push({ ok: false, text: `槽底高過護岸頂（${formatStation(ovS)}）：請降低入口底高程或斜率` });
    Q.chk = chk.concat((Q.chk || []).filter(c => !/^槽底縱坡/.test(c.text))); return Q;
  }; }
function v146ZReset(i) {
  const a = (state.att || [])[i]; if (!a || a.kind !== 'fish') return; pushUndoSnapshot(); v146Init(a, true); rebuildAlignmentAndSections(); v99UI(true);
  if (V145.pg && V145.pg.i === i) { v145PgLeft(); v145PgRefresh(); }
  updateStatus(`🐟 魚道槽底已依護岸基礎頂重設：入口底高程 ${a.sp.p_Z0} m、斜率 S ${a.sp.p_S}%`);
}
{ const _h = v145ParamHTML; v145ParamHTML = function (i, pg) { const a = (state.att || [])[i]; if (a) v146Init(a); return _h.apply(this, arguments); }; }
{ const _s = v145Set; v145Set = function (i, k) { const r = _s.apply(this, arguments); if (k === 'p_Z0' || k === 'p_S') { const a = (state.att || [])[i]; if (a && a.sp) a.sp.__zfix = 1; if (V145.pg && V145.pg.i === i) v145PgRefresh(); } return r; }; }
{ const _l = v145PgLeft; v145PgLeft = function () {
    const a = v145A(); if (a) v146Init(a); _l.apply(this, arguments);
    try { const L = document.getElementById('v145L'); if (!L || !a) return; const i = V145.pg.i;
      L.querySelectorAll('div').forEach(d => { if (!d.childElementCount && /^槽底＝各樁護岸基礎頂/.test(d.textContent)) d.textContent = d.textContent.replace('槽底＝各樁護岸基礎頂', '槽底＝入口底高程（下游端）＋斜率 S 往上游升（在「階數、長度、斜率」組改）'); });
      const k = document.getElementById('v145K'); if (k && !document.getElementById('v146Zr')) k.insertAdjacentHTML('afterend', `<div style="display:flex;gap:6px;align-items:center;font-size:11px;margin:2px 0 4px;"><button class="btn" id="v146Zr" onclick="v146ZReset(${i})" title="入口底高程＝下游端護岸基礎頂、斜率＝兩端基礎頂平均坡">↺ 依護岸基礎頂重設槽底</button><span style="color:#64748b;">入口 ${(+a.sp.p_Z0).toFixed(2)} m、S ${a.sp.p_S}%</span></div>`);
    } catch (e) { console.warn('v146 pgLeft', e); }
  }; }
{ const _r = v145PgRefresh; v145PgRefresh = function () { _r.apply(this, arguments); try { const a = v145A(), b = document.getElementById('v146Zr'); if (a && b && b.nextElementSibling) b.nextElementSibling.textContent = `入口 ${(+a.sp.p_Z0).toFixed(2)} m、S ${a.sp.p_S}%`;
      const el = document.querySelector('#v145L [data-v145="p_Z0"]'); if (el && document.activeElement !== el) el.value = a.sp.p_Z0; const es = document.querySelector('#v145L [data-v145="p_S"]'); if (es && document.activeElement !== es) es.value = a.sp.p_S; } catch (e) { } }; }
{ const _x = v145PrimsX; v145PrimsX = function (a) { const O = _x.apply(this, arguments); const P = v145P(a); O.forEach(o => { if (o.t && typeof o.s === 'string' && /（護岸基礎頂）$/.test(o.s)) o.s = o.s.replace('（護岸基礎頂）', `（入口 ${(+P.Z0).toFixed(2)}＋S ${P.S}%）`); }); return O; }; }
{ const _ui = v99UI; v99UI = function () {
    const r = _ui.apply(this, arguments);
    try { const box = document.getElementById('v99Att'); if (box) box.querySelectorAll('.v145side').forEach(el => { if (el.querySelector('.v146zr')) return; const m = /v145Set\((\d+),/.exec(el.innerHTML); if (!m) return;
        el.insertAdjacentHTML('afterbegin', `<div class="v146zr" style="font-size:10.5px;color:var(--text-muted);margin:2px 0;">槽底＝入口底高程＋斜率 S（「階數、長度、斜率」組）<button class="btn" style="padding:0 6px;margin-left:4px;" onclick="v146ZReset(${m[1]})" title="入口＝下游端護岸基礎頂、S＝兩端基礎頂平均坡">↺ 依基礎頂重設</button></div>`); }); } catch (e) { }
    return r;
  }; }

/* ======================= 123 附掛工：專頁內展開、重複提示、掛點只列型式有的 ======================= */
function v146PgSt() { if (typeof PG === 'undefined' || !PG.on || PG.kind !== 'st') return null; return (state.structs || []).find(s => s.id === PG.id) || null; }
function v146Slot() {
  const body = document.getElementById('pgBody'); if (!body) return null; let s = document.getElementById('v146AttSlot');
  if (!s) { s = document.createElement('div'); s.id = 'v146AttSlot'; s.style.cssText = 'margin-top:6px;'; }
  const h = document.getElementById('pgStHost'); if (s.parentNode !== body) { if (h && h.parentNode === body) h.after(s); else body.appendChild(s); }
  return s;
}
function v146AttHost() {   // v99UI 的容器：結構物專頁開著且這座有附掛工 → 專頁左欄；否則 null（護岸卡）
  const st = v146PgSt(); if (!st) return null; if (!(state.att || []).some(a => a.host === 'st' && a.hid === st.id)) return null; return v146Slot();
}
function v146AttHide(a) { const st = v146PgSt(); if (!st) return false; const box = document.getElementById('v99Att'); if (!box || !box.closest('#v146AttSlot')) return false; return !(a.host === 'st' && a.hid === st.id); }
function v146AtHas(st, at) {
  if (!st) return true;
  try {
    if (at === 'wing') return v102WingGeo({ host: 'st', hid: st.id, at: 'wing', side: 'LR', L: 99, dz: 0, p: {} }).length > 0;
    if (at === 'sub') { const s = v100SubOf(st); return !!s && v102WingGeo({ host: 'st', hid: st.id, at: 'sub', side: 'LR', L: 99, dz: 0, p: {} }).length > 0; }
    if (at === 'wall') { const g = stGeo(st); return !!(g && g.acc && g.acc.walls && g.acc.walls.length); }
  } catch (e) { return false; }
  return true;
}
function v146AtSt(a) {   // 掛點下拉：只列這座有的；目前選的若沒有，標「此型式無」
  const st = v99St(a), o = {}; Object.keys(V99A.atSt).forEach(k => { if (v146AtHas(st, k)) o[k] = V99A.atSt[k]; else if (k === a.at) o[k] = V99A.atSt[k] + '（此型式無）'; });
  return o;
}
function v146AtDef(st) { return ['wing', 'dn', 'up', 'both'].find(k => v146AtHas(st, k)) || 'dn'; }
function v146Dup(a, ix) { return (state.att || []).findIndex((b, j) => j !== ix && b.host === a.host && b.hid === a.hid && b.at === a.at && b.kind === a.kind && (a.host !== 'st' || b.side === a.side || b.side === 'LR' || a.side === 'LR')); }
function v146Reveal() {   // 讓附掛工編輯卡看得到
  const box = document.getElementById('v99Att'); if (!box) return;
  const d = box.querySelector(':scope > details'); if (d && !d.open) { d.open = true; V99_OPEN = true; }
  if (!box.closest('#v146AttSlot')) {
    try { const c = document.getElementById('rvCard'); if (c && c.classList.contains('folded')) { if (typeof clAccOpen === 'function') clAccOpen('rvCard'); else c.classList.remove('folded'); } } catch (e) { }
    try { if (typeof v127Apply === 'function') v127Apply(); } catch (e) { }
  }
  setTimeout(() => { const b = document.getElementById('v99Att'); if (!b) return; const t = b.querySelector('div[style*="rgba(161,98,7"]') || b; try { t.scrollIntoView({ block: 'center' }); } catch (e) { }
    t.classList.remove('v146flash'); void t.offsetWidth; t.classList.add('v146flash'); }, 90);
}
v100AttAddSt = function (i) {
  const st = (state.structs || [])[i ?? state.structSel]; if (!st) return;
  const at = v146AtDef(st), o = { host: 'st', hid: st.id, at, side: 'LR', kind: 'gab', L: at === 'wing' ? 99 : 10 }, key = st.id + '|' + at + '|gab', now = Date.now();
  const j = v146Dup(o, -1);
  if (j >= 0 && !(V146.addK === key && now - V146.addT < 4000)) {
    V146.addK = key; V146.addT = now; V99_SEL = j; V99_OPEN = true; V99_SIG = ''; v99UI(true); v146Reveal();
    updateStatus(`⚠ 「${st.name}」已有同掛點（${V99A.atSt[at]}）、同種類（${V99A.kinds.gab.name}）的附掛工 #${j + 1}，已幫你選取它；確定要再加一筆，請在 4 秒內再按一次「＋ 附掛工」。`);
    return;
  }
  V146.addK = ''; V146.addT = 0;
  pushUndoSnapshot(); state.att = state.att || []; state.att.push(v99Norm(o));
  V99_SEL = state.att.length - 1; V99_OPEN = true; V99_SIG = ''; rebuildAlignmentAndSections();
  if (!v146PgSt()) { try { const w = V91W.find(x => x.k === 'rv'); if (w) { V91.work.add('rv'); v91RailApply(); v91WGo(w); } } catch (e) { } }
  ST_SIG = ''; try { stRenderUI(); } catch (e) { }
  v99UI(true); v146Reveal();
  updateStatus(`🧩 已在「${st.name}」新增附掛工 #${state.att.length}（${V99A.atSt[at]}、${V99A.kinds.gab.name}）；${v146PgSt() ? '編輯卡在專頁左欄下方' : '編輯卡在護岸分頁（已展開）'}，可改掛點與種類。`);
};
{ const _s = v99Set; v99Set = function (i, k) {
    const r = _s.apply(this, arguments);
    try { if (k === 'at' || k === 'kind' || k === 'side' || k === 'hid') { const a = (state.att || [])[i]; const j = a ? v146Dup(a, i) : -1; if (j >= 0) updateStatus(`⚠ 附掛工 #${i + 1} 與 #${j + 1} 掛在同一處、同種類，會重疊計量；不需要請刪掉一筆。`);
        if (a && a.host === 'st' && !v146AtHas(v99St(a), a.at)) updateStatus(`⚠ 這座沒有「${V99A.atSt[a.at] || a.at}」，附掛工 #${i + 1} 不會畫也不計量；請改掛點。`); } } catch (e) { }
    return r;
  }; }
// 專頁開關：附掛工容器跟著搬
{ const _m = pgMount; pgMount = function () { const r = _m.apply(this, arguments); try { if (PG.kind === 'st') { v146Slot(); V99_SIG = ''; v99UI(true); } } catch (e) { } return r; }; }
{ const _u = pgUnmount; pgUnmount = function () { const s = document.getElementById('v146AttSlot'), b = document.getElementById('v99Att'), c = document.getElementById('rvCard') || document.getElementById('tab-dn'); if (s && b && s.contains(b) && c) c.appendChild(b); if (s) s.remove(); return _u.apply(this, arguments); }; }
{ const _c = pgClose; pgClose = function () { const r = _c.apply(this, arguments); try { V99_SIG = ''; v99UI(true); } catch (e) { } return r; }; }
// 專頁內：只列這座、＋鈕改成以這座新增、標題寫這座的筆數；結構物卡的說明字跟著改
{ const _ui = v99UI; v99UI = function () {
    const r = _ui.apply(this, arguments);
    try { const box = document.getElementById('v99Att'), st = v146PgSt(); if (box && st && box.closest('#v146AttSlot')) {
        const n = (state.att || []).filter(a => a.host === 'st' && a.hid === st.id).length, sm = box.querySelector('summary');
        if (sm && sm.firstChild && sm.firstChild.nodeType === 3) sm.firstChild.textContent = `🧩 ${st.name} 的附掛工（${n}）`;
        const b = box.querySelector('button.primary[onclick="v99Add()"]'); if (b) { b.setAttribute('onclick', 'v100AttAddSt()'); b.textContent = `＋ 在 ${st.name} 新增附掛工`; }
        const d = box.querySelector(':scope > details'); if (d && !d.open) { d.open = true; V99_OPEN = true; }
      } } catch (e) { console.warn('v146 ui', e); }
    return r;
  }; }
{ const _r = stRenderUI; stRenderUI = function () {
    const r = _r.apply(this, arguments);
    try { const c = document.querySelector('#stBox .st-att-btn span'); if (c && v146PgSt()) c.textContent = c.textContent.replace('（清單在護岸分頁）', '（清單在下方）'); } catch (e) { }
    return r;
  }; }
(function () { const s = document.createElement('style'); s.textContent = `@keyframes v146fl { 0%,60% { box-shadow:0 0 0 3px #f59e0b; } 100% { box-shadow:0 0 0 0 transparent; } } .v146flash { animation: v146fl 1.6s ease-out; }`; document.head.appendChild(s); })();
