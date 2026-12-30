// v14.6 下一步 122～123：魚道槽底＝入口底高程＋斜率 S（解鎖 p_Z0、p_S、超出時警告）；附掛工專頁內展開、重複新增提示、掛點只列型式有的
// 用 ENV.REF 的三個基本檔（溪流／崩塌地／道路.tcproj）；溪流不在時用 demo（只做能做的部分）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const ref = n => path.join(ENV.REF, n), has = fs.existsSync(ref('溪流.tcproj'));
  const load = async f => { const t = fs.readFileSync(f, 'utf8'); await pg.evaluate(([t, n]) => applyProject(JSON.parse(t), n), [t, path.basename(f)]); await pg.waitForTimeout(2500); };
  await load(has ? ref('溪流.tcproj') : ENV.DEMO); const S0 = has ? 213.5 : 40;
  // ---------- 122 魚道 ----------
  const f = await pg.evaluate(S0 => {
    const rv = state.revs.findIndex(r => { const L = rvLim(r); return S0 >= L.a && S0 <= L.b; }); if (rv < 0) return { none: 1 };
    state.rvSel = rv; v144FishAdd(rv); v145Set(state.att.length - 1, 'p_nS', { value: '2' }); const i = state.att.length - 1, a = state.att[i]; if (!a || a.kind !== 'fish') return { none: 2 };
    const sd = v99Sides(a)[0], R = v99Ranges(a), s0 = Math.min(...R.map(r => r[0])), s1 = Math.max(...R.map(r => r[1])), dn = v145Dn(a), secs = v145Secs(s0, s1);
    const G = () => secs.map(sec => v145Geo(sec, a, sd)).filter(Boolean), z = () => G().map(F => F.z0);
    const toeDn = v146Toe(dn.s, sd).z, init = { fix: a.sp.__zfix, Z0: a.sp.p_Z0, S: a.sp.p_S, toeDn, na: !!V145_NA.p_Z0 };
    const gap = G().map(F => F.slab[F.slab.length - 2][0] - F.aI(F.z0 - 1e-4)), top = G().map(F => F.zw - F.zTop);
    const q0 = v99Qty(a), warn0 = q0.chk.filter(c => !c.ok).length, z0 = z();
    v145Set(i, 'p_Z0', { value: String(+a.sp.p_Z0 + 0.5) }); const z1 = z(), q1 = v99Qty(a), warn1 = q1.chk.filter(c => !c.ok).map(c => c.text);
    const Lup = secs.map(s => Math.abs(s.sta - dn.s)); const S1 = +a.sp.p_S + 2; v145Set(i, 'p_S', { value: String(S1) }); const z2 = z();
    v145Set(i, 'p_Z0', { value: String(+(a.sp.p_Z0 - 30).toFixed(2)) }); /* 比基礎頂低 30 m（原寫死 650，demo 基礎頂約 101 時反而偏高） */ const z3 = z(), q3 = v99Qty(a), low = q3.chk.some(c => c.ok && /低於護岸基礎頂/.test(c.text));
    v146ZReset(i); const z4 = z();
    const card = (() => { V99_SEL = i; V99_OPEN = true; v99UI(true); const e = document.querySelector('#v99Att [data-v145="p_Z0"]'), s = document.querySelector('#v99Att [data-v145="p_S"]'); return { z: !!e && !e.disabled, s: !!s && !s.disabled, rs: !!document.querySelector('#v99Att .v146zr') }; })();
    v145PgOpen(i); const pgRs = !!document.getElementById('v146Zr'), lbl = v145PrimsX(a).some(o => o.t && /入口/.test(o.s || '')); v145PgClose();
    return { init, gap, top, warn0, z0, z1, warn1, z2, z3, low, z4, Lup, S1, card, pgRs, lbl, n: secs.length };
  }, S0);
  if (f.none) fail('找不到可掛魚道的護岸 ' + f.none);
  else {
    if (f.init.fix !== 1 || f.init.na) fail('入口底高程應解鎖並記住 ' + JSON.stringify(f.init));
    if (Math.abs(f.init.Z0 - f.init.toeDn) > 0.006) fail(`預設入口底高程應＝下游端護岸基礎頂 ${f.init.Z0} vs ${f.init.toeDn}`);
    f.gap.forEach(g => { if (Math.abs(g) > 0.05) fail('預設底板與護岸前緣有縫 ' + g); }); f.top.forEach(t => { if (t > 1e-6) fail('牆頂高過護岸頂 ' + t); });
    f.z1.forEach((z, k) => { if (Math.abs(z - f.z0[k] - 0.5) > 1e-6) fail(`入口底高程 +0.5 槽底應整段 +0.5（${k}：${f.z0[k]}→${z}）`); });
    if (!f.warn1.some(t => /懸空/.test(t))) fail('槽底高於基礎頂應警告懸空 ' + JSON.stringify(f.warn1));
    f.z2.forEach((z, k) => { if (Math.abs(z - f.z1[k] - 0.02 * f.Lup[k]) > 1e-6) fail(`斜率 +2% 槽底應依距入口長度升高（${k}）`); });
    if (!f.low) fail('槽底低於基礎頂應提示外牆照接');
    f.z4.forEach((z, k) => { if (Math.abs(z - f.z0[k]) > 0.02) fail(`重設後槽底應回到預設（${k}：${f.z0[k]}→${z}）`); });
    if (!f.card.z || !f.card.s || !f.card.rs) fail('側欄魚道卡入口底高程／斜率應可改、有重設鈕 ' + JSON.stringify(f.card));
    if (!f.pgRs || !f.lbl) fail('魚道專頁應有重設鈕、橫斷標示入口高程 ' + JSON.stringify([f.pgRs, f.lbl]));
  }
  // ---------- 123 附掛工 ----------
  await load(has ? ref('溪流.tcproj') : ENV.DEMO);
  const t = await pg.evaluate(S0 => {
    const vis = el => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
    state.structSel = -1; stAdd(S0, 'sill', 1); sltSetType('steel'); const k = state.structSel, st = state.structs[k]; if (!st || st.sty !== 'steel') return { none: 1 };
    const opt = Object.keys(v146AtSt({ host: 'st', hid: st.id, at: 'wing' }));
    pgOpen('st', k); const n0 = (state.att || []).length;
    v100AttAddSt(); const n1 = state.att.length, box = document.getElementById('v99Att'), inPg = !!(box && box.closest('#v146AttSlot') && box.closest('#pgBody')), open = !!(box && box.querySelector(':scope > details').open);
    const selRow = box && box.querySelector('div[style*="rgba(161,98,7"]'), selVis = vis(selRow), atOpts = selRow ? [...selRow.querySelectorAll('select')].map(s => [...s.options].map(o => o.value).join(',')) : [];
    v100AttAddSt(); const n2 = state.att.length; v100AttAddSt(); const n3 = state.att.length;
    pgClose(); const box2 = document.getElementById('v99Att'), back = !!(box2 && box2.closest('#rvCard'));
    // 不在專頁：標準防砂壩
    state.structSel = -1; stAdd(S0 - 60, 'dam', 1); const k2 = state.structSel; const c = document.getElementById('rvCard'); if (c) c.classList.add('folded');
    v100AttAddSt(); const box3 = document.getElementById('v99Att'), sel3 = box3 && box3.querySelector('div[style*="rgba(161,98,7"]');
    return { opt, n0, n1, n2, n3, inPg, open, selVis, atOpts, back, unfold: !!(c && !c.classList.contains('folded')), sel3: !!sel3, k2 };
  }, S0);
  await pg.waitForTimeout(300);
  const vis3 = await pg.evaluate(() => { const s = document.querySelector('#v99Att div[style*="rgba(161,98,7"]'); return !!s && s.getClientRects().length > 0; });
  if (t.none) fail('鋼格框潛壩新增失敗');
  else {
    if (t.opt.includes('wall') || t.opt.includes('sub')) fail('鋼格框潛壩沒有側牆／副壩，掛點不應列出 ' + t.opt);
    if (!(t.n1 === t.n0 + 1)) fail('專頁內按＋附掛工應新增一筆');
    if (!t.inPg || !t.open || !t.selVis) fail('專頁內應直接展開附掛工編輯卡 ' + JSON.stringify([t.inPg, t.open, t.selVis]));
    if (t.atOpts.some(s => /(^|,)wall(,|$)|(^|,)sub(,|$)/.test(s) && /wing/.test(s))) fail('編輯卡掛點下拉不應有側牆／副壩 ' + JSON.stringify(t.atOpts));
    if (t.n2 !== t.n1) fail('重複新增第一次應只提示不新增');
    if (t.n3 !== t.n1 + 1) fail('4 秒內再按一次才新增');
    if (!t.back) fail('關專頁後附掛工清單應回到護岸卡');
    if (!t.unfold || !t.sel3 || !vis3) fail('不在專頁時應展開護岸卡並顯示編輯卡 ' + JSON.stringify([t.unfold, t.sel3, vis3]));
  }
  // ---------- 三個基本檔：開檔、每座結構物開專頁按＋附掛工、魚道 ----------
  for (const n of ['溪流.tcproj', '崩塌地.tcproj', '道路.tcproj']) {
    if (!fs.existsSync(ref(n))) { console.log('skip', n); continue; }
    await load(ref(n));
    const r = await pg.evaluate(() => { const o = { st: state.structs.length, rv: state.revs.length, att0: (state.att || []).length };
      state.structs.forEach((st, k) => { if (st.par) return; pgOpen('st', k); v100AttAddSt(); pgClose(); });
      if (state.revs.length) { v144FishAdd(0); const a = state.att[state.att.length - 1]; o.fish = a && a.kind === 'fish' ? [a.sp.__zfix, a.sp.p_Z0, a.sp.p_S, v99Qty(a).L] : null; }
      o.att1 = state.att.length; o.tt = ttWorks().length; return o; });
    console.log(n, JSON.stringify(r));
    if (r.att1 < r.att0 + r.st - 0) { /* 子結構物不算 */ }
  }
  console.log('fish', JSON.stringify(f).slice(0, 700)); console.log('att', JSON.stringify(t));
  await b.close();
  if (errs.length) { console.log(errs.join('\n')); console.log('FAIL'); process.exit(1); }
  console.log('noerr');
})();
