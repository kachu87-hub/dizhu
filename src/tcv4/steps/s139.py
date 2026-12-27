# v13.9：103 固床工換型式後一律接到兩岸（預鑄拱型自動增加拱跨數）＋階梯式固床工頂牆比照複式（v139mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

# ---------------- 103a 預鑄拱型 a0608：拱跨數 N（N≥2，中間 N−1 座墩座） ----------------
A = [
    # 參數：拱跨數（預設 2＝原圖雙拱）
    ('"p_LReq": "1", "p_W0C": "100",', '"p_LReq": "1", "p_N_arch": "2", "p_W0C": "100",'),
    ('{"k": "p_W0", "nm": "左岸基座寬 W0 (cm)", "def": "100", "g": 0, "st": "10", "min": "60", "max": "250"}',
     '{"k": "p_W0", "nm": "左岸基座寬 W0 (cm)", "def": "100", "g": 0, "st": "10", "min": "60", "max": "250"}, {"k": "p_N_arch", "nm": "拱跨數（溪床寬不夠時自動增加）", "def": "2", "g": 0, "st": "1", "min": "2", "max": "12"}'),
    # getParams：各跨弧（前半用左拱、後半用右拱）、全長、中心線位置
    ("    return Object.assign(P, { eq, W0L, W0C, W0R, AL, AR, L_total: +(W0L + L2L + W0C + L2R + W0R).toFixed(1),",
     "    const N_arch = Math.max(2, Math.min(12, Math.round(__g('p_N_arch', 2)))), SP = []; for (let i = 0; i < N_arch; i++) SP.push(i < Math.ceil(N_arch / 2) ? AL : AR);\n"
     "    let xCL = W0L; if (N_arch % 2 === 0) { for (let i = 0; i < N_arch / 2; i++) xCL += SP[i].L2 + (i < N_arch / 2 - 1 ? W0C : 0); xCL += W0C / 2; } else { for (let i = 0; i < (N_arch - 1) / 2; i++) xCL += SP[i].L2 + W0C; xCL += SP[(N_arch - 1) / 2].L2 / 2; }\n"
     "    return Object.assign(P, { eq, W0L, W0C, W0R, AL, AR, N_arch, SP, xCL, L_total: N_arch === 2 ? +(W0L + L2L + W0C + L2R + W0R).toFixed(1) : +(W0L + W0R + (N_arch - 1) * W0C + SP.reduce((t, A) => t + A.L2, 0)).toFixed(1),"),
    ("  const __xs = P => { const x0 = 0, x1 = P.W0L, x2 = x1 + P.AL.L2, x3 = x2 + P.W0C, x4 = x3 + P.AR.L2, x5 = x4 + P.W0R; return { x0, x1, x2, x3, x4, x5 }; };",
     "  const __xs = P => { const N = P.N_arch || 2, SP = P.SP || [P.AL, P.AR], peds = [], spans = []; let x = 0;\n"
     "    for (let i = 0; i <= N; i++) { const w = i === 0 ? P.W0L : i === N ? P.W0R : P.W0C; peds.push([x, x + w]); x += w; if (i < N) { spans.push([x, x + SP[i].L2, SP[i], i < Math.ceil(N / 2) ? '左' : '右', i]); x += SP[i].L2; } }\n"
     "    const seq = []; peds.forEach((q, i) => { seq.push([q[0], q[1], `${i === 0 ? '左' : i === N ? '右' : '中'}W0=${i === 0 ? P.W0L : i === N ? P.W0R : P.W0C}`]); if (i < N) seq.push([spans[i][0], spans[i][1], `${spans[i][3]}弦長L2=${spans[i][2].L2}`]); });\n"
     "    return { x0: 0, x1: peds[0][1], x2: spans[0][1], x3: spans[N - 1][0], x4: spans[N - 1][1], x5: x, peds, spans, seq, N }; };"),
    # 數量：基座 N+1 座、企口 2N 處、拱 N 跨
    ("    const v_ped = ((P.W0L + P.W0C + P.W0R) * P.Bf - 4 * nA) * P.H_eff / 1e6;\n"
     "    rows.push({ no: '2', name: '場鑄基座混凝土 (左、中、右 3 座，扣企口)', unit: 'm³', formula: `[(${P.W0L}+${P.W0C}+${P.W0R})×${P.Bf} − 4處×½×${P.nk_d}×${__notchH(P)}] × ${P.H_eff} ÷10⁶`, qty: +v_ped.toFixed(2), note: `俯視圖 W0、Bf、企口 ${P.nk_d}×${__notchH(P)}` });\n"
     "    const v_pc = (aL + aR) * P.B_arch * P.H_eff / 1e6;\n"
     "    rows.push({ no: '3', name: `預鑄拱型塊石與力石 (左右雙拱×${P.N_layer}層)`, unit: 'm³', formula: `(左弧長${aL.toFixed(1)} ＋ 右弧長${aR.toFixed(1)}) × 塊寬${P.B_arch} × 高${P.H_eff} ÷10⁶`, qty: +v_pc.toFixed(2), note: `俯視圖 中弧 R 左${P.AL.R_mid}／右${P.AR.R_mid}` });",
     "    const NA = P.N_arch || 2;\n"
     "    if (NA === 2) {\n"
     "    const v_ped = ((P.W0L + P.W0C + P.W0R) * P.Bf - 4 * nA) * P.H_eff / 1e6;\n"
     "    rows.push({ no: '2', name: '場鑄基座混凝土 (左、中、右 3 座，扣企口)', unit: 'm³', formula: `[(${P.W0L}+${P.W0C}+${P.W0R})×${P.Bf} − 4處×½×${P.nk_d}×${__notchH(P)}] × ${P.H_eff} ÷10⁶`, qty: +v_ped.toFixed(2), note: `俯視圖 W0、Bf、企口 ${P.nk_d}×${__notchH(P)}` });\n"
     "    const v_pc = (aL + aR) * P.B_arch * P.H_eff / 1e6;\n"
     "    rows.push({ no: '3', name: `預鑄拱型塊石與力石 (左右雙拱×${P.N_layer}層)`, unit: 'm³', formula: `(左弧長${aL.toFixed(1)} ＋ 右弧長${aR.toFixed(1)}) × 塊寬${P.B_arch} × 高${P.H_eff} ÷10⁶`, qty: +v_pc.toFixed(2), note: `俯視圖 中弧 R 左${P.AL.R_mid}／右${P.AR.R_mid}` });\n"
     "    rows.push({ no: '4', name: `基座與基礎鋼筋 D19 (主筋 L=${P.L_rebar}cm)`, unit: 'kg', formula: `(${v_fnd.toFixed(2)}+${v_ped.toFixed(2)})m³ × ${P.rbk} kg/m³`, qty: +((v_fnd + v_ped) * P.rbk).toFixed(1), note: `原圖無鋼筋數量表，以 ${P.rbk} kg/m³ 估算` });\n"
     "    return rows; }\n"
     "    const v_ped = ((P.W0L + (NA - 1) * P.W0C + P.W0R) * P.Bf - 2 * NA * nA) * P.H_eff / 1e6;\n"
     "    rows.push({ no: '2', name: `場鑄基座混凝土 (左、中×${NA - 1}、右 共 ${NA + 1} 座，扣企口)`, unit: 'm³', formula: `[(${P.W0L}+${NA - 1}×${P.W0C}+${P.W0R})×${P.Bf} − ${2 * NA}處×½×${P.nk_d}×${__notchH(P)}] × ${P.H_eff} ÷10⁶`, qty: +v_ped.toFixed(2), note: `俯視圖 W0、Bf、企口 ${P.nk_d}×${__notchH(P)}；${NA} 拱跨（溪床寬不夠時自動增加，中間 ${NA - 1} 座墩座）` });\n"
     "    const aS = P.SP.map(__arcLen), aT = aS.reduce((t, v) => t + v, 0), v_pc = aT * P.B_arch * P.H_eff / 1e6;\n"
     "    rows.push({ no: '3', name: `預鑄拱型塊石與力石 (${NA} 拱×${P.N_layer}層)`, unit: 'm³', formula: `(${aS.map(v => v.toFixed(1)).join(' ＋ ')}) × 塊寬${P.B_arch} × 高${P.H_eff} ÷10⁶`, qty: +v_pc.toFixed(2), note: `俯視圖 中弧 R 左${P.AL.R_mid}／右${P.AR.R_mid}，各跨弧長依幾何` });"),
    # 正視圖：墩座、各跨拱、中心線
    ("    [[x0, x1], [x2, x3], [x4, x5]].forEach(([xa, xb]) => drawWorldPoly([[xa, yFndTop], [xb, yFndTop], [xb, yWeirTop], [xa, yWeirTop]], true, '#ffffff', 'rgba(148,163,184,0.12)', 1.6, [], '0'));\n"
     "    drawFrontArchSpan(x1, yFndTop, AL); drawFrontArchSpan(x3, yFndTop, AR);\n"
     "    const xCL = (x2 + x3) / 2;",
     "    X.peds.forEach(([xa, xb]) => drawWorldPoly([[xa, yFndTop], [xb, yFndTop], [xb, yWeirTop], [xa, yWeirTop]], true, '#ffffff', 'rgba(148,163,184,0.12)', 1.6, [], '0'));\n"
     "    X.spans.forEach(([a, , A]) => drawFrontArchSpan(a, yFndTop, Object.assign({}, P, A)));\n"
     "    const xCL = X.N === 2 ? (x2 + x3) / 2 : P.xCL;"),
    ("    drawDimH(x0, x1, yWeirTop, yWeirTop, yDimTop, `左W0=${P.W0L}`); drawDimH(x1, x2, yWeirTop, yWeirTop, yDimTop, `左弦長L2=${P.AL.L2}`);\n"
     "    drawDimH(x2, x3, yWeirTop, yWeirTop, yDimTop, `中W0=${P.W0C}`); drawDimH(x3, x4, yWeirTop, yWeirTop, yDimTop, `右弦長L2=${P.AR.L2}`); drawDimH(x4, x5, yWeirTop, yWeirTop, yDimTop, `右W0=${P.W0R}`);",
     "    X.seq.forEach(([a, b, t]) => drawDimH(a, b, yWeirTop, yWeirTop, yDimTop, t));"),
    # 俯視圖
    ("    drawWorldPoly([[x3, pyBot + P.Bf], [x3, pyBot + P.Bf - e], [x3 - d, pyBot + ap], [x3, pyBot + P.W_top], [x3, pyBot], [x2, pyBot], [x2, pyBot + P.W_top], [x2 + d, pyBot + ap], [x2, pyBot + P.Bf - e], [x2, pyBot + P.Bf]], true, '#ffffff', 'rgba(148,163,184,0.14)', 1.5, [], '0');",
     "    X.peds.slice(1, -1).forEach(([x2, x3]) => drawWorldPoly([[x3, pyBot + P.Bf], [x3, pyBot + P.Bf - e], [x3 - d, pyBot + ap], [x3, pyBot + P.W_top], [x3, pyBot], [x2, pyBot], [x2, pyBot + P.W_top], [x2 + d, pyBot + ap], [x2, pyBot + P.Bf - e], [x2, pyBot + P.Bf]], true, '#ffffff', 'rgba(148,163,184,0.14)', 1.5, [], '0'));"),
    ("    drawWorldPoly([[x4, pyBot], [x5, pyBot], [x5, pyBot + P.Bf], [x4, pyBot + P.Bf], [x4, pyBot + P.Bf - e], [x4 + d, pyBot + ap], [x4, pyBot + P.W_top], [x4, pyBot]], false, '#ffffff', 'rgba(148,163,184,0.14)', 1.5, [], '0');\n"
     "    drawPlanSingleArch((x1 + x2) / 2, pyBot, AL); drawPlanSingleArch((x3 + x4) / 2, pyBot, AR);",
     "    drawWorldPoly([[x4, pyBot], [x5, pyBot], [x5, pyBot + P.Bf], [x4, pyBot + P.Bf], [x4, pyBot + P.Bf - e], [x4 + d, pyBot + ap], [x4, pyBot + P.W_top], [x4, pyBot]], false, '#ffffff', 'rgba(148,163,184,0.14)', 1.5, [], '0');\n"
     "    X.spans.forEach(([a, b, A]) => drawPlanSingleArch((a + b) / 2, pyBot, Object.assign({}, P, A)));"),
    ("    drawDimV(pyBot + P.W_top, pyBot + P.W_top + P.AL.Y2, (x1 + x2) / 2, (x1 + x2) / 2, (x1 + x2) / 2, `左矢高Y2=${P.AL.Y2}`);\n"
     "    drawDimV(pyBot + P.W_top, pyBot + P.W_top + P.AR.Y2, (x3 + x4) / 2, (x3 + x4) / 2, (x3 + x4) / 2, `右矢高Y2=${P.AR.Y2}`);",
     "    [X.spans[0], X.spans[X.N - 1]].forEach(([a, b, A, nm]) => { const c = (a + b) / 2; drawDimV(pyBot + P.W_top, pyBot + P.W_top + A.Y2, c, c, c, `${nm}矢高Y2=${A.Y2}`); });"),
    ("    [[x0, x1, `左W0=${P.W0L}`], [x1, x2, `左弦長L2=${P.AL.L2}`], [x2, x3, `中W0=${P.W0C}`], [x3, x4, `右弦長L2=${P.AR.L2}`], [x4, x5, `右W0=${P.W0R}`]].forEach(([a, b, t]) => drawDimH(a, b, pyBot, pyBot, pyDimBot, t));",
     "    X.seq.forEach(([a, b, t]) => drawDimH(a, b, pyBot, pyBot, pyDimBot, t));"),
    ("    [[x1, x2, P.AL, '左'], [x3, x4, P.AR, '右']].forEach(([a, b, A, nm]) => {",
     "    [X.spans[0], X.spans[X.N - 1]].map(s => [s[0], s[1], s[2], s[3]]).forEach(([a, b, A, nm]) => {"),
    ("（距背面 ${e}；共4處）`, 'left');", "（距背面 ${e}；共${2 * X.N}處）`, 'left');"),
    # 「依溪床寬」按鈕與狀態列
    ("`內弦長 L2＝${st.sp.p_L2} cm → 總長 ${P.L_total} cm（雙拱模組，與溪床寬差 ${rvF(P.L_total / 100 - W)} m）。`",
     "`${P.N_arch || 2} 拱跨、內弦長 L2＝${st.sp.p_L2} cm → 總長 ${P.L_total} cm（與溪床寬差 ${rvF(P.L_total / 100 - W)} m）。`"),
    ("st.sty === 'a0608' ? '反算 L2' :", "st.sty === 'a0608' ? '反算拱跨數與 L2' :"),
]

# ---------------- 103c 其他型式 ----------------
C = [
    # 有 fit 的型式一律用 fit（槽式 tro、梯形砌塊石 tzs 的 wKey 是左半長，直接寫全寬會讓左側長一倍）
    ("  if (T.wKey) { st.sp[T.wKey] = Math.round(W * 100); if (TCO_S[st.sty].DEF.p_WhL !== undefined)",
     "  if (T.wKey && !T.fit) { st.sp[T.wKey] = Math.round(W * 100); if (TCO_S[st.sty].DEF.p_WhL !== undefined)"),
    # 件數型取整改無條件進位（不留縫）
    ("n = Math.max(1, Math.round(W * 100 / B)), tl = Math.floor(n / 2), tr = n - tl;",
     "n = Math.max(1, Math.ceil(W * 100 / B - 1e-6)), tl = Math.floor(n / 2), tr = n - tl;"),
    ("const B1 = +(sp.p_B1 ?? TCO_S.g604.DEF.p_B1), n = Math.max(1, Math.round(W * 100 / B1));",
     "const B1 = +(sp.p_B1 ?? TCO_S.g604.DEF.p_B1), n = Math.max(1, Math.ceil(W * 100 / B1 - 1e-6));"),
    ("return { p_N_high: Math.max(2, Math.round((W * 100 - eL - eR + g('p_b2')) / (g('p_b1') + g('p_b2')))) };",
     "return { p_N_high: Math.max(2, Math.ceil((W * 100 - eL - eR + g('p_b2')) / (g('p_b1') + g('p_b2')) - 1e-6)) };"),
    # 石樑 r0607：平面外形橫向依全長（原本用原圖平面比例，溪床寬改了平面不跟）
    ("      plan: sltTf(Pl, ([x, y]) => [-(y - pcy) * 0.01 / (L.kyPl || 1), (x - pcx) * 0.01 / (L.kxPl || 1)]) }; }",
     "      plan: sltTf(Pl, ([x, y]) => [-(y - pcy) * 0.01 / (L.kyPl || 1), (x - pcx) * e.w / ((pb.x1 - pb.x0) || 1)]) }; }"),
]

# ---------------- 階梯式固床工 stepgs：既有固床工畫到頂部胸牆頂、背坡連續，拿掉斜角線（比照複式 sgs2） ----------------
S = [
    ("  outerPts.push([topWallX + p.t_top, yTop]); if (yTop > p.H_back) outerPts.push([p.B_slp, p.H_back]);\n",
     "  const kSlope = p.B_slp / p.H_back, xBackCrest = yTop > p.H_back ? p.B_slp + (yTop - p.H_back) * kSlope : topWallX + p.t_top;   // v13.9：胸牆背面貼既有固床工背坡（0.3 連續到頂）\n"
     "  outerPts.push([xBackCrest, yTop]); if (yTop > p.H_back) outerPts.push([p.B_slp, p.H_back]);\n"),
    ("    nTiers, sw, tw, topWallX, xBackTop,\n    yLevels, yTop, xRisers, outerPts,\n    yNotchTop, yNotchBot\n",
     "    nTiers, sw, tw, topWallX, xBackTop, xBackCrest, kSlope, yExTop: Math.max(yTop, p.H_back),\n    yLevels, yTop, xRisers, outerPts,\n    yNotchTop, yNotchBot\n"),
    # A-A 剖面：連接榫只畫缺口內，既有固床工畫到頂
    ("  v.addPoly(conv([\n    [g.xBackTop, g.yTop],\n    [g.xBackTop + 35, g.yNotchTop],\n    [g.xBackTop + 115, g.yNotchTop],",
     "  v.addPoly(conv([\n    [g.xBackTop, g.yNotchTop],\n    [g.xBackTop + 115, g.yNotchTop],"),
    ("  const exPts = conv([\n    [0, 0],\n    [g.xBackTop, g.yNotchTop],\n    [xExTop, g.yNotchTop],\n    [xExTop, 95],",
     "  const exPts = conv([\n    [0, 0],\n    [g.xBackTop, g.yNotchTop],\n    [g.xBackCrest, g.yExTop],\n    [xExTop, g.yExTop],\n    [xExTop, 95],"),
    # 細部尺寸圖
    ("  const tenonPoly = conv([\n    [g.topWallX, yExTop],\n    [xBackTop + 35, yExTop],\n    [xBackTop + 15, yCut1],\n    [xBackTop + 95, yCut1],",
     "  const tenonPoly = conv([\n    [xBackTop, yCut1],\n    [xBackTop + 95, yCut1],"),
    ("  const exPoly = conv([\n    [0, 0],\n    [xBackTop, yCut1],\n    [xBackTop + 35, yExTop],\n    [xExRight, yExTop],\n    [xExRight, 140],\n    [75, 140]\n  ]);",
     "  const exPoly = conv([\n    [0, 0],\n    [xBackTop, yCut1],\n    [g.xBackCrest, Math.max(yExTop, yCut1)],\n    [xExRight, Math.max(yExTop, yCut1)],\n    [xExRight, 140],\n    [75, 140]\n  ]);"),
    # 本系統數量／視圖（MODEL）：本體背面沿既有背坡到胸牆頂；既有固床工淡線畫到頂
    ("    outer.push([topWallX, yTop], [p.B_slp, yTop]); if (yTop > p.H_back) outer.push([p.B_slp, p.H_back]);\n    const xb = p.B_slp, part = [[0, 0], [-p.W_base, 0]];\n",
     "    const xBc = yTop > p.H_back ? p.B_slp + (yTop - p.H_back) * p.B_slp / p.H_back : p.B_slp;   // v13.9：胸牆背面貼既有背坡\n"
     "    outer.push([topWallX, yTop], [xBc, yTop]); if (yTop > p.H_back) outer.push([p.B_slp, p.H_back]);\n    const xb = p.B_slp, part = [[0, 0], [-p.W_base, 0]];\n"),
    ("    return { n, topWallX, yL, yTop, xR, outer, part };\n  }\n  function MODEL(p) {\n    const f = G87.f, g = STEPG(p), n = g.n, nB = Math.max(3, Math.round(p.N_bay)), nP = nB - 1, Lm = p.L_net / 100, tw = p.t_wall / 100, Wt = p.L_net + 2 * p.t_wall;",
     "    return { n, topWallX, yL, yTop, xR, outer, part, xBc };\n  }\n  function MODEL(p) {\n    const f = G87.f, g = STEPG(p), n = g.n, nB = Math.max(3, Math.round(p.N_bay)), nP = nB - 1, Lm = p.L_net / 100, tw = p.t_wall / 100, Wt = p.L_net + 2 * p.t_wall;"),
    ("    const sect = [G87.pv(g.outer.map(([x, y]) => [U(x), Z(y)])), G87.pv([[U(0), Z(0)], [U(p.B_slp), Z(p.H_back)], [U(p.B_slp + p.key_a), Z(p.H_back)], [U(p.B_slp + p.key_a), Z(0)]], Gy, null, true)];\n    const Lp = n * p.S_w + p.t_top, u0 = U(g.topWallX + p.t_top), plan = [G87.pv([[u0, X(0)], [u0 + Lp / 100, X(0)], [u0 + Lp / 100, X(Wt)], [u0, X(Wt)]])];\n    for (let i = 1; i <= nP; i++) { const w = p.t_wall + i * (p.L_net - nP * p.t_wall) / nB + (i - 0.5) * p.t_wall;",
     "    const yE = Math.max(g.yTop, p.H_back), sect = [G87.pv(g.outer.map(([x, y]) => [U(x), Z(y)])), G87.pv([[U(0), Z(0)], [U(p.B_slp), Z(p.H_back)], [U(g.xBc), Z(yE)], [U(p.B_slp + p.key_a), Z(yE)], [U(p.B_slp + p.key_a), Z(0)]], Gy, null, true)];\n    const Lp = n * p.S_w + p.t_top, u0 = U(g.topWallX + p.t_top), plan = [G87.pv([[u0, X(0)], [u0 + Lp / 100, X(0)], [u0 + Lp / 100, X(Wt)], [u0, X(Wt)]])];\n    for (let i = 1; i <= nP; i++) { const w = p.t_wall + i * (p.L_net - nP * p.t_wall) / nB + (i - 0.5) * p.t_wall;"),
]


def apply(h):
    for a, b in A + C:
        n = h.count(a)
        assert n == 1, (n, a[:90])
        h = h.replace(a, b)
    # stepgs 與 sgs2 有同名函式／同樣字串：只在 stepgs 段（第一次出現 'sgs2' 之前）替換
    cut = h.index("'sgs2'")
    head, tail = h[:cut], h[cut:]
    for a, b in S:
        n = head.count(a)
        assert n == 1, (n, a[:90])
        head = head.replace(a, b)
    h = head + tail
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v139mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v13.8' in h
    h = h.replace('DiZhu v13.8', 'DiZhu v13.9')
    return h
