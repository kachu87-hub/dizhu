# 由 build111.py 轉成步驟函式（內容不變，只把讀檔／寫檔換成參數與回傳值）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    k = '\n\nfunction buildProfileModel()'
    i = h.index(k)
    h = h[:i] + '\n' + open(os.path.join(D, 'v111mod.js'), encoding='utf8').read() + '\n' + h[i:]
    def rep(a, b, n=1):
        nonlocal h
        c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
    # 坡度陰影：坡度分析開啟時依水保七級著色（只畫範圍內）
    rep("      const alpha = Math.min(0.55, (t.slope / 45) * 0.5 + 0.05);\n      ctx.fillStyle = `rgba(0, 240, 255, ${alpha.toFixed(2)})`;",
        "      ctx.fillStyle = v111SlpFill(t);")
    rep("  if (showSlope) {\n    for (const t of state.triangles) {", "  if (showSlope || (state.slp && state.slp.on)) {\n    for (const t of state.triangles) {")
    n = h.count('DiZhu v11.0'); h = h.replace('DiZhu v11.0', 'DiZhu v11.1').replace('<title>DiZhu_v11.0', '<title>DiZhu_v11.1')
    return h
