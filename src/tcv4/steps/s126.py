# v12.6：地形分析五項（127 號 N3～N7）：快速剖面、特徵線投影到縱斷、設計後地形線、水滴路徑、依特徵線放坡；注入 v126mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v126mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v12.5' in h
    h = h.replace('DiZhu v12.5', 'DiZhu v12.6')
    return h
