import os
D = os.path.dirname(os.path.abspath(__file__))
src = os.path.join(D, 'DiZhu_v11.5.html')
if not os.path.exists(src): src = '/mnt/project-files/dizhu/DiZhu_v11.5.html'
h = open(src, encoding='utf8').read()
i = h.rindex('</script>')
h = h[:i] + '\n' + open(os.path.join(D, 'v116mod.js'), encoding='utf8').read() + '\n' + h[i:]
n = h.count('DiZhu v11.5'); h = h.replace('DiZhu v11.5', 'DiZhu v11.6').replace('<title>DiZhu_v11.5', '<title>DiZhu_v11.6')
open(os.path.join(D, 'DiZhu_v11.6.html'), 'w', encoding='utf8').write(h)
print('ok116', n, len(h))
