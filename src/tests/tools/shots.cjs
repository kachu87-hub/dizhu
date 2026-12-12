// README 截圖：只用虛擬專案 demo.tcproj。輸出到 docs/img/（cross_drag.gif 需要 ffmpeg）
// 用法：NODE_PATH=$(npm root -g) node src/tests/tools/shots.cjs
const ENV = require('../env.cjs'); const fs = require('fs'); const path = require('path'); const { execFileSync } = require('child_process'); const { chromium } = require('playwright');
const IMG = path.resolve(__dirname, '../../../docs/img'); const TMP = ENV.OUT + 'shots/'; fs.mkdirSync(IMG, { recursive: true }); fs.mkdirSync(TMP, { recursive: true });
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1440, height: 860 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })) } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1500);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), fs.readFileSync(ENV.DEMO, 'utf8')); await W(2500);
  // 1. 平面
  await E(() => { setViewMode('2D'); viewFit(); }); await W(1200); await pg.screenshot({ path: path.join(IMG, 'plan.png') });
  // 2. 3D
  await E(() => { setViewMode('3D'); viewFit(); }); await W(2000);
  await pg.getByText('等角', { exact: true }).first().click().catch(() => { }); await W(1200);
  await pg.mouse.move(950, 430); for (let i = 0; i < 4; i++) { await pg.mouse.wheel(0, -240); await W(250); }
  await W(1500); await pg.screenshot({ path: path.join(IMG, '3d.png') });
  // 3. 橫斷面拖曳護岸把手（GIF）
  await E(() => { setViewMode('CROSS'); state.rvSel = 0; pgOpen('rv', 0, 'CROSS'); }); await W(1200);
  const keys = await E(() => (V92.H || []).map(h => h.q.k));
  const sel = '[data-rv="p.W_box"],[data-rv="p.B"],[data-rv="p.H"]';
  const has = await E(s => { const e = document.querySelector(s); if (!e) return false; let d = e; while (d) { if (d.tagName === 'DETAILS') d.open = true; d = d.parentElement; } e.scrollIntoView({ block: 'center' }); return e.getAttribute('data-rv'); }, sel);
  if (has) { await E(s => { const L = [...document.querySelectorAll(s)]; const e = L.find(x => x.offsetParent) || L[0]; e.focus(); e.click(); }, `[data-rv="${has}"]`); await W(900); }
  const H = await E(() => (V92.H || []).map(h => h.q.k)); console.log('handles', keys, H, 'field', has);
  const k = ['H', 'B', 'W_box', 'b1'].find(x => H.includes(x)) || H[0];
  const pos = await E(k => { const h = V92.H.find(h => h.q.k === k); if (!h) return null; const r = cadCanvas.getBoundingClientRect(), T = state.textScale, c = state.cams.CROSS, K = V92.lastVec ? 1 : c.k, X = V92.lastVec ? 0 : c.tx, Y = V92.lastVec ? 0 : c.ty; const vx = h.j.v[0] * h.dsx * K, vy = h.j.v[1] * h.dsy * K, n = Math.hypot(vx, vy); return { x: r.left + T * (X + K * h.x), y: r.top + T * (Y + K * h.y), ux: vx / n, uy: vy / n, cr: [r.left, r.top, r.width, r.height] }; }, k);
  if (pos) {
    const clip = { x: pos.cr[0], y: pos.cr[1], width: pos.cr[2], height: pos.cr[3] }; let f = 0; const shot = async () => pg.screenshot({ path: TMP + `f${String(f++).padStart(3, '0')}.png`, clip });
    for (let i = 0; i < 4; i++) await shot();
    await pg.mouse.move(pos.x, pos.y); await W(200); await shot(); await pg.mouse.down();
    const seq = [...Array(14).keys()].map(i => 60 * (i + 1) / 14).concat([...Array(10).keys()].map(i => 60 - 90 * (i + 1) / 10));
    for (const d of seq) { await pg.mouse.move(pos.x + pos.ux * d, pos.y + pos.uy * d); await W(60); await shot(); }
    await pg.mouse.up(); await W(1000); for (let i = 0; i < 6; i++) await shot();
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '8', '-i', TMP + 'f%03d.png', '-vf', 'scale=900:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer', path.join(IMG, 'cross_drag.gif')]);
    console.log('拖曳', k, '→', await E(k => state.revs[0].p[k], k));
  } else console.log('FAIL 找不到把手');
  // 4. 全圖 DXF 存檔，供 dxf 預覽圖
  fs.writeFileSync(TMP + 'demo.dxf', await E(() => buildFullDXF()));
  console.log(errs.length ? 'ERR ' + errs.join(' | ') : 'noerr', TMP);
  await b.close();
})();
