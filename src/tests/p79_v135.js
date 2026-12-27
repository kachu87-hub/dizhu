// v13.5：下一步 92～97（demo.tcproj；fixtures/user/ref_*.tcproj 三個基本檔若在，另測全圖 DXF 與 93）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const load = async (txt, nm) => { await E(([t, n]) => applyProject(JSON.parse(t), n), [txt, nm]); await W(2500); };
  const demo = fs.readFileSync(ENV.DEMO, 'utf8');
  await load(demo, 'demo.tcproj');
  const A = await E(() => { const a = state.alignment; return [a.startSta || 0, a.endSta || a.totalLength]; });
  const s1 = +(A[0] + (A[1] - A[0]) * 0.3).toFixed(1), s2 = +(A[0] + (A[1] - A[0]) * 0.6).toFixed(1);

  // 97 B1：每種壩型都有落差前／後斷面（不被護岸接壩樁號取代）；96：鋼構壩縱斷側視切在主管上、中心對齊樁號；97 B2／B3
  let o = await E(([s1, s2]) => {
    const out = [], keys = ['dam', 'sub'].concat(Object.keys(SLT));
    if (!state.revs.length) { rvAdd('L'); rvAdd('R'); }
    keys.forEach(k => [s1, s2].forEach(S => {
      const old = new Set(state.structs);
      if (k === 'dam' || k === 'sub') stAdd(S, k); else { stAdd(S, 'sill'); state.structSel = state.structs.findIndex(x => !old.has(x)); sltSetType(k); }
      rebuildAlignmentAndSections();
      const st = state.structs.find(x => !old.has(x)); if (!st) { out.push(k + ' 新增失敗'); return; }
      const d = state.profile.drops.find(q => q.sid === st.id);
      if (d && Math.abs(d.dz) > 1e-6) { const at = state.sections.filter(x => Math.abs(x.sta - d.sta) < 0.03); if (!at.some(x => x.side === 'pre') || !at.some(x => x.side === 'post')) out.push(`${k}@${S} 缺前／後斷面：${at.map(x => x.ptName).join('、')}`); }
      if (k === 'stf') { const pl = stPlace(st); if (Math.abs(pl.desUp - pl.zTop) > 0.02) out.push(`stf@${S} 壩軸設計 ${pl.desUp.toFixed(2)} ≠ 頂 ${pl.zTop.toFixed(2)}`); const z = getDesignZ(d ? (st.sta + d.sta) / 2 : st.sta); if (d && Math.abs(z - pl.zTop) > 0.02) out.push(`stf@${S} 趾到壩軸設計線沒拉平 ${z.toFixed(2)}`); }
      if (['sst', 'fst'].includes(k))/* v14.1 108：丁壩壩底改接護岸基礎底，頂不再貼設計河床（p85 檢查） */ { const pl = stPlace(st); if (Math.abs(pl.zTop - pl.desUp) > 0.02) out.push(`${k}@${S} 頂 ${pl.zTop.toFixed(2)} 未貼設計河床 ${pl.desUp.toFixed(2)}`); }
      if (k === 'scd') { const V = sltViews(st), xs = []; V.sect.forEach(q => q.p.forEach(p => xs.push(p[0]))); const nPipe = V.sect.filter(q => q.c === V98.col.rock && q.p[2][1] - q.p[0][1] > 1).length;
        if (Math.abs(Math.min(...xs) + Math.max(...xs)) > 0.1) out.push('scd 縱斷沒有對齊樁號（中心）'); if (nPipe < 2) out.push('scd 縱斷面沒切到上下游主管 ' + nPipe); }
      state.structs.splice(state.structs.indexOf(st), 1); rebuildAlignmentAndSections();
    }));
    return out;
  }, [s1, s2]);
  o.forEach(fail);

  // 94 B2：全線數量總表件數＝各段卡片加總；B3：寫死參數有作用；U1：換成被隱藏的類別自動打開
  await load(demo, 'demo.tcproj');
  o = await E(() => {
    const out = [], el = (i, p, v) => { const e = document.createElement('input'); e.dataset.rv = p; e.dataset.rvi = i; e.value = v; return e; };
    if (state.revs.length < 2) { state.revs = []; rvAdd('L'); rvAdd('R'); rebuildAlignmentAndSections(); }
    ['crib', 'rcbox', 'coir', 'g404'].forEach(T => {
      rvSet(el(0, 'type', T)); rvSet(el(1, 'type', T)); RV_SIG = ''; rebuildAlignmentAndSections(); const TT = rvTotals();
      state.revs[0]._q.rows.filter(x => V135.INTU.includes(x.u)).forEach(x => { const sum = state.revs.reduce((a, r) => a + ((r._q.rows.find(y => y.k === x.k && y.u === x.u) || {}).v || 0), 0), t = v135TotVal(TT, x);
        if (Math.abs(sum - t) > 1e-6 || Math.abs(t - Math.round(t)) > 1e-9) out.push(`${T} ${x.it} 總表 ${t} ≠ 各段 ${sum}`); });
      if (!tcType(T).items.some(x => x.k === tcType(T).prim)) out.push(T + ' 主材料鍵對不到數量列');
    });
    const rows = () => state.revs[0]._q.rows.map(x => x.k + '=' + (+x.v).toFixed(3)).join(',');
    [['s406', 'S_weep', 300, 'pipe'], ['g404', 'bag_w', 150, 'bag'], ['arev', 'sp2', 30, 'r2'], ['bty', 'stake_sp', 60, 'stk'], ['bty', 'L_stake', 150, 'stkL']].forEach(([T, k, v, key]) => {
      rvSet(el(0, 'type', T)); RV_SIG = ''; rebuildAlignmentAndSections(); const g = () => (state.revs[0]._q.rows.find(x => x.k === key) || {}).v; const a = g();
      state.rvSel = 0; rvSet(el(0, 'p.' + k, v)); RV_SIG = ''; rebuildAlignmentAndSections(); const c = g();
      if (!(a > 0) || Math.abs(a - c) < 1e-6) out.push(`${T}.${k} 改了 ${key} 沒變（${a}→${c}）`);
    });
    rvSet(el(0, 'type', 'grav')); state.rvCatShow.wall = false; rvRecalc(); rvSet(el(0, 'type', 'rwg')); rvRecalc();
    if (state.rvCatShow.wall === false) out.push('換成擋土牆（顯示關閉）沒有自動打開');
    // 92：B 類型式小預覽畫標準圖線（不畫計算外形）
    ['hcell', 'crib', 'bty'].forEach(T => { const R = Object.assign({}, tcDefaults(T), { e: 0.5, rv: { type: T }, T: tcType(T) }); if (!v135WizSec(R)) out.push(T + ' 小預覽沒有標準圖斷面線'); });
    return out;
  });
  o.forEach(fail);

  // 95：縮圖預先嵌入、第一次開不必現算
  o = await E(() => { const L = catItems().filter(it => it && !it.pend && ['st', 'rv', 'dn'].includes(it.kind)), miss = L.filter(it => !V135.TH[it.id]).map(it => it.id), t0 = performance.now(); L.forEach(it => catThumb(it)); return { n: L.length, miss, ms: performance.now() - t0 }; });
  if (o.miss.length > 3) fail('縮圖沒有預先嵌入：' + o.miss.join(','));
  console.log('縮圖', o.n, '張，未嵌入', o.miss.length, '，全部取用', o.ms.toFixed(0), 'ms');

  // 三個基本檔（案場資料不在 repo；有才測）：全圖 DXF、93 特徵線後不跳到套地圖卡
  const UD = path.join(ENV.FX, 'user');
  for (const nm of ['ref_溪流.tcproj', 'ref_崩塌地.tcproj', 'ref_道路.tcproj']) {
    const f = path.join(UD, nm); if (!fs.existsSync(f)) { console.log('略過', nm); continue; }
    await load(fs.readFileSync(f, 'utf8'), nm);
    const r = await E(async () => {
      const out = []; let e = null; try { exportFullDXF(); } catch (x) { e = x.message; } if (e) out.push('全圖 DXF 失敗：' + e);
      const D = { poly(P) { (P || []).forEach(p => { if (!p) throw new Error('平面 DXF 端點空值'); }); }, line() { }, text() { }, circle() { }, hatch() { }, insert() { } };
      try { rvDxfPlan(D); } catch (x) { out.push(x.message); }
      const box = document.getElementById('dzMapBox'), tab = box && box.closest('[id^=tab-]'); const btn = [...document.querySelectorAll('.panel-tab')].find(b => (b.dataset.tab || '') === tab.id.replace('tab-', '') || /圖層/.test(b.textContent));
      if (btn) btn.click(); await new Promise(r => setTimeout(r, 300));
      const bm = [...box.querySelectorAll(':scope > .sec-card')].find(c => /底圖/.test(c.querySelector('.sec-title').textContent));
      if (bm) { bm.querySelector('.sec-title').click(); await new Promise(r => setTimeout(r, 200)); v127Back(); await new Promise(r => setTimeout(r, 200)); }
      const fc = document.getElementById('v123card'); if (fc) { fc.querySelector('.sec-title').click(); await new Promise(r => setTimeout(r, 200)); onPointsUpdated(); await new Promise(r => setTimeout(r, 800)); if (!v127IsOpen(document.getElementById('v123card'))) out.push('重建後特徵線卡被收起（跳到套地圖卡）'); }
      return out;
    });
    r.forEach(m => fail(nm + ' ' + m)); console.log(nm, r.length ? r : 'ok');
  }

  await b.close();
  if (errs.length) { console.log(errs.join('\n')); process.exit(1); }
  console.log('noerr');
})();
