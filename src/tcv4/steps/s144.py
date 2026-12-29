# v14.4：下一步 116～119（v144mod.js）＋ 118 梳子壩翼牆段置中收窄（ormodF 原工具圖與主畫面視圖）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4


def rep(h, a, b, n=1):
    c = h.count(a)
    assert c == n, (c, a[:90])
    return h.replace(a, b)


# 118：翼牆段（溢流口以上）以中段寬為底，上下游面對稱收窄（預設 150／180／280 → 每側約 1:0.1），
#      取消 v13.8 的「翼牆段下游面 1:S_wdn 加厚」。原工具混凝土（擬柱體只看寬）不變；模板改用置中後的坡面長。
CN = ' + (p.B_mid - p.B_weir_top) / 2'
COMB = [
    # 標準圖側視圖
    ('  const xS_WeirUp = xS_MidUp + p.H_upper * p.S_up * scSide;',
     '  const xS_WeirUp = xS_MidUp + (p.B_mid - p.B_weir_top) / 2 * scSide;   // v14.4 118：翼牆段置中收窄'),
    ('  const xS_WingUp = xS_WeirUp + p.H_wing_rise * p.S_up * scSide;',
     '  const xS_WingUp = xS_WeirUp + (p.B_weir_top - p.B_wing_top) / 2 * scSide;'),
    # 標準圖平面
    ('  const yPlanCrestUp = yPlanUpEdge - (p.H_lower + p.H_upper) * p.S_up;',
     '  const yPlanCrestUp = yPlanUpEdge - p.H_lower * p.S_up - (p.B_mid - p.B_weir_top) / 2, yPlanWingUp = yPlanUpEdge - p.H_lower * p.S_up - (p.B_mid - p.B_wing_top) / 2;   // v14.4 118'),
    ('    [x0, yPlanCrestUp],\n    [xBaseL, yPlanUpEdge],\n    [xBaseR, yPlanUpEdge],\n    [xEnd, yPlanCrestUp],\n    [xEnd, yPlanCrestUp - p.B_wing_top],',
     '    [x0, yPlanWingUp],\n    [xBaseL, yPlanUpEdge],\n    [xBaseR, yPlanUpEdge],\n    [xEnd, yPlanWingUp],\n    [xEnd, yPlanWingUp - p.B_wing_top],'),
    ('    [x0, yPlanCrestUp - p.B_wing_top]\n  ], true, sL, false, 1.7);',
     '    [x0, yPlanWingUp - p.B_wing_top]\n  ], true, sL, false, 1.7);'),
    ('  addLine(x0, yPlanCrestUp, xWeirL, yPlanCrestUp, sL, false, 1.3);\n  addLine(xWeirR, yPlanCrestUp, xEnd, yPlanCrestUp, sL, false, 1.3);\n  addLine(x0, yPlanCrestUp - p.B_wing_top, xWingL, yPlanCrestDn, sL, false, 1.3);',
     '  addLine(x0, yPlanWingUp, xWingL, yPlanCrestUp, sL, false, 1.3); addLine(xWingL, yPlanCrestUp, xWeirL, yPlanCrestUp, sL, false, 1.3);\n  addLine(xWeirR, yPlanCrestUp, xWingR, yPlanCrestUp, sL, false, 1.3); addLine(xWingR, yPlanCrestUp, xEnd, yPlanWingUp, sL, false, 1.3);\n  addLine(x0, yPlanWingUp - p.B_wing_top, xWingL, yPlanCrestDn, sL, false, 1.3);'),
    ('  addLine(xWingR, yPlanCrestDn, xEnd, yPlanCrestUp - p.B_wing_top, sL, false, 1.3);',
     '  addLine(xWingR, yPlanCrestDn, xEnd, yPlanWingUp - p.B_wing_top, sL, false, 1.3);'),
    # 模板：翼牆段上下游面坡＝置中收窄坡
    ('  const kUpDn = (p.H_upper * p.S_up + p.B_weir_top - p.B_mid) / p.H_upper, kRsDn = p.H_wing_rise > 0 ? (p.H_wing_rise * p.S_up + p.B_wing_top - p.B_weir_top) / p.H_wing_rise : 0;',
     '  const kUpDn = Math.max(0, p.B_mid - p.B_weir_top) / 2 / p.H_upper, kRsDn = p.H_wing_rise > 0 ? Math.max(0, p.B_weir_top - p.B_wing_top) / 2 / p.H_wing_rise : 0;   // v14.4 118：上下游對稱'),
    ('  const A_form_upper_faces = (sfUp + sfUpDn) * A_up_front + (sfUp + sfRsDn) * A_rise_front;',
     '  const A_form_upper_faces = 2 * sfUpDn * A_up_front + 2 * sfRsDn * A_rise_front;'),
    # 取消 101b 加厚
    ("P.wdn_on = String(g('p_wdn_on')) !== '0';", 'P.wdn_on = false;   // v14.4 118：取消翼牆段下游面加厚'),
    (', {"k": "p_wdn_on", "nm": "翼牆段下游面", "def": "1", "opt": [["1", "依下游面坡加厚到基礎"], ["0", "照原圖（倒懸）"]], "g": 2}, {"k": "p_S_wdn", "nm": "翼牆下游面坡 1:n", "def": "0.5", "st": "0.05", "min": "0", "max": "2", "g": 2}', ''),
    # 主畫面斷面（虛線翼外形）與平面
    ('S(sU(P.H_lower), P.H_lower), S(sU(Hd), Hd), S(sU(Hd + r), Hd + r), S(sU(Hd + r) + P.B_wing_top, Hd + r), S(sU(Hd) + P.B_weir_top, Hd), S(B - P.H_lower * P.S_dn, P.H_lower)',
     'S(sU(P.H_lower), P.H_lower), S(sU(P.H_lower) + (P.B_mid - P.B_weir_top) / 2, Hd), S(sU(P.H_lower) + (P.B_mid - P.B_wing_top) / 2, Hd + r), S(sU(P.H_lower) + (P.B_mid + P.B_wing_top) / 2, Hd + r), S(sU(P.H_lower) + (P.B_mid + P.B_weir_top) / 2, Hd), S(sU(P.H_lower) + P.B_mid, P.H_lower), S(B - P.H_lower * P.S_dn, P.H_lower)'),
    ('    const Pn = (s, x) => [U(s), X(x)], sCr = sU(Hd + r);',
     '    const Pn = (s, x) => [U(s), X(x)], sCr = sU(P.H_lower) + (P.B_mid - P.B_wing_top) / 2, sWr = sU(P.H_lower) + (P.B_mid - P.B_weir_top) / 2;   // v14.4 118'),
    ('[sU(Hd), 0, q.xWeirL], [sU(Hd), q.xWeirR, L]]', '[sWr, 0, q.xWeirL], [sWr, q.xWeirR, L], [sWr + P.B_weir_top, 0, q.xWeirL], [sWr + P.B_weir_top, q.xWeirR, L]]'),
]


def apply(h):
    for a, b in COMB:
        h = rep(h, a, b)
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v144mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v14.3' in h
    h = h.replace('DiZhu v14.3', 'DiZhu v14.4')
    return h
