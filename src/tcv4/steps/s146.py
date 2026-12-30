# v14.6：下一步 122（魚道槽底＝入口底高程＋斜率 S）、123（附掛工專頁內展開、重複提示、掛點只列型式有的）（v146mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4


def rep(h, a, b, n=1):
    c = h.count(a)
    assert c == n, (c, a[:90])
    return h.replace(a, b)


def apply(h):
    # 123a：附掛工容器在結構物專頁開著時改放專頁左欄，只列這座（隱藏列保留位置，v14.5 依序號找列）
    h = rep(h, "const host = document.getElementById('rvCard') || document.getElementById('tab-dn');",
            "const host = (typeof v146AttHost === 'function' && v146AttHost()) || document.getElementById('rvCard') || document.getElementById('tab-dn');")
    h = rep(h, "const rows = (state.att || []).map((a, i) => { const Q = v99Qty(a)",
            "const rows = (state.att || []).map((a, i) => { if (typeof v146AttHide === 'function' && v146AttHide(a)) return '<div style=\"display:none\"></div>'; const Q = v99Qty(a)")
    # 123c：掛點下拉只列這座有的
    h = rep(h, "sel(i, 'at', V99A.atSt, a.at, 100)", "sel(i, 'at', (typeof v146AtSt === 'function' ? v146AtSt(a) : V99A.atSt), a.at, 100)")
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v146mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v14.5' in h
    h = h.replace('DiZhu v14.5', 'DiZhu v14.6')
    return h
