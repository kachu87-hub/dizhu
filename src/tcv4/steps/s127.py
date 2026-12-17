# v12.7：137 號不合理等高線過濾＋135 號新卡預設摺疊／左側面板鑽入式＋136 號縮放後彈出面板重新定位；注入 v127mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    # 74：坡度分析、特徵線、地形分析卡加入手風琴（acc），標題改走 clAccToggle
    rep = [
        ("box.id = 'v111slp'; box.className = 'sec-card folded';", "box.id = 'v111slp'; box.className = 'sec-card acc folded';"),
        ("box.id = 'v123card'; box.className = 'sec-card folded';", "box.id = 'v123card'; box.className = 'sec-card acc folded';"),
        ("box.id = 'v126card'; box.className = 'sec-card folded';", "box.id = 'v126card'; box.className = 'sec-card acc folded';"),
        ("box.className = 'sec-card' + (wasOpen ? '' : ' folded');", "box.className = 'sec-card acc' + (wasOpen ? '' : ' folded');"),
        ('''<div class="sec-title" style="cursor:pointer;" onclick="this.parentNode.classList.toggle('folded')"><span>📐 坡度分析''', '''<div class="sec-title" style="cursor:pointer;" onclick="v127TT(event,this)"><span>📐 坡度分析'''),
        ('''<div class="sec-title" style="cursor:pointer;" onclick="this.parentNode.classList.toggle('folded');V123.open=!this.parentNode.classList.contains('folded');"><span>〰 特徵線''', '''<div class="sec-title" style="cursor:pointer;" onclick="v127TT(event,this)"><span>〰 特徵線'''),
        ('''<div class="sec-title" style="cursor:pointer;" onclick="this.parentNode.classList.toggle('folded');V126.open=!this.parentNode.classList.contains('folded');"><span>📐 地形分析''', '''<div class="sec-title" style="cursor:pointer;" onclick="v127TT(event,this)"><span>📐 地形分析'''),
    ]
    for a, b in rep:
        assert h.count(a) == 1, a[:60]
        h = h.replace(a, b)
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v127mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v12.6' in h
    h = h.replace('DiZhu v12.6', 'DiZhu v12.7')
    return h
