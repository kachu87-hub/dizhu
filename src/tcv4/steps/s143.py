# v14.3：下一步 115（全寬固床工 stepgs／sgs2／tro／tzs 兩端逐高程貼護岸前緣）（v143mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4


def apply(h):
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v143mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v14.2' in h
    h = h.replace('DiZhu v14.2', 'DiZhu v14.3')
    return h
