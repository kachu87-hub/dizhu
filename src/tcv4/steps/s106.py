# 由 build106.py 轉成步驟函式（內容不變，只把讀檔／寫檔換成參數與回傳值）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    k='\n\nfunction buildProfileModel()'
    i=h.index(k)
    h=h[:i]+'\n'+open(os.path.join(D,'v106mod.js'),encoding='utf8').read()+'\n'+h[i:]
    n=h.count('DiZhu v10.5'); h=h.replace('DiZhu v10.5','DiZhu v10.6').replace('<title>DiZhu_v10.5','<title>DiZhu_v10.6')
    return h
