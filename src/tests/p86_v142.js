// v14.2 下一步 112～114：階梯式固床工頂牆頂＝溢洪口（既有固床工頂）、魚道底＝護岸基礎頂（可改手動）、丁壩結構物開挖＝埋入部分
// 溪流.tcproj（ENV.REF）在則用 0K+213.5；沒有就用 demo（護岸 sta 20～60 中點）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.setItem('dizhu.v144fw', '0'); /* v14.4：測舊的固床工式魚道 fw */ } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const ref = path.join(ENV.REF, '溪流.tcproj'), has = fs.existsSync(ref);
  await pg.evaluate(([t]) => applyProject(JSON.parse(t), 'p86.tcproj'), [fs.readFileSync(has ? ref : ENV.DEMO, 'utf8')]); await pg.waitForTimeout(3000);
  const run = (k, body) => pg.evaluate(([k, has, code]) => (new Function('__k', '__has', code))(k, has), [k, has,
    `const S = __has ? 213.5 : 40; state.structSel = -1; stAdd(S, 'sill', 1); const st = state.structs[state.structSel]; CAT = { mode: 'swap' }; catPick('sl:' + __k);` + body]);

  // ---- 112 stepgs：胸牆頂＝既有固床工頂（H_back），選「依胸牆高」回原值 ----
  let o = await run('stepgs', `const P = st._q && st._q.P || TCO_S.stepgs.run(st.sp).P, R1 = TCO_S.stepgs.run(Object.assign({}, st.sp, { p_top_ovf: '0' })).P;
    const vc = r => (r.rows || []).filter(x => /混凝土/.test(x.name || x.it)).reduce((a, x) => a + (+x.qty || +x.v || 0), 0);
    return { yTop: P.yTop, Hb: P.H_back, Ht: P.H_top, Ht0: R1.H_top, card: /頂部胸牆頂/.test(sltParamHTML(st)), v1: vc(TCO_S.stepgs.run(st.sp)), v0: vc(TCO_S.stepgs.run(Object.assign({}, st.sp, { p_top_ovf: '0' }))) };`);
  if (Math.abs(o.yTop - o.Hb) > 0.01) fail('112 胸牆頂不等於溢洪口（既有固床工頂） ' + JSON.stringify(o));
  if (o.Ht0 !== 120) fail('112 依胸牆高時應回原值 120 ' + o.Ht0);
  if (!o.card) fail('112 ② 卡沒有「頂部胸牆頂」選項');
  if (!(o.v1 < o.v0)) fail('112 胸牆變矮混凝土應變少 ' + JSON.stringify(o));

  // ---- 113 魚道：最低處＝該岸護岸基礎頂；手改高程只關高程貼齊 ----
  o = await run('fw', `const pl = stPlace(st), X = v140Ext(st), I = st._v140 || {}; const r = { bot: pl.zS + X.z0, zf: I.zf, zOn: I.zOn, has: I.has, card: /魚道底＝護岸基礎頂/.test(sltParamHTML(st)) };
    pushUndoSnapshot(); st.zB = +st.zB - 0.5; st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); const pl2 = stPlace(st), X2 = v140Ext(st); r.bot2 = pl2.zS + X2.z0; r.attZ = st.sp.__attZ; r.att = st.sp.__att; return r;`);
  if (!o.has) fail('113 魚道沒抓到護岸');
  else { if (!(Math.abs(o.bot - o.zf) < 0.01)) fail(`113 魚道底 ${o.bot} ≠ 護岸基礎頂 ${o.zf}`);
    if (!o.card) fail('113 參數卡沒有「魚道底＝護岸基礎頂」');
    if (!(Math.abs(o.bot2 - (o.bot - 0.5)) < 0.02) || +o.attZ !== 0 || +o.att !== 1) fail('113 手改高程應只關高程貼齊 ' + JSON.stringify(o)); }

  // ---- 114 丁壩：結構物開挖（埋入部分）列＝平面範圍 × 埋深 ----
  o = await run('gro', `const q = stQty(st), e = (q.rows || []).find(x => /結構物開挖（埋入部分）/.test(x.it)), E = v142GroEx(st); return { e: e && e.v, V: E && E.V, A: E && E.A, ex: q.ex };`);
  if (o.e === undefined || o.e === null) fail('114 丁壩數量沒有結構物開挖列');
  else if (Math.abs(o.e - o.V) > 0.01 || !(o.A > 1)) fail('114 開挖與埋入計算不符 ' + JSON.stringify(o));
  console.log(JSON.stringify(o)); console.log(errs.length ? errs : 'noerr'); await b.close();
})();
