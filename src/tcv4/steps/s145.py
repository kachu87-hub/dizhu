# v14.5：下一步 120（魚道附掛工沿用原工具 54 欄＋專頁）、121（左右偏移 ◀▶ 跟畫面方向）、把手 hover 還原（v145mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4


def rep(h, a, b, n=1):
    c = h.count(a)
    assert c == n, (c, a[:90])
    return h.replace(a, b)


def apply(h):
    # 121：◀ ▶ 依橫斷面畫面方向，提示寫出岸別
    h = rep(h, '''onclick="stOffStep(-0.5)" title="往左岸 0.5 m">◀</button>''', '''onclick="stOffStep(-0.5,1)" title="${v145OffTip(-1)}">◀</button>''')
    h = rep(h, '''onclick="stOffStep(0.5)" title="往右岸 0.5 m">▶</button>''', '''onclick="stOffStep(0.5,1)" title="${v145OffTip(1)}">▶</button>''')
    h = rep(h, "${stFld('p.off', '<b>左右偏移 off</b>（＋右岸，面向下游）', 0.1, 70)}", "${stFld('p.off', '<b>左右偏移 off</b>（＋右岸，面向下游）' + v145OffNote(), 0.1, 70)}")
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v145mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v14.4' in h
    h = h.replace('DiZhu v14.4', 'DiZhu v14.5')
    return h
