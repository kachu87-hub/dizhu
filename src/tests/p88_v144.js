// v14.4 下一步 116～119：靜水池有護岸不做自帶牆、魚道改護岸附掛工、梳子壩翼牆對稱 1:0.1、現地橫斷面主體上色其他灰
// 溪流.tcproj（ENV.REF）在則用 0K+213.5（兩岸有護岸）；沒有就只跑梳子壩與淡化開關（demo）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const ref = path.join(ENV.REF, '溪流.tcproj'), has = fs.existsSync(ref), txt = fs.readFileSync(has ? ref : ENV.DEMO, 'utf8');
  const load = async () => { await pg.evaluate(([t]) => applyProject(JSON.parse(t), 'p88.tcproj'), [txt]); await pg.waitForTimeout(2500); };
  // 118 梳子壩
  await load();
  const c = await pg.evaluate(() => {
    state.structSel = -1; stAdd(20, 'sill', 1); const st = state.structs[state.structSel]; CAT = { mode: 'swap' }; catPick('sl:comb');
    const P = v141P(st), ty = V141.TY.comb(P), q = stQty(st);
    return { ty, wdn: TCO_S.comb.PR.filter(x => /wdn/.test(x.k)).length, wdnOn: !!(sltRun(st, true).P || {}).wdn_on, V: q.V, err: q.err };
  });
  if (Math.abs(c.ty.sU - c.ty.sD) > 1e-9) fail('梳子壩翼牆上下游斜率應相同 ' + JSON.stringify(c.ty));
  if (Math.abs(c.ty.sU - 0.1) > 0.02) fail('梳子壩翼牆斜率應約 1:0.1 ' + JSON.stringify(c.ty));
  if (c.wdn) fail('梳子壩下游 1:0.5 加厚參數應拿掉');
  if (!(c.V > 0)) fail('梳子壩數量 ' + JSON.stringify(c));
  // 119 淡化開關
  const d = await pg.evaluate(() => { const a = v144DimOn(); v144DimSet(false); const b2 = v144DimOn(); v144DimSet(true); return [a, b2, v144DimOn(), /主體上色/.test(document.body.innerHTML + (typeof uimSetPop === 'function' ? '' : ''))]; });
  if (!d[0] || d[1] || !d[2]) fail('淡化開關 ' + JSON.stringify(d));
  if (has) {
    // 116 靜水池
    await load();
    const s = await pg.evaluate(() => {
      state.structSel = -1; stAdd(213.5, 'sill', 1); const st = state.structs[state.structSel]; CAT = { mode: 'swap' }; catPick('sl:still');
      const r1 = stQty(st).rows.map(r => r.it), card = /不做自帶牆/.test(sltParamHTML(st)), f = v144StillFlags(st);
      v144StillSet(false); const r0 = stQty(st).rows.map(r => r.it); v144StillSet(true);
      return { r1, r0, card, f: [f.N, f.P] };
    });
    const wall = a => a.filter(x => /牆/.test(x)).length;
    if (!s.card) fail('靜水池參數卡沒有「不做自帶牆」');
    if (!s.f[0] || !s.f[1]) fail('兩岸有護岸應兩邊都不做自帶牆 ' + s.f);
    if (wall(s.r1) >= wall(s.r0) || !s.r1.some(x => /鋪到護岸前緣|塊石/.test(x))) fail('靜水池牆列沒拿掉 ' + JSON.stringify([s.r1, s.r0]));
    // 117 魚道
    await load();
    const f = await pg.evaluate(() => {
      state.structSel = -1; stAdd(213.5, 'sill', 1); sltSetType('fw'); rebuildAlignmentAndSections(); if (state.structs.some(s => s.sty === 'fw') !== true) return { none: 1, early: 1 }; v144FwConvertNow();
      const a = (state.att || []).find(x => x.kind === 'fish'); if (!a) return { none: 1, sty: state.structs.map(s => s.sty) }; v145Set(state.att.indexOf(a), 'p_nS', { value: '2' });   // v14.7 起階數 ≥3 為原圖多階，本測試測直槽
      const secs = (state.sections || []).filter(x => x.sta >= Math.min(a.s0, a.s1) - 0.1 && x.sta <= Math.max(a.s0, a.s1) + 0.1).map(sec => {
        const G = v99SecPolys(sec, a)[0]; if (!G) return null; const F = G.fish;
        return [F.slab[F.slab.length - 2][0] - F.aI(F.z0 - 1e-4), F.zw - F.zTop]; }).filter(Boolean);
      return { left: state.structs.filter(s => s.sty === 'fw').length, secs, q: v99Qty(a).rows.map(r => [r.it, r.v]), tt: ttWorks().filter(w => /魚道/.test(w.name)).length };
    });
    if (f.none) fail('fw 在有護岸處應轉成魚道附掛工 ' + JSON.stringify(f));
    else {
      if (f.left) fail('轉換後不應留 fw 結構物');
      if (!f.secs.length) fail('魚道沒有斷面');
      f.secs.forEach(([g, t]) => { if (Math.abs(g) > 0.05) fail('魚道底板與護岸前緣有縫 ' + g); if (t > 1e-6) fail('魚道牆頂高過護岸頂 ' + t); });
      if (!f.q.some(r => /混凝土/.test(r[0]) && r[1] > 0)) fail('魚道數量沒有混凝土 ' + JSON.stringify(f.q));
      const n = f.q.find(r => /消能檻/.test(r[0])); if (n && n[1] !== Math.round(n[1])) fail('消能檻件數應為整數');
      if (!f.tt) fail('工程總表沒有魚道');
    }
    // 119 主畫面橫斷面
    await load();
    const x = await pg.evaluate(async () => {
      state.structSel = -1; stAdd(213.5, 'sill', 1); const st = state.structs[state.structSel]; rebuildAlignmentAndSections();
      state.selectedStaIdx = state.sections.findIndex(s => v144AtSec(st, s)); setViewMode('CROSS'); requestRedraw();
      await new Promise(r => setTimeout(r, 1500)); return { i: state.selectedStaIdx, n: V144.nDraw || 0 };
    });
    if (x.i < 0) fail('找不到結構物所在斷面');
    console.log('still', JSON.stringify(s), 'fish', JSON.stringify(f).slice(0, 400));
  }
  console.log('comb', JSON.stringify(c), 'dim', JSON.stringify(d));
  await b.close();
  if (errs.length) { console.log(errs.join('\n')); console.log('FAIL'); process.exit(1); }
  console.log('noerr');
})();
