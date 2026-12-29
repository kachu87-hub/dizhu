// v14.0：104 石樑固床工石塊原尺寸複製排滿；105 階梯式固床工兩端逐高程貼護岸＋結構物開挖；
//        106/107 丁壩、魚道、砌石階梯、防汛階梯貼護岸前緣、護岸改了跟著；設於左右岸在最上面；丁壩實際切面；主材料
// 溪流.tcproj（ENV.REF）在則用 0K+213.5；沒有就用 demo（只檢查不依案場的項目）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.setItem('dizhu.v144fw', '0'); /* v14.4：測舊的固床工式魚道 fw */ localStorage.removeItem('dizhu.v129fit'); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const ref = path.join(ENV.REF, '溪流.tcproj'), has = fs.existsSync(ref);
  await E(([t]) => applyProject(JSON.parse(t), 'p84.tcproj'), [fs.readFileSync(has ? ref : ENV.DEMO, 'utf8')]); await W(3000);
  const ADD = `const A = state.alignment, S = __has ? 213.5 : A.startSta + 0.45 * (A.endSta - A.startSta); state.structSel = -1; stAdd(S, 'sill', 1); const st = state.structs[state.structSel]; CAT = { mode: 'swap' }; catPick('sl:' + __k);`;
  const run = (k, body) => E(([k, has, code]) => (new Function('__k', '__has', code))(k, has), [k, has, ADD + body]);

  // ---- 104 r0607：石塊寬度集合不隨溪床寬改變（只複製不放大） ----
  let o = await run('r0607', `
    const ws = V => [...new Set((V.elev || []).filter(q => !q.cl || true).map(q => { const x = q.p.map(p => p[0]); return Math.round((Math.max(...x) - Math.min(...x)) * 100); }))].sort((a, b) => a - b);
    const V1 = sltViews(st), sp0 = st.sp; st.sp = Object.assign({}, sp0, { p_W_bed: (+sp0.p_W_bed || 2000) + 600, p_WhL: (+sp0.p_WhL || 1000) + 300, p_WhR: (+sp0.p_WhR || +sp0.p_WhL || 1000) + 300 }); try { SLT_MC.clear(); } catch (e) { } try { SLT_VC.clear(); } catch (e) { } const V2 = sltViews(st); st.sp = sp0; try { SLT_MC.clear(); SLT_VC.clear(); } catch (e) { }
    const n = V => (V.elev || []).length; return { w1: ws(V1), w2: ws(V2), n1: n(V1), n2: n(V2), sp: [st.sp.p_WhL, st.sp.p_WhR] };`);
  console.log('104', o.n1, o.n2, o.w1.length, o.w2.length);
  if (!(o.n2 > o.n1)) fail('104 加寬後石塊沒有增加 ' + JSON.stringify([o.n1, o.n2]));
  const extra = o.w2.filter(w => !o.w1.some(v => Math.abs(v - w) <= 1));
  if (extra.length) fail('104 加寬後出現新的石塊寬度（被放大）' + extra.slice(0, 8));

  // ---- 107 魚道「放置（本系統）」群組在參數卡最前面 ----
  o = await E(() => { const G = TCO_S.fw.GT || []; return G.length ? (typeof G[0] === 'string' ? G[0] : String(G[0].t || G[0].nm || JSON.stringify(G[0]))).slice(0, 40) : ''; });
  if (!/放置/.test(o)) fail('107 魚道參數卡第一組不是放置 ' + o);

  if (has) {
    // ---- 106/107 岸側構造：靠岸側緣＝護岸前緣、中心偏移 0、開自動貼護岸 ----
    for (const k of ['gro', 'fw', 'sst', 'fst']) {
      o = await run(k, `const v = st._v140 || {}; const out = { att: st.sp.__att, off: st.p.off, xb: st.sp.p_xb, v };
        if (__k === 'gro') { const R = sltRun(st); out.kpi = pgKpis(st, 'st')[0]; out.mat = v140Mat(stQty(st)); }
        return out;`);
      if (o.att !== 1) fail(`${k} 沒開自動貼護岸`);
      if (Math.abs(o.off || 0) > 1e-6) fail(`${k} 中心偏移應 0：${o.off}`);
      if (!(Math.abs(+o.xb / 100 - 20.3) < 0.2 || Math.abs(+o.xb - 20.3) < 0.2)) fail(`${k} 靠岸距離沒貼右岸護岸前緣（約 20.3 m）：${o.xb}`);
      if (k === 'gro' && (!/漿砌|塊石/.test(o.kpi[1]) || !/漿砌|塊石/.test(o.mat))) fail('106 丁壩數量卡沒顯示主材料 ' + JSON.stringify([o.kpi, o.mat]));
    }
    // ---- 護岸改了跟著：右岸控制點 e 全部 +1 m → 丁壩靠岸距離 +1 m ----
    o = await run('gro', `const x0 = +st.sp.p_xb; const r = state.revs.find(r => r.side === 'R' && !r.ign); (r.cps || []).forEach(c => c.e += 1); if (Number.isFinite(r.e0)) r.e0 += 1; if (Number.isFinite(r.e1)) r.e1 += 1;
      ST_SIG = ''; rebuildAlignmentAndSections(); const x1 = +st.sp.p_xb; (r.cps || []).forEach(c => c.e -= 1); if (Number.isFinite(r.e0)) r.e0 -= 1; if (Number.isFinite(r.e1)) r.e1 -= 1; ST_SIG = ''; rebuildAlignmentAndSections();
      return { x0, x1, x2: +st.sp.p_xb };`);
    const u = Math.abs(o.x0) > 200 ? 100 : 1;
    if (Math.abs((o.x1 - o.x0) / u - 1) > 0.15 || Math.abs(o.x2 - o.x0) / u > 0.02) fail('106 丁壩沒跟著護岸移動 ' + JSON.stringify(o));
    // 手改靠岸距離 → 關閉自動
    o = await run('gro', `sltSet('p_xb', (+st.sp.p_xb) - 50); return st.sp.__att;`);
    if (o) fail('106 手改靠岸距離後應關閉自動貼護岸 ' + o);

    // ---- 106 丁壩橫斷面實際切面：V140.sec 設定時回傳切面 ----
    o = await run('gro', `const sec = state.sections.reduce((b, x) => Math.abs(x.sta - st.sta) < Math.abs(b.sta - st.sta) ? x : b); V140.sec = sec; const V = sltViews(st); V140.sec = null;
      const c = v140GroCut(st, sec); return { n: (V.elev || []).length, c: c ? Math.max(...[].concat(c).map(q => (q.p || q).length || 0)) : 0 };`);
    if (!(o.c >= 3)) fail('106 丁壩斷面切面沒有多邊形 ' + JSON.stringify(o));

    // ---- 105 stf：逐高程縫 ≤ 0.05 m、結構物開挖列 ----
    o = await run('stf', `const V = sltViews(st), pl = stPlace(st), d = st.dir, off = st.p.off;
      const s2 = st.sta + d * v100DropOff(st), FL = v140Face('L', s2), FR = v140Face('R', s2);
      const ext = Z => { let lo = Infinity, hi = -Infinity; V.elev.forEach(q => { const P = q.p; if (!q.cl) return; for (let i = 0; i < P.length; i++) { const A = P[i], C = P[(i + 1) % P.length], za = pl.zS + A[1], zc = pl.zS + C[1]; if ((za - Z) * (zc - Z) > 0 || Math.abs(zc - za) < 1e-9) continue; const x = A[0] + (Z - za) * (C[0] - A[0]) / (zc - za), g = d * (x + off); lo = Math.min(lo, g); hi = Math.max(hi, g); } }); return [lo, hi]; };
      let mx = 0, n = 0; for (let Z = pl.zS - 4.0; Z <= pl.zS + 0.25; Z += 0.25) { const [lo, hi] = ext(Z); if (!Number.isFinite(lo)) continue; n++; mx = Math.max(mx, Math.abs(lo + FL.a(Z)), Math.abs(FR.a(Z) - hi)); }
      const q = stQty(st); return { mx, n, att: st.sp.__att, xe: !!st.sp.p_xe, ex: (q.rows || []).filter(r => /結構物開挖/.test(r.it)).map(r => r.v), conc: q.V };`);
    console.log('105', JSON.stringify(o));
    if (!o.xe || o.att !== 1) fail('105 stf 沒有逐高程端線 ' + JSON.stringify(o));
    if (!(o.n >= 10) || o.mx > 0.05) fail('105 stf 兩端與護岸縫 > 0.05 m：' + o.mx.toFixed(3));
    if (!(o.ex.length && o.ex[0] > 100)) fail('105 stf 沒有結構物開挖列 ' + JSON.stringify(o.ex));

    // ---- 存檔重開：自動貼護岸與 p_xe 保留 ----
    o = await E(() => { const s = collectProject(); const st = ((s.data || s).structs || []).find(x => x.sty === 'stf'); return st ? { att: st.sp.__att, xe: !!st.sp.p_xe } : null; });
    if (!o || o.att !== 1 || !o.xe) fail('105 存檔沒保留 stf 端線 ' + JSON.stringify(o));
  }
  console.log(errs.length ? errs : 'noerr'); await b.close();
})();
