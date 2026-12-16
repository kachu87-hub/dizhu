# v11.9（下一步 53～58）：注入 v119mod.js＋字串替換（背填坡預設 0、設計原則檢核只留擋土牆、控制點表搬到下方資料表、置中按鈕名稱）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    def rep(a, b, n=1):
        nonlocal h
        c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
    # 57：背填面坡度預設 0（拉高後水平）
    rep("sdz: 0.3, g: 0.05, pon: 1", "sdz: 0.3, g: 0, pon: 1")
    rep("sdz: 0.3, g: 0.05, jsp: 10", "sdz: 0.3, g: 0, jsp: 10")
    # 53：護岸卡片「設計原則檢核」只留擋土牆類
    rep("const ck = T.checks ? T.checks(p) : [];", "const ck = T.checks && v119RvKeep(rv) ? T.checks(p) : [];   // v11.9：只留擋土牆")
    # 55a：專頁內控制點表 → 一行摘要＋「開啟控制點表」（表格在平面圖下方資料表）
    a = h.index('<div style="font-size:11px;font-weight:700;color:#0369a1;margin-top:6px;">控制點（e 不受河寬限制')
    b = h.index("加點後在平面圖拖曳青色圓點即可移動。</div>'}", a) + len("加點後在平面圖拖曳青色圓點即可移動。</div>'}")
    assert b - a < 3000, b - a
    h = h[:a] + '${v119CpSum(rv)}' + h[b:]
    # 58：置中按鈕名稱統一
    rep("⇔ 中心線置中到兩岸中間</button>", "⇔ 中心線置中</button>")
    rep('">⇔ 置中預覽</button>', '">⇔ 中心線置中</button>')
    rep("<b>⇔ 中心線置中預覽</b>", '<b>⇔ 中心線置中</b>　<span style="color:var(--text-muted);font-weight:400;">預覽</span>')
    rep("'⇔ 中心線置中預覽：確認後按「套用」。'", "'⇔ 中心線置中：圖面已畫出預覽，確認後按「套用」。'")
    rep("請重新按「置中」或「建議 R」", "請重新按「⇔ 中心線置中」或「📐 建議 R」")
    # 52 剩：匯入 DXF 改讀圖塊、尺寸、填充邊界
    rep("匯入 DXF 只取線、文字、圓弧（不含圖塊），縮放到 A3 圖框內。", "匯入 DXF 取模型空間的線、文字、圓弧、圖塊（展開）、尺寸，填充只畫邊界，縮放到 A3 圖框內。")
    rep("（只取模型空間的線、文字、圓弧，不含圖塊）", "（只取模型空間的線、文字、圓弧、圖塊、尺寸、填充邊界）")
    # 52 剩：縱斷面表格數字相鄰重疊（出圖包）——點名再往左、VIP 太近只畫短線不重複標
    rep("(j === 0 || xo(s) - xo(secs[show[j - 1]]) >= 4.6)) { const t = `(${s.ptName})`; pm.T(xo(s) - 1.4, yb + 1.2,",
        "(j === 0 || xo(s) - xo(secs[show[j - 1]]) >= 5.2)) { const t = `(${s.ptName})`; pm.T(xo(s) - 2.0, yb + 1.2,")
    rep("PC.forEach((v, i) => { if (i === PC.length - 1 || v.sta < s0 - 1e-6 || v.sta > s1 + 1e-6) return; const x = xm(v.sta); pm.C(x, ymid, 3.6, 'PROF_TABLE');",
        "let vipL = -1e9; PC.forEach((v, i) => { if (i === PC.length - 1 || v.sta < s0 - 1e-6 || v.sta > s1 + 1e-6) return; const x = xm(v.sta); if (x - vipL < 7.6) { pm.L(x, ymid - 1.6, x, ymid + 1.6, 'PROF_TABLE'); return; } vipL = x; pm.C(x, ymid, 3.6, 'PROF_TABLE');   /* v11.9：與前一個 VIP 太近只畫短線 */")
    # 出圖包文字避讓：擠的地方多試幾個位置（6 → 10 步）
    rep("if (o.rot) { for (let n = 1; n <= 6; n++) C.push(", "if (o.rot) { for (let n = 1; n <= 10; n++) C.push(")
    rep("else for (let n = 1; n <= 6; n++) C.push([0, n * h * 1.35], [0, -n * h * 1.35]);", "else for (let n = 1; n <= 10; n++) C.push([0, n * h * 1.35], [0, -n * h * 1.35]);")
    # 52 剩：防砂壩詳圖（各變化段剖面第一個）加材料引線
    rep("const poly = fu.concat(fd.reverse()); Fi(poly.map(mr), 'rgba(255,230,0,0.12)'); L(poly.concat([poly[0]]).map(mr), ST_SC.st, 2, 'STD_STRUCT');",
        "const poly = fu.concat(fd.reverse()); Fi(poly.map(mr), 'rgba(255,230,0,0.12)'); L(poly.concat([poly[0]]).map(mr), ST_SC.st, 2, 'STD_STRUCT');\n      if (i === 0) { const mt = v119StMat(st); if (mt) { const pc = poly.map(mr), xa = pc.reduce((s2, q2) => s2 + q2[0], 0) / pc.length, ya = pc.reduce((s2, q2) => s2 + q2[1], 0) / pc.length, x2 = Math.max(...pc.map(q2 => q2[0])) + 0.8, y2 = ya + 0.4, w = stTextW(mt, TH * 0.75);   /* v11.9：材料引線 */\n        L([[xa, ya], [x2, y2], [x2 + w + 0.3, y2]], ST_SC.txt, 7, 'STD_LEADER', { w: 0.7 }); T(x2 + 0.15, y2 + 0.06, TH * 0.75, mt, ST_SC.txt, 7, 'STD_LEADER'); } }")
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v119mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v11.8', 'DiZhu v11.9').replace('DiZhu_v11.8', 'DiZhu_v11.9')
    return h
