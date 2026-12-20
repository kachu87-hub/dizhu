// v13.0：85 攔石工不當落差、控制點只檢核／自動排除、踏步式總高、縱斷護岸線預設開、平面細節、蜂巢橫斷與數量（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t), demo = fs.readFileSync(ENV.DEMO, 'utf8');
  const load = async (mut) => { await E(([t, m]) => { const o = JSON.parse(t); if (m) new Function('o', m)(o); applyProject(o, 'demo.tcproj'); }, [demo, mut || '']); await W(2500); };
  // ---- 86a 縱斷面護岸頂線／基礎底線：舊專案載入打開
  await load();
  let o = await E(() => ['TL', 'TR', 'BL', 'BR'].map(k => document.getElementById('pfRv' + k).checked));
  if (o.some(x => !x)) fail('86 縱斷護岸線應預設打開 ' + o);
  // ---- 85 攔石工：上下游設計線同高、開挖底＝基礎底−0.1、原圖底＝基礎底
  o = await E(() => { state.structSel = -1; stAdd(60, 'sill'); sltSetType('rockc'); const st = state.structs[state.structSel], pl = stPlace(st); return { h2: st.p.h2, dz: st.dz, up: pl.desUp, dn: pl.desDn, floor: pl.floor, zB: pl.zB, bot: pl.zS - st.p.h3 }; });
  if (o.h2 !== 0 || o.dz !== 0 || Math.abs(o.up - o.dn) > 1e-3 || Math.abs(o.floor - (o.zB - 0.1)) > 1e-6 || Math.abs(o.bot - o.zB) > 1e-6) fail('85 攔石工 ' + JSON.stringify(o));
  // 舊專案（獨立高程）：zB 加回原 h2，位置不變
  await load("o.data.structs.push({ id:'SX', type:'sill', sty:'rockc', name:'攔石工X', sta:70, dir:1, link:false, dz:0, zB:100, p:{h2:2, h3:1.4}, sp:{} });");
  o = await E(() => { const st = state.structs.find(s => s.id === 'SX'); return { zB: st.zB, h2: st.p.h2 }; });
  if (o.zB !== 102 || o.h2 !== 0) fail('85 舊專案移轉 ' + JSON.stringify(o));
  // ---- 83 踏步式總高
  o = await E(() => { state.structSel = -1; stAdd(80, 'sill'); sltSetType('s0603'); stUpdDyn(); const el = document.getElementById('v130Tot'); const v0 = el && el.value; if (!el) return { v0 }; el.value = '5'; v130SetTot(el); const st = state.structs[state.structSel]; return { v0, pH: st.sp.p_H, h3: st.p.h3, nm: TCO_S.s0603.PR.find(q => q.k === 'p_H').nm }; });
  if (o.v0 !== '4.00' || o.pH !== 460 || Math.abs(o.h3 - 4.6) > 1e-6 || !/總高/.test(o.nm)) fail('83 踏步式總高 ' + JSON.stringify(o));
  // ---- 86 平面細節：各型式都有，縮小不畫
  o = await E(() => { const out = {}; Object.keys(TC_TYPES).forEach(k => { state.revs = []; rvAdd('L', 40, 70, k); rebuildAlignmentAndSections(); out[k] = v130Det(state.revs[0]).length; }); return out; });
  const none = Object.keys(o).filter(k => !o[k]); if (none.length) fail('86 平面細節缺 ' + none);
  o = await E(() => { state.revs = []; rvAdd('L', 40, 70, 'hc13'); rebuildAlignmentAndSections(); const D = v130Det(state.revs[0]); return D.map(g => g.sp); });
  if (!o.some(sp => Math.abs(sp - 0.1) < 1e-6) || !o.some(sp => Math.abs(sp - 0.2) < 1e-6)) fail('86 蜂巢平面階梯線 0.1、網格 0.2 ' + o);
  // DXF 有細節圖層
  o = await E(() => { const L = []; const D = { poly: (p, ly) => L.push(ly), line: (a, b, c, d, e, f, ly) => L.push(ly), text: () => 0, circle: () => 0 }; rvDxfPlan(D); return L.filter(x => x === 'REV_PLAN_DET').length; });
  if (!(o > 50)) fail('86 DXF 平面細節 ' + o);
  // ---- 蜂巢數量：無伸縮縫、有背側顆粒性回填（每公尺面積）
  o = await E(() => { const rv = state.revs[0]; const G = rvGeo(rvAt(rv, 55, rvEDefAt(55)), 0); return { k: rv._q.rows.map(r => r.k), gbf: G.M.Q.gbf, H: G.M.H, sec: tcoSecPrims(TC_TYPES.hc13, rvAt(rv, 55, rvEDefAt(55))).O.length }; });
  if (o.k.includes('nJ') || !o.k.includes('gbf') || !(o.gbf > 1.2 && o.gbf < 1.8) || !(o.sec > 100)) fail('86 蜂巢數量／橫斷 ' + JSON.stringify(o));
  // ---- 控制點（專案座標平移成 TWD97）：只檢核不套合、套合時 >50 m 自動排除、健康檢查按鈕
  await load("const dx=250000,dy=2650000; o.data.points.forEach(p=>{p.x+=dx;p.y+=dy;}); (o.data.axisNodes||[]).forEach(p=>{p.x+=dx;p.y+=dy;});");
  o = await E(() => { state.dzCtrl = [{ px: 250990, py: 2651960, E: 250991, N: 2651961 }, { px: 251010, py: 2651990, E: 251012, N: 2651989 }, { px: 251000, py: 2651970, E: 251300, N: 2651970 }]; v130FitTW(false); /* v13.4 預設改套合，先切只檢核 */ ctlChanged(); const G = dzGeo(), f = G.f(251000, 2652000); v128Health('load');
    const r = { raw: ctlRawOK(), ok: G.ok, chk: G.chk, f: [f.E, f.N], btn: !!document.getElementById('v130HcClr') && !!document.getElementById('v130HcDem'), sum: /只檢核/.test(ctlSummaryHTML()) };
    v130FitTW(true); const H = dzGeo(); r.fit = { ok: H.ok, n: H.n, auto: (H.auto || []).map(a => a.k), rms: H.rms }; v130FitTW(false); return r; });
  if (!o.raw || o.ok || !o.chk || o.f[0] !== 251000 || o.f[1] !== 2652000 || !o.btn || !o.sum) fail('控制點只檢核 ' + JSON.stringify(o));
  if (!o.fit.ok || o.fit.n !== 2 || o.fit.auto.join() !== '2' || !(o.fit.rms < 2)) fail('控制點自動排除 ' + JSON.stringify(o.fit));
  await E(() => { ctlMapPick(0); }); await W(800);
  o = await E(() => { const M = CTL.map, g = DZ_TM.inv(250990, 2651960), r = { fit: document.getElementById('ctlFitOv').checked, d: Math.hypot(M.lat - g.lat, M.lon - g.lon) }; document.getElementById('ctlCancel').click(); return r; });
  if (o.fit || o.d > 1e-9) fail('控制點地圖開在原位置、青色預設關 ' + JSON.stringify(o));
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
