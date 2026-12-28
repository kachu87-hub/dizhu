# v14.2：下一步 112～114（階梯式固床工頂牆＝溢洪口高、魚道底接護岸基礎頂、丁壩開挖）（v142mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4


def apply(h):
    a = "title: '階梯式固床工標準圖', H: __H, model: P => MODEL(P)"
    assert h.count(a) == 1
    h = h.replace(a, "title: '階梯式固床工標準圖', H: __H, model: P => MODEL(typeof v142StepTop === 'function' ? v142StepTop(P) : P)")
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v142mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v14.1' in h
    h = h.replace('DiZhu v14.1', 'DiZhu v14.2')
    return h
