// v13.1：148 號第二版（壩與固床工 B／C 項）三視圖改取原圖、數量不變、stf 橫斷、把手試算上限（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t), demo = fs.readFileSync(ENV.DEMO, 'utf8');
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), demo); await W(2500);
  const K = ['steel', 'tgb', 'still', 'fw', 'stepgs', 'sgs2', 'stf', 'dsr', 'gro', 'tro', 'tzs', 'sst', 'fst', 'cst'];
  const NOV = { tgb: ['elev'], still: ['sect'] };
  // 每型式：顯示圖元三視圖都有、落在原本外框附近；數量列與關閉時相同
  const o = await E(([K, NOV]) => {
    const bb = A => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; (A || []).forEach(q => q.p.forEach(([x, y]) => { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); })); return [a, b, c, d]; };
    const out = {};
    K.forEach(k => { state.structs = []; state.structSel = -1; stAdd(65.27, 'sill'); state.structSel = 0; sltSetType(k); rebuildAlignmentAndSections();
      const st = state.structs[0], V = sltViews(st), r = { miss: [], far: [] };
      ['plan', 'sect', 'elev'].forEach(vn => { if ((NOV[k] || []).includes(vn)) return; const D = V['d' + vn]; if (!D || !D.length) { r.miss.push(vn); return; }
        const G = V[vn] && V[vn].length ? bb(V[vn]) : (vn === 'sect' ? bb(V.elev) : null); if (!G) return; const B = bb(D), s = Math.max(G[2] - G[0], G[3] - G[1], 1);
        const c0 = [(B[0] + B[2]) / 2, (B[1] + B[3]) / 2], c1 = [(G[0] + G[2]) / 2, (G[1] + G[3]) / 2];
        if (vn !== 'sect' && Math.hypot(c0[0] - c1[0], c0[1] - c1[1]) > s * 0.6) r.far.push(vn); });
      r.rows = JSON.stringify(sltRun(st).rows); r.ex = JSON.stringify([st.p, st.zB]);
      out[k] = r; });
    return out; }, [K, NOV]);
  K.forEach(k => { if (o[k].miss.length) fail(k + ' 缺顯示視圖 ' + o[k].miss); if (o[k].far.length) fail(k + ' 視圖偏離 ' + o[k].far); });
  // 關閉 v131 → 回到原本（沒有顯示圖元），數量列、外包相同
  const off = await E(K => { localStorage.setItem('dizhu.v131v', '0'); const out = {};
    K.forEach(k => { state.structs = []; state.structSel = -1; stAdd(65.27, 'sill'); state.structSel = 0; sltSetType(k); SLT_VC.clear(); if (typeof V114 !== 'undefined') V114.VC.clear(); rebuildAlignmentAndSections();
      const st = state.structs[0], V = sltViews(st); out[k] = { d: !!(V.dplan || V.dsect || V.delev), rows: JSON.stringify(sltRun(st).rows), ex: JSON.stringify([st.p, st.zB]) }; });
    localStorage.removeItem('dizhu.v131v'); SLT_VC.clear(); if (typeof V114 !== 'undefined') V114.VC.clear(); return out; }, K);
  K.forEach(k => { if (off[k].d) fail(k + ' 關閉後仍有顯示視圖'); if (off[k].rows !== o[k].rows) fail(k + ' 數量列改變'); if (off[k].ex !== o[k].ex) fail(k + ' 外包參數改變'); });
  // stf：落差在下游趾，正視圖畫在落差樁號上游側斷面；DXF 有 STRUCT_ELEV
  let r = await E(() => { state.structs = []; state.structSel = -1; stAdd(65.27, 'sill'); state.structSel = 0; sltSetType('stf'); rebuildAlignmentAndSections();
    const st = state.structs[0], t = st.sta + (st.dir < 0 ? -1 : 1) * v100DropOff(st), sec = state.sections.find(s => Math.abs(s.sta - t) < 0.03 && s.side !== 'post'); let n = 0; if (sec) v131StfAt(sec, () => n++);
    let dx = 0; if (sec) { const L = []; const D = { poly: (P, ly) => L.push(ly), text: () => { }, line: () => { } }; stDxfCross(D, sec, x => x, z => z, 0.3); dx = L.filter(x => x === 'STRUCT_ELEV').length; }
    return { sec: !!sec, n, dx }; });
  if (!r.sec || r.n !== 1 || !r.dx) fail('stf 橫斷 ' + JSON.stringify(r));
  // 畫面：平面、縱斷、橫斷都畫得出（不丟錯）
  await E(() => { state.structs = []; state.structSel = -1; stAdd(65.27, 'sill'); state.structSel = 0; sltSetType('stepgs'); rebuildAlignmentAndSections(); pgOpen('st', 0, 'CROSS'); }); await W(600);
  for (const v of ['PROFILE', '2D', 'CROSS']) { await E(v => pgView(v), v); await W(500); }
  // 把手試算上限：cst 開縱斷後 3 秒內原圖重算次數有限
  r = await E(() => { pgClose(); window.__n = 0; const R = TCO_S.cst.run; TCO_S.cst.run = function () { window.__n++; return R.apply(this, arguments); }; state.structs = []; state.structSel = -1; stAdd(65.27, 'sill'); state.structSel = 0; sltSetType('cst'); rebuildAlignmentAndSections(); pgOpen('st', 0, 'CROSS'); pgView('PROFILE'); window.__R = R; return 0; });
  await W(3000); r = await E(() => { TCO_S.cst.run = window.__R; return window.__n; });
  if (r > 25) fail('cst 原圖重算次數 ' + r);
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
