import os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
subprocess.check_call([sys.executable, os.path.join(D, 'build113.py')])
h = open(os.path.join(D, 'DiZhu_v11.3.html'), encoding='utf8').read()
def rep(a, b, n=1):
    global h
    c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
rep("\nfunction stQty(st) {", "\nvar V114_EX0 = stExcav;   /* v11.4：原始（引擎）開挖，壩翼開挖差額用 */\nfunction stQty(st) {")
i = h.rindex('</script>')
h = h[:i] + '\n' + open(os.path.join(D, 'v114mod.js'), encoding='utf8').read() + '\n' + h[i:]
n = h.count('DiZhu v11.3'); h = h.replace('DiZhu v11.3', 'DiZhu v11.4').replace('<title>DiZhu_v11.3', '<title>DiZhu_v11.4')
open(os.path.join(D, 'DiZhu_v11.4.html'), 'w', encoding='utf8').write(h)
print('ok114', n, len(h))
