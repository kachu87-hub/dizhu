/* ============================================================================
   v9.7 原工具彙整第 3 批：道路邊坡設施（原工具 → ormodI.js，gen_v97.py）
   紐澤西護欄（新設、整修）、消能式落石防護柵與土岩釘、木排樁擋土牆、木構擋土柵
   放置：排水溝／路面同一套（沿中心線偏距或畫基線），底面齊地面（可設 Δz），不做通水檢核、不計開挖
   數量：每公尺量取圖面斷面幾何；支、處、個依本段長度排出整數（ceil）
   斷面局部座標（cm）：x 橫向（正＝離中心線／基線右側，可用「方向」反轉）、z 以底面（地面）為 0
   ============================================================================ */
const V97 = { fac: ['njn', 'njr', 'rff', 'lwp', 'wcf'], n3d: 0 };
const v97IsFac = d => !!(d && DN2[d.type] && DN2[d.type].fac);
window.dnIsFac = v97IsFac;
(function () {
  const f = dn2f, A = dn2A, ce = v => Math.ceil(v - 1e-9), PL = P => dn2Len(P);
  const circ = (cx, cz, r, n) => Array.from({ length: n || 16 }, (_, i) => { const a = i / (n || 16) * 2 * Math.PI; return [cx + r * Math.cos(a), cz + r * Math.sin(a)]; });
  const rect = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const fl = (L, k) => L.map(P => P.map(([x, z]) => [x * k, z]));
  const bb = L => { let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; L.forEach(P => P.forEach(([x, z]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); })); return { x0, x1, z0, z1 }; };
  const FLIP = ['flip', '方向（正面）', '', 1, 1, 'sel', [[1, '正面朝中心線（基線左側）'], [-1, '正面朝外（基線右側）']]];
  // 共用：斷面組成 → dn2 geo 回傳（H＝0：底面齊地面）
  function out(p, parts, Q, ov, d3, xs) {
    const k = +p.flip === -1 ? -1 : 1, all = parts.map(q => q[1]), b = bb(all), dx = -(b.x0 + b.x1) / 2 + (xs || 0), sh = P => P.map(([x, z]) => [(x + dx) * k, z]);
    const polys = parts.map(q => sh(q[1])), W = b.x1 - b.x0;
    return { polys, inner: [], Q, W, H: 0, Wb: W, Wt: W, zb: b.z0, hyd: { B: 0, m: 0 }, exA: 0, ov: ov || {}, d3: Object.assign({ sweep: parts.map((q, i) => ({ m: q[0], P: polys[i], on: q[2] !== false })).filter(q => q.on), k, dx }, d3 || {}) };
  }
  const REG = (key, def) => dn2Reg(key, Object.assign({ n: 0.015, sub: true, exQ: true, fac: true }, def));

  /* ---------------- 紐澤西護欄（新設）D-4 ---------------- */
  function njnM(p) {
    const Wt = p.W_top + p.W_mid + p.W_bot, Hb = Math.max(5, p.H - p.H_up - p.H_mid), ch = Math.min(p.chamfer, p.W_top * 0.25), xT = p.W_bot + p.W_mid, cov = p.cover;
    const poly = [[0, 0], [0, Hb], [p.W_bot, Hb + p.H_mid], [xT, p.H - ch], [xT + ch, p.H], [Wt - ch, p.H], [Wt, p.H - ch], [Wt, 0]];
    const lenMid = Math.hypot(p.H_mid, p.W_bot), lenUp = Math.hypot(p.H_up, p.W_mid), front = Hb + lenMid + lenUp, hw = Math.min(p.H, p.hWood), steel = front + Math.max(0, p.H - hw);
    const r1X = Wt - cov, R1 = [[r1X - p.hk, cov], [r1X, cov], [r1X, p.H - cov], [xT + cov, p.H - cov]], R2 = [[cov + p.hk, cov], [cov, cov], [cov, Hb - 1], [p.W_bot + cov * 0.85, Hb + p.H_mid - 1], [xT + cov, p.H - cov]];
    const n3 = 2 * Math.max(2, Math.floor((p.H - 2 * cov) / p.S_bar) + 1), Lb = (PL(R1) + PL(R2)) / 100, kg = (Lb * 100 / p.S_bar + n3) * p.wBar;
    return { Wt, Hb, poly, front, hw, steel, R1, R2, n3, Lb, kg, A: A(poly) / 1e4, lenMid, lenUp };
  }
  REG('njn', { alias: '紐澤西護欄 紐澤西 New Jersey 護欄 新設 道路 擋土牆頂', label: '紐澤西護欄（新設）', mat: ['混凝土', '鋼筋'],
    PR: [['H', '護欄總高 H', 'cm', 1, 120], ['W_top', '頂寬', 'cm', 0.5, 27.5], ['W_mid', '上斜水平展開', 'cm', 0.5, 5], ['W_bot', '下斜水平展開', 'cm', 0.5, 17.5], ['H_up', '上斜垂直高', 'cm', 0.5, 47.5], ['H_mid', '下斜垂直高', 'cm', 0.5, 25], ['chamfer', '頂角隅角', 'cm', 0.5, 2], ['W_toe', '背面銜接寬（圖面）', 'cm', 1, 10],
      ['cover', '鋼筋保護層', 'cm', 0.5, 5], ['d_bar', '鋼筋號數 ø', 'mm', 1, 13], ['S_bar', '鋼筋間距', 'cm', 5, 30], ['wBar', '鋼筋單位重', 'kg/m', 0.001, 0.994], ['hk', 'R1／R2 彎鉤長（圖面）', 'cm', 1, 10],
      ['d_anchor', '化學植筋 ø', 'mm', 1, 16], ['S_anchor', '植筋間距', 'cm', 5, 30], ['L_anchor', '植筋總長', 'cm', 5, 50], ['D_embed', '植筋埋深', 'cm', 5, 20], ['wAnc', '植筋單位重', 'kg/m', 0.001, 1.560],
      ['hWood', '背面普通模板高（以上用鋼模）', 'cm', 5, 70], FLIP],
    geo(p) {
      const m = njnM(p), nA = L => ce(L * 100 / p.S_anchor) + 1;
      const Q = [
        { it: '210 kgf/cm² 混凝土', u: 'm³', v: m.A, fx: `圖面斷面量測 ${f(m.A, 4)} m²` },
        { it: '普通模板（背面封模）', u: 'm²', v: m.hw / 100, fx: `背面下段 ${f(m.hw, 1)} cm（H 與 ${p.hWood} 取小）` },
        { it: '鋼模板（正面折線＋露出背面）', u: 'm²', v: m.steel / 100, fx: `(${f(m.Hb, 1)}＋${f(m.lenMid, 1)}＋${f(m.lenUp, 1)}＋${f(Math.max(0, p.H - m.hw), 1)})/100` },
        { it: `鋼筋（R1／R2／R3 ${p.d_bar}ø@${p.S_bar}）`, u: 'kg', v: m.kg, fx: `[(圖面R1 ${f(PL(m.R1) / 100)}+R2 ${f(PL(m.R2) / 100)})×${f(100 / p.S_bar)}+${m.n3}支]×${p.wBar}` },
        { it: `化學植筋（ø${p.d_anchor}@${p.S_anchor} L=${p.L_anchor}）`, u: '支', fn: nA, fx: L => `ceil(${f(L)}×100/${p.S_anchor})＋1` },
        { it: '化學植筋鋼筋重（另計）', u: 'kg', fn: L => nA(L) * p.L_anchor / 100 * p.wAnc, fx: L => `${nA(L)} 支 × ${f(p.L_anchor / 100)} m × ${p.wAnc}` }];
      return out(p, [['conc', m.poly]], Q, { H_base: +m.Hb.toFixed(1) });
    } });

  /* ---------------- 紐澤西護欄（整修）D-4 ---------------- */
  function njrM(p) {
    const Wt = p.W_top + p.W_mid + p.W_bot, Hb = Math.max(5, p.H - p.H_up - p.H_mid), xT = p.W_bot + p.W_mid, ch = p.chamfer;
    const outer = [[0, 0], [0, Hb], [p.W_bot, Hb + p.H_mid], [xT, p.H - ch], [xT + ch, p.H], [Wt - ch, p.H], [Wt, p.H - ch], [Wt, 0]];
    const Hx = Math.max(20, p.H - p.T_cap), xB = Math.min(Wt - 12, Math.max(p.W_toe, p.T_face)), xM = Math.min(Wt - 10, p.W_bot + p.T_face), xU = Math.min(Wt - 8, xT + p.T_face), yB = Math.min(Hx - 15, Hb), yM = Math.min(Hx - 5, Hb + p.H_mid);
    const exist = [[xB, 0], [xB, yB], [xM, yM], [xU, Hx], [Wt, Hx], [Wt, 0]];
    const lenMid = Math.hypot(p.H_mid, p.W_bot), lenUp = Math.hypot(p.H_up, p.W_mid), front = Hb + lenMid + lenUp, back = p.T_cap + p.hBack;
    return { Wt, Hb, outer, exist, A: Math.max(0, A(outer) - A(exist)) / 1e4, Ao: A(outer) / 1e4, Ax: A(exist) / 1e4, front, back, lenMid, lenUp };
  }
  REG('njr', { alias: '紐澤西護欄 紐澤西 整修 既有護欄 包覆 修復', label: '紐澤西護欄（整修）', mat: ['混凝土'],
    PR: [['H', '整修後總高 H', 'cm', 1, 120], ['W_top', '頂寬', 'cm', 0.5, 27.5], ['W_mid', '上斜水平展開', 'cm', 0.5, 5], ['W_bot', '下斜水平展開', 'cm', 0.5, 17.5], ['H_up', '上斜垂直高', 'cm', 0.5, 47.5], ['H_mid', '下斜垂直高', 'cm', 0.5, 25], ['chamfer', '頂角隅角', 'cm', 0.5, 2],
      ['T_cap', '頂部包覆厚', 'cm', 1, 20], ['T_face', '正面包覆厚', 'cm', 1, 10], ['W_toe', '底部包覆寬', 'cm', 1, 10], ['hBack', '背面上段修補模板高（圖面未繪）', 'cm', 1, 35],
      ['d_anchor', '化學植筋 ø', 'mm', 1, 16], ['S_anchor', '植筋間距', 'cm', 5, 30], ['L_anchor', '植筋總長', 'cm', 5, 35], ['D_embed', '植筋埋深', 'cm', 5, 20], ['nAnc', '每斷面植筋支數（頂＋正面）', '支', 1, 2], ['wAnc', '植筋單位重', 'kg/m', 0.001, 1.560], FLIP],
    geo(p) {
      const m = njrM(p), nA = L => p.nAnc * (ce(L * 100 / p.S_anchor) + 1);
      const Q = [
        { it: '210 kgf/cm² 混凝土（整修包覆）', u: 'm³', v: m.A, fx: `圖面量測：外形 ${f(m.Ao, 4)}－既設 ${f(m.Ax, 4)} m²` },
        { it: '普通模板（背面使用）', u: 'm²', v: m.back / 100, fx: `(頂部包覆 ${p.T_cap}＋背面修補 ${p.hBack})/100` },
        { it: '鋼模板（正面使用）', u: 'm²', v: m.front / 100, fx: `圖面新做正面全高：(${f(m.Hb, 1)}＋${f(m.lenMid, 1)}＋${f(m.lenUp, 1)})/100` },
        { it: `化學植筋（ø${p.d_anchor}@${p.S_anchor} L=${p.L_anchor}）`, u: '支', fn: nA, fx: L => `${p.nAnc} 支/斷面 × [ceil(${f(L)}×100/${p.S_anchor})＋1]` },
        { it: '化學植筋鋼筋重（另計）', u: 'kg', fn: L => nA(L) * p.L_anchor / 100 * p.wAnc, fx: L => `${nA(L)} 支 × ${f(p.L_anchor / 100)} m × ${p.wAnc}` }];
      return out(p, [['conc', m.outer], ['exo', m.exist, false]], Q, {});
    } });

  /* ---------------- 消能式落石防護柵與土岩釘 D-2／D-3 ---------------- */
  function rffM(p) {   // 斷面（圖面 P.5 示意坡）：柱頂到背向錨的鋼索長
    const sr = p.slope * Math.PI / 180, sx = -Math.cos(sr), sy = Math.sin(sr), pa = (90 - p.slope - p.ang_tilt) * Math.PI / 180, ux = Math.cos(pa), uy = Math.sin(pa), ar = p.ang_cable * Math.PI / 180;
    const beta = Math.acos(Math.max(-0.99, Math.min(0.99, ux * sx + uy * sy))), gam = Math.PI - ar - beta;
    let ds = gam > 0.15 ? p.H * Math.sin(ar) / Math.sin(gam) : p.H * 1.15; ds = Math.max(p.dMin, Math.min(p.dMax, ds));
    const top = [ux * p.H, uy * p.H], anc = [sx * ds, sy * ds], Lc = Math.hypot(top[0] - anc[0], top[1] - anc[1]);
    const pipeA = Math.PI / 4 * (p.D_pipe ** 2 - (p.D_pipe - 2 * p.t_pipe) ** 2), wPost = pipeA / 1e4 * p.H / 100 * 7850;
    return { Lc, ds, top, anc, wPost, Dh: Math.abs(anc[0] - top[0]) / 100 };
  }
  const rffN = (p, L) => { const n = Math.max(1, ce(L * 100 / p.S_post)); return { n, S: L / n, np: n + 1 }; };
  REG('rff', { alias: '落石防護柵 消能式 落石 防護網 土岩釘 錨栓 邊坡', label: '消能式落石防護柵與土岩釘', mat: ['鋼管', '金屬網', '鋼索', '土岩釘'],
    PR: [['S_post', '鋼管柱間距（上限，依長度均分）', 'cm', 50, 800], ['H', '設計鋼管柱高 H', 'cm', 10, 320], ['dH', '設計下陷量', 'cm', 5, 20], ['E_kj', '承受衝擊能量', 'kJ', 50, 300], ['ang_cable', '柱與背向索夾角', '°', 1, 55], ['ang_tilt', '鋼管安裝傾角', '°', 1, 10],
      ['D_pipe', '鋼管柱外徑', 'cm', 0.5, 16.5], ['t_pipe', '鋼管柱壁厚', 'cm', 0.1, 0.6], ['L_brake', '消能器長', 'cm', 10, 100], ['D_nail', '土岩釘直徑', 'cm', 0.1, 3.2],
      ['L_base', '基礎錨栓長', 'cm', 10, 200], ['E_base', '基礎錨栓外露', 'cm', 1, 15], ['L_back', '背向錨栓長', 'cm', 10, 250], ['E_back', '背向錨栓外露', 'cm', 1, 20], ['L_side', '側向錨栓長', 'cm', 10, 250], ['E_side', '側向錨栓外露', 'cm', 1, 20],
      ['nBase', '每柱基礎錨栓', '支', 1, 2], ['nBack', '每柱背向錨栓', '支', 1, 1], ['nSide', '側向＋斜向錨栓（全段）', '支', 1, 4], ['kPull', '拉拔試驗（每幾支 1 支）', '支', 1, 100],
      ['nH', '橫向鋼索條數', '條', 1, 2], ['nX', '每跨交叉鋼索', '條', 1, 2], ['spanSeg', '消能器每幾跨一組', '跨', 1, 3], ['nU', '每組 U 形消能器', '個', 1, 2], ['nRing', '每組環形消能器', '個', 1, 4],
      ['slope', '標準圖示意坡角', '°', 1, 42], ['dMin', '背向錨距柱腳（下限，圖面）', 'cm', 10, 180], ['dMax', '背向錨距柱腳（上限，圖面）', 'cm', 10, 420], FLIP],
    geo(p) {
      const m = rffM(p), N = L => rffN(p, L), nNail = L => N(L).np * (p.nBase + p.nBack) + p.nSide, He = Math.max(0, p.H - p.dH), diag = L => Math.hypot(N(L).S, p.H / 100);
      const rope = L => p.nH * L + N(L).n * p.nX * diag(L) + N(L).np * m.Lc / 100, seg = L => ce(N(L).n / p.spanSeg);
      const Q = [
        { it: `消能式落石防護柵（H'＝${f(He / 100)} m，${p.E_kj} kJ）`, u: 'm', fn: L => L, fx: L => `${N(L).n} 跨 × ${f(N(L).S)} m（間距上限 ${f(p.S_post / 100)} m 均分）` },
        { it: '鍍鋁鋅金屬網（ø4.0-50×50）', u: 'm²', v: p.H / 100, fx: `柱高 ${f(p.H / 100)} m × 1.00 m` },
        { it: `鋼管柱組（ø${Math.round(p.D_pipe * 10)}×t${Math.round(p.t_pipe * 10)} 含基礎鈑）`, u: '支', fn: L => N(L).np, fx: L => `${N(L).n} 跨＋1（每支約 ${f(m.wPost, 0)} kg）` },
        { it: `基礎錨栓（土岩釘 D${Math.round(p.D_nail * 10)}×${Math.round(p.L_base * 10)}）`, u: 'm', fn: L => N(L).np * p.nBase * p.L_base / 100, fx: L => `${N(L).np} 柱 × ${p.nBase} 支 × ${f(p.L_base / 100)} m` },
        { it: `背向錨栓（土岩釘 D${Math.round(p.D_nail * 10)}×${Math.round(p.L_back * 10)}）`, u: 'm', fn: L => N(L).np * p.nBack * p.L_back / 100, fx: L => `${N(L).np} 柱 × ${p.nBack} 支 × ${f(p.L_back / 100)} m` },
        { it: `側向及斜向錨栓（D${Math.round(p.D_nail * 10)}×${Math.round(p.L_side * 10)}）`, u: 'm', fn: L => p.nSide * p.L_side / 100, fx: L => `${p.nSide} 支 × ${f(p.L_side / 100)} m` },
        { it: '土岩釘（基礎＋背向＋側向）', u: '支', fn: nNail, fx: L => `${N(L).np}×(${p.nBase}＋${p.nBack})＋${p.nSide}` },
        { it: '土岩釘拉拔試驗', u: '支', fn: L => Math.max(1, ce(nNail(L) / p.kPull)), fx: L => `ceil(${nNail(L)}/${p.kPull})，至少 1 支` },
        { it: 'ø16 鋼索（橫向＋交叉＋背向）', u: 'm', fn: rope, fx: L => `橫 ${p.nH}×${f(L)}＋交叉 ${N(L).n}×${p.nX}×${f(diag(L))}＋背向 ${N(L).np}×圖面 ${f(m.Lc / 100)}` },
        { it: 'U 形消能器', u: '個', fn: L => seg(L) * p.nU, fx: L => `${seg(L)} 組 × ${p.nU}` },
        { it: '環形消能器', u: '個', fn: L => seg(L) * p.nRing, fx: L => `${seg(L)} 組 × ${p.nRing}` }];
      const r = p.D_pipe / 2, post = rect(-r, 0, r, p.H), plate = rect(-26, -10, 26, 0);
      return out(p, [['steel', post, false], ['steel', plate, false]], Q, {}, { rff: m });
    } });

  /* ---------------- 木排樁擋土牆（22 kg/m 鋼軌＋疏伐木，分階） ---------------- */
  function lwpM(p) {
    const nT = Math.max(1, Math.round(p.nT)), nL = Math.max(1, Math.round(p.nL)), dl = p.hp / nL, rails = [], logs = [];
    for (let t = 0; t < nT; t++) { const xr = t * p.st, yb = t * p.hp, yt = yb + p.hp, ybt = yb - p.emb; rails.push({ t, xr, P: [[xr, ybt], [xr + p.rb, ybt + p.tip], [xr + p.rb, yt], [xr, yt]] });
      for (let j = 0; j < nL; j++) logs.push({ t, P: circ(xr + p.rb + dl / 2, yb + dl / 2 + j * dl, dl / 2, 14) }); }
    return { nT, nL, dl, rails, logs };
  }
  const lwpRails = (p, L, nT) => { const o = []; for (let t = 0; t < nT; t++) { const a = p.e0 + ((t * p.off) % p.s); for (let u = a; u <= L * 100 + 1e-6; u += p.s) o.push({ t, u: u / 100 }); } return o; };
  REG('lwp', { alias: '木排樁擋土牆 鋼軌 疏伐木 木排樁 擋土 分階', label: '木排樁擋土牆', mat: ['鋼軌', '疏伐木'],
    PR: [['nT', '階數', '階', 1, 2], ['st', '階距（前後排鋼軌水平距）', 'cm', 5, 150], ['hp', '每階露出高', 'cm', 5, 75], ['emb', '鋼軌打入深', 'cm', 5, 75], ['s', '鋼軌間距', 'cm', 5, 180], ['off', '上下階錯開', 'cm', 5, 90], ['e0', '第一支鋼軌距起點', 'cm', 1, 0],
      ['rb', '鋼軌斷面寬', 'cm', 0.1, 9.4], ['tip', '端部削尖長', 'cm', 1, 19], ['wR', '鋼軌單位重', 'kg/m', 0.5, 22], ['nL', '每階木層數（木徑＝露出高／層數）', '層', 1, 3], ['Lst', '每支原木長', 'cm', 10, 360], ['wd', '鐵線徑', 'mm', 0.1, 3.2],
      ['dmn', '標示木徑下限', 'cm', 1, 20], ['dmx', '標示木徑上限', 'cm', 1, 35], ['bk', '最上階背後稻草蓆示意長', 'cm', 10, 150], FLIP],
    geo(p) {
      const m = lwpM(p), R = L => lwpRails(p, L, m.nT), nR = L => R(L).length, Lr = (p.hp + p.emb) / 100;
      const Q = [
        { it: `${p.wR} kg/m 鋼軌（L＝${f(Lr)} m）`, u: '支', fn: nR, fx: L => `${m.nT} 階，每階 @${f(p.s / 100)} m 自 ${f(p.e0 / 100)} m 起（上下階錯開 ${f(p.off / 100)}）` },
        { it: `${p.wR} kg/m 鋼軌重`, u: 'kg', fn: L => nR(L) * Lr * p.wR, fx: L => `${nR(L)} 支 × (露出 ${f(p.hp / 100)}＋打入 ${f(p.emb / 100)}) × ${p.wR}` },
        { it: `疏伐木（D${p.dmn}～${p.dmx} cm，L＝${f(p.Lst / 100)} m）`, u: '支', fn: L => ce(m.nT * m.nL * L / (p.Lst / 100)), fx: L => `ceil(${m.nT} 階 × ${m.nL} 層 × ${f(L)} / ${f(p.Lst / 100)})` },
        { it: `鐵線綁紮處（D${p.wd} mm，每支鋼軌 ${m.nL} 處）`, u: '處', fn: L => nR(L) * m.nL, fx: L => `${nR(L)} 支 × ${m.nL}` }];
      if (m.nT > 1) Q.push({ it: '稻草蓆（階間平台）', u: 'm²', v: (p.st - p.rb - m.dl) / 100 * (m.nT - 1), fx: `(${f(p.st / 100)}－${f(p.rb / 100, 3)}－${f(m.dl / 100, 3)}) × ${m.nT - 1}` });
      return out(p, m.rails.map(r => ['steel', r.P, false]).concat(m.logs.map(l => ['wood', l.P])), Q, {}, { lwp: m });
    } });

  /* ---------------- 木構擋土柵（D10 樁木＋D10 橫木） ---------------- */
  function wcfM(p) { const nL = Math.max(1, Math.round(p.nL)), H = nL * p.D, Lp = H + p.emb, post = rect(0, -p.emb, p.Dp, H), logs = []; for (let j = 0; j < nL; j++) logs.push(circ(p.Dp + p.D / 2, p.D / 2 + j * p.D, p.D / 2, 14)); return { nL, H, Lp, post, logs }; }
  REG('wcf', { alias: '木構擋土柵 樁木 橫木 圓木 擋土柵 木柵', label: '木構擋土柵', mat: ['圓木'],
    PR: [['s', '樁木間距', 'cm', 5, 80], ['Dp', '樁木直徑', 'cm', 1, 10], ['emb', '樁木埋入深', 'cm', 5, 160], ['nL', '橫木層數（露出高＝層數×D）', '層', 1, 10], ['D', '橫木直徑', 'cm', 1, 10], ['Lst', '每支橫木長', 'cm', 10, 200], ['wd', '鐵線徑', 'mm', 0.1, 3.2], ['bk', '側立面背填示意長', 'cm', 10, 60], FLIP],
    geo(p) {
      const m = wcfM(p), nP = L => ce(L * 100 / p.s) + 1, LpM = m.Lp / 100;
      const Q = [
        { it: `樁木 D${p.Dp} cm L＝${f(LpM)} m`, u: '支', fn: nP, fx: L => `ceil(${f(L)}×100/${p.s})＋1` },
        { it: '樁木長度', u: 'm', fn: L => nP(L) * LpM, fx: L => `${nP(L)} 支 × ${f(LpM)}` },
        { it: `橫木 D${p.D} cm（${m.nL} 層）`, u: 'm', v: m.nL, fx: `${m.nL} 層 × 1.00 m` },
        { it: `橫木支數（L＝${f(p.Lst / 100)} m，未計搭接損耗）`, u: '支', fn: L => ce(m.nL * L / (p.Lst / 100)), fx: L => `ceil(${m.nL}×${f(L)}/${f(p.Lst / 100)})` },
        { it: '圓木材合計', u: 'm', fn: L => nP(L) * LpM + m.nL * L, fx: L => `${f(nP(L) * LpM)}＋${f(m.nL * L)}` },
        { it: `鐵線綁紮處（D${p.wd} mm，每樁每層 1 處）`, u: '處', fn: L => nP(L) * m.nL, fx: L => `${nP(L)} × ${m.nL}` },
        { it: '木材體積（參考）', u: 'm³', fn: L => Math.PI / 4 * (p.Dp / 100) ** 2 * nP(L) * LpM + Math.PI / 4 * (p.D / 100) ** 2 * m.nL * L, fx: L => `π/4×${f(p.Dp / 100)}²×${f(nP(L) * LpM)}＋π/4×${f(p.D / 100)}²×${f(m.nL * L)}` }];
      return out(p, [['wood', m.post, false]].concat(m.logs.map(l => ['wood', l])), Q, {}, { wcf: m });
    } });
})();

/* ---- 列表、檢核、標準圖、新增、面板、總表 ---- */
const v97Int = u => /^(支|處|個|塊|片|袋|組)$/.test(u);
function v97Checks(d) {
  const p = dn2P(d), L = dnLen(d), o = [];
  if (d.type === 'njn' || d.type === 'njr') { o.push({ ok: p.H >= 110 && p.H <= 130, t: `護欄高 ${p.H} cm（110～130）` }, { ok: p.D_embed >= 20, t: `植筋埋深 ${p.D_embed} cm（≧ 20）` });
    if (d.type === 'njn') o.push({ ok: p.cover >= 5, t: `保護層 ${p.cover} cm（≧ 5）` }, { ok: p.H - p.H_up - p.H_mid > 0, t: `底部現地調整段 ${dn2f(p.H - p.H_up - p.H_mid, 1)} cm（> 0）` });
    else o.push({ ok: p.T_cap >= 15, t: `頂部包覆 ${p.T_cap} cm（≧ 15）` }, { ok: p.L_anchor - p.D_embed >= 10, t: `植筋伸出 ${p.L_anchor - p.D_embed} cm（≧ 10）` }); }
  if (d.type === 'rff') { const S = L > 0 ? L / Math.max(1, Math.ceil(L * 100 / p.S_post - 1e-9)) : p.S_post / 100;
    o.push({ ok: p.H - p.dH >= 300, t: `有效柱高 H' ${p.H - p.dH} cm（≧ 300）` }, { ok: p.dH <= 20, t: `下陷量 ${p.dH} cm（≦ 20）` }, { ok: S >= 6 - 1e-6 && S <= 10 + 1e-6, t: `實際柱間距 ${dn2f(S)} m（6～10 m）` }, { ok: Math.abs(p.ang_tilt) <= 15, t: `傾角 ${p.ang_tilt}°（±15°）` }, { ok: p.L_base >= 200, t: `基礎錨栓 ${p.L_base} cm（≧ 200）` }, { ok: p.L_back >= 250 && p.L_side >= 250, t: `背／側錨栓 ${Math.min(p.L_back, p.L_side)} cm（≧ 250）` }); }
  if (d.type === 'lwp') { const dl = p.hp / Math.max(1, Math.round(p.nL)); o.push({ ok: dl >= p.dmn && dl <= p.dmx, t: `木徑 ${dn2f(dl, 1)} cm（標示 D${p.dmn}～${p.dmx}）` }, { ok: Math.round(p.nT) < 2 || p.st - p.rb - dl >= 0, t: `階距 ${p.st} ≧ 鋼軌寬＋木徑` }); }
  if (d.type === 'wcf') o.push({ ok: Math.abs(p.Lst / p.s - Math.round(p.Lst / p.s)) < 1e-6, t: `橫木長 ${p.Lst} 為樁距 ${p.s} 的整數倍（接頭落在樁上）` });
  return o;
}
(function () {
  const f = dn2f;
  // 數量列：第一列改「設施長度」，支／處／個取整數
  const _rows = dnRows; dnRows = function (d) { const R = _rows(d); if (!v97IsFac(d)) return R; return R.map((r, i) => i === 0 && r.u === 'm' && /長度/.test(r.it) ? Object.assign({}, r, { it: '設施長度' }) : (v97Int(r.u) ? Object.assign({}, r, { v: Math.round(r.v) }) : r)); };
  // 標準圖：原工具繪圖＋本段數量表（本系統數量）
  const _sp = dn2StdPrims; dn2StdPrims = function (d) {
    if (!v97IsFac(d)) return _sp(d);
    const G = dn2Geo(d), L = dnLen(d) || 0, Lr = L > 0.05 ? L : 10, Q = G.Q, rows = dnRows(d).filter(r => r.it !== '設施長度').map((r, i) => { const q = Q[i] || {}, qty = L > 0.05 ? r.v : (q.fn ? q.fn(Lr) : q.v * Lr); return { name: r.it, unit: r.u, qty, perM: q.fn ? qty / Lr : q.v, formula: typeof q.fx === 'function' ? q.fx(Lr) : q.fx, int: v97Int(r.u) }; });
    const R = Object.assign({}, G.p, { L_run: +Lr.toFixed(1), Lw: +Lr.toFixed(1), L_tot_m: +Lr.toFixed(1) });
    if (d.type === 'rff') { const n = Math.max(1, Math.ceil(Lr * 100 / G.p.S_post - 1e-9)); R.N_span = Math.min(n, 10); R.S_post = +(Lr * 100 / n).toFixed(1); }
    const rowsCC = () => rows.map(r => ({ name: r.name, unit: r.unit, perM: r.perM, tot: r.qty, fx: r.formula, val: r.qty, valStr: r.int ? String(Math.round(r.qty)) : (+r.qty).toFixed(2) }));
    const O = TCO_D[d.type].run(R, { rowsCC, rows, title: `本段數量表（L＝${f(Lr)} m，依圖面幾何×長度）` }), P = tcoStdPrims(O, 0.01, 0, 0, 'STD_'), bb = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
    P.forEach(o => { if (o.t === 't') { bb.x0 = Math.min(bb.x0, o.x); bb.x1 = Math.max(bb.x1, o.x + o.s.length * o.h); bb.y0 = Math.min(bb.y0, o.y - o.h); bb.y1 = Math.max(bb.y1, o.y + o.h); } else (o.p || []).forEach(v => { bb.x0 = Math.min(bb.x0, v[0]); bb.x1 = Math.max(bb.x1, v[0]); bb.y0 = Math.min(bb.y0, v[1]); bb.y1 = Math.max(bb.y1, v[1]); }); });
    const TH = Math.max(0.05, (bb.x1 - bb.x0) / 120), note = d.type === 'rff' && R.N_span < Math.ceil(Lr * 100 / G.p.S_post - 1e-9) ? `（圖示 ${R.N_span} 跨）` : '';
    P.push({ t: 't', x: bb.x0, y: bb.y1 + TH * 2, h: TH * 1.4, s: `${d.name}　${DN_TYPES[d.type].label}（${d.mode === 'A' ? `${d.side === 'L' ? '左' : '右'}側 ${formatStation(d.s0)}～${formatStation(d.s1)}` : '獨立基線'}　L＝${f(L)} m）${note}`, c: '#ffd08a', a: 30, ly: 'STD_TITLE', al: 'l', va: 'b', rot: 0 }); bb.y1 += TH * 4;
    return { P, bb };
  };
  // 新增：底面齊地面、Δz＝0，名稱依型式
  const NM = { njn: '護欄', njr: '護欄整修', rff: '落石柵', lwp: '木排樁牆', wcf: '木構柵' };
  const _add = dnAdd; dnAdd = function (mode, type) {
    const t = DN_TYPES[type] ? type : (state.dnPickType || 'rect'); if (!(DN2[t] && DN2[t].fac)) return _add(mode, type);
    const n0 = state.dns.length; _add(mode, t); if (state.dns.length === n0) return; const d = state.dns[state.dns.length - 1];
    let k = 1; while (state.dns.some(x => x !== d && x.name === NM[t] + k)) k++; d.name = NM[t] + k; d.ref = 'ground'; d.dz = 0;
    d._k = null; dnPanelUI(); requestRedraw(); updateStatus(`✅ 已新增「${d.name}」（${DN_TYPES[t].label}）${mode === 'A' ? '沿中心線' : '，請在平面圖畫基線'}；底面齊地面，可在卡片改偏距、Δz、方向與尺寸。`);
  };
  // 面板：新增鈕、用語、檢核
  const _ui = dnPanelUI; dnPanelUI = function () {
    _ui(); const box = document.getElementById('dnPanel'); if (!box || !box.firstElementChild) return; const d = state.dns[state.dnSel];
    if (!box.querySelector('#v97FacAdd')) { const g = box.querySelector('#v87RoadAdd') || box.querySelector('.sec-card > div[style*="grid-template-columns:1fr 1fr"]');
      if (g) g.insertAdjacentHTML('afterend', `<div id="v97FacAdd" style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:4px;"><select id="v97FacType" class="input-select" style="grid-column:1 / span 2;">${V97.fac.map(k => `<option value="${k}">${DN_TYPES[k].label}</option>`).join('')}</select><button class="btn" onclick="dnAdd('A',document.getElementById('v97FacType').value)" title="道路邊坡設施，沿中心線偏距放置（底面齊地面）">＋ 道路邊坡設施（沿中心線）</button><button class="btn" onclick="dnAdd('B',document.getElementById('v97FacType').value)" title="道路邊坡設施，在平面圖自畫基線">＋ 道路邊坡設施（畫基線）</button></div>`); }
    const t = box.querySelector('.sec-title span'); if (t && t.textContent.indexOf('道路設施') < 0) { t.textContent = '🟦 排水溝／路面／道路設施'; const c = t.closest('.sec-card'); if (c && typeof v91ApplyCard === 'function') try { v91ApplyCard(c); } catch (e) { } }
    if (!v97IsFac(d)) return;
    box.querySelectorAll('option').forEach(o => { if (o.textContent === '溝頂齊地面') o.textContent = '底面齊地面'; });
    box.querySelectorAll('label, span, div, b').forEach(el => { if (el.childElementCount) return; let s = el.textContent; if (/溝頂低於地面/.test(s)) s = s.replace('溝頂低於地面', '底面低於地面'); if (/溝底高程依據/.test(s)) s = s.replace('溝底高程依據', '底面高程依據'); if (/地下排水（盲溝）/.test(s)) s = '道路邊坡設施：不做通水檢核、不計開挖回填（原圖數量表無此項）。'; if (s === '通水檢核') s = '設計檢核'; if (s !== el.textContent) el.textContent = s; });
    if (!box.querySelector('#v97Chk')) { const C = v97Checks(d); const tb = box.querySelector('.pt-table-wrap'); const h = `<div id="v97Chk" style="font-size:11px;margin:6px 0 2px;line-height:1.55;">${C.map(c => `<div style="color:${c.ok ? '#15803d' : '#b91c1c'};">${c.ok ? '✓' : '⚠'} ${escAttr(c.t)}</div>`).join('')}</div>`; if (tb) tb.insertAdjacentHTML('beforebegin', h); else box.firstElementChild.insertAdjacentHTML('beforeend', h); }
  };
  // 總表：道路邊坡設施自成一類
  if (typeof ttWorks === 'function') { const _tw = ttWorks; ttWorks = function (curOnly) { const W = _tw(curOnly); try { const L = new Set(V97.fac.map(k => DN_TYPES[k].label)); W.forEach(w => { if ((w.cat === '排水溝' || w.cat === '路面') && L.has(w.sub)) w.cat = '道路邊坡設施'; }); } catch (e) { } return W; }; }
})();

/* ---- 3D：斷面連續構件沿線放樣（混凝土、橫木），樁／柱依間距逐支，落石柵加金屬網與鋼索 ---- */
Object.assign(V3D_COL, { nj: [214, 212, 204], exoB: [150, 150, 150], net: [150, 170, 192], cable: [62, 84, 116], rail: [118, 128, 146] });
function v97Beam(M, E, A, B, r, col) {
  const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(d[0], d[1], d[2]); if (!(l > 1e-6) || !A.every(Number.isFinite) || !B.every(Number.isFinite)) return;
  const t = d.map(v => v / l), a = Math.abs(t[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = cr(t, a); const ul = Math.hypot(u[0], u[1], u[2]); u = u.map(v => v / ul); const w = cr(t, u), xz = [[-r, -r], [r, -r], [r, r], [-r, r]], ring = C => xz.map(([p, q]) => [C[0] + u[0] * p + w[0] * q, C[1] + u[1] * p + w[1] * q, C[2] + u[2] * p + w[2] * q]);
  v3dLoft(M, E, [{ xz, w: ring(A) }, { xz, w: ring(B) }], col);
}
function v97Fac(O, M, E, d) {
  const G = dn2Geo(d), S3 = G.d3, L = dnLen(d); if (!S3 || !(L > 0.05)) return 0;
  const nP = S3.sweep.reduce((a, q) => a + q.P.length, 0) || 1, step = Math.max(0.5, L / Math.min(300, Math.max(8, Math.floor(120000 / nP)))), Q = dnSamples(d, step); if (Q.length < 2) return 0;
  const colOf = m => m === 'conc' ? V3D_COL.nj : (m === 'exo' ? V3D_COL.exoB : (V3D_COL[m] || V3D_COL.dn)), EE = nP <= 64 ? E : null;
  S3.sweep.forEach(q => { const P = q.P.map(([x, z]) => [x / 100, z / 100]); v95Loft(M, EE, Q.map(s => Number.isFinite(s.zi) ? { xz: P, w: P.map(([x, z]) => [s.x + s.nx * x - O[0], s.y + s.ny * x - O[1], s.zi + z - O[2]]) } : null), colOf(q.m)); });
  const s0 = d.mode === 'A' ? Math.min(d.s0, d.s1) : 0, at = u => dnAt(d, s0 + Math.max(0, Math.min(L, u))), W = (q, v, z) => q && Number.isFinite(q.zi) ? [q.x + q.nx * v - O[0], q.y + q.ny * v - O[1], q.zi + z - O[2]] : null;
  const k = S3.k, X = x => (x + S3.dx) * k / 100, p = G.p, post = (u, x0, x1, z0, z1, col) => { const q = at(u), v = X((x0 + x1) / 2), A = W(q, v, z0 / 100), B = W(q, v, z1 / 100); if (A && B) v97Beam(M, E, A, B, Math.abs(x1 - x0) / 200, col); };
  if (S3.wcf) { const n = Math.ceil(L * 100 / p.s - 1e-9) + 1; for (let i = 0; i < n; i++) post(Math.min(L, i * p.s / 100), 0, p.Dp, -p.emb, S3.wcf.H, V3D_COL.wood); }
  if (S3.lwp) { const m = S3.lwp; for (let t = 0; t < m.nT; t++) { const r = m.rails[t]; for (let u = p.e0 + ((t * p.off) % p.s); u <= L * 100 + 1e-6; u += p.s) post(u / 100, r.xr, r.xr + p.rb, t * p.hp - p.emb, (t + 1) * p.hp, V3D_COL.rail); } }
  if (S3.rff) {
    const m = S3.rff, n = Math.max(1, Math.ceil(L * 100 / p.S_post - 1e-9)), us = Array.from({ length: n + 1 }, (_, i) => L * i / n), H = p.H / 100, v0 = X(0), vb = v0 + k * m.Dh, tops = [];
    us.forEach(u => { const q = at(u), A = W(q, v0, 0), B = W(q, v0, H); if (!A || !B) { tops.push(null); return; } v97Beam(M, E, A, B, p.D_pipe / 200, V3D_COL.steel); tops.push(B);
      const g = q && Number.isFinite(q.zg) ? q : null, xa = q.x + q.nx * vb, ya = q.y + q.ny * vb, za = typeof dzZn === 'function' && Number.isFinite(dzZn(xa, ya)) ? dzZn(xa, ya) : q.zi; v97Beam(M, E, B, [xa - O[0], ya - O[1], za - O[2]], 0.02, V3D_COL.cable); });
    for (let i = 0; i < n; i++) { const qa = at(us[i]), qb = at(us[i + 1]), a0 = W(qa, v0, 0.05), a1 = W(qa, v0, H), b0 = W(qb, v0, 0.05), b1 = W(qb, v0, H); if (!a0 || !b0) continue;
      v3dQuad(M, a0, b0, b1, a1, V3D_COL.net); if (E) { v3dLine(E, a1, b1, V95_EDGE); v3dLine(E, a0, b0, V95_EDGE); }
      v97Beam(M, E, a0, b1, 0.012, V3D_COL.cable); v97Beam(M, E, b0, a1, 0.012, V3D_COL.cable); }
  }
  return 1;
}
(function () {
  const _f = v95Dns; v95Dns = function (O, M, E) {
    const all = state.dns || []; let n = 0; try { state.dns = all.filter(d => !v97IsFac(d)); n = _f(O, M, E); } finally { state.dns = all; }
    let k = 0; all.forEach(d => { if (!v97IsFac(d) || (typeof dnOn === 'function' && !dnOn(d))) return; try { k += v97Fac(O, M, E, d); } catch (e) { console.error('v97Fac', d && d.name, e); } }); V97.n3d = k; return n;
  };
  const _b = v3dBuild; v3dBuild = function () { const mesh = _b(); try { if (V3D.x95 && V3D.x95.stat) V3D.x95.stat.fac = V97.n3d; if (mesh && mesh.stat && mesh.stat.x95) mesh.stat.x95.fac = V97.n3d; } catch (e) { } return mesh; };
  const _ph = v3dPanelHTML; v3dPanelHTML = function () { const r = _ph(); r.dis = r.dis.replace('> 排水溝／路面／鋪面</label>', '> 排水溝／路面／鋪面／道路設施</label>'); return r; };
  const _inf = v3dInfo; v3dInfo = function () {
    _inf(); const s = document.getElementById('v3dStat'), x = V3D.mesh && V3D.mesh.stat && V3D.mesh.stat.x95; if (!s || !x) return;
    let t = s.textContent.replace(/[；、]道路邊坡設施 \d+ 處/, ''); if (x.fac > 0) t += (/；/.test(t) ? '、' : '；') + `道路邊坡設施 ${x.fac} 處`; if (s.textContent !== t) s.textContent = t;
  };
})();
