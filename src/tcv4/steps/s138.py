# v13.8：102 換型式依溪床寬＋三視圖回三窗；101 梳子壩；100 特徵線交叉（v138mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

R = [
    # 101c 梳子壩止滑齒牆位置（預設下游；舊專案沒有此欄 → 一律下游）
    ('{"k": "p_B_key_bot", "nm": "止滑齒牆底寬 (cm)", "def": "100", "st": "10", "min": "30", "max": "1000", "g": 2}',
     '{"k": "p_B_key_bot", "nm": "止滑齒牆底寬 (cm)", "def": "100", "st": "10", "min": "30", "max": "1000", "g": 2}, {"k": "p_key_pos", "nm": "止滑齒牆位置", "def": "1", "opt": [["1", "下游"], ["0", "上游"]], "g": 2}'),
    ("    P.N_pier = Math.max(1, Math.round(P.N_pier));",
     "    P.N_pier = Math.max(1, Math.round(P.N_pier)); P.key_dn = String(g('p_key_pos')) !== '0';"),
    # 側視圖：止滑齒牆鏡射到下游端
    ("  const xS_KeyBotUp = xS_BaseUp + (d.B_key_top - p.B_key_bot) * 0.5 * scSide;\n  const xS_KeyBotDn = xS_KeyBotUp + p.B_key_bot * scSide;\n  const xS_KeyTopDn = xS_BaseUp + d.B_key_top * scSide;",
     "  const KDN = p.key_dn !== false && p.key_dn !== undefined;\n  const xS_KeyBotUp = KDN ? xS_BaseDn - (d.B_key_top + p.B_key_bot) * 0.5 * scSide : xS_BaseUp + (d.B_key_top - p.B_key_bot) * 0.5 * scSide;\n  const xS_KeyBotDn = xS_KeyBotUp + p.B_key_bot * scSide;\n  const xS_KeyTopDn = KDN ? xS_BaseDn - d.B_key_top * scSide : xS_BaseUp + d.B_key_top * scSide;"),
    ("    sideDamPts.push(\n      [xS_KeyTopDn, yS_BaseBot],\n      [xS_KeyBotDn, yS_KeyBot],\n      [xS_KeyBotUp, yS_KeyBot],\n      [xS_BaseUp, yS_BaseBot]\n    );",
     "    if (KDN) sideDamPts.push([xS_KeyBotDn, yS_KeyBot], [xS_KeyBotUp, yS_KeyBot], [xS_KeyTopDn, yS_BaseBot], [xS_BaseUp, yS_BaseBot]);\n    else sideDamPts.push(\n      [xS_KeyTopDn, yS_BaseBot],\n      [xS_KeyBotDn, yS_KeyBot],\n      [xS_KeyBotUp, yS_KeyBot],\n      [xS_BaseUp, yS_BaseBot]\n    );"),
    ("      drawDimH(xS_KeyTopDn, xS_BaseDn, yS_BaseBot, yS_BaseBot, yBotLow - 150, Math.round(d.L_heel), 80, 20, 20);",
     "      if (KDN) drawDimH(xS_BaseUp, xS_KeyTopDn, yS_BaseBot, yS_BaseBot, yBotLow - 150, Math.round(d.L_heel), 80, 20, 20); else drawDimH(xS_KeyTopDn, xS_BaseDn, yS_BaseBot, yS_BaseBot, yBotLow - 150, Math.round(d.L_heel), 80, 20, 20);"),
    ("    if (p.D_key > 0) drawDimV(yS_KeyBot, yS_BaseBot, xS_KeyBotUp, xS_BaseUp, xSDim1, p.D_key, 80, 30, 20);",
     "    if (p.D_key > 0) { if (KDN) drawDimV(yS_KeyBot, yS_BaseBot, xS_KeyBotUp, xS_KeyTopDn, xS_KeyTopDn - 160, p.D_key, 80, 30, 20); else drawDimV(yS_KeyBot, yS_BaseBot, xS_KeyBotUp, xS_BaseUp, xSDim1, p.D_key, 80, 30, 20); }"),
    ("      drawLeader([[xS_KeyBotDn, (yS_KeyBot + yS_BaseBot) * 0.45], [xS_KeyTopDn + 260, (yS_KeyBot + yS_BaseBot) * 0.45], [xS_KeyTopDn + 380, (yS_KeyBot + yS_BaseBot) * 0.45]], '不組模', 78, 'left');",
     "      if (KDN) drawLeader([[xS_KeyBotUp, (yS_KeyBot + yS_BaseBot) * 0.45], [xS_KeyTopDn - 300, (yS_KeyBot + yS_BaseBot) * 0.45], [xS_KeyTopDn - 420, (yS_KeyBot + yS_BaseBot) * 0.45]], '不組模', 78, 'right'); else drawLeader([[xS_KeyBotDn, (yS_KeyBot + yS_BaseBot) * 0.45], [xS_KeyTopDn + 260, (yS_KeyBot + yS_BaseBot) * 0.45], [xS_KeyTopDn + 380, (yS_KeyBot + yS_BaseBot) * 0.45]], '不組模', 78, 'left');"),
    # 主畫面順水流斷面（hostViews）
    ("    poly(out.sect, [S(0, 0), S(B, 0), S(B, -P.T_base), S(kt, -P.T_base)].concat(P.D_key > 0 ? [S(kbU + P.B_key_bot, -P.T_base - P.D_key), S(kbU, -P.T_base - P.D_key)] : [S(0, -P.T_base)]).concat([S(0, -P.T_base)]));",
     "    if (P.key_dn && P.D_key > 0) poly(out.sect, [S(0, 0), S(B, 0), S(B, -P.T_base), S(B - kbU, -P.T_base - P.D_key), S(B - kbU - P.B_key_bot, -P.T_base - P.D_key), S(B - kt, -P.T_base), S(0, -P.T_base)]);\n    else poly(out.sect, [S(0, 0), S(B, 0), S(B, -P.T_base), S(kt, -P.T_base)].concat(P.D_key > 0 ? [S(kbU + P.B_key_bot, -P.T_base - P.D_key), S(kbU, -P.T_base - P.D_key)] : [S(0, -P.T_base)]).concat([S(0, -P.T_base)]));"),

    # 101b 梳子壩翼牆段下游面 1:S_wdn（柱 12-26 選「只加厚翼牆段」：下游面自翼牆最高頂一路放坡到基礎，溢流段不動）
    ('{"k": "p_S_dn", "nm": "下游壩面坡 1:S_dn", "def": "0.5", "st": "0.05", "min": "0", "max": "2", "g": 2}',
     '{"k": "p_S_dn", "nm": "下游壩面坡 1:S_dn", "def": "0.5", "st": "0.05", "min": "0", "max": "2", "g": 2}, {"k": "p_wdn_on", "nm": "翼牆段下游面", "def": "1", "opt": [["1", "依下游面坡加厚到基礎"], ["0", "照原圖（倒懸）"]], "g": 2}, {"k": "p_S_wdn", "nm": "翼牆下游面坡 1:n", "def": "0.5", "st": "0.05", "min": "0", "max": "2", "g": 2}'),
    ("    P.N_pier = Math.max(1, Math.round(P.N_pier)); P.key_dn = String(g('p_key_pos')) !== '0';",
     "    P.N_pier = Math.max(1, Math.round(P.N_pier)); P.key_dn = String(g('p_key_pos')) !== '0'; P.wdn_on = String(g('p_wdn_on')) !== '0';"),
    ("  // 1. 混凝土\n  const V_key",
     """  // v13.8 101b：翼牆段（溢流口兩側以外）下游面改 1:S_wdn，自翼牆最高頂下游緣一路放到基礎；數量以數值積分（擬柱體不適用）
  let V_wdn = 0, A_wdn = 0, wdn = null;
  if (p.wdn_on && Number.isFinite(p.S_wdn) && p.S_wdn >= 0) {
    const r = p.H_wing_rise, Zt = Hd + r, Bt = r > 0 ? p.B_wing_top : p.B_weir_top, sU = z => z * p.S_up, D0 = sU(Zt) + Bt, S = p.S_wdn;
    const dnN = z => D0 + (Zt - z) * S;
    const dnO = z => { if (z <= p.H_lower) return B_base - z * p.S_dn; const a = sU(p.H_lower) + p.B_mid, b = sU(Hd) + p.B_weir_top; if (z <= Hd) return a + (b - a) * (z - p.H_lower) / Math.max(1e-9, p.H_upper); const c = sU(Zt) + p.B_wing_top; return b + (c - b) * (z - Hd) / Math.max(1e-9, r); };
    const X0 = Math.max(B_base, dnN(0)); wdn = { D0, Zt, S, X0, Bt };
    const xWgL = p.W_wing_L, xWgR = L_total - p.W_wing_R, xWR = xSlitR + p.W_ovf_R;
    const zc = x => x <= xWeirL ? (x <= xWgL ? Hd + r * (1 - x / Math.max(1e-9, xWgL)) : Hd - (x - xWgL) / Math.max(1e-9, p.W_slope_L) * p.H_upper) : (x >= xWgR ? Hd + r * (x - xWgR) / Math.max(1e-9, p.W_wing_R) : Hd - (xWgR - x) / Math.max(1e-9, p.W_slope_R) * p.H_upper);
    const zlo = x => x <= xWeirL ? (x < p.W_cut_L ? Hd * (1 - x / p.W_cut_L) : 0) : (x > L_total - p.W_cut_R ? Hd * (1 - (L_total - x) / p.W_cut_R) : 0);
    const onBase = x => x >= p.W_cut_L && x <= L_total - p.W_cut_R;
    const sN = Math.hypot(1, S), seg = (a, b, n) => { let V = 0, A = 0; const dx = (b - a) / n;
      for (let i = 0; i < n; i++) { const x = a + (i + 0.5) * dx, z1 = zc(x), z0 = zlo(x); if (z1 <= z0) continue; const m = 60, dz = (z1 - z0) / m; let e = 0, lo = 0, ln = 0;
        for (let k = 0; k < m; k++) { const z = z0 + (k + 0.5) * dz, o = dnO(z), nn = Math.max(o, dnN(z)); e += (nn - o) * dz; if (nn > o + 1e-6) { ln += sN * dz; const zb = z - dz / 2, zt = z + dz / 2; lo += Math.hypot(dz, dnO(zt) - dnO(zb)); } }
        if (onBase(x)) e += Math.max(0, X0 - B_base) * p.T_base;
        V += e * dx; A += (ln - lo + (onBase(x) ? 0 : 0)) * dx; }
      return { V, A }; };
    const qL = seg(0, xWeirL, 160), qR = seg(xWR, L_total, 160);
    const step = (x) => { const z1 = zc(x), m = 60, dz = z1 / m; let s = 0; for (let k = 0; k < m; k++) { const z = (k + 0.5) * dz; s += Math.max(0, Math.max(dnO(z), dnN(z)) - dnO(z)) * dz; } return s + Math.max(0, X0 - B_base) * p.T_base; };   // 溢流口邊的橫向端面
    const lenBase = (Math.max(0, xWeirL - p.W_cut_L) + Math.max(0, (L_total - p.W_cut_R) - xWR));
    V_wdn = qL.V + qR.V; A_wdn = qL.A + qR.A + step(xWeirL) + step(xWR) + Math.max(0, X0 - B_base > 0 ? p.T_base * lenBase : 0);
    wdn.V = V_wdn; wdn.A = A_wdn;
  }
  // 1. 混凝土
  const V_key"""),
    ("  const V_conc = (V_key + V_base_slab + V_piers_net + V_lower_wings + V_upper_wings + V_top_rise) / 1e6;",
     "  const V_conc = (V_key + V_base_slab + V_piers_net + V_lower_wings + V_upper_wings + V_top_rise + V_wdn) / 1e6;"),
    ("  const A_form = (A_form_base + A_form_pier_sides + A_form_lower_faces + A_form_upper_faces + A_form_wing_slopes) / 1e4;",
     "  const A_form = (A_form_base + A_form_pier_sides + A_form_lower_faces + A_form_upper_faces + A_form_wing_slopes + A_wdn) / 1e4;"),
    ("×${f(M(p.W_wing_L + p.W_wing_R))} = ${f(V_conc)} m3`;",
     "×${f(M(p.W_wing_L + p.W_wing_R))}${wdn ? `＋翼牆段下游面 1:${p.S_wdn} 加厚（底寬 ${f(M(wdn.X0))} m，數值積分）${f(V_wdn / 1e6)}` : ''} = ${f(V_conc)} m3`;"),
    ("×(${f(M(sLenL))}+${f(M(sLenR))}) = ${f(A_form)} m2`;",
     "×(${f(M(sLenL))}+${f(M(sLenR))})${wdn ? `＋翼牆段加厚面 ${f(A_wdn / 1e4)}` : ''} = ${f(A_form)} m2`;"),
    ("  return { N_pier, N_slot, pierHeights, maxPierH, uniquePierHeights,",
     "  return { wdn, N_pier, N_slot, pierHeights, maxPierH, uniquePierHeights,"),
    # 側視圖外形
    ("  addPoly(sideDamPts, true, sL, false, 1.8);",
     "  if (d.wdn) { const X0s = xS_BaseUp + d.wdn.X0 * scSide, i0 = sideDamPts.findIndex(q => q[0] === xS_WeirDn && q[1] === yS_WeirTop); if (i0 > 0) { sideDamPts.splice(i0, 3, [X0s, yS_BaseTop], [X0s, yS_BaseBot]); addLine(xS_MidUp + p.B_mid * scSide, yS_Mid, xS_BaseDn, yS_BaseTop, sL, false, 1.2); addLine(xS_BaseDn, yS_BaseTop, xS_BaseDn, yS_BaseBot, sL, false, 1.0); addText(xS_WingDn + (X0s - xS_WingDn) * 0.55 + 90, yS_WingTop - (yS_WingTop - yS_BaseTop) * 0.55, `1:${p.S_wdn}`, 80, 'TEXT', 'center', -Math.atan2(1, p.S_wdn) * 180 / Math.PI); } }\n  addPoly(sideDamPts, true, sL, false, 1.8);"),
    # 主畫面順水流斷面：翼牆外形（虛線）
    ("    out.sect.push({ p: [S(sU(P.H_lower), P.H_lower), S(sU(Hd), Hd), S(sU(Hd + r), Hd + r), S(sU(Hd + r) + P.B_wing_top, Hd + r), S(sU(Hd) + P.B_weir_top, Hd), S(B - P.H_lower * P.S_dn, P.H_lower)], cl: false, c: Gy, f: null, d: true });",
     "    if (d.wdn) out.sect.push({ p: [S(sU(P.H_lower), P.H_lower), S(sU(Hd), Hd), S(sU(Hd + r), Hd + r), S(d.wdn.D0, d.wdn.Zt), S(d.wdn.X0, 0), S(d.wdn.X0, -P.T_base), S(B, -P.T_base)], cl: false, c: Gy, f: null, d: true });\n    else out.sect.push({ p: [S(sU(P.H_lower), P.H_lower), S(sU(Hd), Hd), S(sU(Hd + r), Hd + r), S(sU(Hd + r) + P.B_wing_top, Hd + r), S(sU(Hd) + P.B_weir_top, Hd), S(B - P.H_lower * P.S_dn, P.H_lower)], cl: false, c: Gy, f: null, d: true });"),
    # 主畫面平面外形
    ("    poly(out.plan, [Pn(sCr, 0), Pn(0, xBL), Pn(0, xBR), Pn(sCr, L), Pn(sCr + P.B_wing_top, L), Pn(B, xBR), Pn(B, xBL), Pn(sCr + P.B_wing_top, 0)]);",
     "    if (d.wdn) { const X0 = d.wdn.X0; poly(out.plan, [Pn(sCr, 0), Pn(0, xBL), Pn(0, xBR), Pn(sCr, L), Pn(d.wdn.D0 - (d.wdn.Zt - Hd - r) * d.wdn.S, L), Pn(X0, xBR), Pn(X0, q.xWeirR), Pn(B, q.xWeirR), Pn(B, q.xWeirL), Pn(X0, q.xWeirL), Pn(X0, xBL), Pn(d.wdn.D0, 0)]); }\n    else poly(out.plan, [Pn(sCr, 0), Pn(0, xBL), Pn(0, xBR), Pn(sCr, L), Pn(sCr + P.B_wing_top, L), Pn(B, xBR), Pn(B, xBL), Pn(sCr + P.B_wing_top, 0)]);"),
    # 標準圖平面：翼牆段加厚外形
    ("  // Wing wall top lines (left & right wings, plus sloped transition to overflow weir)",
     "  if (d.wdn) { const yX = yPlanUpEdge - d.wdn.X0, yT = yPlanUpEdge - d.wdn.D0; addPoly([[x0, yT], [xBaseL, yX], [xWeirL, yX], [xWeirL, yPlanDnEdge]], false, sL, false, 1.7); addPoly([[xEnd, yT], [xBaseR, yX], [xWeirR, yX], [xWeirR, yPlanDnEdge]], false, sL, false, 1.7); }\n  // Wing wall top lines (left & right wings, plus sloped transition to overflow weir)"),
]

def apply(h):
    for a, b in R:
        n = h.count(a)
        assert n == 1, (n, a[:70])
        h = h.replace(a, b)
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v138mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v13.7' in h
    h = h.replace('DiZhu v13.7', 'DiZhu v13.8')
    return h
