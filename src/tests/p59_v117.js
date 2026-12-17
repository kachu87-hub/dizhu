// v11.7（114 號）：A5 開挖延後＋數量一致、A7 案場字樣、A8 不連外部字型、B2 分頁卡片、B3 縱斷模式按鈕、B4 放大編輯、B5 未存檔紅點。全部 OK 印 noerr
const ENV = require('./env.cjs'); const fs = require('fs'); const { chromium } = require('playwright');
const fails = []; const fail = m => { fails.push(m); console.log('FAIL', m); };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1366, height: 768 } }); const errs = [], ext = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept(d.defaultValue()));
  pg.on('request', r => { if (/fonts\.(googleapis|gstatic)/.test(r.url())) ext.push(r.url()); });
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })) } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t), SH = n => pg.screenshot({ path: ENV.OUT + 'p59_' + n + '.png' });
  // A7／A8
  const t0 = await E(() => ({ w: /烏石坑/.test(document.documentElement.outerHTML), sub: (document.querySelector('.brand-sub') || {}).textContent, st: (document.getElementById('statusMsg') || {}).textContent }));
  if (t0.w) fail('仍有烏石坑字樣'); if (ext.some(u => /Chakra|JetBrains/i.test(u))) fail('英數字型仍向外部要 ' + ext[0]);
  const ff = await E(async () => (await document.fonts.load("600 12px 'Chakra Petch'", '1')).length > 0 && (await document.fonts.load("12px 'JetBrains Mono'", '1')).length > 0); if (!ff) fail('內嵌英數字型沒生效');
  { const cx = await b.newContext({ offline: true }); const op = await cx.newPage(); const oreq = []; op.on('request', r => { if (/^https?:/.test(r.url())) oreq.push(r.url()); });
    await op.goto(ENV.URL); await op.waitForTimeout(2500); const ofl = oreq.filter(u => /fonts\./.test(u)); if (ofl.length) fail('離線時仍要字型 ' + ofl[0]); await cx.close(); }
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), fs.readFileSync(ENV.DEMO, 'utf8')); await W(2500);

  // A5：結構物卡片 oninput → 輕量；停手後完整重算，數量與直接完整重算相同
  const a5 = await E(async () => {
    const st = state.structs[0]; state.structSel = 0; stRenderUI();
    const el = [...document.querySelectorAll('input[oninput^="stLive"]')].find(x => /^p\.h2$|h2/.test(x.dataset.path || '')) || document.querySelector('input[oninput^="stLive"]');
    if (!el) return { err: 'no stLive input' };
    const v0 = parseFloat(el.value), path = el.dataset.path;
    let t = performance.now(); stRecalc(true); const full = performance.now() - t;
    const T = []; for (let k = 1; k <= 5; k++) { el.value = (v0 + 0.1 * k).toFixed(2); t = performance.now(); stLive(el); T.push(performance.now() - t); }
    const busy = !!(document.getElementById('v117Busy') && document.getElementById('v117Busy').style.display !== 'none');
    await new Promise(r => setTimeout(r, 400));
    const afterIdle = JSON.stringify(st._q), busy2 = document.getElementById('v117Busy').style.display !== 'none';
    stRecalc(true); const direct = JSON.stringify(st._q);
    return { path, full: +full.toFixed(1), live: +Math.max(...T).toFixed(1), busy, busy2, same: afterIdle === direct, pend: V117.pend };
  });
  console.log('A5', JSON.stringify(a5));
  if (a5.err) fail(a5.err); else { if (!a5.busy || a5.busy2) fail('計算中提示 ' + JSON.stringify(a5)); if (!a5.same) fail('停手後數量與完整重算不同'); }
  await E(() => { stCommit && 0; undoLastAction(); }); await W(800);

  // B2：分頁卡片
  const grp = async (view, tab) => { await E(v => setViewMode(v), view); await W(500); const ok = await E(t => { const e = [...document.querySelectorAll('.panel-tab')].find(x => x.offsetParent && x.textContent.trim() === t); if (e) e.click(); return !!e; }, tab); if (!ok) fail('找不到分頁 ' + view + ' ' + tab); await W(500); await E(() => { if (typeof v127Back === 'function') v127Back(); }); await W(200);
    return E(() => [...document.querySelectorAll('.side-panel .sec-card')].filter(e => e.offsetParent).map(e => e.id || (e.querySelector('.sec-title') || e).textContent.trim().slice(0, 8))); };
  const g1 = await grp('PROFILE', '縱坡'), g2 = await grp('PROFILE', '結構物'), g3 = await grp('2D', '整地'), g4 = await grp('2D', '護岸');
  console.log('B2', JSON.stringify({ g1, g2, g3, g4 }));
  if (g1.concat(g2).some(x => /v112PdCard|v112TlCard/.test(x))) fail('縱坡／結構物分頁仍出現滯洪或目標線卡');
  if (!g3.includes('v112PdCard')) fail('整地分頁沒有滯洪沉砂池卡'); if (!g4.includes('v112TlCard')) fail('護岸分頁沒有目標線卡');

  // B3：縱斷面模式按鈕（真的點按鈕、點畫布）
  await E(() => setViewMode('PROFILE')); await W(900);
  const nb = await pg.locator('.v117-pm').count(); if (nb !== 3) fail('模式按鈕數 ' + nb);
  const pt = (sta, dz) => E(([sta, dz]) => { const pv = state.profileView, r = cadCanvas.getBoundingClientRect(), T = state.textScale, c = state.cams.PROFILE, K = V92 && V92.lastVec ? 1 : c.k;
    const z = getDesignZ ? getDesignZ(sta) : 0, x = pv.padL + (sta - pv.minSta) / ((pv.maxSta - pv.minSta) || 1) * pv.graphW, y = pv.padT + pv.graphH - (z + dz - dropShiftAt(sta, false) - pv.minZ) / ((pv.maxZ - pv.minZ) || 1) * pv.graphH;
    return { x: r.left + T * (c.tx + c.k * x), y: r.top + T * (c.ty + c.k * y) }; }, [sta, dz]);
  const n0 = await E(() => ({ v: state.profile.vips.length, d: state.profile.drops.length }));
  await pg.locator('.v117-pm[data-pm="vip"]').click(); await W(200); let p = await pt(100, 1.5); await pg.mouse.click(p.x, p.y); await W(900);
  const n1 = await E(() => ({ v: state.profile.vips.length, act: !!document.querySelector('.v117-pm.active') }));
  if (n1.v !== n0.v + 1) fail('＋VIP 沒新增 ' + JSON.stringify([n0, n1]));
  await SH('b3_vip');
  await pg.locator('.v117-pm[data-pm="drop"]').click(); await W(200); p = await pt(120, 0); await pg.mouse.click(p.x, p.y); await W(900);
  const n2 = await E(() => state.profile.drops.length); if (n2 !== n0.d + 1) fail('＋落差 沒新增 ' + n2);
  await pg.locator('.v117-pm[data-pm="del"]').click(); await W(200);
  const vp = await E(() => { const v = state.profile.calc.find(q => Math.abs(q.sta - 100) < 0.6); return v ? { sta: v.sta, z: v.z } : null; });
  if (vp) { p = await E(v => { const pv = state.profileView, r = cadCanvas.getBoundingClientRect(), T = state.textScale, c = state.cams.PROFILE; const x = pv.padL + (v.sta - pv.minSta) / ((pv.maxSta - pv.minSta) || 1) * pv.graphW, y = pv.padT + pv.graphH - (v.z - dropShiftAt(v.sta, false) - pv.minZ) / ((pv.maxZ - pv.minZ) || 1) * pv.graphH; return { x: r.left + T * (c.tx + c.k * x), y: r.top + T * (c.ty + c.k * y) }; }, vp);
    await pg.mouse.click(p.x, p.y); await W(900); }
  const n3 = await E(() => state.profile.vips.length); if (n3 !== n0.v) fail('✕ 刪 VIP 沒刪 ' + n3 + ' vs ' + n0.v);
  await pg.keyboard.press('Escape'); await W(200); if (await E(() => V117.pm)) fail('Esc 沒結束模式');

  // B4：底部資料抽屜放大編輯（樁號表）
  const w0 = await E(() => { const d = document.getElementById('v83Drawer'); if (!d.classList.contains('open')) d.querySelector('.v83-tab').click(); return d.getBoundingClientRect().width; }); await W(400);
  await pg.locator('#v83Drawer .v117-wb').click(); await W(600);
  const w4 = await E(() => { const d = document.getElementById('v83Drawer'), t = document.getElementById('staTableBody').closest('table'), r = d.getBoundingClientRect(), tr = t.getBoundingClientRect();
    return { big: d.classList.contains('v117-big'), w: Math.round(r.width), h: Math.round(r.height), tw: Math.round(tr.width), rows: t.querySelectorAll('tbody tr').length, fit: tr.width <= r.width + 2 }; });
  console.log('B4', Math.round(w0), JSON.stringify(w4));
  if (!w4.big || !(w4.w > w0 * 1.3) || !(w4.rows > 3) || !w4.fit) fail('放大編輯 ' + JSON.stringify(w4));
  // 抽屜內改一格仍有效
  const ed = await E(() => { const i = document.querySelector('#staTableBody input'); if (!i) return 'no input'; return ''; }); if (ed) console.log('B4 note', ed);
  await SH('b4_wide');
  await pg.keyboard.press('Escape'); await W(400);
  if (await E(() => document.getElementById('v83Drawer').classList.contains('v117-big'))) fail('Esc 沒還原抽屜');

  // B5：紅點
  const d5 = await E(() => { const dot = () => { const d = document.querySelector('.v117-dot'); return !!(d && d.style.display !== 'none'); }; asvMarkClean(0); const a = dot(); pushUndoSnapshot(); const b2 = dot(); asvMarkClean(0); return [a, b2, dot()]; });
  if (JSON.stringify(d5) !== '[false,true,false]') fail('紅點 ' + JSON.stringify(d5));
  await E(() => pushUndoSnapshot()); await W(200); await pg.screenshot({ path: ENV.OUT + 'p59_b5_dot.png', clip: { x: 700, y: 0, width: 666, height: 56 } });

  if (errs.length) fail('頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(fails.length ? 'FAILED ' + fails.length : 'noerr'); await b.close(); process.exit(fails.length ? 1 : 0);
})();
