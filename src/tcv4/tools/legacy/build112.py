import os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
subprocess.run([sys.executable, os.path.join(D, 'build111.py')], check=True)
h = open(os.path.join(D, 'DiZhu_v11.1.html'), encoding='utf8').read()
k = '\n\nfunction buildProfileModel()'
i = h.index(k)
h = h[:i] + '\n' + open(os.path.join(D, 'v112mod.js'), encoding='utf8').read() + '\n' + h[i:]
def rep(a, b, n=1):
    global h
    c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
# 壩卡片：淤砂區列
rep('        <div id="stElev" style="margin-top:4px;', '        <div id="v112Sed" style="margin-top:4px;font-size:10.5px;line-height:1.6;background:rgba(202,138,4,.07);border:1px solid rgba(202,138,4,.35);padding:4px 6px;border-radius:4px;"></div>\n        <div id="stElev" style="margin-top:4px;')
# 崩塌地平面：面狀工項文字改由 v112SlpPlan 畫（可拖曳、可引線）
rep("        if (!zoneDef) { txt(`${it.code}區 ${it.name},${slpQtyText(it, r)}`, s.x, y, col, true); y += 14; } if (r.el) txt(`EL=${Math.round(r.el.lo)}～${Math.round(r.el.hi)}m`, s.x, y, col);",
    "        /* v11.2：文字改由 v112SlpPlan 畫 */")
n = h.count('DiZhu v11.1'); h = h.replace('DiZhu v11.1', 'DiZhu v11.2').replace('<title>DiZhu_v11.1', '<title>DiZhu_v11.2')
open(os.path.join(D, 'DiZhu_v11.2.html'), 'w', encoding='utf8').write(h)
print('ok112', n, len(h))
