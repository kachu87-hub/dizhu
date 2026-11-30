/* ============================================================================
   v9.6 原工具彙整第 2 批（原工具 → ormodH.js，gen_v96.py）
   護岸：A 型護岸、堆疊式蜂巢圍束網格護岸 0413、木樁捲包護岸 0411、木排樁護岸
   排水溝：L 型溝（側牆型、混凝土型、砌石型）
   崩塌地護坡：混凝土固定框 0202、預鑄混凝土格框植生（每 m² 單位量 × 實際斜面積，同自由梁護坡）
   套入規定：數量由本系統圖面幾何量測（與標準圖數量表一致）；原工具寫死值改參數（預設＝原值）
   本系統 a＝R.e＋(x−x設計河床處牆前緣)/100、z＝zc＋(z−z設計河床)/100
   ============================================================================ */
Object.assign(RV_MAT, { wood: { c: '#d97706', f: 'rgba(217,119,6,0.18)', ly: 'REV_WOOD', a: 30 }, roll: { c: '#a3a35c', f: 'rgba(163,163,92,0.22)', ly: 'REV_ROLL', a: 52 }, soil: { c: '#84cc16', f: 'rgba(132,204,22,0.16)', ly: 'REV_SOIL', a: 82 } });
(function () {
  const P = (k, nm, u, st, def, g, tip) => ({ k, nm, u, st, def, g, tip });
  const secPrim = (q, c, f, w, d) => ({ k: 'P', p: q, c, w: w || 1.3, f: f || null, cl: true, d: d || [] });
  const SC = { conc: ['#ffe600', 'rgba(255,230,0,0.12)'], stone: ['#e2e8f0', 'rgba(226,232,240,0.14)'], gravel: ['#d946ef', 'rgba(217,70,239,0.12)'], wood: ['#d97706', 'rgba(217,119,6,0.22)'], roll: ['#a3a35c', 'rgba(163,163,92,0.25)'], soil: ['#84cc16', 'rgba(132,204,22,0.18)'] };
  const secOf = L => L.map(([m, q]) => secPrim(q, SC[m][0], SC[m][1], 1.2));
  const mkGeo = (fn) => function (R, zc) { const m = fn.mdl(R), A = x => R.e + (x - m.xBed) / 100, Z = z => zc + (z - m.zBed) / 100, M = q => q.map(([x, z]) => [A(x), Z(z)]);
    const L = fn.polys(m), o = fn.ext(m, A, Z); return Object.assign({ face: tcoMono([[R.e, zc]].concat(fn.face(m).filter(q => q[1] > m.zBed + 1e-6).map(([x, z]) => [A(x), Z(z)]))), polys: L.map(([k, q]) => ({ m: k, pts: M(q) })), form: 0, pipe: null, M: m, A, Z }, o); };
  const reg = (key, def) => {
    const mdl = R => TCO_T[key].model(R), IT = def.IT, FX = def.FX || {};
    tcReg(Object.assign({
      id: key, cat: 'rev', commonDef: { ec: 0.3, jsp: 10 },
      items: IT.map(([k, it, u, gl, pg]) => { const o = { k, it, u, opt: false, fx: p => { try { const m = mdl(p); return FX[k] ? FX[k](m) : (m.OV['formula_' + k] || ''); } catch (e) { return ''; } } }; if (gl) { o.gridLen = gl; o.perGrid = pg; } return o; }),
      geo: mkGeo({ mdl, polys: def.polys, face: def.face, ext: def.ext }),
      orig: { model: R => mdl(R), prims: m => TCO_T[key].prims(m), sec: m => secOf(def.polys(m)) },
      qty(G) { const Q = G.M.Q, o = {}; IT.forEach(([k]) => { o[k] = Q[k] || 0; }); return o; },
      dims() { return {}; }
    }, def.reg));
  };
  /* ---------------- A 型護岸 ---------------- */
  reg('arev', {
    IT: [['stone', '混凝土砌石（長徑 40～120 cm）', 'm²'], ['form', '場鑄結構混凝土用模板（金屬模板，背撐鋼板）', 'm²'], ['conc', '結構用混凝土 機拌 210 kgf/cm²', 'm³'], ['r1', '①號主筋 19ø', 'kg'], ['r2', '②號橫筋 13ø', 'kg'], ['eco', '生態護坡（坡頂疏伐木立樁）', 'm']],
    FX: { stone: m => m.OV.formula_stone, form: m => m.OV.formula_form, conc: m => m.OV.formula_conc, r1: m => m.OV.formula_r1, r2: m => m.OV.formula_r2, eco: m => `坡頂疏伐木立樁 L＝${m.p.H_stake} cm，每公尺 1.00 m（H ≦ ${rvF(m.p.hRc / 100)} m 不設）` },
    polys: m => [['stone', m.stone], ['conc', m.rc]],
    face: m => [[m.xBed, m.zBed], [m.xCi, m.H], [m.xSk, m.H]],
    ext: (m, A, Z) => ({ a0: A(m.xCi), a0b: A(m.xSk), zTop: Z(m.H), zf: Z(0), aF0: A(0), aB0: A(m.xWt), th: (m.xCm - m.xCi) / 100 }),
    reg: { label: 'A 型護岸', code: 'A型', prim: 'stone', note: '臨水面 1:0.5 混凝土砌石（長徑 40～120 cm），背側 210 機拌 RC 牆（背坡 1:0.2），坡頂植生溝與疏伐木立樁；鋼筋依原圖配筋表',
      groups: [{ k: 'body', t: '護岸本體' }, { k: 'top', t: '坡頂' }, { k: 'rb', t: '鋼筋（原圖配筋表）' }, { k: 'draw', t: '標準圖繪製' }],
      params: [P('H_cm', '護岸高 H', 'cm', 10, 500, 'body', '原圖表 2.00／4.50～7.00 m'), P('H_embed', '埋入深度（溪床以下）', 'cm', 5, 200, 'body'), P('b_cm', '牆底混凝土寬 b', 'cm', 1, 104, 'body', '0.54＋0.10H'), P('B_cm', '護岸底總寬 B', 'cm', 1, 230, 'body'),
        P('m_front', '臨水面坡 1:m', '', 0.05, 0.5, 'body'), P('m_back', '背面坡 1:m', '', 0.05, 0.2, 'body'), P('W_top_stone', '砌石頂寬', 'cm', 1, 50, 'body'), P('H_trench', '坡頂植生溝深', 'cm', 1, 60, 'top'), P('W_top_soil', '坡頂客土寬', 'cm', 1, 80, 'top'), P('H_stake', '疏伐木立樁長', 'cm', 1, 100, 'top'),
        P('sp1', '①主筋間距', 'cm', 1, 20, 'rb'), P('sp2', '②橫筋間距', 'cm', 1, 50, 'rb'), P('w19', '19ø 單位重', 'kg/m', 0.001, 2.240, 'rb'), P('w13', '13ø 單位重', 'kg/m', 0.001, 0.994, 'rb'), P('hRc', '免配筋／模板高度上限', 'cm', 1, 200, 'rb', '原圖 H＝2.00 m 無配筋'),
        P('W_bed', '標準圖溪床寬（圖面）', 'cm', 10, 420, 'draw'), P('N_bay', '平/立面分區數', '格', 1, 3, 'draw')],
      sync(p) { const m = TCO_T.arev.model(p); p.H = tcR2((m.H - m.zBed) / 100); p.D = tcR2(m.zBed / 100); p.n = tcR2(m.p.m_front); return p; },
      checks(p) { const m = TCO_T.arev.model(p), b0 = 54 + 0.1 * m.H; return [
        { ok: m.H >= 200 && m.H <= 700, text: `護岸高 H ${m.H} cm（原圖配筋表 200～700 cm）` },
        { ok: Math.abs(m.p.b_cm - b0) <= 5, text: `牆底寬 b ${m.p.b_cm} cm（原圖 0.54＋0.10H ＝ ${rvF(b0, 0)} cm）` },
        { ok: m.Hemb >= 100, text: `埋入深度 ${rvF(m.Hemb, 0)} cm（≧ 100 cm）` }]; } }
  });
  /* ---------------- 堆疊式蜂巢圍束網格護岸 0413 ---------------- */
  reg('hc13', {
    IT: [['geo', '蜂巢圍束網格（堆疊式）', 'm²'], ['conc', '外側網格填充混凝土 f\'c ≧ 175 kgf/cm²', 'm³'], ['grav', '網格填充碎石（≦ 75 mm）或植生沃土', 'm³'], ['reinf', '地工加勁材料', 'm²'], ['mat', '底層地工保護毯', 'm²'],
      ['pin', 'J 型錨碇鐵鉤釘／丁型固定鉤', '支', p => 1, p => { const m = TCO_T.hc13.model(p); return m.Q.pin; }], ['rbar', '#3 竹節鋼筋垂直固定', '支', p => 1 / (+(p.kRebar || 1.25)), p => { const m = TCO_T.hc13.model(p); return m.p.nCells_W1; }], ['rip', '臨水面坡腳拋塊石', 'm³']],
    FX: { geo: m => m.OV.formula_geocell_area, conc: m => m.OV.formula_conc_vol, grav: m => m.OV.formula_gravel_vol, reinf: m => m.OV.formula_reinf_area, mat: m => m.OV.formula_mat_area, pin: m => m.OV.formula_pin_cnt, rbar: m => m.OV.formula_rebar_cnt, rip: m => m.OV.formula_riprap_vol },
    polys: m => m.conc.map(q => ['conc', q]).concat(m.grav.map(q => ['gravel', q]), [['stone', m.rip]]),
    face: m => { const F = [[0, m.zBed]]; m.L.filter(q => q.r >= m.p.N_emb).forEach(q => F.push([q.x0, q.z0], [q.x0, q.z1])); F.push([m.top.x1, m.top.z1]); return F; },
    ext: (m, A, Z) => ({ a0: A(m.top.x0), a0b: A(m.top.x1), zTop: Z(m.top.z1), zf: Z(0), aF0: A(0), aB0: A(m.xMax), th: m.top.n * m.p.d_cell / 100 }),
    reg: { label: '堆疊式蜂巢圍束網格護岸', code: '0413', prim: 'geo', note: '蜂巢網格逐層堆疊（每層內退 s），外側格填 175 混凝土、其餘填碎石或植生沃土；每數層鋪地工加勁材並以 J 型鉤釘固定；基礎 2 層埋入溪床',
      groups: [{ k: 'lay', t: '層數與網格' }, { k: 'rf', t: '加勁材與固定' }, { k: 'toe', t: '坡腳與底層' }, { k: 'draw', t: '標準圖繪製' }],
      params: [P('N_up', '牆身層數', '層', 1, 10, 'lay'), P('N_emb', '基礎埋入層數', '層', 1, 2, 'lay'), P('W1_cm', '牆身寬 W1', 'cm', 1, 160, 'lay'), P('W2_cm', '基礎寬 W2', 'cm', 1, 240, 'lay'), P('N_conc_cells', '外側混凝土格數', '格', 1, 2, 'lay'),
        P('d_cell', '網格寬', 'cm', 1, 20, 'lay'), P('h_cell', '網格高', 'cm', 1, 20, 'lay'), P('s_step', '每層內退 s', 'cm', 1, 10, 'lay'), P('kStep0', '第一層牆身內退倍數（×s）', '', 1, 4, 'lay', '原圖 4'), P('H_cm', '護岸設計高 H（標示）', 'cm', 1, 200, 'lay'),
        P('reinf_step', '加勁材每幾層一道', '層', 1, 3, 'rf'), P('L_reinf', '加勁材錨固長', 'cm', 1, 220, 'rf'), P('pin_cells', '鉤釘間距（格）', '格', 1, 2, 'rf'), P('L_pin', '鉤釘長', 'cm', 1, 60, 'rf'), P('kRebar', '#3 垂直固定筋（支/m／格）', '', 0.01, 1.25, 'rf', '原圖 1.25'),
        P('ripW', '坡腳拋石寬', 'cm', 1, 120, 'toe', '原圖 1.20 m'), P('kRipH', '拋石高（×基礎層高）', '', 0.01, 1.5, 'toe', '原圖 1.5'), P('matAdd', '保護毯兩側預留', 'cm', 1, 20, 'toe'),
        P('L_panel', '網格單片長', 'm', 0.01, 6.10, 'draw'), P('W_panel', '網格單片寬', 'm', 0.01, 2.44, 'draw'), P('L_draw_cm', '平/立面展示長', 'cm', 10, 610, 'draw'), P('N_bay', '平/立面分區數', '格', 1, 2, 'draw')],
      sync(p) { const m = TCO_T.hc13.model(p); p.H = tcR2(m.H / 100); p.D = tcR2(m.D / 100); p.n = tcR2(m.p.s_step / m.p.h_cell); return p; },
      checks(p) { const m = TCO_T.hc13.model(p); return [
        { ok: m.H <= 400, text: `牆身高 ${rvF(m.H / 100)} m（≦ 4 m）＝ ${m.p.N_up} 層 × ${m.p.h_cell} cm` },
        { ok: m.p.N_emb >= 2, text: `基礎埋入 ${m.p.N_emb} 層（${rvF(m.D / 100)} m）` },
        { ok: m.rf.length >= 1, text: `加勁材 ${m.rf.length} 層、鉤釘 ${m.Q.pin} 支/m` }]; } }
  });
  /* ---------------- 木樁捲包護岸 0411 ---------------- */
  reg('coir', {
    IT: [['p1n', '前方主木樁（L1、∅d1）', '支', p => (+p.S1 || 100) / 100, () => 1], ['p1L', '前方主木樁長度', 'm'], ['p2n', '捲包固定樁（L2、∅d2）', '支', p => (+p.S2 || 150) / 100, p => Math.round(+p.N_rolls || 3)], ['p2L', '捲包固定樁長度', 'm'],
      ['rollL', '地工合成物網袋填充捲包', 'm'], ['rollV', '捲包內填充材', 'm³'], ['seam', '捲包端頭麻繩／尼龍線縫合', '處'], ['geo', '木樁後 L 型防蝕不織布', 'm²'], ['rip', '臨水面消能拋塊石', 'm³']],
    FX: { p1n: m => `100 / S1 ${m.p.S1} cm`, p1L: m => `${rvF(m.Q.p1n)} 支/m × L1 ${rvF(m.p.L1 / 100)} m`, p2n: m => `${m.p.N_rolls} 排 × 100 / S2 ${m.p.S2}`, p2L: m => `${rvF(m.Q.p2n)} 支/m × L2 ${rvF(m.p.L2 / 100)} m`, rollL: m => `${m.p.N_rolls} 層 × 1.00 m`,
      rollV: m => m.OV.formula_roll_vol, seam: m => `${m.p.N_rolls} 層 / 單袋長 ${m.p.L_roll_m} m`, geo: m => m.OV.formula_geo_area, rip: m => m.OV.formula_riprap_vol },
    polys: m => [['wood', m.pile1]].concat(m.stakes.map(q => ['wood', q]), m.rolls.map(q => ['roll', q.P]), [['stone', m.rip]]),
    face: m => m.face,
    ext: (m, A, Z) => ({ a0: A(m.xKnee), a0b: A(m.xEnd), zTop: Z(m.zTop), zf: Z(m.zf), aF0: A(-m.p.d1 / 2), aB0: A(m.xMax), th: m.p.D_roll / 100 }),
    reg: { label: '木樁捲包護岸', code: '0411', prim: 'gab', note: '前方主木樁擋護，地工合成物網袋捲包階梯疊置並以固定樁貫穿；樁後鋪 L 型防蝕不織布，背側 1:3 回填植生；臨水面拋塊石消能',
      groups: [{ k: 'pile', t: '木樁' }, { k: 'roll', t: '捲包' }, { k: 'bank', t: '背側與坡腳' }],
      params: [P('L1', '主木樁長 L1', 'cm', 1, 220, 'pile'), P('Lp', '主木樁埋入 Lp', 'cm', 1, 145, 'pile'), P('d1', '主木樁徑 d1', 'cm', 1, 15, 'pile'), P('S1', '主木樁間距 S1', 'cm', 1, 100, 'pile'), P('L2', '固定樁長 L2', 'cm', 1, 175, 'pile'), P('d2', '固定樁徑 d2', 'cm', 1, 10, 'pile'), P('S2', '固定樁間距 S2', 'cm', 1, 150, 'pile'), P('tip', '樁尖長（圖面）', 'cm', 1, 15, 'pile'),
        P('N_rolls', '捲包層數', '層', 1, 3, 'roll'), P('D_roll', '捲包高 D', 'cm', 1, 50, 'roll'), P('W_roll', '捲包寬 W', 'cm', 1, 100, 'roll'), P('L_roll_m', '單袋長', 'm', 0.1, 3.0, 'roll'), P('kStepX', '每層水平內退（×W）', '', 0.01, 0.53, 'roll', '原圖 0.53'), P('kStepY', '每層垂直升高（×D）', '', 0.01, 0.88, 'roll', '原圖 0.88'),
        P('kRx', '第一層捲包離樁（×W/2）', '', 0.01, 0.95, 'roll'), P('kRy', '第一層捲包中心高於樁頂（×D/2）', '', 0.01, 0.25, 'roll'), P('kSx', '固定樁偏離捲包中心（×W/2）', '', 0.01, 0.12, 'roll'), P('kSy', '固定樁頂高於捲包中心（×D/2）', '', 0.01, 0.92, 'roll'),
        P('m_back', '背側坡 1:m', '', 0.1, 3.0, 'bank'), P('riseCrest', '背坡升高', 'cm', 1, 36, 'bank', '原圖 36'), P('crestW', '坡頂平台寬', 'cm', 1, 115, 'bank', '原圖 115'), P('W_rip', '拋塊石寬', 'cm', 1, 95, 'bank'), P('kRip', '拋塊石高（×D）', '', 0.01, 0.6, 'bank', '原圖 0.6'), P('L_elev', '立面展示長', 'cm', 10, 240, 'bank')],
      sync(p) { const m = TCO_T.coir.model(p); p.H = tcR2(m.H / 100); p.D = tcR2(m.D / 100); p.n = tcR2(m.p.m_back); return p; },
      checks(p) { const m = TCO_T.coir.model(p); return [
        { ok: m.p.H_exp1 >= 40, text: `主木樁露出 ${m.p.H_exp1} cm（≧ 40 cm）、埋入 ${m.p.Lp} cm` },
        { ok: m.Hrev <= 200, text: `捲包護岸高 ${rvF(m.Hrev / 100)} m（${m.p.N_rolls} 層）` },
        { ok: m.p.L2 >= m.p.D_roll * 2, text: `固定樁長 ${m.p.L2} cm（≧ 2×捲包高 ${2 * m.p.D_roll} cm）` }]; } }
  });
  /* ---------------- 木排樁護岸 ---------------- */
  reg('wpr', {
    IT: [['pn', '圓或方木樁（∅10～15 cm）', '支', p => 2 * (+p.S_strut || 100) / 100, p => 3 * Math.round(+p.N_tiers || 3)], ['pL', '木樁長度', 'm'], ['lath', '擋土橫木（∅約 8 cm）＋木橫桿', 'm'], ['cob', '橫桿間鋪卵塊石（均徑 20 cm）', 'm³'],
      ['rip', '坡腳拋石', 'm³'], ['geo', '鋪設不織布', 'm²'], ['grass', '坡面植草覆蓋', 'm²'], ['soil', '坡面客沃土', 'm³']],
    FX: { pn: m => `${m.p.N_tiers} 階 × 每 ${m.p.S_strut * 2} cm 雙樁 2 支＋單樁 1 支`, pL: m => `${rvF(m.Q.pn)} 支/m × ${rvF(m.p.L_pile / 100)} m`, lath: m => m.OV.formula_lath_len, cob: m => m.OV.formula_cobble_vol, rip: m => m.OV.formula_riprap_vol, geo: m => m.OV.formula_geo_area, grass: m => m.OV.formula_grass_area, soil: m => m.OV.formula_soil_vol },
    polys: m => m.piles.map(q => ['wood', q]).concat(m.laths.map(q => ['wood', q]), m.strut ? [['wood', m.strut], ['stone', m.cob]] : [], m.soils.map(q => ['soil', q]), [['stone', m.rip]]),
    face: m => m.face,
    ext: (m, A, Z) => ({ a0: A(m.xTop0), a0b: A(m.xTop1), zTop: Z(m.zTop), zf: Z(m.zf), aF0: A(-m.p.D_pile), aB0: A(m.xTop0 + m.p.D_lath), th: m.p.D_lath / 100 }),
    reg: { label: '木排樁護岸', code: '木排樁', prim: 'gab', note: '原木排樁分階打設，樁後疊擋土橫木並包不織布；第一階以木橫桿承卵塊石、上階客土植草；坡腳拋石保護',
      groups: [{ k: 'pile', t: '木樁與橫木' }, { k: 'tier', t: '分階' }, { k: 'fill', t: '填料與坡腳' }],
      params: [P('N_tiers', '階數', '階', 1, 3, 'tier'), P('W_step', '每階水平寬', 'cm', 1, 245, 'tier'), P('H_step', '每階高', 'cm', 1, 120, 'tier'), P('m_slope', '整體坡度 1:m（標示）', '', 0.01, 2.04, 'tier'),
        P('L_pile', '木樁長', 'cm', 1, 200, 'pile'), P('Lp_embed', '木樁埋入', 'cm', 1, 130, 'pile'), P('D_pile', '木樁徑', 'cm', 1, 15, 'pile'), P('D_lath', '橫木徑', 'cm', 1, 8, 'pile'), P('kLath', '橫木疊高（×階高）', '', 0.01, 0.88, 'pile', '原圖 0.88'), P('S_strut', '木橫桿間距之半', 'cm', 1, 100, 'pile', '每 2×S 一支'), P('tip', '樁尖長（圖面）', 'cm', 1, 22, 'pile'),
        P('strutDn', '橫桿起點低於樁頂', 'cm', 0.5, 8, 'pile'), P('strutUp', '橫桿終點高於樁頂', 'cm', 0.5, 22, 'pile'), P('strutT', '橫桿厚', 'cm', 0.5, 11, 'pile'),
        P('T_cobble', '卵塊石層厚', 'cm', 1, 20, 'fill'), P('T_soil', '客沃土厚', 'cm', 1, 10, 'fill'), P('soilDrop', '客土帶止於下階樁頂下', 'cm', 0.5, 14, 'fill'), P('crestRise', '坡頂客土升高', 'cm', 0.5, 8, 'fill'), P('kCrest', '坡頂客土寬（×階寬）', '', 0.01, 0.95, 'fill'),
        P('L_geo_lap', '不織布折入長', 'cm', 1, 85, 'fill'), P('W_rip', '坡腳拋石寬', 'cm', 1, 100, 'fill'), P('H_rip', '坡腳拋石高', 'cm', 1, 80, 'fill'), P('kRipTop', '拋石頂寬（×底寬）', '', 0.01, 0.8, 'fill', '原圖梯形折減 0.9'), P('kRipUp', '拋石高出溪床比', '', 0.01, 0.45, 'fill'), P('L_plan', '平面展示長', 'cm', 10, 300, 'fill')],
      sync(p) { const m = TCO_T.wpr.model(p); p.H = tcR2(m.H / 100); p.D = tcR2(m.D / 100); p.n = tcR2(m.p.W_step / m.p.H_step); return p; },
      checks(p) { const m = TCO_T.wpr.model(p); return [
        { ok: m.p.H_exp >= 40, text: `木樁露出 ${m.p.H_exp} cm（≧ 40 cm）、埋入 ${m.p.Lp_embed} cm` },
        { ok: m.p.D_pile >= 10 && m.p.D_pile <= 15, text: `木樁徑 ${m.p.D_pile} cm（10～15 cm）` },
        { ok: true, text: `總高 ${rvF(m.H / 100)} m（${m.p.N_tiers} 階 × ${m.p.H_step} cm）` }]; } }
  });
})();

/* ---------------- L 型溝（側牆型、混凝土型、砌石型；共用原圖） ---------------- */
const LG_DEF = { H_cm: 60, B1_cm: 20, B2_cm: 32, B3_cm: 60, t1_cm: 20, t2_cm: 30, S_bar_cm: 20, cA: 8, cB: 10, nLong: 9, w3: 0.559, cOff: 16, cBat: 7.5, H_st_cm: 55, B3_st_cm: 54, N_cob: 7, D_cob_cm: 10, sA: 6, sB: 18, sC: 4, sD: 16, sE: 18, sF: 4, sG: 5, sH: 24.3, kEmb: 0.67, kL: 0.52, kS: 0.36 };
function lgAll(p0) {
  const p = Object.assign({}, LG_DEF, p0 || {}), f = dn2f, o = {};
  { const H = p.H_cm, B1 = p.B1_cm, B2 = p.B2_cm, Wd = B2 + p.B3_cm, t1 = p.t1_cm, t2 = p.t2_cm, xk = B1 + (H - t1) / H * (B2 - B1), body = [[0, H], [B1, H], [xk, t1], [Wd, t2], [Wd, 0], [0, 0]];
    const bar = (H - p.cA) + (Wd - p.cB), nb = 100 / p.S_bar_cm, kg = (2 * bar / 100 * nb + p.nLong * 1) * p.w3, A = dn2A(body) / 1e4;
    o.w = { body, Wd, xk, t1, t2, H, Q: [
      { it: 'L 型邊溝（側牆型）210 或 280 kgf/cm² 混凝土', u: 'm³', v: A, fx: `圖面斷面量測 ${f(A, 4)} m²（H ${H}、B1 ${B1}、B2 ${B2}、B3 ${p.B3_cm}、t1 ${t1}、t2 ${t2}）`, ok: 'q_wall_rc' },
      { it: '側牆型配置鋼筋（雙層 L 型橫向筋＋縱向點筋）', u: 'kg', v: kg, fx: `[雙層 L 筋 2×${f(bar / 100)} m×${f(nb, 1)} 支/m＋圖面縱向點筋 ${p.nLong} 支×1.0 m]×${p.w3} kg/m`, ok: 'q_wall_rebar' }] }; }
  { const t1 = p.t1_cm, t2 = p.t2_cm, xBL = p.B2_cm - p.cOff, xTL = xBL - p.cBat, Wd = p.B2_cm + p.B3_cm, body = [[xTL, t1], [Wd, t2], [Wd, 0], [xBL, 0]], A = dn2A(body) / 1e4, nd = 100 / p.S_bar_cm;
    o.c = { body, xTL, Wd, t1, t2, H: p.H_cm, Q: [
      { it: 'L 型邊溝（混凝土型）210 或 280 kgf/cm² 混凝土', u: 'm³', v: A, fx: `圖面斷面量測 ${f(A, 4)} m²（接既有牆面內退 ${p.cOff}＋斜接 ${p.cBat} cm、溝寬至外緣 ${f((Wd - xTL) / 100)} m）`, ok: 'q_conc_rc' },
      { it: '新舊交接面植筋（單支長約 82 cm）', u: '支', v: nd, fx: `100 / 植筋間距 ${p.S_bar_cm} cm`, ok: 'q_dowel_cnt' }] }; }
  { const Hs = p.H_st_cm, B = p.B3_st_cm, W2 = 2 * B, zR = Hs - p.sD, conc = [[0, Hs], [p.sA, Hs], [B, p.sB], [W2 - p.sC, zR], [W2, zR], [W2, zR - p.sE], [B + p.sF, 0], [B - p.sG, 0], [0, Hs - p.sH]];
    const D = p.D_cob_cm, rL = D * p.kL, rS = D * p.kS, nLc = Math.max(2, Math.floor(p.N_cob / 2)), nRc = p.N_cob - nLc, dep = rL * 2 * (p.kEmb - 0.5), stones = [];
    const arm = (a, b, n) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), ux = dx / L, uz = dz / L, nx = -uz, nz = ux; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, cx = a[0] + dx * t - nx * dep, cz = a[1] + dz * t - nz * dep; stones.push(Array.from({ length: 12 }, (_, k) => { const th = k / 12 * 2 * Math.PI, u = rS * Math.cos(th), v = rL * Math.sin(th); return [cx + ux * u + nx * v, cz + uz * u + nz * v]; })); } };
    arm([p.sA, Hs], [B, p.sB], nLc); arm([B, p.sB], [W2 - p.sC, zR], nRc);
    const As = stones.reduce((a, q) => a + dn2A(q), 0) / 1e4, Ac = dn2A(conc) / 1e4 - As * p.kEmb;
    o.s = { conc, stones, W2, Hs, zR, B, Q: [
      { it: `砌石（長徑 D5～${D} cm，埋入 2/3、露出 1/3）`, u: 'm³', v: As, fx: `圖面 ${p.N_cob} 顆 × 橢圓 π×${f(rL, 1)}×${f(rS, 1)} cm² ＝ ${f(As, 4)} m²/m`, ok: 'q_stone_vol' },
      { it: 'L 型邊溝（砌石型）210 或 280 kgf/cm² 混凝土', u: 'm³', v: Ac, fx: `圖面混凝土斷面 ${f(dn2A(conc) / 1e4, 4)} m²－埋入砌石 ${f(As * p.kEmb, 4)}（${p.kEmb}）`, ok: 'q_stone_rc' }] }; }
  const ov = {}; ['w', 'c', 's'].forEach(k => o[k].Q.forEach(q => { ov[q.ok] = +q.v.toFixed(3); ov[q.ok.replace(/^q_/, 'formula_')] = q.fx; })); o.ov = ov; o.p = p; return o;
}
{
  const PRw = [['H_cm', '牆高 H', 'cm', 1, 60], ['B1_cm', '側牆頂寬 B1', 'cm', 1, 20], ['B2_cm', '側牆底寬 B2', 'cm', 1, 32], ['B3_cm', '溝寬 B3', 'cm', 1, 60], ['t1_cm', '側牆溝底厚 t1', 'cm', 1, 20], ['t2_cm', '外側溝底厚 t2', 'cm', 1, 30],
    ['S_bar_cm', '橫向筋間距', 'cm', 1, 20], ['cA', 'L 筋豎向扣除保護層', 'cm', 0.5, 8, null, null, '原圖 0.08 m'], ['cB', 'L 筋水平扣除保護層', 'cm', 0.5, 10], ['nLong', '縱向點筋支數（圖面）', '支', 1, 9], ['w3', '#3 單位重', 'kg/m', 0.001, 0.559], ['L_draw_cm', '平面／縱斷面繪製長度（圖面）', 'cm', 10, 300]];
  const PRc = [['H_cm', '既有牆高（圖面）', 'cm', 1, 60], ['B2_cm', '既有牆底寬 B2（定位）', 'cm', 1, 32], ['B3_cm', '溝寬 B3', 'cm', 1, 60], ['t1_cm', '內側厚 t1', 'cm', 1, 20], ['t2_cm', '外側厚 t2', 'cm', 1, 30], ['cOff', '底部內退（自 B2）', 'cm', 0.5, 16], ['cBat', '新舊交接面斜接寬', 'cm', 0.5, 7.5], ['S_bar_cm', '植筋間距', 'cm', 1, 20]];
  const PRs = [['H_st_cm', '溝高 H', 'cm', 1, 55], ['B3_st_cm', '半溝寬 B3（×2）', 'cm', 1, 54], ['N_cob', '砌石顆數', '顆', 1, 7], ['D_cob_cm', '砌石長徑', 'cm', 1, 10], ['kEmb', '砌石埋入比', '', 0.01, 0.67],
    ['sA', '左頂平台寬', 'cm', 0.5, 6], ['sB', '溝心混凝土厚', 'cm', 0.5, 18], ['sC', '右頂內退', 'cm', 0.5, 4], ['sD', '右頂低於左頂', 'cm', 0.5, 16], ['sE', '右側厚', 'cm', 0.5, 18], ['sF', '底平台右寬', 'cm', 0.5, 4], ['sG', '底平台左寬', 'cm', 0.5, 5], ['sH', '左側厚 t2', 'cm', 0.5, 24.3]];
  const sh = (P, dx, dz) => P.map(([x, z]) => [x + dx, z + dz]);
  dn2Reg('lgw', { alias: 'L型溝 L型邊溝 側牆型 路邊溝', label: 'L 型溝（側牆型）', mat: ['混凝土'], n: 0.015, PR: PRw,
    geo(p) { const o = lgAll(p), g = o.w, dx = -g.Wd / 2, dz = -g.t1; return { polys: [sh(g.body, dx, dz)], inner: sh([[p.B1_cm, g.H], [g.xk, g.t1], [g.Wd, g.t2]], dx, dz), Q: g.Q, W: g.Wd - g.xk, H: g.H - g.t1, Wb: g.Wd, Wt: g.Wd, zb: dz, hyd: { curve: sh([[p.B1_cm, g.H], [g.xk, g.t1], [g.Wd, g.t2]], dx, dz), B: g.Wd - g.xk, m: 0 }, ov: o.ov }; } });
  dn2Reg('lgc', { alias: 'L型溝 L型邊溝 混凝土型 既有擋土牆', label: 'L 型溝（混凝土型）', mat: ['混凝土'], n: 0.015, PR: PRc,
    geo(p) { const o = lgAll(p), g = o.c, W = g.Wd - g.xTL, dx = -g.xTL - W / 2, dz = -g.t1; return { polys: [sh(g.body, dx, dz)], inner: sh([[g.xTL, g.t2 + 10], [g.xTL, g.t1], [g.Wd, g.t2]], dx, dz), Q: g.Q, W, H: g.t2 - g.t1 + 10, Wb: W, Wt: W, zb: dz, hyd: { curve: sh([[g.xTL, g.H], [g.xTL, g.t1], [g.Wd, g.t2]], dx, dz), B: W, m: 0 }, ov: o.ov }; } });
  dn2Reg('lgs', { alias: 'L型溝 L型邊溝 砌石型 卵石', label: 'L 型溝（砌石型）', mat: ['砌石', '混凝土'], n: 0.025, PR: PRs,
    geo(p) { const o = lgAll(p), g = o.s, dx = -g.B, dz = -p.sB, top = [[0, g.Hs], [p.sA, g.Hs], [g.B, p.sB], [g.W2 - p.sC, g.zR], [g.W2, g.zR]];
      return { polys: [sh(g.conc, dx, dz)].concat(g.stones.map(q => sh(q, dx, dz))), inner: sh(top, dx, dz), Q: g.Q, W: g.W2, H: g.Hs - p.sB, Wb: g.W2, Wt: g.W2, zb: dz, hyd: { curve: sh(top, dx, dz), B: 0, m: 0 }, ov: o.ov }; } });
}

/* ---------------- 崩塌地護坡：混凝土固定框 0202、預鑄混凝土格框植生（每 m² 單位量 × 實際斜面積） ---------------- */
const SLP6 = {};
const SLP6_ORDER = ['fix', 'pcf'];
SLP6.fix = { label: '混凝土固定框護坡', code: '0202', icon: '🟫',
  PR: [['S_clear_cm', '框材淨間距 S', 'cm', 5, 200], ['W_beam_cm', '框梁寬', 'cm', 1, 30], ['H_beam_cm', '框梁高', 'cm', 1, 35], ['L_anc_cm', '交點 #6 錨釘長', 'cm', 1, 100], ['t_soil_cm', '框內客土／基材厚', 'cm', 1, 10],
    ['nMain', '梁主筋支數（#4）', '支', 1, 4], ['stSp_cm', '#3 箍筋間距', 'cm', 1, 25], ['cov_cm', '箍筋扣除保護層（每邊合計）', 'cm', 0.5, 8], ['hook_cm', '箍筋彎鉤長', 'cm', 0.5, 16], ['ancX_cm', '錨釘彎鉤／外露長', 'cm', 0.5, 25],
    ['w3', '#3 單位重', 'kg/m', 0.001, 0.559], ['w4', '#4 單位重', 'kg/m', 0.001, 0.995], ['w6', '#6 單位重', 'kg/m', 0.001, 2.24], ['slope_deg', '標準圖坡度（圖面）', '°', 1, 35], ['N_bags', '標準圖植生袋數（圖面）', '袋', 1, 7], ['N_stones', '標準圖塊石數（圖面）', '顆', 1, 6]],
  unit(p) { const S = p.S_clear_cm / 100, Wb = p.W_beam_cm / 100, Hb = p.H_beam_cm / 100, pitch = S + Wb, Am = pitch * pitch, Lb = 2 * pitch - Wb, Vc = Lb * Wb * Hb, Fm = 4 * S * Hb, Av = S * S, f = dn2f;
    const kgM = p.nMain * 2 * pitch * p.w4, nSt = Math.round(2 * pitch / (p.stSp_cm / 100)), per = 2 * ((Wb - p.cov_cm / 100) + (Hb - p.cov_cm / 100)) + p.hook_cm / 100, kgS = nSt * per * p.w3, kgA = (p.L_anc_cm + p.ancX_cm) / 100 * p.w6, kg = kgM + kgS + kgA;
    return { pitch, Am, B: Wb, Hb, cell: { q_rc_cell: +Vc.toFixed(3), q_rebar_cell: +kg.toFixed(2) }, rows: [
      { k: 'rc', it: `混凝土連續框（210 場鑄，${p.W_beam_cm}×${p.H_beam_cm} cm）`, u: 'm³', v: Vc / Am, fx: `單格梁長 2×${f(pitch)}−${f(Wb)}＝${f(Lb)} m × 圖面梁斷面 ${f(Wb * Hb, 4)} m² ÷ 單格 ${f(Am)} m²`, ok: ['q_rc_m2', 'formula_rc'] },
      { k: 'form', it: '混凝土固定框模板（框內四側面）', u: 'm²', v: Fm / Am, fx: `4×${f(S)}×${f(Hb)}＝${f(Fm)} m²/格 ÷ ${f(Am)}`, ok: ['q_form_m2', 'formula_form'] },
      { k: 'veg', it: '框內植生（鋪網＋噴植／客土噴植／植生袋／透水材料＋塊石）', u: 'm²', v: Av / Am, fx: `框內淨面積 ${f(S)}² ÷ ${f(Am)}`, ok: ['q_veg_m2', 'formula_veg'] },
      { k: 'soil', it: `框內客土／植生基材（厚 ${p.t_soil_cm} cm）`, u: 'm³', v: Av / Am * p.t_soil_cm / 100, fx: `淨面積比 ${f(Av / Am, 3)} × 厚 ${f(p.t_soil_cm / 100)}`, ok: ['q_soil_m2', 'formula_soil'] },
      { k: 'rebar', it: '連續框鋼筋加工及組立（4-#4＋#3 箍筋＋交點 #6 錨釘）', u: 'kg', v: kg / Am, fx: `[主筋 ${p.nMain}×2×${f(pitch)}×${p.w4}＝${f(kgM, 1)}＋箍筋 ${nSt}×${f(per)}×${p.w3}＝${f(kgS, 1)}＋錨釘 ${f((p.L_anc_cm + p.ancX_cm) / 100)}×${p.w6}＝${f(kgA, 1)}] ÷ ${f(Am)}`, ok: ['q_rebar_m2', 'formula_rebar'] }] }; } };
SLP6.pcf = { label: '預鑄混凝土格框植生護坡', code: '預鑄格框', icon: '🟧',
  PR: [['L_bar_cm', '預鑄框條長', 'cm', 1, 100], ['W_bar_cm', '框條寬', 'cm', 1, 10], ['H_bar_cm', '框條高', 'cm', 1, 10], ['L_anc_cm', '#6 主錨釘長', 'cm', 1, 100], ['L_sub_cm', '#5 副錨釘長', 'cm', 1, 70], ['t_soil_cm', '客土／砌石厚', 'cm', 1, 10], ['bags_per_cell', '每格植生袋', '袋', 1, 6],
    ['fill_mode', '框內填充', '', 1, 'ALL_MODES', 'sel', [['ALL_MODES', '綜合（第 1 欄塊石、第 2 欄植生袋、其餘客土）'], ['SOIL_GRASS', '全部客土植草'], ['VEG_BAGS', '全部植生袋'], ['STONE_DRAIN', '全部砌石（滲水坡面）']]],
    ['N_cols', '綜合配置欄數（圖面）', '欄', 1, 4], ['N_rows', '綜合配置列數（圖面）', '列', 1, 3], ['wire_kg', '框條內預埋 #12 鐵絲（每支）', 'kg', 0.01, 0.35], ['ancX_cm', '主錨釘外加長', 'cm', 0.5, 15], ['subX_cm', '副錨釘外加長', 'cm', 0.5, 12],
    ['w3', '#3 單位重', 'kg/m', 0.001, 0.559], ['w5', '#5 單位重', 'kg/m', 0.001, 1.553], ['w6', '#6 單位重', 'kg/m', 0.001, 2.24], ['slope_deg', '標準圖坡度（圖面）', '°', 1, 35]],
  unit(p) { const L = p.L_bar_cm / 100, W = p.W_bar_cm / 100, Hh = p.H_bar_cm / 100, pitch = L + W, Am = pitch * pitch, f = dn2f, nC = Math.max(1, Math.round(p.N_cols)), nR = Math.max(1, Math.round(p.N_rows));
    let cS = 0, cB = 0, cG = 0; for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) { const t = p.fill_mode !== 'ALL_MODES' ? p.fill_mode : (c === 0 ? 'STONE_DRAIN' : c === 1 ? 'VEG_BAGS' : 'SOIL_GRASS'); if (t === 'STONE_DRAIN') cS++; else if (t === 'VEG_BAGS') cB++; else cG++; }
    const tot = nR * nC, rS = cS / tot, rB = cB / tot, rG = cG / tot, Av = L * L, t = p.t_soil_cm / 100, rt = (n, s) => (n === tot ? '' : `${s}格數比 ${n}/${tot} × `);
    const kgB = 2 * (2 * L * p.w3 + p.wire_kg), kgA = (p.L_anc_cm + p.ancX_cm) / 100 * p.w6, kgS = (p.L_sub_cm + p.subX_cm) / 100 * p.w5 * (rB > 0 ? Math.max(0.5, rB) : 1), kg = kgB + kgA + kgS;
    return { pitch, Am, B: W, Hb: Hh, cell: { q_rebar_cell_kg: +kg.toFixed(2), cntStone: cS, cntBag: cB, cntSoil: cG, totGridCells: tot, ratioStone: rS, ratioBag: rB, ratioSoil: rG }, rows: [
      { k: 'bars', it: `預鑄水泥框條（${p.L_bar_cm}×${p.W_bar_cm}×${p.H_bar_cm} cm）`, u: '支', v: 2 / Am, fx: `每格縱橫各 1 支 ÷ 單格 (${f(L)}＋${f(W)})²＝${f(Am, 3)} m²`, ok: ['q_bars_m2', 'formula_bars'] },
      { k: 'rc', it: '預鑄框條混凝土（210 kgf/cm²）', u: 'm³', v: 2 * L * W * Hh / Am, fx: `每格 2 支 × ${f(L)}×${f(W)}×${f(Hh)} ÷ ${f(Am, 3)}`, ok: ['q_rc_m2', 'formula_rc'] },
      { k: 'veg', it: '框內淨面積', u: 'm²', v: Av / Am, fx: `${f(L)}² ÷ ${f(Am, 3)}`, ok: ['q_veg_m2', 'formula_veg'] },
      { k: 'soil', it: `緩坡客土植草（厚 ${p.t_soil_cm} cm）`, u: 'm³', v: Av / Am * t * rG, fx: `${rt(cG, '客土')}淨面積比 ${f(Av / Am, 3)} × ${f(t)}`, ok: ['q_soil_m2', 'formula_soil'] },
      { k: 'bags', it: '框內植生袋（土壤袋）客土植生', u: '袋', v: p.bags_per_cell / Am * rB, fx: `${rt(cB, '植生袋')}每格 ${p.bags_per_cell} 袋 ÷ ${f(Am, 3)}`, ok: ['q_bags_m2', 'formula_bags'] },
      { k: 'stone', it: `框內砌石（塊石，厚 ${p.t_soil_cm} cm）`, u: 'm³', v: Av / Am * t * rS, fx: `${rt(cS, '塊石')}淨面積比 ${f(Av / Am, 3)} × ${f(t)}`, ok: ['q_stone_m2', 'formula_stone'] },
      { k: 'rebar', it: '框條內 #3 筋＋#12 鐵絲、接點 #6 主錨釘、#5 副錨釘', u: 'kg', v: kg / Am, fx: `[框條 ${f(kgB)}＋#6 ${f(kgA)}＋#5 ${f(kgS)}] ÷ ${f(Am, 3)}`, ok: ['q_rebar_m2', 'formula_rebar'] }].filter(r => r.v > 0 || ['soil', 'bags', 'stone'].indexOf(r.k) < 0) }; } };
const SLP6_INT = ['支', '袋', '處', '組', '顆'];
function slp6Norm(key, o) { o = o || {}; const T = SLP6[key], p = {}; T.PR.forEach(q => { const v = (o.p || {})[q[0]]; if (q[5] === 'sel') p[q[0]] = q[6].some(a => a[0] === v) ? v : q[4]; else { const x = parseFloat(v); p[q[0]] = Number.isFinite(x) ? x : q[4]; } });
  return { on: !!o.on, src: o.src === 'bl' ? 'bl' : 'zone', w0: Number.isFinite(+o.w0) ? +o.w0 : 0, w1: Number.isFinite(+o.w1) ? +o.w1 : 10, p }; }
function slp6Poly(c, key) { const F = c[key]; if (!F) return null; if (F.src === 'zone') return c.zone && c.zone.length > 2 ? c.zone : null;
  const P = c.bl; if (!P || P.length < 2) return null; const L = dzPolyLen(P), a = dzBlSub(P, 0, L, F.w0), b = dzBlSub(P, 0, L, F.w1); return a.length > 1 && b.length > 1 ? a.concat(b.slice().reverse()) : null; }
function slp6Calc(c, key) {
  const F = c[key]; if (!F || !F.on) return null; const P = slp6Poly(c, key); if (!P) return { P: null, A: 0, A2: 0 };
  const k = JSON.stringify([F.src, F.w0, F.w1, P, (state.triangles || []).length, (state.points || []).length, state.dzDem ? state.dzDem.name + state.dzDem.nx : '', state.dzDemOn, state.dzCtrl]);
  if (F._k !== k) { Object.defineProperty(F, '_k', { value: k, writable: true, enumerable: false, configurable: true }); Object.defineProperty(F, '_a', { value: F.src === 'zone' ? dzCaseCalc(c) : dzSlopeArea(P), writable: true, enumerable: false, configurable: true }); }
  const a = F._a || {}; return { P, A: a.As || 0, A2: a.A2 || 0, slope: a.slope || 0, U: SLP6[key].unit(F.p) };
}
function slp6Rows(c, key) { const r = slp6Calc(c, key); if (!r || !r.U) return []; return r.U.rows.map(q => { const v0 = q.v * r.A, iv = SLP6_INT.includes(q.u), v = iv ? Math.ceil(v0 - 1e-9) : v0;
  return { it: q.it, u: q.u, v, per: q.v, fx: `${q.v.toFixed(3)} ${q.u}/m² × 斜面積 ${r.A.toFixed(2)} m²${iv && Math.abs(v - v0) > 1e-6 ? `＝${v0.toFixed(2)} 取整數` : ''}；${q.fx}` }; }); }
function slp6Set(key, k, v) { const c = dzCase(); if (!c) return; pushUndoSnapshot(); c[key] = slp6Norm(key, c[key]); const F = c[key];
  if (k === 'on') F.on = !!v; else if (k === 'src') F.src = v; else if (k === 'w0' || k === 'w1') { const x = parseFloat(v); if (Number.isFinite(x)) F[k] = x; }
  else if (k.startsWith('p.')) { const q = SLP6[key].PR.find(a => a[0] === k.slice(2)); if (q && q[5] === 'sel') F.p[q[0]] = v; else { const x = parseFloat(v); if (Number.isFinite(x) && x >= 0) F.p[k.slice(2)] = x; } }
  F._k = null; dzPanelUI(); requestRedraw(); }
function slp6UI(c, key) {
  const T = SLP6[key], F = c[key] = slp6Norm(key, c[key]), r = slp6Calc(c, key), inp = (k, v, st, w) => `<input type="number" class="input-num" style="width:${w || 64}px;" step="${st}" value="${v}" onchange="slp6Set('${key}','${k}',this.value)">`;
  let h = `<div class="slp6-card" data-k="${key}" style="margin-top:8px;padding:6px 8px;border:1px solid var(--border-dim);border-radius:4px;"><div style="display:flex;justify-content:space-between;align-items:center;"><b>${T.icon} ${T.label}（${T.code}）</b><label><input type="checkbox"${F.on ? ' checked' : ''} onchange="slp6Set('${key}','on',this.checked)"> 施作</label></div>`;
  if (!F.on) return h + '<div style="font-size:10.5px;color:var(--text-muted);">勾選後以整治區或沿基準線帶狀範圍的實際斜面積計算數量。</div></div>';
  h += `<div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;align-items:center;margin-top:4px;font-size:11px;"><span>範圍</span><select class="input-select" onchange="slp6Set('${key}','src',this.value)"><option value="zone"${F.src === 'zone' ? ' selected' : ''}>整治區（多邊形）</option><option value="bl"${F.src === 'bl' ? ' selected' : ''}>沿基準線帶狀</option></select>`;
  if (F.src === 'bl') h += `<span>帶狀偏距 起（左正，m）</span>${inp('w0', F.w0, 0.5)}<span>帶狀偏距 迄（左正，m）</span>${inp('w1', F.w1, 0.5)}`;
  h += `</div><details style="margin-top:4px;"><summary style="cursor:pointer;font-size:11px;">標準圖參數（預設＝原圖）</summary><div style="display:grid;grid-template-columns:1fr auto;gap:2px 6px;align-items:center;font-size:11px;">${T.PR.map(q => `<span>${q[1]}${q[2] ? ' (' + q[2] + ')' : ''}</span>` + (q[5] === 'sel' ? `<select class="input-select" style="width:150px;" onchange="slp6Set('${key}','p.${q[0]}',this.value)">${q[6].map(([v, t]) => `<option value="${v}"${v === F.p[q[0]] ? ' selected' : ''}>${t}</option>`).join('')}</select>` : inp('p.' + q[0], F.p[q[0]], q[3]))).join('')}</div></details>`;
  if (!r || !r.P) return h + `<div style="color:#b45309;margin-top:4px;">${F.src === 'zone' ? '請先畫整治區。' : '請先畫基準線。'}</div></div>`;
  h += `<div style="margin-top:4px;font-size:11px;">施作範圍 平面積 ${dzF(r.A2, 2)} m²｜<b style="color:#15803d;">斜面積 ${dzF(r.A, 2)} m²</b>｜平均坡度 ${dzF(r.slope, 1)}°｜單格 ${dzF(r.U.pitch, 2)}×${dzF(r.U.pitch, 2)} m</div>`;
  h += `<div class="pt-table-wrap" style="margin-top:3px;"><table class="pt-table"><thead><tr><th>項目</th><th>單位</th><th>每 m²</th><th>數量</th></tr></thead><tbody>${slp6Rows(c, key).map(q => `<tr title="${escAttr(q.fx)}"><td>${escAttr(q.it)}</td><td>${q.u}</td><td style="text-align:right;">${q.per.toFixed(3)}</td><td style="text-align:right;">${SLP6_INT.includes(q.u) ? q.v : dzF(q.v, 2)}</td></tr>`).join('')}</tbody></table></div>`;
  return h + `<button class="btn" style="margin-top:4px;" onclick="slp6StdOpen('${key}')">📐 標準圖（原圖＋本案數量）</button></div>`;
}
function slp6StdPrims(c, key) {
  const T = SLP6[key], r = slp6Calc(c, key), U = r.U, OV = Object.assign({ A_tot_m2: +r.A.toFixed(2), A_mod_m2: +U.Am.toFixed(3), N_cells_tot: +(r.A / U.Am).toFixed(1) }, U.cell);
  U.rows.forEach(q => { OV[q.ok[0]] = +q.v.toFixed(3); OV[q.ok[1]] = q.fx; }); ['q_soil_m2', 'q_bags_m2', 'q_stone_m2'].forEach(k => { if (OV[k] === undefined && key === 'pcf') { OV[k] = 0; OV[k.replace('q_', 'formula_').replace('_m2', '')] = '本案未採用＝0'; } });
  const O = TCO_D[key].run(Object.assign({ A_tot_m2: +r.A.toFixed(2) }, c[key].p), OV), P = tcoStdPrims(O, 0.01, 0, 0, 'STD_'), bb = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  P.forEach(o => { if (o.t === 't') { bb.x0 = Math.min(bb.x0, o.x); bb.x1 = Math.max(bb.x1, o.x + o.s.length * o.h); bb.y0 = Math.min(bb.y0, o.y - o.h); bb.y1 = Math.max(bb.y1, o.y + o.h); } else (o.p || []).forEach(v => { bb.x0 = Math.min(bb.x0, v[0]); bb.x1 = Math.max(bb.x1, v[0]); bb.y0 = Math.min(bb.y0, v[1]); bb.y1 = Math.max(bb.y1, v[1]); }); });
  const TH = Math.max(0.05, (bb.x1 - bb.x0) / 120); P.push({ t: 't', x: bb.x0, y: bb.y1 + TH * 2, h: TH * 1.4, s: `${c.name}　${T.label}（${c[key].src === 'zone' ? '整治區' : `沿基準線 偏距 ${c[key].w0}～${c[key].w1} m`}　斜面積 ${r.A.toFixed(2)} m²）`, c: '#ffd08a', a: 30, ly: 'STD_TITLE', al: 'l', va: 'b', rot: 0 }); bb.y1 += TH * 4;
  return { P, bb };
}
function slp6StdOpen(key) { const c = dzCase(); if (!c) return; const r = slp6Calc(c, key); if (!r || !r.P) return; const s = slp6StdPrims(c, key); stStdOpen(undefined, { P: s.P, bb: s.bb, name: c.name, title: `${c.name}　${SLP6[key].label}標準圖` }); }
function slp6Each(fn) { (state.dzCases || []).forEach(c => SLP6_ORDER.forEach(key => { const r = slp6Calc(c, key); if (r && r.P) fn(c, key, r); })); }
function slp6DrawPlan() {
  if (state.viewMode !== '2D') return; slp6Each((c, key, r) => { const S = r.P.map(q => worldToScreen2D(q[0], q[1])), col = key === 'fix' ? '#f59e0b' : '#fb923c';
    ctx.save(); ctx.beginPath(); S.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.closePath(); ctx.strokeStyle = col; ctx.lineWidth = 1.6; ctx.setLineDash([8, 4]); ctx.stroke(); ctx.setLineDash([]); ctx.clip();
    const k = Math.abs(worldToScreen2D(1, 0).x - worldToScreen2D(0, 0).x), pit = r.U.pitch, xs = r.P.map(q => q[0]), ys = r.P.map(q => q[1]);
    if (pit * k > 4) { ctx.strokeStyle = key === 'fix' ? 'rgba(245,158,11,0.55)' : 'rgba(251,146,60,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = Math.floor(Math.min(...xs) / pit) * pit; x <= Math.max(...xs); x += pit) { const a = worldToScreen2D(x, Math.min(...ys)), b = worldToScreen2D(x, Math.max(...ys)); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); } for (let y = Math.floor(Math.min(...ys) / pit) * pit; y <= Math.max(...ys); y += pit) { const a = worldToScreen2D(Math.min(...xs), y), b = worldToScreen2D(Math.max(...xs), y); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); } ctx.stroke(); }
    ctx.restore(); const cx = S.reduce((a, q) => a + q.x, 0) / S.length, cy = S.reduce((a, q) => a + q.y, 0) / S.length, t = `${SLP6[key].label} 斜面積 ${r.A.toFixed(1)} m²`; ctx.save(); ctx.font = 'bold 12px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,10,15,0.9)'; ctx.strokeText(t, cx, cy + (key === 'fix' ? 40 : 58)); ctx.fillStyle = col; ctx.fillText(t, cx, cy + (key === 'fix' ? 40 : 58)); ctx.restore(); });
}
(function () {
  const _pu = dzPanelUI; dzPanelUI = function () { _pu.apply(this, arguments); try { const c = dzCase(), box = document.getElementById('dzPanel'); if (!c || !box) return; const card = box.querySelector('.sec-card'); SLP6_ORDER.forEach(key => { const d = document.createElement('div'); d.innerHTML = slp6UI(c, key); (card || box).appendChild(d); }); } catch (e) { console.error('slp6UI', e); } };
  const _ha = drawHorizontalAlignmentOnCanvas; drawHorizontalAlignmentOnCanvas = function () { _ha.apply(this, arguments); try { slp6DrawPlan(); } catch (e) { console.error('slp6Plan', e); } };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) { _xp(D); try { slp6Each((c, key, r) => { const ly = key === 'fix' ? 'DZ_FIX' : 'DZ_PCF'; D.poly(r.P, ly, key === 'fix' ? 40 : 30, 0, true, 'DASHED'); const cx = r.P.reduce((a, q) => a + q[0], 0) / r.P.length, cy = r.P.reduce((a, q) => a + q[1], 0) / r.P.length; D.text(cx, cy - (key === 'fix' ? 1.2 : 2.4), 0.8, `${SLP6[key].label} 斜面積 ${r.A.toFixed(1)} m2`, ly, 3, { align: 'c' }); }); } catch (e) { console.error('slp6Dxf', e); } };
  const _sd = rvDxfStdAll; rvDxfStdAll = function (D, xRight, yTop) { let y = _sd(D, xRight, yTop); try { slp6Each((c, key) => { const s = slp6StdPrims(c, key), q = s.bb; stStdEmit(D, s.P, xRight - q.x1, y - q.y1); y -= (q.y1 - q.y0) + 20; }); } catch (e) { console.error('slp6Std', e); } return y; };
  const _cn = dzCaseNorm; dzCaseNorm = function (c) { const o = _cn(c); SLP6_ORDER.forEach(k => { if (c && c[k]) o[k] = slp6Norm(k, c[k]); }); return o; };
  const _cc = dzCaseClean; dzCaseClean = function (c) { const o = _cc(c); SLP6_ORDER.forEach(k => { if (c[k]) { const F = slp6Norm(k, c[k]); o[k] = { on: F.on, src: F.src, w0: F.w0, w1: F.w1, p: F.p }; } }); return o; };
  const _cs = dzCaseSheet; dzCaseSheet = function () { const S = _cs.apply(this, arguments); try { if (S) slp6Each((c, key) => { slp6Rows(c, key).forEach(q => S.rows.push([{ v: c.name, s: 2 }, { v: `${SLP6[key].label}：${q.it}`, s: 2 }, { v: '', s: 2 }, { v: '', s: 2 }, { v: +q.v.toFixed(3), s: 3 }, { v: q.u, s: 2 }, { v: q.fx, s: 10 }])); }); } catch (e) { console.error('slp6Sheet', e); } return S; };
})();

/* ---------------- 3D：護岸新材料色、護坡格梁 ---------------- */
Object.assign(V3D_COL, { wood: [176, 122, 64], roll: [150, 150, 96], soil: [120, 170, 70], fix: [206, 200, 186], pcf: [196, 190, 176] });
function v96Grid(O, M, P0, bl, pitch, B, Hb, col) {
  const P = v95Ring(P0); if (P.length < 3) return 0; let dir = null;
  if (bl && bl.length > 1) { const a = bl[0], b = bl[bl.length - 1]; dir = [b[0] - a[0], b[1] - a[1]]; }
  if (!dir || Math.hypot(...dir) < 1e-6) { let best = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L > best) { best = L; dir = [b[0] - a[0], b[1] - a[1]]; } } }
  const L0 = Math.hypot(...dir); dir = [dir[0] / L0, dir[1] / L0]; const nrm = [-dir[1], dir[0]], area = Math.abs(v3dArea(P)), step = Math.max(0.5, pitch / 3, Math.sqrt(area) / 120), cx = P.reduce((a, q) => a + q[0], 0) / P.length, cy = P.reduce((a, q) => a + q[1], 0) / P.length;
  const nMax = 4000; let nB = 0;
  [[dir, nrm], [nrm, dir]].forEach(([d, side]) => {
    const pr = P.map(q => (q[0] - cx) * side[0] + (q[1] - cy) * side[1]), lo = Math.min(...pr), hi = Math.max(...pr), pt = Math.max(pitch, (hi - lo) / 400);
    for (let o = Math.ceil(lo / pt) * pt; o <= hi && nB < nMax; o += pt) {
      const p0 = [cx + side[0] * o, cy + side[1] * o];
      v95ClipLine(P, p0, d).forEach(([t0, t1]) => { const k = Math.max(1, Math.ceil((t1 - t0) / step)), xz = [[-B / 2, 0], [B / 2, 0], [B / 2, Hb], [-B / 2, Hb]], R = []; nB++;
        for (let i = 0; i <= k; i++) { const t = t0 + (t1 - t0) * i / k, x = p0[0] + d[0] * t, y = p0[1] + d[1] * t, zg = dzZn(x, y); R.push(Number.isFinite(zg) ? { xz, w: xz.map(([v, z]) => [x + side[0] * v - O[0], y + side[1] * v - O[1], zg + z - O[2]]) } : null); }
        v95Loft(M, null, R, col); });
    }
  });
  return 1;
}
(function () {
  const _f = v95Frb; v95Frb = function (O, M, E) { let n = _f(O, M, E); if (typeof dzZn !== 'function') return n;
    slp6Each((c, key, r) => { try { n += v96Grid(O, M, r.P, c.bl, r.U.pitch, r.U.B, r.U.Hb, V3D_COL[key]); } catch (e) { console.error('v96Grid', c.name, key, e); } }); return n; };
  const _s = v95Sig; v95Sig = function () { let x = ''; try { x = JSON.stringify((state.dzCases || []).map(c => SLP6_ORDER.map(k => c[k] ? [c[k].on, c[k].src, c[k].w0, c[k].w1, c[k].p] : 0))); } catch (e) { } return _s() + x; };
})();
