# v13.2：148 號第三版（排水溝平面細節、縱斷溝頂／基礎底、工項清單縮圖一律斷面圖）；注入 v132mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v132mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v13.1' in h
    h = h.replace('DiZhu v13.1', 'DiZhu v13.2')
    return h
