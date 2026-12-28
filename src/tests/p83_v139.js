// v13.9：103 固床工換型式後一律接到兩岸（全型式掃描：兩側縫 ≤ 0.05 m、超出 ≤ 2.6 m；有引擎壩翼者翼端 ≥ 牆腳）、
//        預鑄拱型自動增加拱跨數、溢流口型壩翼補到牆腳外 2 m；階梯式固床工既有固床工畫到胸牆頂、無斜角線
// 溪流.tcproj（ENV.REF）在則用 0K+213.5（溪床約 34.3 m）；沒有就用 demo。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.removeItem('dizhu.v129fit'); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const ref = path.join(ENV.REF, '溪流.tcproj'), has = fs.existsSync(ref);
  await E(([t]) => applyProject(JSON.parse(t), 'p83.tcproj'), [fs.readFileSync(has ? ref : ENV.DEMO, 'utf8')]); await W(3000);

  // ---- 103：全型式掃描 ----
  let o = await E((has) => {
    const A = state.alignment, S = has ? 213.5 : A.startSta + 0.45 * (A.endSta - A.startSta), out = { bad: [], n: 0 };
    const PART = ['gen', 'fw', 'gro', 'tdr', 'sst', 'fst'];
    Object.keys(SLT).forEach(k => {
      if (PART.includes(k)) return; state.structSel = -1; stAdd(S, 'sill', 1); const st = state.structs[state.structSel];
      try {
        CAT = { mode: 'swap' }; catPick('sl:' + k); const B = v129Bed(st.sta), c = (st.dir || 1) * st.p.off, V = sltViews(st) || {}, wg = v114On(st);
        let xL, xR;
        if (wg) { const g = stGeo(st); xL = -g.xmin; xR = g.xmax; }
        else { const src = (k === 'g604' || !(V.elev || []).length) ? (V.plan || []).map(q => ({ p: q.p.map(p => [p[1]]) })) : V.elev; let a = Infinity, z = -Infinity; src.forEach(q => q.p.forEach(p => { a = Math.min(a, p[0]); z = Math.max(z, p[0]); })); xL = -a; xR = z; }
        const gL = c - xL + B.eL, gR = B.eR - c - xR; out.n++;
        if (gL > 0.05 || gR > 0.05) out.bad.push(`${k} 沒接到兩岸 縫 左${gL.toFixed(2)}／右${gR.toFixed(2)} m`);
        if (!wg && (gL < -2.6 || gR < -2.6)) out.bad.push(`${k} 超出兩岸太多 左${(-gL).toFixed(2)}／右${(-gR).toFixed(2)} m`);
        if (wg && k === 'n1') { const e = stEff(st, 'L'); out.n1 = { r2: e.r2, xR, half: B.B / 2 }; }
        if (k === 'a0608') { const R = sltRun(st); out.a = { N: R.P.N_arch, Lt: R.P.L_total, B: B.B, rows: R.rows.map(r => r.name) }; }
      } catch (er) { out.bad.push(k + ' 錯誤 ' + er.message); }
      state.structs.splice(state.structs.indexOf(st), 1); state.structSel = -1; ST_SIG = '';
    });
    rebuildAlignmentAndSections(); return out;
  }, has);
  console.log('掃描', o.n, '型', JSON.stringify({ a: o.a, n1: o.n1 }));
  if (o.n < 20) fail('103 掃描型式太少 ' + o.n);
  o.bad.forEach(m => fail('103 ' + m));
  if (has && !(o.a && o.a.N >= 3 && Math.abs(o.a.Lt / 100 - o.a.B) < 0.6 && o.a.rows.some(s => new RegExp('共 ' + (o.a.N + 1) + ' 座').test(s)))) fail('103a 預鑄拱型沒增加拱跨數 ' + JSON.stringify(o.a));
  if (has && !(o.n1 && o.n1.xR >= o.n1.half + 1.95)) fail('103b 溢流口型壩翼沒補到牆腳外 2 m ' + JSON.stringify(o.n1));

  // ---- 103a fit 函式：窄溪床仍 2 跨（＝原圖雙拱），寬溪床加跨；關掉依溪床寬時不加跨 ----
  o = await E(() => { const f = SLT.a0608.fit, r8 = f({}, 8), r34 = f({}, 34.31); localStorage.setItem('dizhu.v129fit', '0'); const rOff = f({}, 34.31); localStorage.removeItem('dizhu.v129fit');
    const R2 = TCO_S.a0608.run({}), R5 = TCO_S.a0608.run({ p_N_arch: 5, p_L2: 566, p_L2R: 566 }, { draw: true });
    return { r8, r34, rOff, L2: R2.P.L_total, L5: R5.P.L_total, nPed5: R5.rows[1].name, pc5: R5.rows[2].qty, pc2: R2.rows[2].qty }; });
  if (o.r8.p_N_arch !== 2 || o.r34.p_N_arch !== 5 || o.r34.p_L2 !== 566 || o.rOff.p_N_arch !== 2) fail('103a fit 拱跨數 ' + JSON.stringify(o));
  if (o.L2 !== 876 || o.L5 !== 3430 || !/共 6 座/.test(o.nPed5)) fail('103a 全長／墩座數 ' + JSON.stringify(o));

  // ---- 階梯式固床工 A-A：既有固床工畫到胸牆頂（背坡連續）、無斜角線；本體背面貼背坡 ----
  o = await E(() => {
    const R = TCO_S.stepgs.run({ p_top_ovf: '0' }/* v14.2：預設改齊溢洪口，這裡驗 v13.9「依胸牆高」畫法 */, { draw: true }), O = R.O || [], ex = O.find(q => q.ly === 'EXIST' && q.p && q.p.length >= 6), out = {};
    out.ex = ex ? ex.p.slice(0, 4).map(p => p.map(v => Math.round(v * 10) / 10)) : null;
    out.bevel = O.filter(q => q.ly === 'CONC' && q.p).some(q => q.p.some((p, i) => i && Math.abs(p[0] - q.p[i - 1][0] - 35) < 0.5 && Math.abs(Math.abs(p[1] - q.p[i - 1][1]) - 50) < 0.5));
    const S = R.L.V.sect, zs = S[1].p.map(p => p[1]); out.exTop = Math.max(...zs); out.conc = R.rows[0].qty; return out;
  });
  if (!o.ex || Math.abs(Math.abs(o.ex[1][1] - o.ex[2][1]) - 50) > 0.5 || Math.abs((o.ex[2][0] - o.ex[1][0]) - 15) > 0.5) fail('stepgs 既有固床工沒畫到胸牆頂 ' + JSON.stringify(o.ex));
  if (o.bevel) fail('stepgs 仍有胸牆頂斜角線');
  if (Math.abs(o.exTop) > 1e-6) fail('stepgs 本系統斷面既有固床工淡線沒到胸牆頂 ' + o.exTop);
  if (Math.abs(o.conc - 84.32) > 0.01) fail('stepgs 混凝土（胸牆背面貼背坡）應 84.32 ' + o.conc);

  console.log(errs.length ? errs : 'noerr'); await b.close();
})();
