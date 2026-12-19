// v12.8：78 控制點、79 專頁地形線＋同岸護岸重疊不重複計量＋新增護岸接在後面、專案健康檢查（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m); const dlg = [];
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => { dlg.push(d.message().slice(0, 40)); (dlg.no ? d.dismiss() : d.accept()); });
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), fs.readFileSync(ENV.DEMO, 'utf8')); await W(3000);
  // 示範專案沒有問題：載入不跳健康檢查卡
  let o = await E(() => ({ hc: V128.hcLast, el: !!document.getElementById('v128Hc'), R: rvTotals('R').lenB, V: rvTotals('R').V, q: state.revs[1]._q ? state.revs[1]._q.V : null }));
  if (!o.hc || o.hc.n !== 0 || o.el) fail('示範專案不應有健康檢查項目 ' + JSON.stringify(o.hc));
  const R0 = o.R, V0 = o.V;
  // ---- 79b：右岸再加一段全線護岸（模擬誤加）→ 被蓋住的右岸護岸1 不計數量、健康檢查列出
  o = await E(() => { state.revs.push(rvNorm({ side: 'R', type: 'grav', s0: 20, s1: 80, p: rvDefaults('R', 'grav') })); RV_SIG = ''; rebuildAlignmentAndSections(); const r1 = state.revs[1], r2 = state.revs[2];
    return { r1q: r1._q, w: r1._warn, all: r1._ovlAll, R: rvTotals('R').lenB, r2: r2._q.lenB, chk: chkCollect().filter(x => x.hc).map(x => x.msg) }; });
  if (o.r1q || !o.all || !/整段.*右岸護岸2/.test(o.w)) fail('79b 整段被蓋應不計 ' + JSON.stringify(o).slice(0, 200));
  if (Math.abs(o.R - o.r2) > 0.01) fail('79b 右岸長度應只算右岸護岸2 ' + o.R + ' ' + o.r2);
  if (!o.chk.some(m => /整段被/.test(m)) || !o.chk.some(m => /不畫、不計數量/.test(m))) fail('79b 檢核 ' + JSON.stringify(o.chk));
  // 部分重疊：右岸護岸2 改 40～80 → 右岸護岸1 只算 20～40
  o = await E(() => { const r2 = state.revs[2]; r2.s0 = 40; RV_SIG = ''; rebuildAlignmentAndSections(); const r1 = state.revs[1];
    return { a: r1._q && r1._q.a, b: r1._q && r1._q.b, len: r1._q && r1._q.lenC, w: r1._warn, R: rvTotals('R').lenC, r2: state.revs[2]._q.lenC, nW: r1._q && r1._q.nW }; });
  if (!o.len || Math.abs(o.b - 40) > 0.05 || Math.abs(o.len - 20) > 0.5 || !/0K\+040～0K\+053/.test(o.w)) fail('79b 部分重疊 ' + JSON.stringify(o));
  if (Math.abs(o.R - (o.len + o.r2)) > 0.01) fail('79b 部分重疊總長 ' + JSON.stringify(o));
  // 專頁：開右岸護岸1，目前樁號不生效 → 跳到生效樁號；在 0K+050 時橫斷面寫提示
  o = await E(async () => { const k = state.sections.findIndex(s => Math.abs(s.sta - 70) < 3); selectStationIndex(k >= 0 ? k : state.sections.length - 2); pgOpen('rv', 1, 'CROSS'); await new Promise(r => setTimeout(r, 400)); const s = state.sections[state.selectedStaIdx].sta;
    const k2 = state.sections.findIndex(x => x.sta > 41 && x.sta < 59); let hint = ''; if (k2 >= 0) { V128.lastHint = ''; selectStationIndex(k2); requestRedraw(); await new Promise(r => setTimeout(r, 300)); hint = V128.lastHint; }
    const ban = (document.getElementById('v128PgOvl') || {}).textContent || ''; pgClose(); return { s, act: rvActive('R', s) === state.revs[1], hint, k2, ban }; });
  if (!o.act) fail('79b 專頁應跳到生效樁號 ' + JSON.stringify(o));
  if (o.k2 >= 0 && !/被「右岸護岸2」取代/.test(o.hint)) fail('79b 橫斷面提示 ' + JSON.stringify(o));
  if (!/取代/.test(o.ban)) fail('79b 專頁警告列 ' + o.ban);
  // 新增護岸：右岸已無空檔 → 接在最後一段之後，不重疊
  o = await E(() => { state.revs.splice(2, 1); state.revs[1].s0 = null; state.revs[1].s1 = null; RV_SIG = ''; rebuildAlignmentAndSections(); const n0 = state.undoStack.length; rvAdd('R');
    const a = state.revs[1], c = state.revs[2]; return { a: [rvLim(a).a, rvLim(a).b], c: [rvLim(c).a, rvLim(c).b], ov: rvOverlaps(c).length, und: state.undoStack.length - n0, cq: !!c._q, aq: !!a._q }; });
  if (o.ov || Math.abs(o.a[1] - o.c[0]) > 0.01 || o.und !== 1 || !o.cq || !o.aq) fail('79b 新增接在後面 ' + JSON.stringify(o));
  o = await E(() => { undoLastAction(); return { n: state.revs.length, s1: state.revs[1].s1 }; });
  if (o.n !== 2 || o.s1 !== null) fail('79b 新增一步復原 ' + JSON.stringify(o));
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), fs.readFileSync(ENV.DEMO, 'utf8')); await W(2500);
  o = await E(() => ({ R: rvTotals('R').lenB, V: rvTotals('R').V })); if (Math.abs(o.R - R0) > 1e-6 || Math.abs(o.V - V0) > 1e-6) fail('沒重疊的專案數量不應變 ' + JSON.stringify(o));
  // ---- 79a 專頁顯示地形線：關掉時橫斷面不畫地面線
  o = await E(async () => { pgOpen('rv', 0, 'CROSS'); await new Promise(r => setTimeout(r, 400)); let n = 0; const _d = demStrokeGround; const cv = document.createElement('canvas').getContext('2d');
    pgTopo(true); const on = v128HideGround(); pgTopo(false); const off = v128HideGround(); pgTopo(true); pgClose(); return { on, off, outside: v128HideGround() }; });
  if (o.on || !o.off || o.outside) fail('79a ' + JSON.stringify(o));
  // ---- 78 控制點（模擬專案座標像 TWD97）
  o = await E(() => { window.__raw = ctlRawOK; ctlRawOK = () => true; const p = state.points[10], q = state.points[200];
    state.dzCtrl = [{ px: p.x, py: p.y, mode: 'tw', E: p.x + 1.2, N: p.y - 0.8 }, { px: q.x, py: q.y, mode: 'tw', E: q.x - 180, N: q.y + 20 }]; state.dzBm.fix1 = false; CTL.key = ''; ctlChanged();
    const G = dzGeo(), D = ctlDiag(), T = ctlTableHTML(), S = ctlSummaryHTML(), H = v128HcItems().map(x => x.obj + ' ' + x.msg);
    return { fix: ctlFix(), gfix: G.fix, bad: D.bad, msg: D.msg.join('|'), od: (T.match(/原座標差<br>[\d.]+ m/g) || []).join(','), sus: (T.match(/class="ctl-sus"/g) || []).length, btn: /v128DemBtn/.test(S) && /v128ClrBtn/.test(S), H }; });
  if (!o.fix || !o.gfix) fail('78a 像 TWD97 應固定比例 1 ' + JSON.stringify(o));
  if (o.bad.join() !== '1' || !/點2 真實座標與專案原座標差/.test(o.msg) || /彼此距離一致/.test(o.msg)) fail('78b 診斷 ' + JSON.stringify(o));
  if (o.od !== '原座標差<br>1.44 m,原座標差<br>181.11 m' || o.sus !== 1) fail('78b 誤差欄 ' + o.od + ' ' + o.sus);
  if (!o.btn) fail('78c 按鈕');
  if (!o.H.some(x => /控制點2.*測量範圍外/.test(x))) fail('健康檢查應列控制點2 ' + JSON.stringify(o.H));
  // 取消比例固定：要確認（按取消＝不變；按確定＝只本次、不存檔）
  dlg.no = true; o = await E(() => { ctlSetFix(false); return ctlFix(); }); dlg.no = false;
  if (!o) fail('78a 確認按取消後應仍固定');
  o = await E(() => { ctlSetFix(false); const f = ctlFix(); const d = collectProject().data; return { f, saved: JSON.stringify(d.dz || {}).includes('"fix1":false') }; });
  if (o.f) fail('78a 確認後應取消固定');
  o = await E(() => { const t = collectProject(); applyProject(t, 're.tcproj'); return 1; }); await W(2000);
  o = await E(() => { ctlRawOK = () => true; CTL.key = ''; return ctlFix(); }); if (!o) fail('78a 重開專案應恢復固定（不記住取消）');
  // DEM 檢查：用三角網假造 DEM 格網（原座標吻合／點錯的控制點讓吻合度變差）
  o = await E(() => { const B = ctlBox(), dx = 5, nx = Math.floor((B.x1 - B.x0 + 500) / dx) + 1, ny = Math.floor((B.y1 - B.y0 + 500) / dx) + 1, x0 = B.x0 - 250, y0 = B.y0 - 250, z = new Float32Array(nx * ny).fill(NaN);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const v = sampleTINElevationRobust(x0 + i * dx, y0 + j * dx); if (Number.isFinite(v)) z[j * nx + i] = v; }
    const R = v128DemEval({ x0, y0, dx, dy: dx, nx, ny, z }); return { ok: R.ok, sd: R.raw.sd, best: R.best, cur: R.cur && R.cur.sd, html: R.html }; });
  if (!o.ok || !(o.sd < 1) || o.best.dx || o.best.dy || !/已是 TWD97/.test(o.html)) fail('78c DEM 評估 ' + JSON.stringify(o));
  // 清除全部控制點
  o = await E(() => { v128CtlClear(); return { n: state.dzCtrl.filter(c => c && Number.isFinite(c.px)).length, len: state.dzCtrl.length }; });
  if (o.n || o.len !== 2) fail('78c 清除 ' + JSON.stringify(o));
  // 地圖點選在測量範圍外 >50 m：套用前提醒（按取消不套用）
  o = await E(async () => { const p = state.points[10]; state.dzCtrl[0] = { px: p.x, py: p.y }; ctlMapPick(0); await new Promise(r => setTimeout(r, 50));
    const M = CTL.map; if (!M) return { err: 'no map' }; const B = ctlBox(); M.pick = { E: B.x0 - 300, N: B.y0 }; window.__nd = 0; return { ok: 1 }; });
  if (o.err) fail('78d ' + o.err);
  else { dlg.length = 0; dlg.no = true; await E(() => document.querySelector('#ctlOk').onclick()); dlg.no = false;
    o = await E(() => ({ E: state.dzCtrl[0].E, open: !!document.getElementById('ctlMapOv') }));
    if (!dlg.some(m => /測量範圍外/.test(m)) || Number.isFinite(o.E) || !o.open) fail('78d 範圍外應提醒且不套用 ' + JSON.stringify(o) + dlg);
    await E(() => { const M = CTL.map, B = ctlBox(); M.pick = { E: (B.x0 + B.x1) / 2, N: (B.y0 + B.y1) / 2 }; document.querySelector('#ctlOk').onclick(); });
    o = await E(() => ({ E: state.dzCtrl[0].E, open: !!document.getElementById('ctlMapOv') })); if (!Number.isFinite(o.E) || o.open) fail('78d 範圍內應直接套用 ' + JSON.stringify(o)); }
  await E(() => { ctlRawOK = window.__raw; state.dzCtrl = [{}, {}]; ctlChanged(); });
  // ---- 健康檢查卡：載入有問題的專案會跳出、可點列跳位置、可關
  o = await E(async () => { const d = collectProject(); d.data.revs = (d.data.revs || []).concat([{ side: 'R', type: 'grav', s0: null, s1: null }]); applyProject(d, 'bad.tcproj'); await new Promise(r => setTimeout(r, 2600));
    const el = document.getElementById('v128Hc'); const rows = el ? el.querySelectorAll('.v128hc-row').length : 0; if (el) el.querySelector('.v128hc-row').click(); const x = el && el.querySelector('#v128HcX'); if (x) x.click(); return { rows, gone: !document.getElementById('v128Hc'), last: V128.hcLast }; });
  if (!o.rows || !o.gone) fail('健康檢查卡 ' + JSON.stringify(o));
  o = await E(async () => { V128.hcMute = false; const r = v128Health('save'); const el = document.getElementById('v128Hc'); const t = el ? el.textContent : ''; el && el.remove(); return { n: r.n, save: /存檔/.test(t) }; });
  if (!o.n || !o.save) fail('存檔健康檢查 ' + JSON.stringify(o));
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close();
})();
