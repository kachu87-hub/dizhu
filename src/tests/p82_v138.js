// v13.8：102 換型式依溪床寬＋三視圖回三窗／圖名記窗；101 梳子壩斜坡翼牆寬鎖定、止滑齒牆上下游；100 特徵線交叉 F1～F5（溪流.tcproj＝ref；無則 demo）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.removeItem('dizhu.v129fit'); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const ref = path.join(ENV.REF, '溪流.tcproj'), f = fs.existsSync(ref) ? ref : ENV.DEMO;
  await E(([t]) => applyProject(JSON.parse(t), 'p82.tcproj'), [fs.readFileSync(f, 'utf8')]); await W(3000);

  // ---- 102a：固床工之間換型式、壩換固床工 → 依溪床寬 ----
  let o = await E(() => {
    const s0 = state.alignment.startSta + 0.45 * (state.alignment.endSta - state.alignment.startSta), B = v129Bed(s0), out = { B: B.B, c: B.c, bad: [] };
    state.structSel = -1; stAdd(s0, 'sill', 1); const st = state.structs[state.structSel];
    ['steel', 'stepgs', 'sgs2', 'bcul', 'cdam', 'gcg', 'a0608'].forEach(k => { CAT = { mode: 'swap' }; catPick('sl:' + k); const w = st.p.w; if (k === 'a0608' ? w < Math.min(B.B, 18) - 0.6 : Math.abs(w - B.B) > 0.6 || Math.abs((st.dir || 1) * st.p.off - B.c) > 0.02) out.bad.push(k + ' w=' + w.toFixed(2) + ' off=' + st.p.off); });
    CAT = { mode: 'swap' }; catPick('sl:scd');
    out.scd = (2 * (sltRun(st).P.N_left + sltRun(st).P.N_mid + sltRun(st).P.N_right) - 1) * sltRun(st).P.S_col / 100 + 2 * sltRun(st).P.E_toe / 100;
    state.structSel = -1; stAdd(s0 + 25, 'dam', 1); const i = state.structSel, d = state.structs[i]; stChangeType(i, 'sill'); const B2 = v129Bed(d.sta);
    out.d2s = { w: d.p.w, want: B2.B + 4, off: (d.dir || 1) * d.p.off, c: B2.c };
    localStorage.setItem('dizhu.v129fit', '0'); CAT = { mode: 'swap' }; catPick('sl:tgb'); out.offTgb = st.p.w; localStorage.removeItem('dizhu.v129fit');
    return out;
  });
  if (o.bad.length) fail('102 換型式後寬度沒依溪床寬 ' + JSON.stringify(o));
  if (Math.abs(o.scd - o.B) > 1.5) fail('102 鋼構壩壩身沒湊到溪床寬 ' + o.scd + ' vs ' + o.B);
  if (Math.abs(o.d2s.w - o.d2s.want) > 0.05 || Math.abs(o.d2s.off - o.d2s.c) > 0.02) fail('102 壩改固床工沒依溪床寬、置中 ' + JSON.stringify(o.d2s));
  if (Math.abs(o.offTgb - o.B) < 0.6) fail('102 關掉「依溪床寬」仍套用 ' + o.offTgb);

  // ---- 102b：三視圖 ----
  o = await E(async () => {
    const sl = ms => new Promise(r => setTimeout(r, ms)), out = {};
    state.structSel = -1; stAdd(state.alignment.startSta + 0.7 * (state.alignment.endSta - state.alignment.startSta), 'sill', 1); CAT = { mode: 'swap' }; catPick('sl:gsp'); const i = state.structSel, st = state.structs[i];
    pgOpen('st', i); await sl(1500); out.v = PG.view; out.nm0 = V136_CELLS.map(c => V136.cells[c].nm || '');
    v136Max('bl'); await sl(300); out.btn = document.querySelector('.v136-cell[data-c="bl"] .v136-mx').textContent;
    pgClose(); await sl(300); pgOpen('st', i); await sl(1500); out.m1 = V136.max;
    v136Max('br'); await sl(200); pgView('TRI'); await sl(800); out.m2 = V136.max;
    st.sp = Object.assign({}, st.sp, { __wg: '0' }); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); await sl(1600);
    out.nm1 = V136_CELLS.map(c => V136.cells[c].nm || ''); out.all = V136_CELLS.some(c => V136.cells[c].src === 'ALL');
    pgClose(); await sl(200); return out;
  });
  if (o.v !== 'TRI' || o.m1 !== null || o.m2 !== null) fail('102 三視圖重開／按鈕沒回三窗 ' + JSON.stringify(o));
  if (!/還原三窗/.test(o.btn)) fail('102 放大鈕沒標「還原三窗」 ' + o.btn);
  if (o.all || o.nm1.join() !== o.nm0.join()) fail('102 區塊清單變了窗沒照圖名 ' + JSON.stringify(o));

  // ---- 101：梳子壩 ----
  o = await E(() => {
    state.structSel = -1; stAdd(state.alignment.startSta + 0.3 * (state.alignment.endSta - state.alignment.startSta), 'sill', 1); CAT = { mode: 'swap' }; catPick('sl:comb'); const i = state.structSel, st = state.structs[i], out = {};
    stRecalc(); const q0 = JSON.stringify((st._q || {}).rows || sltRun(st).rows);
    sltSet('p_W_slope_R', { value: '4000' }); stRecalc(); out.sp = st.sp.p_W_slope_R; out.same = JSON.stringify((st._q || {}).rows || sltRun(st).rows) === q0;
    out.dead = v115IsDead(st, 'p_W_slope_R'); out.why = v115Why(st, 'p_W_slope_R');
    const R = sltRun(st, { draw: true }), S = R.L.V.sect[0].p, B = R.P.B_base / 100; out.keyU = S.filter(p => p[1] < -7.5).map(p => p[0]);   // 齒牆底兩點的 u
    out.Bh = B / 2; out.def = TCO_S.comb.PR.find(q => q.k === 'p_key_pos').def;
    sltSet('p_key_pos', { value: '0' }); out.keyUp = sltRun(st, { draw: true }).L.V.sect[0].p.filter(p => p[1] < -7.5).map(p => p[0]);
    return out;
  });
  if (o.sp !== undefined || !o.same) fail('101a 引擎壩翼開啟時改斜坡翼牆水平寬仍有作用 ' + JSON.stringify(o));
  if (!o.dead || !/③/.test(o.why)) fail('101a 斜坡翼牆水平寬沒灰掉 ' + o.why);
  if (o.def !== '1' || !(o.keyU.length === 2 && o.keyU.every(u => u > 0))) fail('101c 止滑齒牆預設應在下游 ' + JSON.stringify(o));
  if (!(o.keyUp.length === 2 && o.keyUp.every(u => u < 0))) fail('101c 改上游無效 ' + JSON.stringify(o.keyUp));

  // ---- 100：特徵線交叉 ----
  o = await E(async () => {
    const sl = ms => new Promise(r => setTimeout(r, ms)), out = {};
    const P = state.points.filter(p => !p.brk); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; P.forEach(p => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const cx = (x0 + x1) / 2 + 0.37, cy = (y0 + y1) / 2 + 0.41;
    V123.brk = []; const A = v123NewLine([{ x: cx - 15, y: cy }, { x: cx + 15, y: cy }]), B = v123NewLine([{ x: cx, y: cy - 15 }, { x: cx, y: cy + 1 }]);
    const z0 = Math.round((sampleTINElevation(cx, cy) || 100) * 100) / 100; out.z0 = z0; A.pts.forEach(q => { q.z = z0; q.zs = 'man'; }); B.pts.forEach(q => { q.z = z0 + 0.4; q.zs = 'man'; }); A.pts[0] = Object.assign({}, A.pts[0], { x: cx - 15.3, y: cy }); A.pts[1] = Object.assign({}, A.pts[1], { x: cx + 15.2, y: cy }); B.pts[0] = Object.assign({}, B.pts[0], { x: cx, y: cy - 15.1 }); B.pts[1] = Object.assign({}, B.pts[1], { x: cx, y: cy + 1.2 });
    V123.opt = Object.assign(v123Def(), { minFlat: false }); V123.brk.push(A, B); v123Rebuild(); await sl(400);
    const e = V138.xl[0]; out.n = V138.xl.length; out.z = e && e.z; out.dz = e && e.dz; out.ob = e && e.ob && e.ob.v;
    out.chk = chkCollect().filter(x => x.cat === '特徵線').length;
    v138XSet(e.key, 'hi'); await sl(300); out.hi = V138.xl[0].z; out.tinHi = sampleTINElevation(V138.xl[0].x, V138.xl[0].y);
    v138XSet(e.key, 'new', z0 - 0.5); await sl(300); out.tinNew = sampleTINElevation(V138.xl[0].x, V138.xl[0].y); out.chk2 = chkCollect().filter(x => x.cat === '特徵線').length;
    out.sv = (collectProject().data.v123.opt.xo || {})[e.key];
    document.querySelector('.panel-tab[data-tab="tab-tin"]') && document.querySelector('.panel-tab[data-tab="tab-tin"]').click(); v123UI(); out.ui = document.querySelectorAll('#v138x tr').length;
    v138Trim(); await sl(300); out.bEnd = B.pts[B.pts.length - 1].y - cy;
    v123Set('cross', false); await sl(300); out.f5 = { ok: V123.stat.ok, m: V138.xl.map(q => q.m).join(), w: V123.stat.warn.join('|') };
    V123.brk = []; V123.opt = v123Def(); v123Rebuild(); return out;
  });
  if (o.n !== 1 || Math.abs(o.z - o.z0 - 0.2) > 1e-6 || Math.abs(o.dz - 0.4) > 1e-6) fail('100 F1 交叉清單／預設平均 ' + JSON.stringify(o));
  if (o.chk !== 1 || o.chk2 !== 0) fail('100 F4 檢核清單：高差大且未指定應列 1 筆、指定後不列 ' + JSON.stringify(o));
  if (Math.abs(o.hi - o.z0 - 0.4) > 1e-6 || Math.abs(o.tinHi - o.z0 - 0.4) > 1e-3 || Math.abs(o.tinNew - o.z0 + 0.5) > 1e-3) fail('100 F2 每個交點各自選高程 ' + JSON.stringify(o));
  if (!o.sv || o.sv.m !== 'new') fail('100 F2 交點設定沒存檔');
  if (!(o.ui >= 2)) fail('100 F1 卡片沒有交叉清單');
  if (!(Math.abs(o.ob - 1.2) < 0.01) || Math.abs(o.bEnd) > 1e-3) fail('100 F3 修剪過頭 ' + JSON.stringify(o));
  if (o.f5.ok !== 2 || o.f5.m !== 'skip' || !/只略過交叉的/.test(o.f5.w)) fail('100 F5 只略過交叉段 ' + JSON.stringify(o.f5));

  console.log(errs.length ? errs.join('\n') : 'noerr');
  await b.close();
})();
