// v13.7：177 壩下游附屬構造沿中心線＋護坦材料／巨石；178 X3／X1／X5／L2／P1＋L1 緩和曲線（溪流.tcproj＝ref；無則 demo）
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.removeItem('dizhu.v137'); localStorage.removeItem('dizhu.v137xK'); localStorage.removeItem('dizhu.v137pf'); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  const E = (f, a) => pg.evaluate(f, a), W = t => pg.waitForTimeout(t);
  const ref = path.join(ENV.REF, '溪流.tcproj'), f = fs.existsSync(ref) ? ref : ENV.DEMO;
  await E(([t]) => applyProject(JSON.parse(t), 'p81.tcproj'), [fs.readFileSync(f, 'utf8')]); await W(3000);

  // ---- L1 緩和曲線：找一個有偏角、R>0 的 IP，設 A ----
  let o = await E(() => { const L = state.alignment.ipList; let i = -1; for (let k = 1; k < L.length - 1; k++) if (L[k].r > 5 && L[k].deflRad > 0.3) { i = k; break; } if (i < 0) { i = 1; state.axisNodes[1].r = 30; rebuildAlignmentAndSections(); }
    const ip0 = state.alignment.ipList[i], R = ip0.r, D = ip0.deflRad, A = +Math.sqrt(R * R * D * 0.6).toFixed(1); v137SetA(i, A);
    const al = state.alignment, ip = al.ipList[i], S = al.segments; let gap = 0, dh = 0;
    for (let k = 1; k < S.length; k++) { const a = getPointAndNormalAtStation(S[k].startSta - 1e-7), c = getPointAndNormalAtStation(S[k].startSta + 1e-7); gap = Math.max(gap, Math.hypot(a.x - c.x, a.y - c.y)); dh = Math.max(dh, Math.abs(Math.atan2(a.ty, a.tx) - Math.atan2(c.ty, c.tx)) % (2 * Math.PI)); }
    const tk = state.sections.filter(s => new RegExp('^(TS|SC|CS|ST)' + i + '$').test(s.ptName || '')).length;
    return { i, A, sp: ip.spiral, Ls: ip.Ls, LsOk: Math.abs(ip.Ls - A * A / R) < 1e-6, gap, dh, tk, stErr: Math.hypot(ip.ecPt.x - (ip.x + ip.u2[0] * ip.tl), ip.ecPt.y - (ip.y + ip.u2[1] * ip.tl)), order: ip.bcSta < ip.scSta && ip.scSta <= ip.csSta && ip.csSta < ip.ecSta };
  });
  if (!o.sp || !o.LsOk) fail('L1 緩和曲線沒建立 ' + JSON.stringify(o));
  if (o.gap > 1e-4 || o.dh > 1e-4) fail('L1 段落不連續 ' + o.gap + ' ' + o.dh);
  if (o.stErr > 1e-3) fail('L1 ST 點與切線長不符 ' + o.stErr);
  if (o.tk !== 4 || !o.order) fail('L1 TS／SC／CS／ST 斷面樁 ' + JSON.stringify(o));
  const iA = o.i;
  // IP 表 A 欄
  o = await E(i => { openIPEditor(); const r = document.getElementById('ipeBody').children[i], inp = r && r.querySelector('.v137Acell input'); const s = document.querySelector('#ipTableBody').children[i]; return { ed: inp ? +inp.value : -1, sb: s && s.querySelector('.v137Acell input') ? 1 : 0, th: !!document.querySelector('#ipEditor th.v137A') }; }, iA);
  if (!(o.ed > 0) || !o.sb || !o.th) fail('L1 IP 表沒有 A 欄 ' + JSON.stringify(o));
  // 存檔載入保留 A
  o = await E(i => { const d = collectProject(); return d.data.axisNodes[i].A; }, iA); if (!(o > 0)) fail('L1 存檔沒有 A');
  await E(() => closeIPEditor());

  // ---- 177：放一座壩在轉彎下游 ----
  o = await E(() => { const L = state.alignment.ipList, ip = L.find((q, k) => k > 0 && k < L.length - 1 && q.cl > 8) || L[1], s = Math.min(state.alignment.endSta - 30, ip.ecSta + 6);
    stAdd(s, 'dam'); rebuildAlignmentAndSections(); const i = state.structs.findIndex(q => Math.abs(q.sta - s) < 0.1); const st = state.structs[i]; st.p.off = 0; st.p.w = 6; st.dir = st.dir || 1;
    // 讓下游進入彎道：方向指向 IP
    st.dir = ip.mcSta < s ? -1 : 1; st._it = 0; ST_SIG = ''; stAccAdd(i, 'wall'); const g = stGeo(st), R = g.acc;
    const P = stWorld(st, R.uE, 0), pr = v126Proj(P[0], P[1], 300), ds = Math.abs(pr.s - (st.sta + st.dir * R.uE));
    const Pt = stWorld(st, R.uE, 3), prt = v126Proj(Pt[0], Pt[1], 300);
    return { i, ds, d0: pr.d, d3: prt.d, rows: stAccQty(st, g).rows.map(r => [r.it, r.u, r.v]) };
  });
  if (o.ds > 0.05 || o.d0 > 0.05) fail('177 護坦末端沒沿中心線 ' + JSON.stringify([o.ds, o.d0]));
  if (Math.abs(o.d3 - 3) > 0.05) fail('177 偏距 3 m 處沒沿中心線偏移 ' + o.d3);
  const iS = o.i, conc0 = (o.rows.find(r => /護坦混凝土/.test(r[0])) || [])[2];
  // 關閉沿中心線 → 回到直線（舊版行為）
  o = await E(i => { V137.bend = false; const st = state.structs[i]; st._gk = ''; const g = stGeo(st), v = stAccQty(st, g).rows.find(r => /護坦混凝土/.test(r.it)).v; V137.bend = true; st._gk = ''; return v; }, iS);
  if (!(conc0 > 0) || !(o > 0)) fail('177 護坦混凝土數量 ' + conc0 + ' ' + o);
  // 材料＝拋石＋末端巨石
  o = await E(i => { state.structSel = i; v137ApSet('mat', 1); v137ApSet('bn', 1); v137ApSet('bD', 1.2); const st = state.structs[i], g = stGeo(st); const rows = stAccQty(st, g).rows; return { rows: rows.map(r => [r.it, r.u, r.v]), cut: !!g.acc.apron.cut, ui: !!document.getElementById('v137ApMat') }; }, iS);
  if (!o.rows.some(r => /護坦拋石/.test(r[0]) && r[1] === 'm³' && r[2] > 0)) fail('177 拋石數量列 ' + JSON.stringify(o.rows));
  if (o.rows.some(r => /護坦(混凝土|模板)/.test(r[0]))) fail('177 拋石仍列混凝土／模板');
  { const bo = o.rows.find(r => /末端巨石/.test(r[0])); if (!bo || bo[1] !== '塊' || bo[2] !== Math.round(bo[2]) || bo[2] < 1) fail('177 巨石塊數須為整數 ' + JSON.stringify(bo)); }
  if (o.cut) fail('177 拋石仍有截水牆');
  o = await E(i => { state.structSel = i; v137ApSet('mat', 2); const st = state.structs[i]; return stAccQty(st, stGeo(st)).rows.some(r => /護坦乾砌石/.test(r.it)); }, iS); if (!o) fail('177 乾砌石數量列');
  o = await E(i => { const d = collectProject(), a = d.data.structs[i].a.apron; return [a.mat, a.bn, a.bD]; }, iS); if (JSON.stringify(o) !== '[2,1,1.2]') fail('177 存檔材料／巨石 ' + JSON.stringify(o));
  // 復原
  o = await E(i => { undoLastAction(); const st = state.structs[i]; return st.a.apron.mat; }, iS); if (o !== 1) fail('177 復原材料 ' + o);

  // ---- X3 表頭：每格字寬不超過框 ----
  o = await E(() => { setViewMode('CROSS'); setCrossDisplayMode('GRID'); let bad = []; state.sections.forEach(sec => { const h = v137Hdr(sec, 380, false, 0); ctx.font = 'bold 11px "JetBrains Mono"'; const a = ctx.measureText(h.lbl).width; ctx.font = h.ifont; const c = ctx.measureText(h.info).width; if (a + c > 380 - 16 - 18 + 0.5) bad.push(sec.staLabel); }); return bad; });
  if (o.length) fail('X3 表頭仍重疊 ' + o.slice(0, 3).join('、'));
  // ---- X1 區帶：單樁畫面、DXF、出圖包 ----
  o = await E(() => { setCrossDisplayMode('SINGLE'); state.selectedStaIdx = Math.floor(state.sections.length / 2); requestRedraw(); const s = state.sections[state.selectedStaIdx]; return v137BandPts(s.samples, -1e9, 1e9).length; });
  if (!(o >= 3)) fail('X1 區帶折點太少 ' + o);
  o = await E(() => { const t = buildFullDXF({ only: ['sec'] }); return (String(t).match(/SEC_BAND/g) || []).length; }); if (!(o > 50)) fail('X1 全圖 DXF 沒有區帶 ' + o);
  o = await E(() => { V137.band = false; const n0 = (String(buildFullDXF({ only: ['sec'] })).match(/SEC_BAND/g) || []).length; V137.band = true; return n0; }); if (o !== 0) fail('X1 關閉區帶仍輸出');
  // ---- X5 洪水位：設 Q 後選 Q50 ----
  o = await E(() => { state.hy.Q = [{ s0: null, s1: null, q25: 40, q50: 60 }]; v137SetXK('50'); const t = String(buildFullDXF({ only: ['sec'] })); return { res: !!state.hyRes, w25: (t.match(/HY_WSE25/g) || []).length, w50: (t.match(/HY_WSE50/g) || []).length, sel: (document.getElementById('v137XK') || {}).value }; });
  if (!o.res || o.w50 < 1 || o.w25 !== 0 || o.sel !== '50') fail('X5 選 Q50 ' + JSON.stringify(o));
  o = await E(() => { v137SetXK('off'); const t = String(buildFullDXF({ only: ['sec'] })); v137SetXK('all'); return (t.match(/HY_WSE/g) || []).length; }); if (o !== 0) fail('X5 不顯示仍輸出 ' + o);
  // ---- L2 游標樁號偏距 ----
  o = await E(() => { setViewMode('2D'); const s = (state.alignment.startSta + state.alignment.endSta) / 2, g = getPointAndNormalAtStation(s); state.mouseWorld = { x: g.x + g.nx * 4, y: g.y + g.ny * 4 }; V137.lmw = null; document.dispatchEvent(new MouseEvent('mousemove')); const a = document.getElementById('v137Sta').textContent; return { a, want: formatStation(s) }; });
  if (o.a.indexOf(o.want) !== 0 || !/左4\.00$/.test(o.a)) fail('L2 樁號偏距 ' + JSON.stringify(o));
  // ---- P1 縱斷左右岸頂線 ----
  o = await E(() => { const a = state.alignment; return [v137BankPts('L', a.startSta, a.endSta).length, v137BankPts('R', a.startSta, a.endSta).length]; }); if (!(o[0] > 5 && o[1] > 5)) fail('P1 岸頂點 ' + o);
  o = await E(() => { const t = String(buildFullDXF({ only: ['prof'] })); return (t.match(/PROF_BANK/g) || []).length; }); if (!(o > 2)) fail('P1 DXF 沒有岸頂線 ' + o);
  await E(() => setViewMode('PROFILE')); await W(1200);
  const snap = () => E(() => { const c = document.getElementById('cadCanvas'); window._p81 = c.getContext('2d').getImageData(0, 0, c.width, c.height).data.slice(); });
  const diff = () => E(() => { const c = document.getElementById('cadCanvas'), g = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, a = window._p81; let n = 0; for (let i = 0; i < g.length; i += 4) if (Math.abs(g[i] - a[i]) + Math.abs(g[i + 1] - a[i + 1]) + Math.abs(g[i + 2] - a[i + 2]) > 30) n++; return n; });
  await snap(); await E(() => { V137.pfBank.L = false; V137.pfBank.R = false; requestRedraw(); }); await W(900); const dp = await diff(); await E(() => { V137.pfBank.L = true; V137.pfBank.R = true; requestRedraw(); });
  if (!(dp > 100)) fail('P1 岸頂線沒畫在縱斷面（切換前後差 ' + dp + ' 像素）');
  if (!(await E(() => !!document.getElementById('v137PfBL')))) fail('P1 縱斷設定沒有岸頂線勾選');

  console.log(errs.length ? errs.join('\n') : 'noerr');
  await b.close();
})();
