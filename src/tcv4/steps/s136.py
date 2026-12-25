# v13.6：下一步 98（174 號方案 A）專頁三視圖（v136mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

R = [
    # 三視圖時現地窗是平面也不縮放字（原判斷 PG.view，三視圖 PG.view＝'TRI'）
    ("if (PG.on && PG.view !== '2D' && PG.view !== 'STD' && typeof v === 'string')",
     "if (PG.on && state.viewMode !== '2D' && PG.view !== 'STD' && typeof v === 'string')"),
]

def apply(h):
    for a, b in R:
        n = h.count(a)
        assert n == 1, (n, a[:70])
        h = h.replace(a, b)
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v136mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v13.5' in h
    h = h.replace('DiZhu v13.5', 'DiZhu v13.6')
    return h
