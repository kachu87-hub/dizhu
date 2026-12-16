# v12.2：更新回歸測試期望值（62 截斷改變）；注入 v122mod.js（V121.off 回歸比對開關，預設關）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v122mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v12.1', 'DiZhu v12.2').replace('DiZhu_v12.1', 'DiZhu_v12.2')
    return h
