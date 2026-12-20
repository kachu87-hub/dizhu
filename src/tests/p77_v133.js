// v13.3：88／87／89 號（護岸橫斷面照原工具斷面圖、B 型乾砌石、重力式／擋土牆 PC 打底＋背填礫石、護岸高程基準）（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t), demo = fs.readFileSync(ENV.DEMO, 'utf8');
  await E(t => applyProject(JSON.parse(t), 'demo.tcproj'), demo); await W(2500);
  // 一、B 類 9 型：原圖斷面圖對齊、DXF 有加圖元、關閉時回原樣；數量與開關無關
  const o = await E(() => {
    const out = [], A = state.alignment, a = A.startSta || 0, L = (A.endSta || A.totalLength) - a;
    V133.T.forEach(k => {
      state.revs = []; rvAdd('L', a + L * 0.35, a + L * 0.55, k); rebuildAlignmentAndSections(); rvRecalc();
      const rv = state.revs[0], s = a + L * 0.45, R = rvAt(rv, s, rvEDefAt(s)); V133.C.clear(); const S = v133Sec(R.T, R);
      const sec = state.sections.find(x => x.bkInfo && x.bkInfo.L && x.bkInfo.L.R && x.bkInfo.L.R.rv === rv);
      const cnt = () => { let n = 0; const D = { poly: () => n++, line: () => n++, circle: () => n++, text: () => n++ }; if (sec) rvDxfCross(D, sec, x => x, z => z, 0.3); return n; };
      const q1 = JSON.stringify(rv._q.rows.map(r => [r.k, +(+r.v).toFixed(4)])), n1 = cnt();
      localStorage.setItem('dizhu.v133x', '0'); rvRecalc(); const q0 = JSON.stringify(rv._q.rows.map(r => [r.k, +(+r.v).toFixed(4)])), n0 = cnt(), off = v133SecFor(R); localStorage.removeItem('dizhu.v133x');
      out.push({ k, ok: S.ok, n: S.O.length, fit: S.fit && S.fit.n, nT: S.nT, err: S.fit ? S.fit.er / Math.max(1, S.fit.n) : 99, sec: !!sec, n1, n0, same: q1 === q0, off: !!off });
    });
    state.revs = []; return out;
  });
  o.forEach(r => {
    if (!r.ok || r.n < 5) fail(r.k + ' 原圖斷面圖沒對上 ' + JSON.stringify(r));
    if (r.fit < r.nT * 0.6) fail(r.k + ' 對齊頂點太少 ' + r.fit + '/' + r.nT);
    if (r.err > 1) fail(r.k + ' 對齊平均誤差 ' + r.err.toFixed(2) + ' cm');
    if (!r.sec) fail(r.k + ' 找不到斷面'); else if (!(r.n1 > r.n0 + 4)) fail(r.k + ' DXF 沒加原圖圖元 ' + r.n1 + '/' + r.n0);
    if (!r.same) fail(r.k + ' 數量隨開關改變'); if (r.off) fail(r.k + ' 關閉後仍疊原圖');
  });
  // 縮圖：9 型含原圖線條
  const th = await E(() => V133.T.map(k => [k, (v132Prims({ kind: 'rv', type: k, id: 'rv:' + k }) || []).filter(q => q.m === 'line').length]));
  th.forEach(([k, n]) => { if (n < 5) fail(k + ' 縮圖沒有原圖線條 ' + n); });
  // 二、B 型：乾砌石下緣貼混凝土斜肩；數量＝前後緣斜長平均；H_up<100 檢核不過
  const bt = await E(() => {
    const p = tcDefaults('bty'); const m = TCO_T.bty.model(Object.assign({}, p, { e: 3.8 })), P = m.dry[3], s0 = [m.W_berm, m.H_low], s1 = [m.B, m.Hv];
    const cr = (s1[0] - s0[0]) * (P[1] - s0[1]) - (s1[1] - s0[1]) * (P[0] - s0[0]);
    const Lf = Math.hypot(m.dry[1][0] - m.dry[0][0], m.dry[1][1] - m.dry[0][1]), Lb = Math.hypot(m.dry[2][0] - P[0], m.dry[2][1] - P[1]);
    const lo = TC_TYPES.bty.checks(Object.assign({}, p, { H: 2.1 })).find(c => /H_up/.test(c.text)), hi = TC_TYPES.bty.checks(p).find(c => /H_up/.test(c.text));
    return { on: Math.abs(cr) < 1e-6 && P[0] > s0[0] && P[0] <= s1[0] + 1e-6, d0: m.dry[0][0] === s0[0] && m.dry[0][1] === s0[1], q: m.Q.dry, f: (Lf + Lb) / 200, old: m.H_up * Math.hypot(1, m.m_up) / 100, lo: lo && lo.ok, hi: hi && hi.ok };
  });
  if (!bt.on || !bt.d0) fail('B 型乾砌石下緣沒貼斜肩 ' + JSON.stringify(bt));
  if (Math.abs(bt.q - bt.f) > 1e-9 || !(bt.q > bt.old)) fail('B 型乾砌石數量不是實際幾何 ' + JSON.stringify(bt));
  if (bt.lo !== false || bt.hi !== true) fail('B 型 H_up<100 檢核 ' + JSON.stringify(bt));
  // 三、重力式／擋土牆：PC 打底、背填礫石；設 0 回到原樣；開挖底＝PC 底；安定檢核不變
  const cw = await E(() => {
    const out = [], A = state.alignment, a = A.startSta || 0, L = (A.endSta || A.totalLength) - a;
    V133_CW.forEach(k => {
      state.revs = []; rvAdd('L', a + L * 0.35, a + L * 0.55, k); rebuildAlignmentAndSections(); rvRecalc(); const rv = state.revs[0];
      const R = rvAt(rv, a + L * 0.45, 7), G = rvGeo(R, 0), q = rv._q.rows, has = kk => (q.find(r => r.k === kk) || {}).v || 0;
      const tr = rvTrench(R, 0, () => 99, 20, G), w1 = JSON.stringify((wcCalc(rv).cs || []).map(c => [c.FSo, c.FSs, c.e])), ex1 = rv._q.EX;
      Object.assign(rv.p, { tpc: 0, tgv: 0 }); RV_SIG = ''; rebuildAlignmentAndSections(); rvRecalc(); const R0 = rvAt(rv, a + L * 0.45, 7), G0 = rvGeo(R0, 0), w0 = JSON.stringify((wcCalc(rv).cs || []).map(c => [c.FSo, c.FSs, c.e]));
      out.push({ k, pc: has('pc'), gbf: has('gbf'), np: G.polys.length, np0: G0.polys.length, zf: G.zf === G0.zf, ex: Math.abs(tr.zf - (G.zf - (+R.tpc) / 100)) < 1e-9, ws: w1 === w0, pc0: (rv._q.rows.find(r => r.k === 'pc') || {}).v || 0, exd: ex1 - rv._q.EX });
    });
    state.revs = []; return out;
  });
  cw.forEach(r => {
    if (!(r.pc > 0) || !(r.gbf > 0)) fail(r.k + ' 沒有 PC 打底／背填礫石數量 ' + JSON.stringify(r));
    if (r.np !== r.np0 + 2) fail(r.k + ' 細部多邊形數 ' + r.np + '/' + r.np0);
    if (!r.zf) fail(r.k + ' 基礎底被改動'); if (!r.ex) fail(r.k + ' 開挖底不是 PC 底'); if (!r.ws) fail(r.k + ' 安定檢核受 PC 影響');
    if (r.pc0) fail(r.k + ' 厚 0 仍有 PC'); if (!(r.exd > 0)) fail(r.k + ' PC 沒增加開挖');
  });
  // 四、高程基準：固定後設計線降 0.5 m 護岸不動＋根入不足警告；存檔還原；重新貼齊；改回跟設計線
  const z = await E(() => {
    state.revs = []; rvAdd('L', 20, 60, 'grav'); rebuildAlignmentAndSections(); rvRecalc(); const rv = state.revs[0];
    const S = state.sections.filter(x => x.sta > 21 && x.sta < 59 && x.bkInfo && x.bkInfo.L && x.bkInfo.L.R), s1 = S[Math.floor(S.length / 2)].sta;
    const zAt = () => { const sec = state.sections.find(x => Math.abs(x.sta - s1) < 1e-6); const g = rvGeomSec(sec, 'L'); return [sec.desCenterZ, g.zc, g.G.zTop, g.G.zf]; };
    const o = { b: zAt() }; v133ZbSet(0, 'fix'); o.fix = rv.zb === 'fix' && rv.zfx.length > 3; o.html = /固定高程/.test(v133ZbHTML(rv));
    state.profile.vips.forEach(v => { v.z -= 0.5; }); rebuildAlignmentAndSections(); rvRecalc(); o.a = zAt();
    o.chk = chkCollect().filter(x => /固定高程/.test(x.msg)).length; o.bad = /根入不足/.test(v133ZbHTML(rv));
    const n = rvNorm(JSON.parse(JSON.stringify(rv))); o.rt = n.zb === 'fix' && n.zfx.length === rv.zfx.length;
    v133ZbSnap(0); o.s = zAt(); o.chk2 = chkCollect().filter(x => /固定高程/.test(x.msg)).length;
    state.profile.vips.forEach(v => { v.z += 0.5; }); rebuildAlignmentAndSections(); v133ZbSet(0, ''); o.f = zAt(); o.zb = rv.zb; state.revs = []; return o;
  });
  const eq = (u, v) => Math.abs(u - v) < 2e-3;   // 固定高程存到 mm
  if (!z.fix || !z.html) fail('高程基準沒設成固定 ' + JSON.stringify(z));
  if (!eq(z.a[0], z.b[0] - 0.5) || !eq(z.a[1], z.b[1]) || !eq(z.a[2], z.b[2]) || !eq(z.a[3], z.b[3])) fail('固定後護岸仍跟設計線動 ' + JSON.stringify([z.b, z.a]));
  if (!z.chk || !z.bad) fail('沒有根入不足警告'); if (!z.rt) fail('存檔還原丟失固定高程');
  if (!eq(z.s[1], z.a[0]) || z.chk2) fail('重新貼齊沒貼到設計線 ' + JSON.stringify(z.s));
  if (z.zb || !eq(z.f[1], z.f[0])) fail('改回跟設計線失敗 ' + JSON.stringify(z.f));
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
