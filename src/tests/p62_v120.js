// v12.0 回歸：59 平面控制點不標文字（懸停／表格選取才標）、60 控制點表緊湊多欄＋捲到目前樁號
const ENV = require('./env.cjs'); const fs = require('fs'); const { chromium } = require('playwright');
const fails = []; const fail = m => { fails.push(m); console.log('FAIL', m); }, ok = (c, m) => { if (!c) fail(m); else console.log('ok', m); };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })) } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1500);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const P = fs.existsSync(ENV.PROJ) ? ENV.PROJ : ENV.DEMO;
  await E(t => applyProject(JSON.parse(t), 'u.tcproj'), fs.readFileSync(P, 'utf8')); await W(3000);
  // 準備：第一段護岸放 30 個控制點
  await E(() => { setViewMode('2D'); const rv = state.revs[0], L = rvLim(rv); rv.cps = []; for (let k = 1; k <= 30; k++) { const s = L.a + (L.b - L.a) * k / 31; rv.cps.push({ s: +s.toFixed(2), e: +(rvAt(rv, s, rvEDefAt(s)).e - rvWiden(rv, s)).toFixed(3) }); } rv._pck = null; RV_SIG = ''; rebuildAlignmentAndSections(); rvSel(0); });
  await W(1200);
  // 讓 30 點都在畫面內
  await E(() => { const rv = state.revs[0], P2 = rv.cps.map(c => rvCpPt(rv, c)).filter(Boolean); const xs = P2.map(p => p.x), ys = P2.map(p => p.y); state.cam2D.cx = P2[4].x; state.cam2D.cy = P2[4].y; state.cam2D.scale = Math.max(state.cam2D.scale, 6); requestRedraw(); });
  await W(800);
  const spy = () => E(async () => { const C = CanvasRenderingContext2D.prototype, f0 = C.fillText, T = []; C.fillText = function (t) { if (/^控\d+ /.test(String(t))) T.push(String(t)); return f0.apply(this, arguments); }; requestRedraw(); await new Promise(r => setTimeout(r, 400)); C.fillText = f0; return T; });
  const t0 = await spy(); ok(t0.length === 0, '59 選取護岸時平面不畫控制點文字 ' + t0.length);
  // 懸停：移到第 5 點上 → 只標那一點
  const q = await E(() => { const rv = state.revs[0], hp = rvCpPt(rv, rv.cps[4]), s = worldToScreen2D(hp.x, hp.y), r = document.getElementById('cadCanvas').getBoundingClientRect(); return { x: r.left + s.x, y: r.top + s.y, in: s.x > 0 && s.y > 0 && s.x < r.width && s.y < r.height }; });
  ok(q.in, '59 測試點在畫面內');
  await pg.mouse.move(q.x, q.y); await W(300);
  const t1 = await spy(); ok(t1.length === 1 && /^控5 /.test(t1[0]), '59 懸停才顯示該點標籤 ' + JSON.stringify(t1));
  await pg.mouse.move(q.x + 120, q.y + 120); await W(300);
  const t2 = await spy(); ok(t2.length === 0, '59 移開後標籤消失 ' + t2.length);
  // 拖曳仍可用（點仍可點中）
  const hit = await E(q => { const r = document.getElementById('cadCanvas').getBoundingClientRect(); const h = v109RvHandleHit(q.x - r.left, q.y - r.top); return h && h.t === 'cp' ? h.k : -1; }, q);
  ok(hit === 4, '59 點選判定不變 ' + hit);
  const e0 = await E(() => state.revs[0].cps[4].e);
  await pg.mouse.move(q.x, q.y); await pg.mouse.down(); await pg.mouse.move(q.x + 8, q.y + 8, { steps: 4 }); const td = await spy(); await pg.mouse.up(); await W(1200);
  const e1 = await E(() => state.revs[0].cps[4].e); ok(Math.abs(e1 - e0) > 0.01 && td.some(t => /^控5 /.test(t)), `59 拖曳可移動且拖曳中顯示標籤 e ${e0}→${e1} ${JSON.stringify(td)}`);
  await E(() => undoLastAction()); await W(1200);
  // 60 多欄
  await E(() => { state.selectedStaIdx = state.sections.findIndex(s => s.sta >= state.revs[0].cps[25].s); v119CpOpen(); }); await W(800);
  const m = await E(() => { const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'), tb = [...pg.querySelectorAll('.v120-cp table')], tr = pg.querySelector('.v120-cp tbody tr'), nr = pg.querySelector('tr.v120-near'), pr = pg.getBoundingClientRect(), r = nr && nr.getBoundingClientRect();
    return { w: pg.clientWidth, cols: tb.length, rh: tr ? tr.offsetHeight : 0, rows: tb.map(t => t.tBodies[0].rows.length), first: tb.map(t => +t.tBodies[0].rows[0].dataset.k), near: nr ? +nr.dataset.k : -1, nearVis: !!r && r.top >= pr.top && r.bottom <= pr.bottom }; });
  console.log('cols', JSON.stringify(m));
  ok(m.cols >= 2 && m.cols === Math.floor((m.w - 6) / 310), '60 依寬度分欄 ' + m.cols);
  ok(m.rh > 0 && m.rh <= 26, '60 列高緊湊 ' + m.rh);
  ok(m.rows.reduce((a, c) => a + c, 0) === 30 && m.first.every((k, i) => i === 0 || k > m.first[i - 1]) && m.first[1] === m.rows[0], '60 先上下再左右 ' + JSON.stringify(m.first));
  ok(m.near === 25 && m.nearVis, '60 開啟時捲到目前樁號附近的點 ' + m.near);
  // 表格選取某點：圖上只亮該點並標籤
  await pg.locator('#v83Drawer input[data-v119cp="12|e"]').click(); await W(300);
  const t3 = await spy(); ok(t3.length === 1 && /^控13 /.test(t3[0]), '59 表格選取 → 圖上只標該點 ' + JSON.stringify(t3));
  ok(await E(() => !!document.querySelector('#v83Drawer tr.v120-on[data-k="12"]')), '60 選取列反亮');
  // 改 e＋Tab 仍正常（v11.9 56）
  await pg.keyboard.press('Control+A'); await pg.keyboard.type('9.5'); await pg.keyboard.press('Tab'); await W(1500);
  const tb = await E(() => ({ e: state.revs[0].cps[12].e, a: document.activeElement.tagName, cp: document.activeElement.dataset ? document.activeElement.dataset.v119cp : null, cols: document.querySelectorAll('#v83Drawer .v120-cp table').length }));
  ok(tb.e === 9.5 && tb.cols === m.cols, '60 多欄中改 e 正常 ' + JSON.stringify(tb));
  // 視窗變窄 → 欄數變少
  await pg.locator('#cadCanvas').click({ position: { x: 5, y: 5 } }).catch(() => { }); await pg.setViewportSize({ width: 1000, height: 800 }); await W(1200);
  const c2 = await E(() => document.querySelectorAll('#v83Drawer .v120-cp table').length); ok(c2 < m.cols && c2 >= 1, '60 變窄重排 ' + m.cols + '→' + c2);
  await pg.screenshot({ path: ENV.OUT + '/p62_v120.png' });
  ok(!errs.length, '無頁面錯誤 ' + errs.join('|'));
  console.log(fails.length ? 'FAILED ' + fails.length : 'noerr'); await b.close();
})();
