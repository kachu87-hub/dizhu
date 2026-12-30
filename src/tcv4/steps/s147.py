# v14.7：下一步 124（魚道附掛工改用完整原圖幾何：多階迴轉、出口段、原圖視圖、原工具 28 列數量）（v147mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4


def apply(h):
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v147mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v14.6' in h
    h = h.replace('DiZhu v14.6', 'DiZhu v14.7')
    return h
