// v13.4：91 護岸橫斷照標準圖修正（植生、坡腳塊石、J 型錨釘、覆土照畫；有原圖線不畫計算外形）、90 文字避讓外圈、控制點 80～82（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t), demo = fs.readFileSync(ENV.DEMO, 'utf8');
  const load = async (mut) => { await E(([t, m]) => { const o = JSON.parse(t); if (m) new Function('o', m)(o); applyProject(o, 'demo.tcproj'); }, [demo, mut || '']); await W(2500); };
  await load();
  // 一、91：必要圖層有畫到；有原圖線時 DXF 不寫計算外形（REV_ 材料層多邊形）；數量與開關無關
  const NEED = { hcell: ['J_ANCHOR_PIN', 'TOE_RIPRAP', 'PLANT', 'TOP_ANCHOR_TRENCH'], crib: ['TOE_RIPRAP', 'PLANT', 'TOP_SOIL_DOT'], coir: ['TOE_RIPRAP', 'PLANT', 'AR_SAND'], wpr: ['RIPRAP_STONE'], bty: ['GRASS'] };
  let o = await E((NEED) => {
    const out = [], A = state.alignment, a = A.startSta || 0, L = (A.endSta || A.totalLength) - a;
    V133.T.forEach(k => {
      state.revs = []; rvAdd('L', a + L * 0.35, a + L * 0.55, k); rebuildAlignmentAndSections(); rvRecalc();
      const rv = state.revs[0], s = a + L * 0.45, R = rvAt(rv, s, rvEDefAt(s)); V133.C.clear(); const S = v133Sec(R.T, R);
      const ly = new Set(S.O.map(q => q.ly)), miss = (NEED[k] || []).filter(x => !ly.has(x)), bed = S.O.filter(q => /BED_BOULDER|STREAMBED|TOE_BED_PAD/.test(q.ly || '')).length;
      const sec = state.sections.find(x => x.bkInfo && x.bkInfo.L && x.bkInfo.L.R && x.bkInfo.L.R.rv === rv);
      const mat = new Set(Object.values(RV_MAT).map(m => m.ly)); let np = 0; const D = { poly: (p, l) => { if (mat.has(l)) np++; }, line: () => 0, circle: () => 0, text: () => 0 }; const _t = tcoDxf; tcoDxf = () => 0; try { if (sec) rvDxfCross(D, sec, x => x, z => z, 0.3); } finally { tcoDxf = _t; }
      const q1 = JSON.stringify(rv._q.rows.map(r => [r.k, +(+r.v).toFixed(4)]));
      localStorage.setItem('dizhu.v134', '0'); V133.C.clear(); rvRecalc(); const q0 = JSON.stringify(rv._q.rows.map(r => [r.k, +(+r.v).toFixed(4)])); const S0 = v133Sec(R.T, R); localStorage.removeItem('dizhu.v134'); V133.C.clear();
      out.push({ k, ok: S.ok, miss, bed, np, sec: !!sec, same: q1 === q0, more: S.O.length >= S0.O.length });
    });
    state.revs = []; return out;
  }, NEED);
  o.forEach(r => { if (!r.ok || r.miss.length || r.bed || !r.sec || r.np || !r.same || !r.more) fail('91 ' + JSON.stringify(r)); });
  // 二、90：外圈候選函式存在且能找到位置
  o = await E(() => { const h = 1, g = [{ x: 0, y: 0, h, str: 'ABC', o: {} }]; const boxes = (g, dx, dy) => [{ x0: dx, y0: dy, x1: dx + 3, y1: dy + 1 }]; const r = v134More(g, h, 3, 0, 1, 0, 0, 1, boxes, () => true, (B) => B[0].y0 < 8 && B[0].y0 > -8, () => 0); return r; });
  if (!o || Math.abs(o.dy) < 8) fail('90 外圈候選 ' + JSON.stringify(o));
  // 三、控制點：專案平移成 TWD97
  await load("const dx=250000,dy=2650000; o.data.points.forEach(p=>{p.x+=dx;p.y+=dy;}); (o.data.axisNodes||[]).forEach(p=>{p.x+=dx;p.y+=dy;}); if(o.data.dzBm) delete o.data.dzBm.fitTW;");
  o = await E(() => {
    state.dzCtrl = [{ px: 250990, py: 2651960, E: 251020, N: 2651961 }, { px: 251010, py: 2651990, E: 251012, N: 2651989 }, { px: 251000, py: 2651970, E: 251300, N: 2651970 }]; ctlChanged();
    const G = dzGeo(), t = ctlTableHTML(), s = ctlSummaryHTML();
    const card = document.getElementById('v130Fit'), tb = card && card.closest('.sec-card') && card.closest('.sec-card').querySelector('table.pt-table');
    return { fit: v134Fit(), ok: G.ok, chk: !!G.chk, auto: (G.auto || []).map(a => a.k), mid: (t.match(/class="v134chk"/g) || []).length, bad: /可能點錯/.test(t), near: /兩點太近/.test(s), infl: /每 10 m 點位誤差/.test(s), zr: /測區測點高程/.test(s), above: !!(card && tb && (card.compareDocumentPosition(tb) & Node.DOCUMENT_POSITION_FOLLOWING)) };
  });
  if (!o.fit || !o.ok || o.chk || o.auto.join() !== '2' || o.mid !== 1 || !o.bad || !o.near || !o.infl || !o.zr || !o.above) fail('控制點 81／82 ' + JSON.stringify(o));
  o = await E(() => { v130FitTW(false); const G = dzGeo(); const r = { chk: !!G.chk, fit: v134Fit() }; v130FitTW(true); return r; });
  if (!o.chk || o.fit) fail('控制點取消套合＝只檢核 ' + JSON.stringify(o));
  // 三點以上：各點對旋轉的影響
  o = await E(() => { state.dzCtrl = [{ px: 250900, py: 2651900, E: 250901, N: 2651901 }, { px: 251100, py: 2652100, E: 251102, N: 2652099 }, { px: 251100, py: 2651900, E: 251099, N: 2651902 }]; ctlChanged(); return ctlSummaryHTML(); });
  if (!/拿掉該點後旋轉改變/.test(o) || !/點3/.test(o)) fail('控制點 82 各點影響');
  // 80：選點地圖顯示 DEM／控制點高程欄（離線時顯示載入中或範圍外，不出錯）
  await E(() => { ctlMapPick(0); }); await W(800);
  o = await E(() => { const el = document.getElementById('v134Z'); const cv = document.getElementById('ctlMapCv'), r = cv.getBoundingClientRect(); cv.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 50, clientY: r.top + 50, bubbles: true })); const t = el && el.textContent; const P = state.points[Math.floor(state.points.length / 2)]; state.dzCtrl[0].px = P.x; state.dzCtrl[0].py = P.y; V134.dg = { Gd: { x0: 250000, y0: 2650000, dx: 10, dy: 10, nx: 300, ny: 300, z: new Float32Array(90000).fill(100) }, off: 0 }; const k = v134ZTxt(251000, 2651970, 0), zc = P.z; document.getElementById('ctlCancel').click(); return { has: !!el, t, k }; });
  if (!o.has || !/DEM 高程/.test(o.t || '') || !/DEM 高程 ≈ 100\.0/.test(o.k.t) || !/控制點1 專案高程/.test(o.k.t)) fail('控制點 80 高程 ' + JSON.stringify(o));
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
