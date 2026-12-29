// v14.1：108 丁壩壩底＝護岸基礎底＋根部植筋＋手改高程只關高程貼齊；109 魚道斷面最高階在靠岸側；
//        110/111b 8 種防砂壩式壩翼翼底寬＝本體端部、③ 卡翼頂寬／上下游坡；111a 改值後焦點與位置保留
// 溪流.tcproj（ENV.REF）在則用 0K+213.5；沒有就用 demo（只檢查不依案場的項目）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.setItem('dizhu.v144fw', '0'); /* v14.4：測舊的固床工式魚道 fw */ localStorage.removeItem('dizhu.v129fit'); localStorage.removeItem('dizhu.v141w'); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const ref = path.join(ENV.REF, '溪流.tcproj'), has = fs.existsSync(ref);
  await E(([t]) => applyProject(JSON.parse(t), 'p85.tcproj'), [fs.readFileSync(has ? ref : ENV.DEMO, 'utf8')]); await W(3000);
  const ADD = `const A = state.alignment, S = __has ? 213.5 : A.startSta + 0.45 * (A.endSta - A.startSta); state.structSel = -1; stAdd(S, 'sill', 1); const st = state.structs[state.structSel]; CAT = { mode: 'swap' }; catPick('sl:' + __k);`;
  const run = (k, body) => E(([k, has, code]) => (new Function('__k', '__has', code))(k, has), [k, has, ADD + body]);

  // ---- 110/111b 壩翼：翼底寬＝本體端部底寬（差 ≤ 0.05 m）；翼頂寬可改 ----
  for (const k of ['s0603', 'cdam', 'n1', 'comb', 'gsp', 'steel', 'gcg', 'scd']) {
    const o = await run(k, `const g = stGeo(st), W = st._v141w; if (!W || !W.B.bot) return { no: 1 };
      const r = { up: g.uUpB - W.B.bot[0], dn: g.uDnB - W.B.bot[1], th: g.thMin, card: /翼頂寬/.test(sltParamHTML(st)) && !/1:s4/.test(sltParamHTML(st)) };
      const T0 = W.T; st.sp = Object.assign({}, st.sp, { __wT: T0 + 0.5 }); sltSync(st); const g2 = stGeo(st); r.dT = st._v141w.T - T0; r.up2 = g2.uUpB - st._v141w.B.bot[0];
      delete st.sp.__wT; st.sp = Object.assign({}, st.sp); sltSync(st); stGeo(st); return r;`);
    if (o.no) { fail(`${k} 沒有壩翼斷面推算`); continue; }
    if (Math.abs(o.up) > 0.05 || Math.abs(o.dn) > 0.05) fail(`${k} 翼底寬與本體端部不同：上游差 ${o.up.toFixed(3)}、下游差 ${o.dn.toFixed(3)}`);
    if (!(o.th > 0.05)) fail(`${k} 翼最薄處 ≤ 0：${o.th}`);
    if (!o.card) fail(`${k} ③ 卡沒有翼頂寬欄或仍有舊 s4 欄`);
    if (Math.abs(o.dT - 0.5) > 0.01 || Math.abs(o.up2) > 0.05) fail(`${k} 改翼頂寬沒作用或翼底跑掉 ${JSON.stringify(o)}`);
  }

  // ---- 109 魚道：C-C' 剖面最高點在靠岸側（左右岸） ----
  for (const side of ['1', '-1']) {
    const o = await run('fw', `st.sp = Object.assign({}, st.sp, { p_side: '${side}' }); ST_SIG = ''; rebuildAlignmentAndSections();
      const V = sltViews(st), sg = '${side}' === '-1' ? -1 : 1, bank = sg * (+st.sp.p_xb); let zx = -1e9, xz = 0, a = 1e9, c = -1e9;
      (V.delev || []).forEach(q => q.p.forEach(p => { a = Math.min(a, p[0]); c = Math.max(c, p[0]); if (p[1] > zx + 1e-6) { zx = p[1]; xz = p[0]; } }));
      return { d: Math.abs(xz - bank), w: c - a, n: (V.delev || []).length };`);
    if (!o.n) fail('109 魚道沒有剖面圖元');
    else if (o.d > o.w / 2) fail(`109 魚道 side ${side} 最高階不在靠岸側（距岸 ${o.d.toFixed(2)} m，寬 ${o.w.toFixed(2)}）`);
  }

  if (has) {
    // ---- 108 丁壩：壩底＝護岸基礎底、植筋列、手改高程只關高程貼齊 ----
    let o = await run('gro', `const pl = stPlace(st), X = v140Ext(st), q = stQty(st), zf = v141RvZf(st._v140.b, st.sta);
      const r = { bot: pl.zS + X.z0, zf: zf && zf.z, reb: q.rows.filter(x => /預留鋼筋|根部預留/.test(x.it)).map(x => [x.u, x.v]) };
      st.zB = +st.zB - 0.8; ST_SIG = ''; rebuildAlignmentAndSections(); r.z2 = +st.zB; r.attZ = st.sp.__attZ; r.att = st.sp.__att; return r;`);
    if (!(Math.abs(o.bot - o.zf) < 0.01)) fail(`108 丁壩壩底 ${o.bot} ≠ 護岸基礎底 ${o.zf}`);
    if (o.reb.length !== 3 || o.reb[0][1] !== 36 || o.reb[1][1] !== 36) fail('108 植筋數量列不對 ' + JSON.stringify(o.reb));
    if (o.attZ !== 0 || o.att !== 1) fail('108 手改高程後應只關高程貼齊 ' + JSON.stringify(o));

    // ---- 111a 結構物專頁 ② 參數卡改值：焦點留在同一欄、位置不動 ----
    o = await run('comb', `pgOpen('st', state.structSel); return 1;`); await W(1200);
    o = await E(async () => {
      const sec = [...document.querySelectorAll('#pgBody .stsec')].find(x => x.querySelector('input[onchange^="sltSet"]')); if (sec) { const bd = sec.querySelector('.stsec-b'); if (bd && getComputedStyle(bd).display === 'none') sec.firstElementChild.click(); await new Promise(r => setTimeout(r, 400)); }
      const Q = () => [...document.querySelectorAll('#pgBody input[type=number]')].filter(e => e.offsetParent && !e.disabled && /sltSet/.test(e.getAttribute('onchange') || ''));
      const K = Q().slice(0, 4).map(e => e.getAttribute('onchange')), out = [];
      for (const oc of K) { const el = Q().find(e => e.getAttribute('onchange') === oc); if (!el) { out.push({ key: oc, ok: false, dy: null, gone: 1 }); continue; } el.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 60)); el.focus(); const key = v119Key(el), y0 = el.getBoundingClientRect().top, v0 = el.value;
        el.value = String(+v0 + 1); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
        await new Promise(r => setTimeout(r, 700)); const a = document.activeElement; out.push({ key, ok: !!a && v119Key(a) === key, dy: a ? Math.round(a.getBoundingClientRect().top - y0) : null, y0: Math.round(y0), vis: !!(a && a.offsetParent), st: document.querySelector('#pgBody') && document.querySelector('#pgBody').scrollTop });
        if (a && a.isConnected) { a.value = v0; a.dispatchEvent(new Event('change', { bubbles: true })); await new Promise(r => setTimeout(r, 300)); } }
      return out; });
    if (!o.length) fail('111a 專頁沒有可測欄位');
    o.forEach(r => { if (!r.ok || Math.abs(r.dy) > 3) fail('111a 改值後焦點／位置跑掉 ' + JSON.stringify(r)); });
  }
  console.log(errs.length ? errs : 'noerr'); await b.close();
})();
