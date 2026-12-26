// v12.1 回歸：62 曲型副壩／原圖壩依護岸實際位置截斷（壩前後移、左右移、改 e、復原）、61 控制點表 e－樁號折線圖
const ENV = require('./env.cjs'); const fs = require('fs'); const { chromium } = require('playwright');
const fails = []; const fail = m => { fails.push(m); console.log('FAIL', m); }, ok = (c, m) => { if (!c) fail(m); else console.log('ok', m); };
(async () => {
  const b = await chromium.launch(); const errs = [];
  const open = async (w) => { const pg = await b.newPage({ viewport: { width: w, height: 900 } }); pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
    await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.setItem('dizhu.v129fit', '0') } catch (e) { } }); await pg.goto(ENV.URL); await pg.waitForTimeout(1500); return pg; };
  /* ---- 62 截斷 ---- */
  let pg = await open(1400); const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  await E(() => loadDemoTerrain()); await W(800);
  const cut = () => E(() => state.revs.map(rv => { const p = rvPiecesInfo(rv); return p.length === 2 ? [+p[0].b.toFixed(2), +p[1].a.toFixed(2)] : null; }));
  const body = () => E(() => { const st = state.structs[0], P = sltRun(st).P, F = TCO_S.cdam.geo.frame(P); return state.revs.map(rv => { const s = st.sta, X = (rvSg(rv) * rvERaw(rv, s, rvEDefAt(s)) * st.dir - (st.p.off || 0)) * 100, U = v121Cross(F, X); return [+(st.sta + st.dir * Math.min(...U) / 100).toFixed(2), +(st.sta + st.dir * Math.max(...U) / 100).toFixed(2)]; }); });
  await E(() => { stAdd(80, 'sill'); state.structSel = 0; sltSetType('cdam'); rvAdd('L', 40, 130); rvAdd('R', 40, 130); rebuildAlignmentAndSections(); }); await W(500);
  const c0 = await cut(), b0 = await body(); console.log('cut', JSON.stringify(c0), 'body', JSON.stringify(b0));
  ok(c0[0] && Math.abs(c0[0][0] - b0[0][0]) < 0.3 && Math.abs(c0[0][1] - b0[0][1]) < 0.3, '62 截斷在弧身上下游面（不是翼牆 0K+089）');
  ok(c0[0][0] < 80 && c0[0][1] > 80, '62 截斷區包住壩軸 0K+080');
  await E(() => { const st = state.structs[0]; pushUndoSnapshot(); st.sta = 95; st._gk = null; ST_SIG = ''; RV_ZDIRTY = true; rebuildAlignmentAndSections(); }); await W(300);
  const c1 = await cut(); ok(Math.abs(c1[0][0] - c0[0][0] - 15) < 0.05, '62 壩沿里程移 15 m 截斷跟著移 ' + JSON.stringify(c1));
  await E(() => undoLastAction()); await W(300);
  const c2 = await cut(); ok(JSON.stringify(c2) === JSON.stringify(c0), '62 Ctrl+Z 截斷還原');
  await E(() => { const st = state.structs[0]; st.p.off = 6; st._gk = null; ST_SIG = ''; RV_ZDIRTY = true; rebuildAlignmentAndSections(); }); await W(300);
  const c3 = await cut(); ok(c3[0][0] !== c0[0][0] && c3[1][0] !== c0[1][0] && c3[0][0] !== c3[1][0], '62 壩左右移 → 兩岸截斷各自改變 ' + JSON.stringify(c3));
  await E(() => { const st = state.structs[0]; st.p.off = 0; st._gk = null; ST_SIG = ''; RV_ZDIRTY = true; const rv = state.revs[0]; rv.e0 = rv.e1 = 10; RV_SIG = ''; rebuildAlignmentAndSections(); }); await W(300);
  const c4 = await cut(), b4 = await body(); ok(c4[0][0] !== c0[0][0] && JSON.stringify(c4[1]) === JSON.stringify(c0[1]) && Math.abs(c4[0][0] - b4[0][0]) < 0.3, '62 改左岸 e → 只有左岸截斷變、且貼弧身 ' + JSON.stringify(c4));
  await E(() => { const rv = state.revs[0]; rv.cps = [{ s: 70, e: 6 }, { s: 85, e: 12 }]; RV_SIG = ''; rebuildAlignmentAndSections(); }); await W(300);
  const c5 = await cut(); ok(c5[0][0] !== c4[0][0], '62 加控制點 → 截斷跟著 ' + JSON.stringify(c5));
  ok((await E(() => buildFullDXF().length)) > 1e5, '62 DXF 正常');
  // 原圖型式直線壩不受影響（steel）
  await E(() => { state.structs = []; state.revs.forEach(r => { r.cps = []; r.e0 = r.e1 = null; }); stAdd(80, 'sill'); state.structSel = 0; sltSetType('steel'); RV_ZDIRTY = true; RV_SIG = ''; rebuildAlignmentAndSections(); }); await W(300);
  ok(JSON.stringify(await cut()) === JSON.stringify([[77.35, 82.65], [77.35, 82.65]]), '62 鋼構壩截斷與 v12.0 相同');
  await pg.close();
  /* ---- 61 折線圖 ---- */
  for (const w of [1920, 1000]) {
    pg = await open(w); const E2 = (f, a) => pg.evaluate(f, a);
    const P = fs.existsSync(ENV.PROJ) ? ENV.PROJ : ENV.DEMO;
    await E2(t => applyProject(JSON.parse(t), 'u.tcproj'), fs.readFileSync(P, 'utf8')); await pg.waitForTimeout(3000);
    await E2(() => { setViewMode('2D'); const rv = state.revs[0], L = rvLim(rv); rv.cps = []; for (let k = 1; k <= 12; k++) { const s = L.a + (L.b - L.a) * k / 13; rv.cps.push({ s: +s.toFixed(2), e: +(rvAt(rv, s, rvEDefAt(s)).e - rvWiden(rv, s) + (k % 3) * 0.6).toFixed(3) }); } rv._pck = null; RV_SIG = ''; rebuildAlignmentAndSections(); rvSel(0); v119CpOpen(); });
    await pg.waitForTimeout(900);
    const I = await E2(() => { const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'), ch = pg.querySelector('.v121-ch'); return { wide: pg.clientWidth >= 760, ch: !!ch, wrap: !!pg.querySelector('.v121-wrap'), pts: pg.querySelectorAll('.v121-ch circle.v121-p').length, open: ch && ch.open }; });
    ok(I.ch && I.pts === 12, `61 [${w}] 折線圖 12 點`); ok(I.wrap === I.wide, `61 [${w}] 寬時在表右／窄時在表上`); ok(I.open, `61 [${w}] 預設展開`);
    if (!I.open) { await pg.locator('#v83Drawer .v121-ch summary').click(); await pg.waitForTimeout(200); }
    await pg.locator('#v83Drawer .v121-ch circle[data-k="3"]').click(); await pg.waitForTimeout(300);
    const p = await E2(() => [document.activeElement.dataset.v119cp, V120.foc, document.querySelector('#v83Drawer tr[data-k="3"]').classList.contains('v120-on'), document.querySelector('#v83Drawer .v121-ch circle[data-k="3"]').classList.contains('on')]);
    ok(JSON.stringify(p) === '["3|e",3,true,true]', `61 [${w}] 點圖上點 → 表格該列焦點、圖面同點亮 ` + JSON.stringify(p));
    const y0 = await E2(() => document.querySelector('#v83Drawer .v121-ch circle[data-k="3"]').getAttribute('cy'));
    await E2(() => rvCpSet(3, 'e', String(state.revs[0].cps[3].e + 2))); await pg.waitForTimeout(800);
    const y1 = await E2(() => document.querySelector('#v83Drawer .v121-ch circle[data-k="3"]').getAttribute('cy'));
    ok(+y1 < +y0, `61 [${w}] 改 e 後圖上點跟著移 ${y0}→${y1}`);
    await pg.locator('#v83Drawer .v121-ch circle[data-k="5"]').hover(); await pg.waitForTimeout(200);
    ok((await E2(() => V120.hov)) === 5, `61 [${w}] 圖上懸停 → 平面同點亮`);
    await pg.close();
  }
  console.log(errs.length ? errs.join('\n') : 'noerr'); if (fails.length || errs.length) process.exitCode = 1; await b.close();
})();
