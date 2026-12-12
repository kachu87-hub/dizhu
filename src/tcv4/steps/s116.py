# 由 build116.py 轉成步驟函式（內容不變，只把讀檔／寫檔換成參數與回傳值）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v116mod.js'), encoding='utf8').read() + '\n' + h[i:]
    n = h.count('DiZhu v11.5'); h = h.replace('DiZhu v11.5', 'DiZhu v11.6').replace('<title>DiZhu_v11.5', '<title>DiZhu_v11.6')
    return h
