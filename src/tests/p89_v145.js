// v14.5 下一步 120～121：魚道附掛工沿用原工具 54 欄參數（配筋、消能檻、植筋、封牆、深槽）＋專頁三視圖；左右偏移 ◀▶ 跟畫面方向；把手 hover 還原
// 溪流.tcproj（ENV.REF）在則用 0K+213.5（兩岸有護岸）；沒有就用 demo（護岸 sta 20～60）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const ref = path.join(ENV.REF, '溪流.tcproj'), has = fs.existsSync(ref), txt = fs.readFileSync(has ? ref : ENV.DEMO, 'utf8'), S0 = has ? 213.5 : 40;
  const load = async () => { await pg.evaluate(([t]) => applyProject(JSON.parse(t), 'p89.tcproj'), [txt]); await pg.waitForTimeout(2500); };
  await load();
  // 120 魚道
  const f = await pg.evaluate(S0 => {
    const k = state.sections.findIndex(s => Math.abs(s.sta - S0) < 3); if (k >= 0) state.selectedStaIdx = k;
    const rv = state.revs.findIndex(r => { const L = rvLim(r); return S0 >= L.a && S0 <= L.b; }); if (rv < 0) return { none: 1 };
    state.rvSel = rv; v144FishAdd(rv); v145Set(state.att.length - 1, 'p_nS', { value: '2' }); const i = state.att.length - 1, a = state.att[i]; if (!a || a.kind !== 'fish') return { none: 2 };
    const nK = Object.keys(a.sp).length, q0 = v99Qty(a), rows = q0.rows.map(r => [r.it, r.u, r.v]);
    const secs = v145Secs(Math.min(a.s0, a.s1), Math.max(a.s0, a.s1)).map(sec => { const G = v99SecPolys(sec, a)[0]; if (!G) return null; const F = G.fish; return [F.slab[F.slab.length - 2][0] - F.aI(F.z0 - 1e-4), F.zw - F.zTop, F.aT - F.aW - a.sp.p_b / 100]; }).filter(Boolean);
    const C = q => q.rows.filter(r => r.u === 'm³' && /混凝土/.test(r.it)).reduce((x, r) => x + r.v, 0), nb = q => (q.rows.find(r => /消能檻$/.test(r.it)) || {}).v;
    const el = { value: '150' }; v145Set(i, 'p_b', el); const q1 = v99Qty(a);
    v145Set(i, 'p_bs', { value: '400' }); const q2 = v99Qty(a);
    const zBefore = a.sp.p_xb; v145Set(i, 'p_xb', { value: '9' }); const naKept = a.sp.p_xb === zBefore;   // v14.6 起入口底高程解鎖（122），改測靠岸距離
    v145Set(i, 'p_b', { value: '100' }); v145Set(i, 'p_bs', { value: '200' });
    const legacy = v99Norm({ kind: 'fish', host: 'rv', p: { b: 1.2, t: 0.25, h: 1.5, s: 0.4, bs: 2.5, hb: 0.6, tb: 0.4, kg: 90 } }).sp;
    const card = (() => { V99_SEL = i; V99_OPEN = true; v99UI(true); const t = document.getElementById('v99Att').innerHTML; return { pgb: /v145pgb/.test(t), na: (t.match(/不適用：/g) || []).length, inputs: (document.getElementById('v99Att').querySelectorAll('[data-v145]') || []).length }; })();
    v145PgOpen(i); const pgOn = !!(document.getElementById('v145Pg') || {}).classList?.contains('on'); v145Hl('p_bs');
    const px = v145PrimsX(a).length, pp = v145PrimsP(a).length, pz = v145PrimsZ(a).length, hl = v145PrimsP(a).filter(o => o.g === 'baf').length;
    v145PgTab('std'); const ps = v145PrimsS(a).length; v145PgTab('tri'); v145Hl(null); v145PgStep(1); v145PgClose();
    return { nK, rows, secs, c0: C(q0), c1: C(q1), n0: nb(q0), n2: nb(q2), naKept, legacy: [legacy.p_b, legacy.p_t, legacy.p_h, legacy.p_bs, Object.keys(legacy).length], card, pgOn, px, pp, pz, ps, hl, chk: q0.chk,
      tt: ttWorks().filter(w => /魚道/.test(w.name)).length, pr: TCO_S.fw.PR.length };
  }, S0);
  if (f.none) fail('找不到可掛魚道的護岸 ' + f.none);
  else {
    if (f.nK < f.pr) fail(`魚道參數應有原工具全部 ${f.pr} 欄，實得 ${f.nK}`);
    const has = re => f.rows.some(r => re.test(r[0]) && r[2] > 0);
    [/鋼筋（D19@30＋D13@30）/, /消能檻$/, /消能檻 鋼筋/, /靠岸植筋 D19/, /側面封牆/, /排石深槽/, /仿岩模板/, /軀體模板/].forEach(re => { if (!has(re)) fail('魚道數量缺 ' + re); });
    if (f.rows.some(r => /kg\/m³/.test(r[0]))) fail('鋼筋不應再以 kg/m³ 估算');
    f.rows.forEach(r => { if (/^(孔|座)$/.test(r[1]) && r[2] !== Math.round(r[2])) fail('件數應取整數 ' + r[0]); });
    if (!f.secs.length) fail('魚道沒有斷面');
    f.secs.forEach(([g, t, w]) => { if (Math.abs(g) > 0.05) fail('底板與護岸前緣有縫 ' + g); if (t > 1e-6) fail('牆頂高過護岸頂 ' + t); if (Math.abs(w) > 1e-6) fail('通道內寬應＝b ' + w); });
    if (!(f.c1 > f.c0)) fail(`加寬通道 b 混凝土應增加 ${f.c0}→${f.c1}`);
    if (!(f.n2 < f.n0)) fail(`消能檻間距加大座數應減少 ${f.n0}→${f.n2}`);
    if (!f.naKept) fail('不適用欄位（靠岸側牆外緣距中心）不應能改');
    if (f.legacy[0] !== 120 || f.legacy[1] !== 25 || f.legacy[2] !== 150 || f.legacy[3] !== 250 || f.legacy[4] < f.pr) fail('v14.4 舊魚道 8 欄應轉成原工具參數 ' + f.legacy);
    if (!f.card.pgb || f.card.na < 10 || f.card.inputs < 30) fail('側欄魚道卡應有專頁鈕、原圖參數與灰欄 ' + JSON.stringify(f.card));
    if (!f.pgOn || !(f.px > 5 && f.pp > 5 && f.pz > 3 && f.ps > 50)) fail('魚道專頁三視圖／標準圖應有圖 ' + JSON.stringify([f.pgOn, f.px, f.pp, f.pz, f.ps]));
    if (!(f.hl > 0)) fail('消能檻參數反亮應找得到圖元');
    if (!f.tt) fail('工程總表沒有魚道');
  }
  // fw 舊檔轉換：整份 sp 保留
  if (has) {
    await load();
    const c = await pg.evaluate(S0 => { state.structSel = -1; stAdd(S0, 'sill', 1); sltSetType('fw'); const st = state.structs.find(s => s.sty === 'fw'); if (!st) return { none: 1 }; st.sp.p_ha = 55; st.sp.p_swN = 70; rebuildAlignmentAndSections(); v144FwConvertNow();
      const a = state.att.find(x => x.kind === 'fish'); return a ? { ha: a.sp.p_ha, swN: a.sp.p_swN } : { none: 2 }; }, S0);
    if (c.none) fail('fw 轉換失敗 ' + c.none); else if (c.ha !== 55 || c.swN !== 70) fail('fw 轉換應保留全部原工具參數 ' + JSON.stringify(c));
  }
  // 121 左右偏移
  await load();
  const o = await pg.evaluate(S0 => {
    const r = [];
    [1, -1].forEach(dir => { state.structSel = -1; stAdd(S0, 'sill', 1); const st = state.structs[state.structSel]; st.dir = dir; st.p.off = 0; rebuildAlignmentAndSections(); stRenderUI();
      stOffStep(-0.5, 1); const a = +st.p.off; stOffStep(0.5, 1); stOffStep(0.5, 1); const b = +st.p.off; r.push({ dir, left: a, right: b, tipL: v145OffTip(-1), tipR: v145OffTip(1), note: v145OffNote() }); });
    return r;
  }, S0);
  const p1 = o.find(x => x.dir > 0), m1 = o.find(x => x.dir < 0);
  if (!(p1.left < 0 && p1.right > 0)) fail('水流增→：◀ 應往左岸（off−） ' + JSON.stringify(p1));
  if (!(m1.left > 0 && m1.right < 0)) fail('水流←減：◀ 應往畫面左＝右岸（off＋） ' + JSON.stringify(m1));
  if (!/左（左岸）/.test(p1.tipL) || !/左（右岸）/.test(m1.tipL) || !/右（左岸）/.test(m1.tipR)) fail('提示字應寫畫面方向與岸別 ' + JSON.stringify(o));
  if (!/左岸在右/.test(m1.note)) fail('畫面方向小字 ' + m1.note);
  // 把手 hover 還原：V145.live 時 dim 改成不淡化
  const h = await pg.evaluate(() => { const o0 = V144.on; V144.on = 1; let m = 'x'; V145.live = 1; v144With('dim', () => { m = V144.mode; }, null, []); V145.live = 0; let m2 = 'x'; v144With('dim', () => { m2 = V144.mode; }, null, []); V144.on = o0; return [m, m2]; });
  if (h[0] !== null || h[1] !== 'dim') fail('把手 hover 時應不淡化 ' + JSON.stringify(h));
  console.log('fish', JSON.stringify(f).slice(0, 900)); console.log('off', JSON.stringify(o));
  await b.close();
  if (errs.length) { console.log(errs.join('\n')); console.log('FAIL'); process.exit(1); }
  console.log('noerr');
})();
