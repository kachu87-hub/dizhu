# v13.4：91（護岸橫斷照標準圖修正）、90（出圖包文字避讓補找位置）、控制點 80～82（12-20 第二組）；注入 v134mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

R = [
    # 91：有原圖斷面圖線條時不畫計算外形（畫面、DXF）
    ("    else G.polys.forEach(pg => { const M = RV_MAT[pg.m] || RV_MAT.conc; ctx.strokeStyle = M.c;",
     "    else if (!V3) G.polys.forEach(pg => { const M = RV_MAT[pg.m] || RV_MAT.conc; ctx.strokeStyle = M.c;"),
    ("    else g.G.polys.forEach(pg => { const M = RV_MAT[pg.m] || RV_MAT.conc; D.poly(",
     "    else if (!V3) g.G.polys.forEach(pg => { const M = RV_MAT[pg.m] || RV_MAT.conc; D.poly("),
    # 91：範圍：一般圖元照舊（外形框 +30 cm）；植生、坡腳塊石、錨釘、覆土等（V134.KEEP）與 0 層圓點放寬到核心框外 max(150 cm, 40%)
    ("K.forEach(o => { const P = v133Pts(o).map(T); if (!P.length) return; if (!hit(P)) return;\n      O2.push(v133Xf(o, T, 1)); });",
     "const KP = K.map(o => ({ o, P: v133Pts(o).map(T) })).filter(q => q.P.length), CB = [Infinity, Infinity, -Infinity, -Infinity];\n"
     "    KP.forEach(q => { if (hit(q.P)) q.P.forEach(([x, y]) => { CB[0] = Math.min(CB[0], x); CB[1] = Math.min(CB[1], y); CB[2] = Math.max(CB[2], x); CB[3] = Math.max(CB[3], y); }); });\n"
     "    const m2 = (typeof V134 !== 'undefined' && V134.on()) ? Math.max(60, 0.15 * Math.max(CB[2] - CB[0], CB[3] - CB[1])) : 0, mK = m2 ? Math.max(150, 0.4 * Math.max(CB[2] - CB[0], CB[3] - CB[1])) : 0, inC = (m) => ([x, y]) => x >= CB[0] - m && x <= CB[2] + m && y >= CB[1] - m && y <= CB[3] + m;\n"
     "    KP.forEach(q => { const mm = m2 && (V134.KEEP.test(q.o.ly || '') || ((!q.o.ly || q.o.ly === '0') && q.o.k === 'C')) ? mK : 0; if (!hit(q.P) && !(mm && q.P.every(inC(mm)))) return; O2.push(v133Xf(q.o, T, 1)); });"),
    # 90：基本候選位置都撞字時，再往外找一圈（加引線）
    ("    if (!best) { st.tt++; commit(0, 0); return; }",
     "    if (!best && typeof v134More === 'function') best = v134More(g, h, w, gh, ux, uy, vx, vy, boxes, inE, ttHit, tlHit);\n    if (!best) { st.tt++; commit(0, 0); return; }"),
    # 81a：專案座標像 TWD97 時預設依控制點套合（取消勾選＝只檢核）
    ("!!(state.dzBm && state.dzBm.fitTW)", "v134Fit()"),
    ("依控制點套合底圖（預設只檢核）", "依控制點套合底圖（取消＝只檢核、不移動底圖）"),
    ("專案座標像 TWD97 時，預設控制點只拿來檢核、不移動底圖；勾選後才依控制點平移旋轉底圖與 DEM",
     "預設依控制點平移旋轉底圖與 DEM（比例固定 1、原座標差 >50 m 的點自動排除）；取消勾選＝控制點只拿來檢核、不移動底圖"),
    # 81b：原座標差分級 ≤20 綠、20～50 黃「請確認」、>50 紅「可能點錯」
    ("const bad = d > 5 && !(c && c.off);", "const bad = d > 50 && !(c && c.off), mid = d > 20 && !bad && !(c && c.off);"),
    ("與專案原座標差超過 5 m，可能點錯", "與專案原座標差超過 50 m，可能點錯"),
    ("${bad ? '#dc2626' : '#047857'}", "${bad ? '#dc2626' : mid ? '#d97706' : '#047857'}"),
    ("（專案座標已像 TWD97，點對的話應在 5 m 內）", "（≤20 m 正常；20～50 m 請確認；>50 m 可能點錯）"),
    ("${bad && !/ctl-sus/.test(rows[i])", "${mid ? '<br><span class=\"v134chk\" style=\"color:#fff;background:#d97706;border-radius:3px;padding:0 3px;\">請確認</span>' : ''}${bad && !/ctl-sus/.test(rows[i])"),
    ("if (d > 5) { R.bad.push(k);", "if (d > 50) { R.bad.push(k);"),
    ("（專案座標已像 TWD97，點對的話與原座標差應在 5 m 內）", "（專案座標已像 TWD97，在通用電子地圖上手點 ≤20 m 屬正常，>50 m 多半點錯）"),
    ("else if (d > 5) add('warn', '基本資料', '控制點' + (k + 1), `真實座標與專案原座標差 ${d.toFixed(1)} m（>5 m），可能點錯`",
     "else if (d > 20) add('warn', '基本資料', '控制點' + (k + 1), `真實座標與專案原座標差 ${d.toFixed(1)} m（${d > 50 ? '>50 m，可能點錯' : '20～50 m，請確認'}）`"),
    ("（差超過 5 m 的點多半點錯）", "（≤20 m 正常、20～50 m 請確認、>50 m 多半點錯）"),
]

def apply(h):
    for a, b in R:
        n = h.count(a)
        assert n == (2 if a.startswith('!!(state.dzBm') else 1), (n, a[:60])
        h = h.replace(a, b)
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v134mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v13.3' in h
    h = h.replace('DiZhu v13.3', 'DiZhu v13.4')
    return h
