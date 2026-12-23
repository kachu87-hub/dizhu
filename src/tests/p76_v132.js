// v13.2：148 號第三版（排水溝平面細節、縱斷溝頂／基礎底、工項清單縮圖一律斷面圖）；數量不變（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t), demo = fs.readFileSync(ENV.DEMO, 'utf8');
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), demo); await W(2500);
  // 每型式排水溝：平面細節、DXF 圖層、縱斷溝頂線；關閉時沒有，數量列相同
  const o = await E(() => {
    const out = [], A = state.alignment, a = A.startSta || 0, L = (A.endSta || A.totalLength) - a;
    DN_ORDER.forEach(k => {
      state.dns = []; dnAdd('A', k); const d = state.dns[0]; Object.assign(d, { s0: a + L * 0.3, s1: a + L * 0.6, side: 'L', e: 5 }); d._k = null;
      const run = () => { V132.det = new WeakMap(); const ly = []; const D = { poly: (P, l) => ly.push(l), text: () => { }, line: () => { } }; dnDxfPlan(D); const pl = []; dnDxfProfile({ poly: (P, l, c, w, cl, lt) => pl.push(lt || ''), text: () => { } }, x => x, z => z, a, a + L, 0.3);
        return { det: v132DnDet(d).length, dxf: ly.filter(x => x === 'DN_PLAN_DET').length, prof: pl.length, rows: JSON.stringify(dnRows(d).map(r => [r.it, +(+r.v).toFixed(4)])) }; };
      const on = run(); localStorage.setItem('dizhu.v132', '0'); const off = run(); localStorage.removeItem('dizhu.v132');
      out.push({ k, rd: dnIsRd(d) || !V132_DITCH.includes(k), on, off });
    });
    state.dns = []; return out;
  });
  o.forEach(({ k, rd, on, off }) => {
    if (k !== 'bl2' && !on.det) fail(k + ' 沒有平面細節');
    if (k !== 'bl2' && !on.dxf) fail(k + ' DXF 沒有 DN_PLAN_DET');
    if (off.dxf) fail(k + ' 關閉後仍有 DN_PLAN_DET');
    if (!rd && on.prof < off.prof + 1) fail(k + ' 縱斷沒有加溝頂線 ' + on.prof + '/' + off.prof);
    if (rd && on.prof !== off.prof) fail(k + ' 非溝類縱斷線數改變');
    if (on.rows !== off.rows) fail(k + ' 數量列改變');
  });
  // 放大才畫：畫面縮小時不畫細節、放大時畫（不出錯）
  await E(() => { const A = state.alignment, a = A.startSta || 0, L = (A.endSta || A.totalLength) - a; state.dns = []; dnAdd('A', 'gab'); Object.assign(state.dns[0], { s0: a + L * 0.3, s1: a + L * 0.6, side: 'L', e: 5 }); setViewMode('2D'); const q = dnAt(state.dns[0], a + L * 0.45); state.cam2D.cx = q.x; state.cam2D.cy = q.y; state.cam2D.scale = 60; requestRedraw(); }); await W(600);
  // 縮圖：結構物、護岸、排水溝全部用新規則產生
  const t = await E(() => { if (typeof V135 !== 'undefined') for (const k in V135.TH) delete V135.TH[k];/* v13.5：先清掉內嵌縮圖再驗產生規則（壩類改立面，仍走 v13.2 繪製） */ V132.TH.clear(); const R = []; catItems().filter(it => ['st', 'rv', 'dn'].includes(it.kind)).forEach(it => { const u = catThumb(it); R.push([it.id, !!u && u.length > 500, V132.TH.has(it.id), (v132Prims(it) || []).length]); }); return R; });
  t.forEach(([id, ok, mine, n]) => { if (!ok) fail(id + ' 縮圖空白'); if (!mine) fail(id + ' 縮圖不是斷面圖規則'); if (!n) fail(id + ' 斷面圖元 0'); });
  if (t.length < 70) fail('縮圖項目數 ' + t.length);
  // 箱涵用橫向正視圖（斷面圖）
  const bc = await E(() => { const V = sltViews({ type: 'sill', sty: 'bcul', sp: {} }), P = v132Prims({ kind: 'st', sty: 'bcul', id: 'sl:bcul' }); return P.length === ((V.delev || V.elev) || []).filter(q => q.p && q.p.length >= 2).length; });
  if (!bc) fail('箱涵縮圖沒用正視圖');
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
