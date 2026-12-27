# v14.1：下一步 108～111（丁壩放法、魚道翻面、壩翼斷面接本體、表格不跳動）（v141mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4


def apply(h):
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v141mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v14.0' in h
    h = h.replace('DiZhu v14.0', 'DiZhu v14.1')
    return h
