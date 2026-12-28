// v14.3 下一步 115：stepgs／sgs2／tro／tzs 兩端逐高程貼護岸前緣（有縫補實、伸進護岸裁掉），數量加減「端部貼護岸」
// 溪流.tcproj（ENV.REF）在則用 0K+213.5；沒有就用 demo（sta 40）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const ref = path.join(ENV.REF, '溪流.tcproj'), has = fs.existsSync(ref), txt = fs.readFileSync(has ? ref : ENV.DEMO, 'utf8');
  const out = {};
  for (const k of ['stepgs', 'sgs2', 'tro', 'tzs']) {
    await pg.evaluate(([t]) => applyProject(JSON.parse(t), 'p87.tcproj'), [txt]); await pg.waitForTimeout(2500);
    const o = await pg.evaluate(([k, has]) => {
      const S = has ? 213.5 : 40; state.structSel = -1; stAdd(S, 'sill', 1); const st = state.structs[state.structSel]; CAT = { mode: 'swap' }; catPick('sl:' + k);
      const gaps = () => { const V = sltViews(st), E = (V.elev || []).filter(q => q.cl), pl = stPlace(st), dv = st.dir < 0 ? -1 : 1, off = +st.p.off || 0;
        let z0 = 1e9, z1 = -1e9; E.forEach(q => q.p.forEach(p => { z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }));
        const FL = v140Face('L', st.sta), FR = v140Face('R', st.sta), r = [];
        for (let t = 0.03; t < 1; t += 0.12) { const zr = z0 + (z1 - z0) * t; let lo = 1e9, hi = -1e9;
          E.forEach(q => { const P = q.p; for (let i = 0; i < P.length; i++) { const A = P[i], C = P[(i + 1) % P.length]; if ((A[1] - zr) * (C[1] - zr) > 0 || A[1] === C[1]) continue; const x = A[0] + (C[0] - A[0]) * (zr - A[1]) / (C[1] - A[1]), s = dv * (x + off); lo = Math.min(lo, s); hi = Math.max(hi, s); } });
          r.push([FR.has ? FR.a(pl.zS + zr) - hi : null, FL.has ? lo + FL.a(pl.zS + zr) : null]); }
        return r; };
      const q1 = stQty(st), row = q1.rows.find(x => x.v143 !== undefined), g1 = gaps(), card = /兩端貼護岸（逐高程）/.test(sltParamHTML(st));
      const sumV = q1.rows.filter(x => x.u === 'm³' && /混凝土/.test(x.it)).reduce((a, x) => a + x.v, 0);
      st.sp = Object.assign({}, st.sp, { __v143: 0 }); ST_SIG = ''; st._it = 0; rebuildAlignmentAndSections();
      const q0 = stQty(st), g0 = gaps(), row0 = row ? q0.rows.find(x => x.it === row.it) : null;
      return { row: row && { it: row.it, v: row.v, d: row.v143, fx: row.fx }, v0: row0 && row0.v, V: q1.V, sumV, g1, g0, card };
    }, [k, has]);
    out[k] = o;
    if (!o.card) fail(k + ' 參數卡沒有「兩端貼護岸（逐高程）」');
    const bad = o.g1.flat().filter(v => v !== null && Math.abs(v) > 0.03);
    if (bad.length) fail(k + ' 端部與護岸前緣仍有縫／重疊 ' + JSON.stringify(o.g1));
    if (Math.abs(o.V - o.sumV) > 0.01) fail(k + ' KPI 混凝土與數量列合計不符 ' + o.V + ' ' + o.sumV);
    const big = o.g0.flat().some(v => v !== null && Math.abs(v) > 0.1);
    if (big && !o.row) fail(k + ' 原本有縫／重疊但數量沒有「端部貼護岸」 ' + JSON.stringify(o.g0));
    if (o.row && Math.abs(o.row.v - (o.v0 + o.row.d)) > 0.02) fail(k + ' 端部貼護岸增減不一致 ' + JSON.stringify(o.row) + ' ' + o.v0);
    if (o.row && !/端部貼護岸/.test(o.row.fx)) fail(k + ' 計算式沒寫端部貼護岸');
  }
  if (has) { if (!(out.stepgs.row && out.stepgs.row.d > 0)) fail('stepgs 有縫應補實（增加） ' + JSON.stringify(out.stepgs.row));
    if (!(out.tzs.row && out.tzs.row.d < 0)) fail('tzs 伸進護岸應裁掉（減少） ' + JSON.stringify(out.tzs.row)); }
  console.log(JSON.stringify(Object.fromEntries(Object.entries(out).map(([k, o]) => [k, o.row && [o.v0, o.row.v, o.row.d]]))));
  console.log(errs.length ? errs : 'noerr'); await b.close();
})();
