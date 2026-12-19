# v12.9：80 護岸位置自動只給擋土牆／切開不跳岸、81 斜斷面端點、82 新放結構物寬度依護岸；注入 v129mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    a = '<button class="btn" style="padding:0 6px;" onclick="stOffStep(0)" title="回到中心線">置中</button>'
    assert h.count(a) == 1, 'stOffStep(0)'
    h = h.replace(a, a + '<button class="btn" style="padding:0 6px;" onclick="v129FitBtn()" title="依此樁號兩岸護岸牆腳（沒有護岸的一岸用設計河寬一半）設定寬度並置中：固床工全長＝溪床寬＋兩岸各嵌入 2 m；防砂壩／副壩溢洪口不變、壩翼加長到護岸">📏 依溪床寬</button>')
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v129mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v12.8' in h
    h = h.replace('DiZhu v12.8', 'DiZhu v12.9')
    return h
