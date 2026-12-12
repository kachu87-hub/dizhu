# 由 build114.py 轉成步驟函式（內容不變，只把讀檔／寫檔換成參數與回傳值）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    def rep(a, b, n=1):
        nonlocal h
        c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
    rep("\nfunction stQty(st) {", "\nvar V114_EX0 = stExcav;   /* v11.4：原始（引擎）開挖，壩翼開挖差額用 */\nfunction stQty(st) {")
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v114mod.js'), encoding='utf8').read() + '\n' + h[i:]
    n = h.count('DiZhu v11.3'); h = h.replace('DiZhu v11.3', 'DiZhu v11.4').replace('<title>DiZhu_v11.3', '<title>DiZhu_v11.4')
    return h
