# v12.1（下一步 61、62）：曲型副壩／原圖壩依護岸實際位置截斷、控制點表 e－樁號折線圖；注入 v121mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v121mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v12.0', 'DiZhu v12.1').replace('DiZhu_v12.0', 'DiZhu_v12.1')
    return h
