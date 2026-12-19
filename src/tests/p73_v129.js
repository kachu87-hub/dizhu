// v12.9：80 護岸位置自動只給擋土牆／切開不跳岸、81 斜斷面端點、82 新放結構物寬度依護岸（demo.tcproj）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t), demo = fs.readFileSync(ENV.DEMO, 'utf8');
  const load = async (mut) => { await E(([t, m]) => { const o = JSON.parse(t); if (m) new Function('o', m)(o); applyProject(o, 'demo.tcproj'); }, [demo, mut || '']); await W(2500); await E(() => { const e = document.getElementById('v128Hc'); if (e) e.remove(); }); };
  // ---- 80a：舊專案溪流護岸 pos=auto → 載入改手動、左右岸不變
  await load("o.data.revs[1].pos = 'auto';");
  let o = await E(() => state.revs.map(r => r.side + ':' + (r.pos || '')));
  if (o.join() !== 'L:,R:') fail('80 溪流護岸位置應改手動 ' + o);
  // 80b：切開後新段沿用原段左右岸
  o = await E(() => { state.rvSel = 1; state.revs[1].pos = 'auto'; let el = document.getElementById('rvSplitSta'); if (!el) { el = document.createElement('input'); el.id = 'rvSplitSta'; document.body.appendChild(el); } el.value = '40'; rvSplit(); return state.revs.map(r => r.side + ':' + (r.pos || '') + ':' + r.s0 + '-' + r.s1); });
  if (o.join() !== 'L::20-60,R::20-40,R::40-60') fail('80 切開後應同岸、手動 ' + o);
  // 80c：擋土牆仍可依地形自動；切開後兩段改手動、同岸
  o = await E(() => { rvAdd('L', 25, 55, 'rwg'); const i = state.revs.length - 1; state.rvSel = i; v90RvPos('auto'); const r = state.revs[i], s1 = r.side; let el = document.getElementById('rvSplitSta'); el.value = '40'; rvSplit(); const t = state.revs.filter(x => x.type === 'rwg'); return { pos1: s1, segs: t.map(x => x.side + ':' + (x.pos || '')) }; });
  if (o.segs.length !== 2 || o.segs[0] !== o.segs[1] || o.segs[0] !== o.pos1 + ':') fail('80 擋土牆切開 ' + JSON.stringify(o));
  // 80d：「位置」下拉只有擋土牆有
  o = await E(() => { state.rvSel = 0; rvRenderUI(); const a = document.querySelectorAll('.v90pos').length; state.rvSel = state.revs.findIndex(x => x.type === 'rwg'); rvRenderUI(); const s = document.querySelector('.v90pos'); return { a, b: !!s, t: s ? s.options[1].textContent : '' }; });
  if (o.a !== 0 || !o.b || !/位置：自動/.test(o.t)) fail('80 位置下拉 ' + JSON.stringify(o));
  // ---- 81：起點斷面偏角 → 端點在斜線上、數量跟著變
  await load();
  o = await E(() => { const L0 = state.revs.map(r => r._q.lenB); secRotSet(20, 25, true); const L = v129Line(20);
    const f = state.revs.map(r => { const p = rvPlanLines(r, 1).pieces[0]; return ['toe', 'top', 'back'].map(k => Math.abs(v129F(L, p[k][0]))); }).flat();
    const hp = state.revs.map(r => { const h = rvHandlePt(r, 's0'); return Math.abs(v129F(L, [h.x, h.y])); });
    return { L0, L1: state.revs.map(r => r._q.lenB), e: state.revs.map(r => rvAt(r, 20, rvEDefAt(20)).e), fmax: Math.max(...f, ...hp) }; });
  if (o.fmax > 0.02) fail('81 端點應在斜斷面線上 ' + o.fmax);
  const dl = o.L1.map((v, i) => v - o.L0[i]), ex = o.e.map(e => e * Math.tan(25 * Math.PI / 180));
  if (!(Math.abs(Math.abs(dl[0]) - ex[0]) < 0.6 && Math.abs(Math.abs(dl[1]) - ex[1]) < 0.6 && Math.sign(dl[0]) === -Math.sign(dl[1]))) fail('81 兩岸長度應一長一短約 e·tanθ ' + JSON.stringify({ dl, ex }));
  // 斜斷面橫斷：護岸位置＝e/cosθ
  o = await E(() => { const sec = state.sections.find(s => Math.abs(s.sta - 20) < 0.01); if (!sec) return null; const q = rvSecQ(sec, state.revs[1]); return { e: q.e, e0: rvAt(state.revs[1], 20, rvEDefAt(20)).e, rot: sec.rot }; });
  if (o && Math.abs(o.e - o.e0 / Math.cos(25 * Math.PI / 180)) > 0.01) fail('81 斜斷面 e/cosθ ' + JSON.stringify(o));
  // ---- 82：新放結構物寬度
  await load("o.data.revs[1].e0 = 9; o.data.revs[1].e1 = 9;");
  o = await E(() => { state.structSel = -1; stAdd(40, 'sill'); const st = state.structs[state.structSel], b = v129Bed(40); return { w: st.p.w, off: st.p.off, dir: st.dir, B: b.B, c: b.c, src: b.srcL + '/' + b.srcR }; });
  if (Math.abs(o.w - (o.B + 4)) > 0.02 || Math.abs(o.dir * o.off - o.c) > 0.02 || !/護岸/.test(o.src)) fail('82 固床工全長＝溪床寬＋4、置中 ' + JSON.stringify(o));
  o = await E(() => { state.structSel = -1; stAdd(30, 'dam'); const st = state.structs[state.structSel], b = v129Bed(30); return { w: st.p.w, reach: ['L', 'R'].map(s => st.p.w / 2 + stEff(st, s).r1 + st.w[s].r2), need: b.B / 2 + 2 }; });
  if (o.w !== 8 || o.reach.some(x => x < o.need - 0.02)) fail('82 防砂壩溢洪口照預設、壩翼到護岸外 2 m ' + JSON.stringify(o));
  o = await E(() => { const n = state.structs.length; undoLastAction(); return [n, state.structs.length]; });
  if (o[1] !== o[0] - 1) fail('82 一次復原拿掉新放的結構物 ' + o);
  o = await E(() => { state.structSel = -1; stAdd(110, 'sill'); const st = state.structs[state.structSel], b = v129Bed(110); return { w: st.p.w, B: b.B, W: b.W, src: b.srcL }; });   // 沒有護岸：依河寬
  if (o.src !== '河寬' || Math.abs(o.B - o.W) > 0.01 || Math.abs(o.w - (o.W + 4)) > 0.02) fail('82 無護岸依河寬 ' + JSON.stringify(o));
  o = await E(() => { localStorage.setItem('dizhu.v129fit', '0'); state.structSel = -1; stAdd(130, 'sill'); const w = state.structs[state.structSel].p.w; localStorage.removeItem('dizhu.v129fit'); return w; });
  if (o !== 12) fail('82 關閉時用預設 ' + o);
  o = await E(() => !!document.querySelector('button[onclick="v129FitBtn()"]') || /v129FitBtn/.test(document.body.innerHTML));
  if (!o) fail('82 依溪床寬鈕');
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close(); process.exit(errs.length ? 1 : 0);
})();
