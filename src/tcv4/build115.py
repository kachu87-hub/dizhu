import os, subprocess, sys
D = os.path.dirname(os.path.abspath(__file__))
subprocess.check_call([sys.executable, os.path.join(D, 'build114.py')])
h = open(os.path.join(D, 'DiZhu_v11.4.html'), encoding='utf8').read()
i = h.rindex('</script>')
h = h[:i] + '\n' + open(os.path.join(D, 'v115mod.js'), encoding='utf8').read() + '\n' + h[i:]
n = h.count('DiZhu v11.4'); h = h.replace('DiZhu v11.4', 'DiZhu v11.5').replace('<title>DiZhu_v11.4', '<title>DiZhu_v11.5')
open(os.path.join(D, 'DiZhu_v11.5.html'), 'w', encoding='utf8').write(h)
print('ok115', n, len(h))
