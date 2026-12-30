// v14.7 下一步 124：魚道附掛工改用完整原圖幾何（多階迴轉、出口段、原圖視圖、原工具 28 列數量）
// 用 ENV.REF 的溪流.tcproj（不在時用 demo，只做能做的部分）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const ref = n => path.join(ENV.REF, n), has = fs.existsSync(ref('溪流.tcproj'));
  const load = async f => { const t = fs.readFileSync(f, 'utf8'); await pg.evaluate(([t, n]) => applyProject(JSON.parse(t), n), [t, path.basename(f)]); await pg.waitForTimeout(2500); };
  await load(has ? ref('溪流.tcproj') : ENV.DEMO); const S0 = has ? 300 : 40;
  const r = await pg.evaluate(S0 => {
    const o = {}; const rv = state.revs.findIndex(r => { const L = rvLim(r); return S0 >= L.a && S0 <= L.b; }); if (rv < 0) return { none: 1 };
    state.rvSel = rv; const sec0 = state.sections.reduce((b, x) => !b || Math.abs(x.sta - S0) < Math.abs(b.sta - S0) ? x : b, null); state.selectedStaIdx = state.sections.indexOf(sec0);
    v144FishAdd(rv); const i = state.att.length - 1, a = state.att[i]; if (!a || a.kind !== 'fish') return { none: 2 };
    const sd = v99Sides(a)[0], G = v147G(a), g = G.g, Q = v99Qty(a), R = TCO_S.fw.run(v147Sp(a));
    o.full = v147Full(a); o.nl = v147NL(a); o.L = Q.L; o.xO = g.xO; o.len = a.s1 - a.s0; o.nr = Q.rows.length; o.nOrig = R.rows.length;
    o.same = R.rows.every((x, k) => Q.rows[k] && Math.abs(Q.rows[k].v - (/^(孔|座|支|塊|片)$/.test(x.unit) ? Math.round(x.qty) : x.qty)) < 1e-6);
    o.exc = Q.rows.some(x => /結構物開挖/.test(x.it));
    const ent = v147ToeAt(a, sd, v147Sta(a, v147XEnt(g))); o.z0 = a.sp.p_Z0; o.entZ = ent.z; o.zf = a.sp.p_Zf;
    // 各斷面：有多階切面；靠岸側貼護岸前緣
    const secs = state.sections.filter(s => s.sta >= a.s0 - 0.02 && s.sta <= a.s1 + 0.02);
    o.secN = secs.map(s => v99SecPolys(s, a).reduce((t, G) => t + G.polys.length, 0));
    o.gap = secs.map(s => { const x = v147X(a, s.sta); if (x < g.xs || x > g.xe(1)) return 0; const zr = v147ZRef(a, x), F = v147ToeAt(a, sd, s.sta, zr).a; return Math.abs(v147Off(a, sd, s.sta, 0) - F); });
    o.lanes = (() => { const s = secs.find(s => { const x = v147X(a, s.sta); return x > g.xs + 50 && x < g.xe(2) - 50; }); return s ? v147Slice(a, s.sta).filter(q => q.r === 'slab').length : -1; })();
    o.prof = v144FishProf(a)[0].P.length; o.plan = v147PlanPolys(a, sd).length;
    { const L = []; const D = { poly: (p, ly) => L.push(ly), line: () => 0, text: () => 0, circle: () => 0 }; rvDxfPlan(D); o.dxf = L.filter(x => x === 'ATTACH_PLAN').length; }
    { const L = []; const D = { poly: (p, ly) => L.push(ly), line: () => 0, text: () => 0, circle: () => 0 }; const s = secs[Math.floor(secs.length / 2)]; rvDxfCross(D, s, x => x, z => z, 0.3); o.dxfX = L.filter(x => x === 'SEC_ATTACH').length; }
    try { V3D.x95 = null; const m = v3dBuild(); o.v3d = !!m; } catch (e) { o.e3 = e.message; }
    // 改最上階斜坡長：總長跟著變、出口端不動
    const sup = a.sp.__sup; v145Set(i, 'p_L', { value: '1500' }); o.dL = (a.s1 - a.s0) - o.len; o.supKeep = Math.abs(a.sp.__sup - sup) < 1e-9;
    // 階數 4：3 段斜坡
    v145Set(i, 'p_nS', { value: '4' }); o.nl4 = v147NL(a); o.nr4 = v99Qty(a).rows.length;
    // 入口底高程 +0.5：基礎底跟著 +0.5
    const zf0 = +a.sp.p_Zf; v145Set(i, 'p_Z0', { value: String(+a.sp.p_Z0 + 0.5) }); o.dZf = +a.sp.p_Zf - zf0;
    // 用護岸牆面：不畫靠岸側牆、混凝土扣掉
    v145Set(i, 'p_nS', { value: '3' }); v145Set(i, 'p_L', { value: '1880' }); const c1 = v99Qty(a).rows.find(x => /第二階 280kg/.test(x.it)).v;
    v145Set(i, 'p_bwm', { value: '0' }); const c0 = v99Qty(a).rows.find(x => /第二階 280kg/.test(x.it)).v, P = v145P(a), hs = (P.h + P.s) / 100;
    o.dC = c1 - c0; o.dCx = (P.bw / 100 + P.t / 100) / 2 * hs * P.L / 100; o.bankN = secs.reduce((t, s) => t + v147Slice(a, s.sta).filter(q => q.r === 'bank').length, 0);
    o.bwNA = !!V145_NA.p_bw;
    // 階數 2：回到沿護岸直槽（v14.6）
    v145Set(i, 'p_nS', { value: '2' }); o.st = { full: v147Full(a), L: v99Qty(a).L, na: !!V145_NA.p_L, ns: !V145_NA.p_nS, geo: !!v145Geo(secs[1] || secs[0], a, sd) };
    v145Set(i, 'p_nS', { value: '3' }); o.back = v147Full(a);
    // 專頁：原圖視圖下拉、標準圖
    v145PgOpen(i); const hd = [...document.querySelectorAll('#v145Pg .v145c .hd select')].map(s => [...s.options].map(x => x.textContent).join('|'));
    o.hd = hd; o.selP = (document.querySelector('#v145Pg .v145c[data-c="p"] .hd select') || {}).value; const S = v147Std(a); o.blk = S.B.map(x => x.nm); o.px = v145PrimsX(a).length;
    v145PgTab('std'); o.std = v145PrimsS(a).length; v145PgTab('tri'); v145PgClose();
    // 舊專案（v14.6 存的直槽魚道 sp：nS 3、入口在下游端、基礎底 791.78）→ 開檔後改多階、基礎底跟入口
    const old = v99Norm({ host: 'rv', hid: state.revs[rv].id, at: 'toe', kind: 'fish', s0: a.s0, s1: a.s0 + 6, sp: Object.assign({}, TCO_S.fw.DEF, { p_Z0: 650, p_S: 3, __zfix: 1 }) });
    state.att.push(old); const j = state.att.length - 1; rebuildAlignmentAndSections(); const b2 = state.att[j];
    o.old = { full: v147Full(b2), v147: b2.sp.__v147, zf: +b2.sp.p_Zf - +b2.sp.p_Z0, len: b2.s1 - b2.s0, chk: v99Qty(b2).chk.length };
    return o;
  }, S0);
  if (process.env.V) console.log(JSON.stringify(r));
  if (r.none) { if (has) fail('找不到可掛魚道的護岸 ' + r.none); }
  else {
    if (!r.full || r.nl !== 2) fail('新增魚道預設應為原圖多階（2 段斜坡）' + JSON.stringify([r.full, r.nl]));
    if (Math.abs(r.L - r.xO / 100) > 1e-6 || Math.abs(r.len - r.xO / 100) > 0.01) fail(`總長應＝原圖 xO ${r.xO / 100}：${r.L}、範圍 ${r.len}`);
    if (r.nOrig !== 28 || r.nr !== 29 || !r.same || !r.exc) fail(`數量應＝原工具 28 列＋開挖：${r.nOrig}/${r.nr} same=${r.same} exc=${r.exc}`);
    if (Number.isFinite(r.entZ) && Math.abs(r.z0 - r.entZ) > 0.006) fail(`入口底高程應＝入口處護岸基礎頂 ${r.z0} vs ${r.entZ}`);
    if (Math.abs(r.z0 - r.zf - (793.07 - 791.78)) > 0.011) fail('外側擋牆基礎底應＝入口底−1.29 ' + (r.z0 - r.zf));
    if (!r.secN.length || r.secN.some(n => n < 1)) fail('魚道範圍內每個斷面都應有切面 ' + JSON.stringify(r.secN));
    r.gap.forEach(x => { if (x > 0.01) fail('靠岸側牆背應貼護岸前緣 ' + x); });
    if (r.lanes !== 2 && r.lanes !== -1) fail('兩階並排處應切到 2 個底板 ' + r.lanes);
    if (r.prof < 6 || r.plan < 20 || r.dxf < 20 || r.dxfX < 2) fail('縱斷／平面／DXF 應依原圖幾何 ' + JSON.stringify([r.prof, r.plan, r.dxf, r.dxfX]));
    if (r.e3 || !r.v3d) fail('3D 建立失敗 ' + r.e3);
    if (Math.abs(r.dL + 3.8) > 0.02 || !r.supKeep) fail(`最上階斜坡長 −3.8 m 總長應 −3.8、出口端不動：${r.dL} ${r.supKeep}`);
    if (r.nl4 !== 3 || r.nr4 < 30) fail('階數 4 應 3 段斜坡、多一階數量 ' + JSON.stringify([r.nl4, r.nr4]));
    if (Math.abs(r.dZf - 0.5) > 0.011) fail('入口底高程 +0.5 基礎底應跟著 +0.5 ' + r.dZf);
    if (Math.abs(r.dC - r.dCx) > 0.01 || r.bankN || !r.bwNA) fail(`用護岸牆面：應扣靠岸側牆 ${r.dCx.toFixed(3)}（實扣 ${r.dC.toFixed(3)}）、不畫、bw 灰掉 ${r.bankN} ${r.bwNA}`);
    if (r.st.full || !r.st.na || !r.st.ns || !r.st.geo || !(r.st.L > 0)) fail('階數 2 應回沿護岸直槽 ' + JSON.stringify(r.st));
    if (!r.back) fail('階數 3 應再回多階');
    if (r.hd.length !== 2 || !r.hd.every(h => /俯視/.test(h) && /正視/.test(h) && /剖面/.test(h))) fail('專頁原圖視圖下拉應有俯視、正視、剖面 ' + JSON.stringify(r.hd));
    if (!/俯視/.test((r.blk[r.blk.length ? 0 : 0] || '') + r.blk.join())) fail('原圖切塊應有俯視圖 ' + JSON.stringify(r.blk));
    if (r.px < 5 || r.std < 200) fail('專頁現地橫斷／標準圖圖元太少 ' + JSON.stringify([r.px, r.std]));
    if (!r.old.full || r.old.v147 !== 1 || Math.abs(r.old.zf + 1.29) > 0.011 || Math.abs(r.old.len - r.xO / 100) > 0.05) fail('舊專案魚道應轉多階、基礎底跟入口 ' + JSON.stringify(r.old));
  }
  // 三個基本檔：每段護岸加多階魚道、開專頁，無頁面錯誤
  for (const f of ['溪流.tcproj', '崩塌地.tcproj', '道路.tcproj']) {
    if (!fs.existsSync(ref(f))) continue; await load(ref(f));
    const q = await pg.evaluate(() => { const o = []; (state.revs || []).forEach((rv, k) => { try { const L = rvLim(rv), s = (L.a + L.b) / 2, sec = state.sections.reduce((b, x) => !b || Math.abs(x.sta - s) < Math.abs(b.sta - s) ? x : b, null);
      state.selectedStaIdx = state.sections.indexOf(sec); v144FishAdd(k); const i = state.att.length - 1; v99Qty(state.att[i]); v145PgOpen(i); v145PgTab('std'); v145PgTab('tri'); v145PgClose(); o.push(v147Full(state.att[i]) ? 1 : 0); } catch (e) { o.push('E ' + e.message); } }); return o; });
    q.forEach(x => { if (typeof x === 'string') fail(f + ' ' + x); });
  }
  await b.close();
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
  console.log('p91 noerr');
})();
