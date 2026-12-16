// v11.9 回歸：53 檢核範圍、54 置中／建議 R 後保留樁號、55 控制點表（下方資料表）＋專頁手風琴、56 專頁改值不跳＋Tab、57 背填坡預設 0、58 按鈕名稱
const ENV = require('./env.cjs'); const fs = require('fs'); const { chromium } = require('playwright');
const fails = []; const fail = m => { fails.push(m); console.log('FAIL', m); }, ok = (c, m) => { if (!c) fail(m); else console.log('ok', m); };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1366, height: 768 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })) } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1500);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const P = fs.existsSync(ENV.PROJ) ? ENV.PROJ : ENV.DEMO;
  await E(t => applyProject(JSON.parse(t), 'u.tcproj'), fs.readFileSync(P, 'utf8')); await W(3000);
  // 57
  const g = await E(() => ({ g: state.revs.map(r => r.p.g), def: [TC_COMMON_DEF.g, RV_DEF.g], flag: collectProject().data.v119g }));
  ok(g.g.every(v => v === 0) && g.def[0] === 0 && g.def[1] === 0 && g.flag === 1, '57 背填坡舊預設 0.05→0、預設 0、存檔標記 ' + JSON.stringify(g));
  const g2 = await E(async () => { state.revs[0].p.g = 0.05; const d = collectProject(); applyProject(d, 'x.tcproj'); await new Promise(r => setTimeout(r, 2500)); return state.revs[0].p.g; });
  ok(g2 === 0.05, '57 新版存的 0.05（使用者自訂）重開保留 ' + g2);
  await E(async () => { state.revs[0].p.g = 0; rebuildAlignmentAndSections(); });
  // 53
  const c = await E(() => { const ck = chkRun(); return { rv: ck.filter(x => /穩定|手冊規定/.test(x.msg) && x.cat === '護岸').length, sh: stQtyBook().sheets.map(s => s.name), keep: ['rwg', 'rwsg', 'rwc'].every(t => WC_TYPES.includes(t)), grav: WC_TYPES.includes('grav'),
    rr: ruleRev({ type: 'grav', p: { D: 0.5, n: 0.5 } }).length, rs: ruleStruct({ type: 'sill', sty: 'gen', p: { h2: 1.5 } }).length, rd: ruleStruct({ type: 'dam', p: { h2: 6, h3: 0.5, d1: 1 } }).length,
    v97: v97Checks({ type: 'blk' }).length }; });
  ok(c.rv === 0 && !c.sh.includes('擋土牆穩定') && c.keep && !c.grav && c.rr === 0 && c.rs === 0 && c.rd > 0 && c.v97 === 0, '53 護岸／固床工／護欄不檢核、壩與擋土牆保留 ' + JSON.stringify(c));
  // 擋土牆仍有檢核
  const w = await E(async () => { const rv = state.revs[0], t0 = rv.type; rvSel(0); const sel = document.querySelector('[data-rv="type"]'); rvSetType ? 0 : 0; pushUndoSnapshot(); rv.type = 'rwg'; RV_SIG = ''; rebuildAlignmentAndSections(); await new Promise(r => setTimeout(r, 1500));
    const R = wcIs(rv) ? wcCalc(rv) : null, sh = stQtyBook().sheets.map(s => s.name); undoLastAction(); rv.type = t0; RV_SIG = ''; rebuildAlignmentAndSections(); await new Promise(r => setTimeout(r, 1500)); return { R: !!R, sh: sh.includes('擋土牆穩定') }; });
  ok(w.R && w.sh, '53 擋土牆仍做穩定檢核 ' + JSON.stringify(w));
  // 58
  await E(() => { rvSel(0); setViewMode('2D'); }); await W(800);
  const lb = await E(() => [...document.querySelectorAll('button')].filter(b => b.onclick && /v103CenterOpen/.test(b.getAttribute('onclick') || '')).map(b => b.textContent.trim()));
  ok(lb.length >= 1 && lb.every(t => t === '⇔ 中心線置中'), '58 置中按鈕名稱 ' + JSON.stringify(lb));
  await E(() => v105CenHint()); await W(200);
  ok(await E(() => /⇔ 中心線置中/.test((document.getElementById('v105CenHint') || {}).textContent || '')), '58 調 e 提示鈕名稱');
  await E(() => { const d = document.getElementById('v105CenHint'); if (d) d.remove(); });
  // 54 置中
  const r54 = await E(async () => { setViewMode('CROSS'); await new Promise(r => setTimeout(r, 400)); const k = Math.min(24, state.sections.length - 2); selectStationIndex(k); const s0 = state.sections[k].sta; v103CenterOpen(); await new Promise(r => setTimeout(r, 400));
    if (!document.getElementById('v103CenDlg')) return { skip: 1 }; const t = document.querySelector('#v103CenDlg b').textContent; document.querySelector('#v103CenDlg .btn.primary').click(); await new Promise(r => setTimeout(r, 2500));
    const s = state.sections[state.selectedStaIdx]; return { s0, s1: s.sta, t, sel: +document.getElementById('stationSelect').value === state.selectedStaIdx }; });
  ok(r54.skip || (Math.abs(r54.s1 - r54.s0) < 3 && r54.sel && r54.t === '⇔ 中心線置中'), '54 置中後保留樁號 ' + JSON.stringify(r54));
  const r54b = await E(async () => { const k = Math.min(30, state.sections.length - 2); selectStationIndex(k); const s0 = state.sections[k].sta; if (typeof v105ROpen !== 'function') return { skip: 1 }; v105ROpen(); await new Promise(r => setTimeout(r, 600));
    const d = document.getElementById('v105RDlg'), bt = d && d.querySelector('.btn.primary'); if (!bt || bt.disabled) { if (d) d.remove(); return { skip: 1, s0 }; } bt.click(); await new Promise(r => setTimeout(r, 2500)); return { s0, s1: state.sections[state.selectedStaIdx].sta }; });
  ok(r54b.skip || Math.abs(r54b.s1 - r54b.s0) < 5, '54 建議 R 後保留樁號 ' + JSON.stringify(r54b));
  // 55 專頁
  await E(() => { setViewMode('2D'); rvSel(0); pgOpen('rv', 0); }); await W(1500);
  const op = () => E(() => [...document.querySelectorAll('#pgBody .rv-detail > details.rvacc')].map(d => d.open ? 1 : 0).join(''));
  const S = i => pg.locator('#pgBody .rv-detail > details.rvacc > summary').nth(i);
  const o0 = await op(); await S(2).click(); await W(300); const o1 = await op(); await S(3).click(); await W(300); const o2 = await op();
  await S(1).click({ modifiers: ['Shift'] }); await W(300); const o3 = await op();
  ok(o0[0] === '1' && o1.split('1').length === 2 && o1[2] === '1' && o2.split('1').length === 2 && o2[3] === '1' && o3[1] === '1' && o3[3] === '1', '55b 手風琴／Shift 多開 ' + [o0, o1, o2, o3].join(' '));
  ok(await E(() => { const b = document.getElementById('pgBody'); return !!b.querySelector('.v119-cpsum') && ![...b.querySelectorAll('input')].some(i => /rvCpSet/.test(i.getAttribute('onchange') || '')); }), '55a 專頁只留控制點摘要');
  await S(0).click(); await W(300); await pg.locator('.v119-cpsum button').click(); await W(800);
  const dr = await E(() => { const d = document.getElementById('v83Drawer'), r = d.getBoundingClientRect(), cv = document.getElementById('cadCanvas').getBoundingClientRect(); return { vis: getComputedStyle(d).display !== 'none' && r.height > 100, below: r.top >= cv.bottom - 2, tab: V83D.pg }; });
  ok(dr.vis && dr.below && dr.tab === 'rvcp', '55a 控制點表在平面圖下方 ' + JSON.stringify(dr));
  const n0 = await E(() => (state.revs[0].cps || []).length);
  await E(() => { const L = rvLim(state.revs[0]); const k = state.sections.findIndex(s => s.sta > L.a + 3 && !(state.revs[0].cps || []).some(c => Math.abs(c.s - s.sta) < 0.5)); state.selectedStaIdx = k; });
  await pg.locator('#v83Drawer button:has-text("於目前樁號加點")').click(); await W(1500);
  const n1 = await E(() => state.revs[0].cps.length); ok(n1 === n0 + 1, `55a 資料表加點 ${n0}→${n1}`);
  const ci = pg.locator('#v83Drawer input[data-v119cp="0|e"]'); const e0 = await E(() => state.revs[0].cps[0].e);
  await ci.click({ clickCount: 3 }); await pg.keyboard.type(String(+(e0 + 0.3).toFixed(2))); await pg.keyboard.press('Tab'); await W(1500);
  const ce = await E(() => { const a = document.activeElement, tr = a.closest('tr'); return { e: state.revs[0].cps[0].e, act: a.tagName, row: tr ? [...tr.parentElement.children].indexOf(tr) : -1 }; });
  ok(Math.abs(ce.e - (e0 + 0.3)) < 0.011 && ce.act === 'BUTTON' && ce.row === 0, '55a 資料表改 e＋Tab 到同列刪除鈕 ' + JSON.stringify(ce));
  await pg.locator('#v83Drawer .v119-cp tbody tr').first().locator('button').click(); await W(1500);
  ok(await E(() => state.revs[0].cps.length) === n1 - 1, '55a 資料表刪點');
  // 56 專頁改值：捲動與焦點
  await S(2).click(); await W(500);
  const top0 = await E(() => { const b = document.getElementById('pgBody'), el = b.querySelector('.rv-detail > details.rvacc[open] input[data-rv="p.b"]'); el.scrollIntoView({ block: 'center' }); return b.scrollTop; });
  const y0 = await E(() => document.querySelector('#pgBody input[data-rv="p.b"]').getBoundingClientRect().top);
  await pg.locator('#pgBody input[data-rv="p.b"]').click({ clickCount: 3 }); await pg.keyboard.type('0.5'); await pg.keyboard.press('Enter'); await W(1500);
  const a1 = await E(() => ({ act: document.activeElement.dataset.rv, top: document.getElementById('pgBody').scrollTop, y: document.querySelector('#pgBody input[data-rv="p.b"]').getBoundingClientRect().top, b: state.revs[0].p.b }));
  ok(a1.act === 'p.b' && Math.abs(a1.top - top0) < 1 && Math.abs(a1.y - y0) < 1 && Math.abs(a1.b - 0.5) < 1e-9, '56 Enter 後焦點、位置不動 ' + JSON.stringify(a1));
  await pg.keyboard.type('0.4'); await pg.keyboard.press('Tab'); await W(1500);
  const a2 = await E(() => ({ act: document.activeElement.dataset.rv, top: document.getElementById('pgBody').scrollTop, b: state.revs[0].p.b }));
  ok(a2.act === 'p.n' && Math.abs(a2.top - top0) < 1 && Math.abs(a2.b - 0.4) < 1e-9, '56 Tab 到下一格 ' + JSON.stringify(a2));
  await pg.keyboard.press('Shift+Tab'); await W(300); ok(await E(() => document.activeElement.dataset.rv) === 'p.b', '56 Shift+Tab 回上一格');
  await pg.screenshot({ path: ENV.OUT + 'p61_page.png' });
  await E(() => pgClose()); await W(500);
  ok(await E(() => getComputedStyle(document.getElementById('v83Drawer')).display !== 'none' && !document.body.classList.contains('v119-pgrv')), '55a 離開專頁後下方資料表照常');
  ok(!errs.length, 'pageerror ' + errs.join(' | '));
  console.log(fails.length ? 'FAILS ' + fails.length : 'noerr'); await b.close();
})();
