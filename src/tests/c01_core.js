// CI 核心回歸：只用虛擬專案 fixtures/demo.tcproj（不需案場資料）。全部 OK 印 noerr
// 1. 載入無錯誤、斷面數、四個視圖切換
// 2. 黃金輸出：斷面挖填、結構物／護岸／排水溝數量、數量表各工作表、報表、全圖 DXF，須與 fixtures/demo_golden.json 完全相同
//    （故意改數量時：UPDATE_GOLDEN=1 重跑一次更新，並在變更說明列出差異）
// 3. 存檔→重開簽章相同、修改後 Ctrl+Z 復原、檢核清單、出圖包
const ENV = require('./env.cjs'); const fs = require('fs'); const crypto = require('crypto'); const { chromium } = require('playwright');
const GOLD = ENV.FX + 'demo_golden.json';
const fails = []; const fail = m => { fails.push(m); console.log('FAIL', m); };
const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1500, height: 950 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })) } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1500);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const ver = await E(() => document.title); console.log('受測', ENV.HTML_FILE, ver);
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), fs.readFileSync(ENV.DEMO, 'utf8')); await W(2500);

  // 1. 基本
  const base = await E(() => ({ secs: state.sections.length, st: state.structs.length, rv: state.revs.length, dn: (state.dns || []).length, tri: (state.triangles || []).length }));
  console.log('base', JSON.stringify(base));
  if (base.secs < 5 || base.st !== 1 || base.rv < 2 || base.dn !== 1 || base.tri < 100) fail('載入內容不對 ' + JSON.stringify(base));
  for (const m of ['PROFILE', 'CROSS', '3D', '2D']) { await E(m => setViewMode(m), m); await W(900); }

  // 2. 黃金輸出（時間字樣去掉）
  const snap = await E(() => {
    const r = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, J = x => JSON.stringify(x, (k, v) => r(v));
    const noT = s => String(s).replace(/\d{1,4}[\/.-]\d{1,2}[\/.-]\d{1,4}[ ,]*\d{1,2}:\d{2}(:\d{2})?( ?[AP]M)?/g, '').replace(/匯出：[^"]*?(AM|PM)/g, '');
    const o = {};
    o.secs = J(state.sections.map(s => [s.sta, s.desCenterZ, s.cutArea || s.cut || 0, s.fillArea || s.fill || 0]));
    o.st = state.structs.map(s => s.name + ' ' + J(s._q || {}));
    o.rv = state.revs.map(v => J(v._q || {}));
    o.dn = (state.dns || []).map(d => J(d._q || {}));
    o.sheets = {}; stQtyBook().sheets.forEach(s => { o.sheets[s.name] = noT(J(s.rows)); });
    o.tt = typeof ttBuild === 'function' ? noT(J(ttBuild())) : '';
    const dxf = noT(buildFullDXF()); o.dxfLen = dxf.length; o.dxf = dxf;
    return o;
  });
  snap.dxfHash = h(snap.dxf); delete snap.dxf;
  Object.keys(snap.sheets).forEach(k => { snap.sheets[k] = h(snap.sheets[k]); }); snap.tt = h(snap.tt);
  if (process.env.UPDATE_GOLDEN || !fs.existsSync(GOLD)) { fs.writeFileSync(GOLD, JSON.stringify(snap, null, 1) + '\n'); console.log('已寫入黃金輸出', GOLD); }
  else {
    const G = JSON.parse(fs.readFileSync(GOLD, 'utf8')), D = [];
    ['secs', 'tt', 'dxfLen', 'dxfHash'].forEach(k => { if (JSON.stringify(G[k]) !== JSON.stringify(snap[k])) D.push(k); });
    ['st', 'rv', 'dn'].forEach(k => (G[k] || []).concat(snap[k] || []).forEach((_, i) => { if (G[k][i] !== snap[k][i]) D.push(k + i); }));
    Object.keys(Object.assign({}, G.sheets, snap.sheets)).forEach(k => { if (G.sheets[k] !== snap.sheets[k]) D.push('表:' + k); });
    const D2 = [...new Set(D)];
    if (D2.length) { fail('數量／DXF 與黃金輸出不同：' + D2.join('、')); D2.filter(k => /^(st|rv|dn)\d/.test(k)).forEach(k => { const t = k.replace(/\d+$/, ''), i = +k.match(/\d+$/)[0]; console.log(' ', k, '\n   舊', String(G[t][i]).slice(0, 300), '\n   新', String(snap[t][i]).slice(0, 300)); }); }
  }

  // 3a. 存檔→重開
  const s1 = await E(() => { const d = collectProject(); delete d.savedAt; delete d.data.cam2D; delete d.data.selectedStaIdx; return JSON.stringify(d.data); });
  await E(t => applyProject(JSON.parse(t), 'demo2.tcproj'), JSON.stringify(await E(() => collectProject()))); await W(2000);
  const s2 = await E(() => { const d = collectProject(); delete d.savedAt; delete d.data.cam2D; delete d.data.selectedStaIdx; return JSON.stringify(d.data); });
  if (s1 !== s2) fail('存檔重開後內容不同');
  // 3b. 改壩高 → 復原
  const u = await E(() => { const st = state.structs[0], h0 = JSON.stringify(st.p); pushUndoSnapshot(); st.p.h2 = (+st.p.h2 || 3) + 1; rebuildAlignmentAndSections(); const ch = JSON.stringify(state.structs[0].p) !== h0; undoLastAction(); return { ch, back: JSON.stringify(state.structs[0].p) === h0 }; });
  if (!u.ch || !u.back) fail('修改／復原 ' + JSON.stringify(u));
  // 3c. 檢核清單、出圖包
  const ck = await E(() => chkRun().length); if (!(ck >= 0)) fail('檢核清單');
  const pk = await E(() => { const r = pkgMake({ proj: '虛擬測試', pre: 'T-' }); return r && r.files ? r.files.length : -1; });
  if (!(pk > 0)) fail('出圖包檔案數 ' + pk);
  console.log('check', ck, 'pkg files', pk);

  if (errs.length) fail('頁面錯誤 ' + errs.slice(0, 3).join(' | '));
  console.log(fails.length ? 'FAILED ' + fails.length : 'noerr');
  await b.close(); process.exit(fails.length ? 1 : 0);
})();
