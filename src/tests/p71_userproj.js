// v12.8：使用者上傳過的專案檔回歸（案場資料不進 GitHub：放在 fixtures/user/*.tcproj，另含 fixtures/u.tcproj、u1147*.tcproj）
// 每個檔：載入無錯誤、四個視圖切換、檢核與健康檢查可執行、存檔重開內容相同；
// 數量（斷面挖填、結構物、護岸、排水溝）與 fixtures/user/golden.json 比對（故意改數量時 UPDATE_GOLDEN=1 重跑更新）。
// 已知案例的專項檢查寫在 CASES。沒有案場資料時印 noerr（skip）。
const ENV = require('./env.cjs'); const fs = require('fs'); const path = require('path'); const crypto = require('crypto'); const { chromium } = require('playwright');
const UD = path.join(ENV.FX, 'user'), GOLD = path.join(UD, 'golden.json');
const files = (fs.existsSync(UD) ? fs.readdirSync(UD).filter(f => f.endsWith('.tcproj')).map(f => path.join(UD, f)) : [])
  .concat(['u.tcproj', 'u1147.tcproj', 'u1147_pts.tcproj'].map(f => path.join(ENV.FX, f)).filter(f => fs.existsSync(f)));
const h = s => crypto.createHash('sha1').update(s).digest('hex').slice(0, 16);
// 專項：20261122_1218（右岸護岸2 整段蓋住右岸護岸1、4 個控制點點錯）
const CASES = {
  'c_20261122_1218.tcproj': async (E, fail) => {
    const o = await E(() => ({ R: rvTotals('R').lenB, n: state.revs.filter(r => r.side === 'R').length, r1: state.revs[1]._q, w: state.revs[1]._warn, hc: (V128.hcLast || {}).items || [], fix: ctlFix(), bad: ctlDiag().bad }));
    if (o.n !== 2 || Math.abs(o.R - 417.25) > 1) fail('右岸長度應只算一段（約 417 m），實得 ' + o.R.toFixed(2));
    if (o.r1 || !/整段.*右岸護岸2/.test(o.w)) fail('右岸護岸1 應整段被取代、不計數量 ' + o.w);
    if (!o.hc.some(x => /護岸重疊|範圍重疊/.test(x)) || !o.hc.some(x => /控制點3/.test(x))) fail('健康檢查應列出護岸重疊與控制點 ' + JSON.stringify(o.hc));
    if (!o.fix) fail('專案座標像 TWD97，比例應固定 1');
    if (o.bad.join() !== '2,3') fail('v13.4 門檻 50 m：點3、點4（差約 195 m）標可能點錯 ' + o.bad);
  },
};
(async () => {
  if (!files.length) { console.log('沒有案場專案檔（fixtures/user/），略過'); console.log('noerr'); return; }
  const G = fs.existsSync(GOLD) ? JSON.parse(fs.readFileSync(GOLD, 'utf8')) : {}, NG = {}; const all = [];
  const b = await chromium.launch();
  for (const f of files) {
    const nm = path.basename(f), errs = [], fail = m => { errs.push(m); };
    const pg = await b.newPage({ viewport: { width: 1500, height: 950 } });
    pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
    await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
    await pg.goto(ENV.URL); await pg.waitForTimeout(1500);
    const E = (fn, a) => pg.evaluate(fn, a);
    await E(([t, n]) => applyProject(JSON.parse(t), n), [fs.readFileSync(f, 'utf8'), nm]); await pg.waitForTimeout(4000);
    const base = await E(() => ({ secs: state.sections.length, st: state.structs.length, rv: state.revs.length, dn: (state.dns || []).length }));
    if (!base.secs && await E(() => (state.alignment.segments || []).length > 0 && ((state.points || []).length > 0 || (state.triangles || []).length > 0))) fail('有中心線與地形卻沒有斷面');
    for (const m of ['PROFILE', 'CROSS', '3D', '2D']) { await E(m => setViewMode(m), m); await pg.waitForTimeout(600); }
    const ck = await E(() => { try { return { n: chkRun().length, hc: v128Health('load').n }; } catch (e) { return { err: e.message }; } });
    if (ck.err) fail('檢核／健康檢查錯誤 ' + ck.err);
    const snap = await E(() => {
      const r = v => typeof v === 'number' ? Math.round(v * 1000) / 1000 : v, J = x => JSON.stringify(x, (k, v) => (k && k[0] === '_' ? undefined : r(v)));
      const qq = q => q ? J({ V: q.V, lenB: q.lenB, EX: q.EX, BF: q.BF, rows: (q.rows || []).map(x => [x.k, x.v]) }) : 'null';
      return { secs: J(state.sections.map(s => [s.sta, s.desCenterZ, s.cutArea || s.cut || 0, s.fillArea || s.fill || 0])), st: state.structs.map(s => s.name + ' ' + J(s._q || {})), rv: state.revs.map(v => rvName(v) + ' ' + qq(v._q)), dn: (state.dns || []).map(d => J(d._q || {})) };
    });
    const sn = { secs: h(snap.secs), st: snap.st.map(h), rv: snap.rv.map(h), rvTxt: snap.rv.map(x => x.slice(0, 160)), dn: snap.dn.map(h) };
    NG[nm] = sn;
    if (G[nm] && !process.env.UPDATE_GOLDEN) {
      const D = []; if (G[nm].secs !== sn.secs) D.push('斷面挖填');
      ['st', 'rv', 'dn'].forEach(k => { const a = G[nm][k] || [], c = sn[k]; for (let i = 0; i < Math.max(a.length, c.length); i++) if (a[i] !== c[i]) D.push(k + i); });
      if (D.length) { fail('數量與黃金輸出不同：' + D.join('、')); D.filter(k => /^rv\d/.test(k)).forEach(k => { const i = +k.slice(2); console.log('   舊', (G[nm].rvTxt || [])[i], '\n   新', sn.rvTxt[i]); }); }
    }
    const s1 = await E(() => { const d = collectProject(); delete d.savedAt; delete d.data.cam2D; delete d.data.selectedStaIdx; return JSON.stringify(d.data); });
    await E(t => applyProject(JSON.parse(t), 're.tcproj'), s1.length ? JSON.stringify(await E(() => collectProject())) : '{}'); await pg.waitForTimeout(3000);
    const s2 = await E(() => { const d = collectProject(); delete d.savedAt; delete d.data.cam2D; delete d.data.selectedStaIdx; return JSON.stringify(d.data); });
    if (s1 !== s2) fail('存檔重開後內容不同');
    if (CASES[nm] && await E(() => typeof V128 !== 'undefined')) { await E(([t, n]) => applyProject(JSON.parse(t), n), [fs.readFileSync(f, 'utf8'), nm]); await pg.waitForTimeout(3500); await CASES[nm](E, fail); }
    console.log(nm, JSON.stringify(base), '檢核', ck.n, '健康', ck.hc, errs.length ? '✗' : 'ok'); errs.forEach(e => { console.log('  ', e); all.push(nm + ' ' + e); });
    await pg.close();
  }
  if (process.env.UPDATE_GOLDEN || !fs.existsSync(GOLD)) { fs.writeFileSync(GOLD, JSON.stringify(NG, null, 1) + '\n'); console.log('已寫入黃金輸出', GOLD); }
  else { const add = Object.keys(NG).filter(k => !G[k]); if (add.length) { Object.assign(G, Object.fromEntries(add.map(k => [k, NG[k]]))); fs.writeFileSync(GOLD, JSON.stringify(G, null, 1) + '\n'); console.log('新增黃金輸出', add.join('、')); } }
  console.log(all.length ? all.map(x => 'FAIL ' + x).join('\n') : 'noerr'); await b.close();
})();
