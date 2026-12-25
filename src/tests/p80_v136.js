// v13.6：下一步 98 專頁三視圖（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const demo = fs.readFileSync(ENV.DEMO, 'utf8');
  await E(([t]) => applyProject(JSON.parse(t), 'demo.tcproj'), [demo]); await W(2500);
  const S = await E(() => { const a = state.alignment; return +((a.startSta || 0) + ((a.endSta || a.totalLength) - (a.startSta || 0)) * 0.5).toFixed(1); });
  const cellInfo = () => E(() => { const d = document.getElementById('v136Tri'), vw = document.getElementById('viewportWrap'), R = {};
    ['top', 'bl', 'br'].forEach(c => { const el = d.querySelector(`.v136-cell[data-c="${c}"]`), r = el.getBoundingClientRect(), C = V136.cells[c]; R[c] = { src: C.src, nm: (v136Blk(C.src) || {}).nm || C.src, role: (v136Blk(C.src) || {}).role || '', vis: el.style.display !== 'none', r: [r.left, r.top, r.width, r.height] }; });
    const v = vw.getBoundingClientRect(); return { tri: v136Is(), view: PG.view, vm: state.viewMode, R, vw: [v.left, v.top, v.width, v.height] }; });
  const inside = (a, c) => a[0] >= c[0] - 2 && a[1] >= c[1] - 2 && a[0] + a[2] <= c[0] + c[2] + 2 && a[1] + a[3] <= c[1] + c[3] + 2;
  const inked = c => E(c => { const cv = v136Cv(c); if (!cv || !cv.width) return 0; const g = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < g.length; i += 16) if (g[i] > 60 || g[i + 1] > 60 || g[i + 2] > 80) n++; return n; }, c);

  // 1. 防砂壩：預設三視圖、現地橫斷在上方、左下本體平面、右下本體剖面
  await E(S => { stAdd(S, 'dam'); rebuildAlignmentAndSections(); const i = state.structs.findIndex(s => Math.abs(s.sta - S) < 0.05); pgOpen('st', i); }, S); await W(2500);
  let o = await cellInfo();
  if (!o.tri || o.view !== 'TRI') fail('開專頁預設不是三視圖 ' + o.view);
  if (o.R.top.src !== 'L:CROSS' || o.vm !== 'CROSS') fail('壩：上方不是現地橫斷 ' + o.R.top.src);
  if (o.R.bl.role !== 'plan') fail('壩：左下不是本體平面 ' + o.R.bl.nm);
  if (!['sect', 'side'].includes(o.R.br.role)) fail('壩：右下不是本體剖面 ' + o.R.br.nm);
  if (!inside(o.vw, o.R.top.r)) fail('主畫布沒有放在上方窗內 ' + JSON.stringify([o.vw, o.R.top.r]));
  for (const c of ['bl', 'br']) if ((await inked(c)) < 50) fail(`壩：${c} 本體窗沒畫出東西`);
  // 反亮：h2
  await E(() => { state.stHL = { focus: 'h2' }; requestRedraw(); });
  await pg.waitForFunction(() => [...V136.hlD.keys()].some(k => /\|st\|h2\|std$/.test(k)), null, { timeout: 6000 }).catch(() => { });
  o = await E(() => { const k = [...V136.hlD.keys()].find(k => /\|st\|h2\|std$/.test(k)); const D = k && V136.hlD.get(k); return { hl: V136.hl, n: D ? D.segs.length : -1 }; });
  if (!o.hl || o.hl.k !== 'h2') fail('壩：反亮鍵沒抓到 h2'); if (!(o.n > 0)) fail('壩：本體窗 h2 沒有亮線 ' + o.n);
  await E(() => { state.stHL = {}; });
  // 改參數 → 本體窗重畫
  const sig0 = await E(() => V136.sig); await E(() => { const st = pgObj(); pushUndoSnapshot(); st.p.h2 = +(st.p.h2 + 0.5).toFixed(2); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); }); await W(1200);
  if ((await E(() => V136.sig)) === sig0) fail('改 h2 後本體窗沒有重建');
  // 換窗：左下改現地平面 → 主畫布搬到左下，原左下內容不變成兩個現地
  await E(() => v136SetSrc('bl', 'L:2D')); await W(1200); o = await cellInfo();
  if (o.vm !== '2D' || o.R.bl.src !== 'L:2D' || /^L:/.test(o.R.top.src) || /^L:/.test(o.R.br.src)) fail('改左下為現地平面失敗 ' + JSON.stringify([o.vm, o.R.top.src, o.R.bl.src, o.R.br.src]));
  if (!inside(o.vw, o.R.bl.r)) fail('主畫布沒有搬到左下');
  if ((await inked('top')) < 50) fail('上方改本體後沒畫');
  await E(() => v136SetSrc('top', 'L:CROSS')); await W(1000);
  // 放大單窗、還原
  await E(() => v136Max('br')); await W(500); o = await cellInfo();
  if (o.R.top.vis || o.R.bl.vis || !o.R.br.vis || o.R.br.r[2] < 900) fail('⤢ 放大右下失敗');
  await E(() => v136Max('br')); await W(500); o = await cellInfo(); if (!o.R.top.vis || !o.R.bl.vis) fail('⤢ 還原失敗');
  // PNG 合成
  o = await E(() => new Promise(res => { const d0 = downloadBlob; downloadBlob = (bl, nm) => { downloadBlob = d0; res({ nm, size: bl.size }); }; pgPng(); setTimeout(() => res(null), 3000); }));
  if (!o || !/三視圖\.png$/.test(o.nm) || o.size < 5000) fail('三視圖 PNG 匯出失敗 ' + JSON.stringify(o));
  // 單窗模式來回、關閉還原
  await E(() => pgView('CROSS')); await W(800); o = await E(() => ({ tri: document.body.classList.contains('pg-tri'), pos: document.getElementById('viewportWrap').style.position, view: PG.view }));
  if (o.tri || o.pos || o.view !== 'CROSS') fail('切回單窗沒有還原版面 ' + JSON.stringify(o));
  await E(() => pgView('TRI')); await W(1200); if (!(await E(() => v136Is()))) fail('從單窗切回三視圖失敗');
  await E(() => pgStep(1)); await W(500); if (!(await E(() => v136Is()))) fail('下一樁後離開三視圖');
  await E(() => pgClose()); await W(600); o = await E(() => ({ tri: document.body.classList.contains('pg-tri'), st: document.getElementById('viewportWrap').getAttribute('style') || '' }));
  if (o.tri || /absolute|left/.test(o.st)) fail('關閉專頁後主畫布版面沒還原 ' + o.st);

  // pgOpen 後同一刻切單窗（p47 情境）：主畫布不可留在三窗位置
  await E(() => { pgOpen('st', 0); pgView('2D'); }); await W(900);
  o = await E(() => ({ st: document.getElementById('viewportWrap').getAttribute('style') || '', w: cadCanvas.getBoundingClientRect().width }));
  if (/left|absolute/.test(o.st) || o.w < 500) fail('pgOpen 後立刻 pgView 主畫布版面沒還原 ' + JSON.stringify(o));
  await E(() => pgClose()); await W(400);

  // 2. 梳子壩（原圖型式）：右下側視圖、W_pier 平面有亮、側視不受影響
  await E(S => { const old = new Set(state.structs); stAdd(S + 20, 'sill'); state.structSel = state.structs.findIndex(x => !old.has(x)); sltSetType('comb'); rebuildAlignmentAndSections(); pgOpen('st', state.structSel); }, S); await W(2500);
  o = await cellInfo(); if (!/平面/.test(o.R.bl.nm) || !/側視/.test(o.R.br.nm)) fail('梳子壩預設圖塊 ' + o.R.bl.nm + '／' + o.R.br.nm);
  await E(() => { V102H.sltF = 'p_W_pier'; });
  await pg.waitForFunction(() => [...V136.hlD.keys()].some(k => /\|slt\|p_W_pier\|std$/.test(k)), null, { timeout: 6000 }).catch(() => { });
  o = await E(() => { const k = [...V136.hlD.keys()].find(k => /\|slt\|p_W_pier\|std$/.test(k)); const D = k && V136.hlD.get(k); return D ? D.segs.length : -1; });
  if (!(o > 0)) fail('梳子壩 W_pier 本體窗沒亮 ' + o);
  await E(() => { V102H.sltF = null; pgClose(); });

  // 3. 護岸：右下現地橫斷、上方本體斷面、H 反亮（本體＋本段平面）
  await E(() => { rvAdd('L'); rebuildAlignmentAndSections(); pgOpen('rv', state.revs.length - 1); }); await W(2500);
  o = await cellInfo(); if (o.R.br.src !== 'L:CROSS') fail('護岸：右下不是現地橫斷 ' + o.R.br.src); if (!inside(o.vw, o.R.br.r)) fail('護岸：主畫布不在右下');
  await E(() => tcHLSet('H', 1));
  await pg.waitForFunction(() => [...V136.hlD.keys()].filter(k => /\|rv\|H\|/.test(k)).length >= 2, null, { timeout: 6000 }).catch(() => { });
  o = await E(() => { const v = [...V136.hlD.entries()].filter(([k]) => /\|rv\|H\|/.test(k)).map(([k, d]) => d.segs.length); return v; });
  if (!o.length || !o.every(n => n > 0)) fail('護岸 H 反亮 ' + JSON.stringify(o));
  await E(() => { tcHLClr('H', 1); pgClose(); });

  // 4. 每種壩／固床工、護岸／擋土牆型式都能開三視圖、有圖塊、不報錯
  o = await E(async S => {
    const out = [], wait = t => new Promise(r => setTimeout(r, t));
    for (const k of Object.keys(SLT)) { const old = new Set(state.structs); stAdd(S + 40, 'sill'); state.structSel = state.structs.findIndex(x => !old.has(x)); sltSetType(k); rebuildAlignmentAndSections();
      pgOpen('st', state.structSel); await wait(250); try { v136Rebuild(); } catch (e) { out.push(k + ' ' + e.message); }
      if (!v136Is()) out.push(k + ' 沒進三視圖'); if (!V136.B.length) out.push(k + ' 沒有圖塊');
      pgClose(); const st = state.structs.find(x => !old.has(x)); state.structs.splice(state.structs.indexOf(st), 1); }
    for (const t of TC_ORDER) { rvAdd('R', null, null, t); pgOpen('rv', state.revs.length - 1); await wait(200); try { v136Rebuild(); } catch (e) { out.push(t + ' ' + e.message); }
      if (!v136Is()) out.push(t + ' 沒進三視圖'); if (!V136.B.length) out.push(t + ' 沒有圖塊'); pgClose(); state.revs.pop(); }
    rebuildAlignmentAndSections(); return out;
  }, S);
  o.forEach(fail);

  // 5. 1366 寬：工具列一列、三窗都有大小
  await pg.setViewportSize({ width: 1366, height: 768 }); await W(500);
  await E(() => pgOpen('st', 0)); await W(2000);
  o = await E(() => ({ bar: document.getElementById('pgBar').getBoundingClientRect().height, R: ['top', 'bl', 'br'].map(c => { const r = document.querySelector(`.v136-cell[data-c="${c}"]`).getBoundingClientRect(); return [r.width, r.height]; }) }));
  if (o.R.some(r => r[0] < 200 || r[1] < 150)) fail('1366 寬三窗太小 ' + JSON.stringify(o.R));
  await pg.screenshot({ path: path.join(ENV.OUT, 'p80_1366.png') });
  await E(() => pgClose());

  console.log(errs.length ? errs.join('\n') : 'noerr');
  await b.close();
})();
