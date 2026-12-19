/* ============================================================================
   v12.8（2026-12-19）
   78 控制點套合（140 號）：專案座標像 TWD97 時比例固定 1（取消要確認、只本次）；誤差欄改顯示
      「與原座標差」、>5 m 標可能點錯；「用 DEM 檢查專案座標」＋「清除全部控制點」；地圖點在測量範圍外 >50 m 先提醒
   79a 專頁「顯示地形線」接上畫圖（橫斷、縱斷地面線）
   79b 同岸護岸重疊：被蓋住的段落不計數量（以後一段為準，與畫圖一致）＋卡片／專頁／橫斷面提示；
       專頁開啟跳到該護岸實際生效的樁號；新增護岸在該岸已無空檔時接在既有護岸之後（不再全線重疊）
   健康檢查：載入專案、存檔後自動檢查護岸重疊、控制點點出工地、結構物重複、斷面地面高異常等，有問題跳出提醒卡
   ============================================================================ */
const V128 = { free: false, qcut: false, dem: null, hcMute: false, hcT: 0 };
const v128F = (v, d = 2) => (Number.isFinite(+v) ? (+v).toFixed(d) : '—');
const v128Esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* ---------------- 79b 同岸護岸重疊：被蓋住的段落不計數量 ---------------- */
// 與 rvActive 同規則：同岸兩段重疊時，起點較後者（起點相同取清單較後者）生效
function v128Covers(o, rv) {
  if (o === rv || o.side !== rv.side) return false;
  const a = rvLim(o).a, b = rvLim(rv).a;
  return a > b + 1e-9 || (Math.abs(a - b) <= 1e-9 && state.revs.indexOf(o) > state.revs.indexOf(rv));
}
function v128OvlAll(rv) {   // 整段（所有原始分段）都被蓋住
  const ov = rv._ovl || [], base = V128.pi0 || rvPiecesInfo; if (!ov.length) return false;
  const tot = ov.reduce((k, z) => k + z.b - z.a, 0), all = base(rv).reduce((k, p) => k + p.b - p.a, 0);
  return tot >= all - 0.1;
}
function v128Ovl(rv, base) {   // → [{a,b,by}] 本段被其他段蓋住的區間（base＝原始分段函式）
  const out = [], mine = base(rv);
  state.revs.forEach(o => {
    if (!v128Covers(o, rv)) return;
    base(o).forEach(q => mine.forEach(p => { const a = Math.max(p.a, q.a), b = Math.min(p.b, q.b); if (b - a > 0.05) out.push({ a, b, by: o }); }));
  });
  out.sort((x, y) => x.a - y.a);
  return out;
}
if (typeof rvPiecesInfo === 'function' && typeof rvRecalc === 'function') {
  const _pi = rvPiecesInfo;
  rvPiecesInfo = function (rv) {
    const pcs = _pi.apply(this, arguments);
    if (!V128.qcut || !rv) return pcs;
    const ov = v128Ovl(rv, _pi); if (!ov.length) return pcs;
    let out = pcs.map(p => Object.assign({}, p));
    ov.forEach(z => {
      const nx = [];
      out.forEach(p => {
        if (z.b <= p.a + 1e-6 || z.a >= p.b - 1e-6) { nx.push(p); return; }
        if (z.a > p.a + 1e-6) nx.push(Object.assign({}, p, { b: z.a, jb: null, v128b: true }));
        if (z.b < p.b - 1e-6) nx.push(Object.assign({}, p, { a: z.b, ja: null, v128a: true }));
      });
      out = nx;
    });
    return out.filter(p => p.b - p.a > 0.05);
  };
  V128.pi0 = _pi;
  const _wg = rvWings;   // 重疊交界不設收頭封牆（另一段護岸接續）
  rvWings = function (rv) {
    const w = _wg.apply(this, arguments); if (!V128.qcut) return w;
    const pcs = rvPiecesInfo(rv);
    return w.filter(x => !pcs.some(p => (p.v128a && Math.abs(x.s - p.a) < 1e-6 && x.inward > 0) || (p.v128b && Math.abs(x.s - p.b) < 1e-6 && x.inward < 0)));
  };
  const _rc = rvRecalc;
  rvRecalc = function () {
    // 先標記重疊（rvRenderUI 會在 _rc 內呼叫，提示要先備好）
    state.revs.forEach(rv => { try { rv._ovl = v128Ovl(rv, _pi); } catch (e) { rv._ovl = []; } });
    V128.qcut = true;
    let r; try { r = _rc.apply(this, arguments); } finally { V128.qcut = false; }
    let ch = false;
    state.revs.forEach(rv => {
      const ov = rv._ovl || []; if (!ov.length) return;
      rv._ovlAll = v128OvlAll(rv);
      const msg = (rv._ovlAll ? '整段' : ov.map(z => `${formatStation(z.a)}～${formatStation(z.b)}`).join('、') + ' ') + `被「${[...new Set(ov.map(z => rvName(z.by)))].join('、')}」取代，該段不畫、不計數量`;
      if (!rv._q && /全段被結構物/.test(rv._warn || '')) rv._warn = msg;
      else rv._warn = rv._warn ? rv._warn + '；' + msg : msg;
      ch = true;
    });
    if (ch) { RV_SIG = ''; try { rvRenderUI(); } catch (e) { } }
    return r;
  };
}
// 專頁：開啟護岸時跳到實際生效的樁號；本樁不生效時在橫斷面寫提示
function v128ActiveIdx(rv) {
  const S = state.sections || [], cur = state.selectedStaIdx;
  const ok = i => S[i] && rvActive(rv.side, S[i].sta) === rv;
  if (ok(cur)) return cur;
  let best = -1, d = Infinity; S.forEach((s, i) => { if (!ok(i)) return; const e = Math.abs(i - cur); if (e < d) { d = e; best = i; } });
  return best;
}
if (typeof pgOpen === 'function') {
  const _po = pgOpen;
  pgOpen = function (kind, i, view) {
    const r = _po.apply(this, arguments);
    try {
      if (r && kind === 'rv') {
        const rv = state.revs[state.rvSel]; const k = rv ? v128ActiveIdx(rv) : -1;
        if (k >= 0 && k !== state.selectedStaIdx) { selectStationIndex(k); setTimeout(() => { try { pgFit && pgFit(); } catch (e) { } }, 60); }
        else if (rv && k < 0) updateStatus(`⚠ 「${rvName(rv)}」在任何樁號都沒有生效（${rv._warn || '被其他護岸或結構物取代'}），橫斷面看不到它。`);
      }
    } catch (e) { console.warn(e); }
    return r;
  };
}
if (typeof rvDrawCross === 'function') {
  const _dc = rvDrawCross;
  rvDrawCross = function (sec, sx, sy, isLarge) {
    const r = _dc.apply(this, arguments);
    try {
      if (isLarge && typeof PG !== 'undefined' && PG.on && PG.kind === 'rv' && sec) {
        const rv = state.revs[state.rvSel];
        if (rv && rvActive(rv.side, sec.sta) !== rv) {
          const o = rvActive(rv.side, sec.sta), L = rvLim(rv);
          const t = sec.sta < L.a - 1e-6 || sec.sta > L.b + 1e-6 ? `本樁號 ${formatStation(sec.sta)} 不在「${rvName(rv)}」起迄範圍內` : o ? `本樁號 ${formatStation(sec.sta)}「${rvName(rv)}」被「${rvName(o)}」取代（不畫、不計數量）` : `本樁號 ${formatStation(sec.sta)}「${rvName(rv)}」被結構物截斷`;
          ctx.save(); ctx.font = 'bold 13px "Noto Sans TC", sans-serif'; ctx.textAlign = 'center';
          const W = ctx.measureText(t).width + 20, cx = sx(0), y = 150;
          ctx.fillStyle = 'rgba(180,83,9,0.92)'; ctx.fillRect(cx - W / 2, y - 16, W, 24); ctx.fillStyle = '#fff'; ctx.fillText(t, cx, y + 1); ctx.restore();
          V128.lastHint = t;
        }
      }
    } catch (e) { }
    return r;
  };
}
if (typeof pgHead === 'function') {
  const _ph = pgHead;
  pgHead = function () {
    const r = _ph.apply(this, arguments);
    try {
      const h = document.getElementById('pgHead') || document.querySelector('#pgPanel .pg-head') || null;
      let el = document.getElementById('v128PgOvl');
      const rv = PG.on && PG.kind === 'rv' ? state.revs[state.rvSel] : null, ov = rv && rv._ovl && rv._ovl.length ? rv._warn : '';
      if (!ov) { if (el) el.remove(); return r; }
      const host = document.getElementById('pgBody'); if (!host) return r;
      if (!el) { el = document.createElement('div'); el.id = 'v128PgOvl'; el.style.cssText = 'margin:4px 0;padding:4px 8px;border-left:3px solid #d97706;background:rgba(217,119,6,.12);font-size:11px;line-height:1.5;color:#b45309;font-weight:700;'; host.prepend(el); }
      el.textContent = '⚠ ' + ov; void h;
    } catch (e) { }
    return r;
  };
}
// 新增護岸：該岸已無空檔時，接在最後一段之後（把最後一段後半讓給新段），不再全線重疊
if (typeof rvAdd === 'function') {
  const _ra = rvAdd;
  rvAdd = function (side, s0, s1, type, extra) {
    try {
      if (s0 === undefined && s1 === undefined && !rvGap(side)) {
        const same = state.revs.filter(r => r.side === side);
        if (same.length) {
          const last = same.slice().sort((x, y) => rvLim(x).b - rvLim(y).b || rvLim(x).a - rvLim(y).a).pop(), L = rvLim(last);
          if (L.b - L.a >= 10) {
            const m = +((L.a + L.b) / 2).toFixed(2);
            pushUndoSnapshot();
            const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { };
            try { last.s0 = +L.a.toFixed(3); last.s1 = m; RV_SIG = ''; _ra.call(this, side, m, +L.b.toFixed(3), type, extra); } finally { pushUndoSnapshot = _pu; }
            updateStatus(`🧱 已新增「${rvName(state.revs[state.rvSel])}」：該岸已無空檔，接在「${rvName(last)}」之後（${rvName(last)} 改為 ${formatStation(L.a)}～${formatStation(m)}，新段 ${formatStation(m)}～${formatStation(L.b)}），兩段不重疊；可再改起迄樁號。`);
            return;
          }
        }
      }
    } catch (e) { console.warn(e); }
    return _ra.apply(this, arguments);
  };
}

/* ---------------- 79a 專頁「顯示地形線」 ---------------- */
function v128HideGround() { return typeof PG !== 'undefined' && PG.on && PG.topo === false; }
if (typeof demStrokeGround === 'function') {
  const _dg = demStrokeGround;
  demStrokeGround = function (c) { if (v128HideGround()) { try { c.beginPath(); } catch (e) { } return; } return _dg.apply(this, arguments); };
}

/* ---------------- 78 控制點套合 ---------------- */
function v128TW() { try { return ctlRawOK(); } catch (e) { return false; } }
if (typeof ctlFix === 'function') {
  const _cf = ctlFix;
  ctlFix = function () { if (v128TW()) return !V128.free; return _cf.apply(this, arguments); };
  ctlSetFix = function (v) {
    if (v128TW()) {
      if (!v) {
        const ok = confirm('專案座標看起來已經是 TWD97（實測 DXF 多半如此），比例應該固定 1。\n取消固定會用自由比例去湊控制點，點錯一點就會把底圖放大縮小。\n\n確定要取消「比例固定 1」嗎？（只在這次開啟有效，不存進專案）');
        if (!ok) { ctlChanged(); return; }
        V128.free = true;
      } else V128.free = false;
      ctlChanged(); return;
    }
    state.dzBm.fix1 = !!v; ctlChanged();
  };
}
function v128OrigD(c) {   // 真實座標－專案原座標（專案座標像 TWD97 時才有意義）
  if (!c || !Number.isFinite(c.px) || !Number.isFinite(c.py)) return NaN; const T = dzCtrlTW(c); if (!T || !Number.isFinite(T.E) || !Number.isFinite(T.N)) return NaN;
  return Math.hypot(T.E - c.px, T.N - c.py);
}
if (typeof ctlDiag === 'function') {
  const _cd = ctlDiag;
  ctlDiag = function (G) {
    if (!v128TW()) return _cd.apply(this, arguments);
    G = G || dzGeo(); const R = { bad: [], msg: [], out: {} }, B = ctlBox();
    (state.dzCtrl || []).forEach((c, k) => {
      if (!c || c.off) return; const d = v128OrigD(c); if (!Number.isFinite(d)) return;
      const T = dzCtrlTW(c), od = ctlOutDist(B, T.E, T.N); if (od > 30) R.out[k] = od;
      if (d > 5) { R.bad.push(k); R.msg.push(`點${k + 1} 真實座標與專案原座標差 ${d.toFixed(1)} m${od > 30 ? `、在測量範圍外約 ${od.toFixed(0)} m` : ''}`); }
    });
    if (R.bad.length) { R.msg.unshift(`可能點錯：${R.bad.map(k => '點' + (k + 1)).join('、')}（專案座標已像 TWD97，點對的話與原座標差應在 5 m 內）`); R.msg.push('建議：按 🗺 重新點選（地圖上的紫色◇就是該點在專案中的原位置），或按「用 DEM 檢查專案座標」確認是否根本不需要控制點'); }
    return R;
  };
}
if (typeof ctlTableHTML === 'function') {
  const _ct = ctlTableHTML;
  ctlTableHTML = function () {
    let h = _ct.apply(this, arguments); if (!v128TW()) return h;
    // 誤差欄加「與原座標差」：專案座標像 TWD97 時，這才是判斷點錯的依據（不用自由比例推論）
    const rows = h.split('</tr>');
    (state.dzCtrl || []).forEach((c, k) => {
      const i = k + 1; if (!rows[i]) return; const d = v128OrigD(c); if (!Number.isFinite(d)) return;
      const bad = d > 5 && !(c && c.off);
      rows[i] = rows[i].replace('與其他控制點距離對不上，可能點錯', '與專案原座標差超過 5 m，可能點錯').replace(/(<td style="text-align:center;white-space:nowrap;font-size:10\.5px;">)/, `$1<span class="v128od" style="color:${bad ? '#dc2626' : '#047857'};font-weight:700;" title="真實座標－專案原座標（專案座標已像 TWD97，點對的話應在 5 m 內）">原座標差<br>${d.toFixed(2)} m</span>${bad && !/ctl-sus/.test(rows[i]) ? '<br><span class="ctl-sus" style="color:#fff;background:#dc2626;border-radius:3px;padding:0 3px;">可能點錯</span>' : ''}<br>`);
    });
    return rows.join('</tr>').replace('<th>誤差</th>', '<th>誤差／原座標差</th>');
  };
}
if (typeof ctlSummaryHTML === 'function') {
  const _cs = ctlSummaryHTML;
  ctlSummaryHTML = function () {
    let h = _cs.apply(this, arguments);
    const tw = v128TW(), n = (state.dzCtrl || []).filter(c => c && (Number.isFinite(c.px) || Number.isFinite(c.E) || Number.isFinite(c.lat))).length, D = V128.dem;
    if (tw) h = h.replace(/<input type="checkbox" ([^>]*)onchange="ctlSetFix\(this\.checked\)">/, (m, a) => `<input type="checkbox" ${a}onchange="ctlSetFix(this.checked)" title="專案座標像 TWD97：比例固定 1（取消要確認，只本次有效）">`);
    const res = D ? `<div id="v128DemRes" style="font-size:10.5px;line-height:1.55;margin-top:3px;padding:3px 6px;border-left:3px solid ${D.ok ? '#16a34a' : '#d97706'};background:${D.ok ? 'rgba(22,163,74,.08)' : 'rgba(217,119,6,.08)'};">${D.html}</div>` : '';
    return h + `<div style="display:flex;gap:6px;align-items:center;margin-top:4px;font-size:11px;flex-wrap:wrap;">
      <button class="btn" id="v128DemBtn" onclick="v128DemCheck()" ${(state.points || []).length >= 3 ? '' : 'disabled'} title="下載公開 DEM（AWS Terrarium，約 30 m），比對測點高程，判斷專案座標是否已是正確的 TWD97">🛰 用 DEM 檢查專案座標</button>
      <button class="btn" id="v128ClrBtn" onclick="v128CtlClear()" ${n ? '' : 'disabled'} title="刪除全部控制點：專案座標直接當 TWD97">🗑 清除全部控制點</button>${tw ? '<span style="color:var(--text-muted);font-size:10.5px;">專案座標像 TWD97：比例固定 1</span>' : ''}</div>${res}`;
  };
}
function v128CtlClear() {
  const n = (state.dzCtrl || []).filter(c => c && Object.keys(c).length).length; if (!n) return;
  if (!confirm(`刪除全部 ${n} 個控制點？\n刪除後專案座標直接當 TWD97，底圖與線上 DEM 依原座標疊合（地形與設計不會移動）。`)) return;
  try { pushUndoSnapshot(); } catch (e) { }
  state.dzCtrl = [{}, {}]; V128.free = false; ctlChanged(); updateStatus('🗑 已清除全部控制點：專案座標直接當 TWD97。');
}
function v128Bil(Gd, x, y) {
  const i = (x - Gd.x0) / Gd.dx, j = (y - Gd.y0) / Gd.dy, i0 = Math.floor(i), j0 = Math.floor(j); if (i0 < 0 || j0 < 0 || i0 >= Gd.nx - 1 || j0 >= Gd.ny - 1) return NaN;
  const a = i - i0, b = j - j0, z = (ii, jj) => Gd.z[jj * Gd.nx + ii], z00 = z(i0, j0), z10 = z(i0 + 1, j0), z01 = z(i0, j0 + 1), z11 = z(i0 + 1, j0 + 1);
  if (![z00, z10, z01, z11].every(Number.isFinite)) return NaN; return (z00 * (1 - a) + z10 * a) * (1 - b) + (z01 * (1 - a) + z11 * a) * b;
}
function v128DemStat(Gd, P, f) {   // P＝[{x,y,z}]、f＝專案座標→TWD97；回傳 {n, mean, sd}
  let n = 0, s = 0, s2 = 0; P.forEach(p => { const t = f(p.x, p.y), d = Number.isFinite(t.E) ? p.z - v128Bil(Gd, t.E, t.N) : NaN; if (!Number.isFinite(d)) return; n++; s += d; s2 += d * d; });
  if (n < 3) return { n, mean: NaN, sd: NaN }; const m = s / n; return { n, mean: m, sd: Math.sqrt(Math.max(0, s2 / n - m * m)) };
}
function v128DemEval(Gd) {   // 依 DEM 格網評估：原座標、目前套合、原座標最佳平移
  const all = (state.points || []).filter(p => Number.isFinite(p.x) && Number.isFinite(p.y) && Number.isFinite(p.z) && Math.abs(p.z) > 0.5), st = Math.max(1, Math.ceil(all.length / 1500)), P = all.filter((p, i) => i % st === 0);
  const raw = v128DemStat(Gd, P, (x, y) => ({ E: x, N: y })), G = dzGeo(), cur = G.ok ? v128DemStat(Gd, P, G.f) : null;
  let best = { dx: 0, dy: 0, sd: raw.sd };
  for (let dx = -200; dx <= 200; dx += 20) for (let dy = -200; dy <= 200; dy += 20) { const r = v128DemStat(Gd, P, (x, y) => ({ E: x + dx, N: y + dy })); if (r.n >= raw.n * 0.8 && r.sd < best.sd - 1e-9) best = { dx, dy, sd: r.sd }; }
  const near = Math.hypot(best.dx, best.dy) <= 40, ok = Number.isFinite(raw.sd) && near && raw.sd < 15;
  const curWorse = cur && Number.isFinite(cur.sd) && cur.sd > raw.sd + 1;
  let html = `測點 ${raw.n} 點與 DEM（SRTM 約 30 m）比對：<b>專案原座標</b> 高差標準差 ${v128F(raw.sd, 1)} m`;
  if (cur) html += `；<b>目前控制點套合</b> ${v128F(cur.sd, 1)} m`;
  html += `；原座標最佳平移 E${best.dx >= 0 ? '+' : ''}${best.dx}、N${best.dy >= 0 ? '+' : ''}${best.dy} m（${v128F(best.sd, 1)} m）。<br>`;
  if (ok) html += `✔ <b>專案座標已是 TWD97</b>（最佳平移在 DEM 解析度內），建議不用控制點${(state.dzCtrl || []).some(c => c && Number.isFinite(c.px)) ? '：可按「🗑 清除全部控制點」' : ''}。${curWorse ? '<br>⚠ 目前控制點讓吻合度變差，很可能有點點錯。' : ''}`;
  else html += `⚠ 專案原座標與 DEM 不太吻合${near ? '' : `（最佳平移 ${Math.hypot(best.dx, best.dy).toFixed(0)} m）`}，專案座標可能不是 TWD97，需要控制點套合。`;
  return { ok, raw, cur, best, html };
}
async function v128DemCheck() {
  const B = ctlBox(); if (!B) { updateStatus('⚠ 沒有測點，無法用 DEM 檢查'); return; }
  if (!ctlLooksTW((B.x0 + B.x1) / 2, (B.y0 + B.y1) / 2)) { V128.dem = { ok: false, html: '⚠ 專案座標不在台灣 TWD97 範圍內，一定要用控制點套合。' }; ctlUI(); return; }
  const btn = document.getElementById('v128DemBtn'); if (btn) { btn.disabled = true; btn.textContent = '⏳ 下載 DEM 比對中…'; }
  try {
    const pad = 260, box = { x0: B.x0 - pad, y0: B.y0 - pad, x1: B.x1 + pad, y1: B.y1 + pad, inside: () => true };
    const Gd = await dnetTerrGrid(box); V128.dem = v128DemEval(Gd);
    updateStatus(V128.dem.ok ? '✔ DEM 檢查：專案座標已是 TWD97，建議不用控制點。' : '⚠ DEM 檢查：專案原座標與 DEM 不吻合，請用控制點套合。');
  } catch (e) { console.warn(e); V128.dem = { ok: false, html: '⚠ 無法下載 DEM：' + v128Esc(e.message || e) + '（請確認網路）' }; }
  ctlUI();
}
if (typeof ctlMapPick === 'function') {
  const _mp = ctlMapPick;
  ctlMapPick = function (k) {
    const r = _mp.apply(this, arguments);
    try {
      const ov = document.getElementById('ctlMapOv'), ok = ov && ov.querySelector('#ctlOk'), M = CTL.map; if (!ok || !M) return r;
      const h = ok.onclick;
      ok.onclick = function () {
        if (M.pick && v128TW()) {
          const d = ctlOutDist(ctlBox(), M.pick.E, M.pick.N);
          if (d > 50 && !confirm(`這個位置在測量範圍外約 ${d.toFixed(0)} m。\n專案座標已像 TWD97，控制點應該點在工地裡、紫色◇旁的同一個地物上。\n\n仍要套用這個位置嗎？`)) return;
        }
        return h.apply(this, arguments);
      };
    } catch (e) { console.warn(e); }
    return r;
  };
}

/* ---------------- 健康檢查（載入、存檔時） ---------------- */
function v128HcItems() {   // 專案健康檢查項目（同時放進 ✔ 檢核清單）
  const out = [], add = (sev, cat, obj, msg, go) => out.push({ sev, cat, obj, msg, go: go || null, hc: true });
  // 控制點：專案座標像 TWD97 時，真實座標與原座標差 >5 m、或在測量範圍外
  try {
    if (v128TW()) {
      const B = ctlBox();
      (state.dzCtrl || []).forEach((c, k) => {
        if (!c || c.off) return; const d = v128OrigD(c); if (!Number.isFinite(d)) return; const T = dzCtrlTW(c), od = ctlOutDist(B, T.E, T.N);
        if (od > 50) add('warn', '基本資料', '控制點' + (k + 1), `真實座標在測量範圍外約 ${od.toFixed(0)} m（與專案原座標差 ${d.toFixed(1)} m），可能點錯；專案座標已像 TWD97，通常不需要控制點`, { tab: 'tab-dz', view: '2D' });
        else if (d > 5) add('warn', '基本資料', '控制點' + (k + 1), `真實座標與專案原座標差 ${d.toFixed(1)} m（>5 m），可能點錯`, { tab: 'tab-dz', view: '2D' });
      });
      const G = dzGeo(); if (G.ok && Math.abs(G.s - 1) > 0.02) add('warn', '基本資料', '控制點', `套合比例 ${G.s.toFixed(4)}（專案座標像 TWD97，應為 1），底圖會被放大縮小`, { tab: 'tab-dz', view: '2D' });
    }
  } catch (e) { }
  // 結構物重複放置（同型式、樁號差 <0.5 m、偏移差 <0.5 m）
  try {
    const S = (state.structs || []).filter(s => !s.par);
    for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
      const a = S[i], b = S[j]; if (a.type !== b.type || (a.ot || '') !== (b.ot || '')) continue;
      if (Math.abs((+a.sta || 0) - (+b.sta || 0)) < 0.5 && Math.abs((+a.off || 0) - (+b.off || 0)) < 0.5) add('warn', '數量', `${a.name || '結構物'}／${b.name || '結構物'}`, `兩座同型式結構物放在同一位置（${formatStation(+a.sta || 0)}），數量會重複計算`, { tab: 'tab-earth', card: 'stCard', sel: () => stSelect(state.structs.indexOf(a)), sta: +a.sta || 0, view: '2D' });
    }
  } catch (e) { }
  // 護岸：整段都被其他段取代（多半是誤加）
  try {
    (state.revs || []).forEach((rv, i) => {
      const ov = rv._ovl || []; if (!ov.length) return; const L = rvLim(rv);
      if (v128OvlAll(rv)) add('warn', '護岸', rvName(rv), `整段被「${[...new Set(ov.map(z => rvName(z.by)))].join('、')}」蓋住，畫面看不到、不計數量（可能是誤加，請刪除或改起迄）`, { tab: 'tab-earth', card: 'rvCard', sel: () => rvSel(i), sta: (L.a + L.b) / 2, view: '2D' });
    });
  } catch (e) { }
  return out;
}
if (typeof chkCollect === 'function') {
  const _ck = chkCollect;
  chkCollect = function () {
    const out = _ck.apply(this, arguments);
    try {
      out.forEach(x => {
        if (x.cat === '護岸' && /兩段護岸範圍重疊/.test(x.msg)) { x.msg = x.msg.replace('數量會重複計算', '重疊段以起點較後者為準，被蓋住的段落不畫、不計數量'); x.hc = true; }
        if (/地面高|GL/.test(x.msg) && /超出測點/.test(x.msg)) x.hc = true;
        if (x.sev === 'err' && x.cat === '護岸') x.hc = true;
      });
      for (let k = out.length - 1; k >= 0; k--) { const x = out[k], rv = x.cat === '護岸' && (state.revs || []).find(r => rvName(r) === x.obj); if (rv && rv._ovlAll && x.msg === rv._warn) out.splice(k, 1); }
      out.push(...v128HcItems());
    } catch (e) { console.warn(e); }
    return out;
  };
}
function v128Health(why) {
  let items = []; try { items = chkRun(true).map((x, i) => [x, i]).filter(([x]) => x.hc && x.sev !== 'info'); } catch (e) { console.warn(e); }
  V128.hcLast = { why, n: items.length, items: items.map(([x]) => x.cat + '｜' + x.obj + '｜' + x.msg) };
  let el = document.getElementById('v128Hc');
  if (!items.length || V128.hcMute) { if (el) el.remove(); return V128.hcLast; }
  if (!el) { el = document.createElement('div'); el.id = 'v128Hc'; document.body.appendChild(el); }
  el.style.cssText = 'position:fixed;right:14px;bottom:44px;z-index:9000;width:min(420px,calc(100vw - 28px));max-height:46vh;display:flex;flex-direction:column;background:var(--bg-panel,#fff);color:var(--text-main,#111);border:1px solid #d97706;border-left:4px solid #d97706;border-radius:6px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-size:12px;';
  el.innerHTML = `<div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-bottom:1px solid var(--border-dim,#ddd);"><b style="color:#b45309;">⚠ 專案健康檢查（${why === 'save' ? '存檔' : '載入'}）：${items.length} 項要注意</b><span style="flex:1"></span><button class="btn" id="v128HcX" title="關閉">✕</button></div>
    <div style="overflow:auto;padding:4px 8px;line-height:1.5;">${items.map(([x, i]) => `<div class="v128hc-row" data-i="${i}" style="padding:3px 0;border-bottom:1px dashed var(--border-dim,#e5e7eb);${x.go ? 'cursor:pointer;' : ''}" title="${x.go ? '點一下跳到位置' : ''}"><b>${v128Esc(x.obj)}</b>　${v128Esc(x.msg)}</div>`).join('')}</div>
    <div style="display:flex;gap:6px;align-items:center;padding:5px 8px;border-top:1px solid var(--border-dim,#ddd);"><button class="btn" id="v128HcAll">開啟檢核清單</button><label style="font-size:11px;"><input type="checkbox" id="v128HcMute"> 這次開啟不再提醒</label></div>`;
  el.querySelector('#v128HcX').onclick = () => el.remove();
  el.querySelector('#v128HcAll').onclick = () => { el.remove(); chkToggle(true); };
  el.querySelector('#v128HcMute').onchange = e => { V128.hcMute = e.target.checked; };
  el.querySelectorAll('.v128hc-row').forEach(r => r.onclick = () => { try { chkGo(+r.dataset.i); } catch (e) { } });
  return V128.hcLast;
}
if (typeof applyProject === 'function') {
  const _ap = applyProject;
  applyProject = function () {
    V128.free = false; V128.dem = null; const r = _ap.apply(this, arguments);
    clearTimeout(V128.hcT); V128.hcT = setTimeout(() => { try { v128Health('load'); } catch (e) { console.warn(e); } }, 1500);
    return r;
  };
}
if (typeof saveProject === 'function') {
  const _sp = saveProject;
  saveProject = async function () { const r = await _sp.apply(this, arguments); setTimeout(() => { try { v128Health('save'); } catch (e) { } }, 50); return r; };
}
if (typeof ctlUI === 'function') {   // 舊「清除控制點」鈕（不確認、不能復原）由「🗑 清除全部控制點」取代
  const _cu = ctlUI;
  ctlUI = function () { const r = _cu.apply(this, arguments); try { document.querySelectorAll('#dzMapBox button').forEach(b => { if (b.textContent.trim() === '清除控制點' && /dzCtrl=\[\{\},\{\}\]/.test(b.getAttribute('onclick') || '')) b.remove(); }); } catch (e) { } return r; };
}
