# v12.0（下一步 59、60）：平面控制點不標文字、控制點表緊湊多欄；注入 v120mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    def rep(a, b, n=1):
        nonlocal h
        c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
    # 59：選取護岸時每個控制點畫大圓＋「控N 樁號 e=」標籤 → v120CpDraw（小空心點、太密只畫線、懸停／拖曳／表格選取才標）
    a = "if (sel) (rv.cps || []).forEach((c, k) => { const hp = rvCpPt(rv, c); if (!hp) return;"
    i = h.index(a); j = h.index("ctx.restore(); });", i) + len("ctx.restore(); });")
    assert h.count(a) == 1 and j - i < 800, j - i
    h = h[:i] + "if (sel) v120CpDraw(ctx, rv);   // v12.0：平面不標控制點文字" + h[j:]
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v120mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v11.9', 'DiZhu v12.0').replace('DiZhu_v11.9', 'DiZhu_v12.0')
    return h
