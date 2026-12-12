# 由 build104.py 轉成步驟函式（內容不變，只把讀檔／寫檔換成參數與回傳值）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    k='\n\nfunction buildProfileModel()'
    i=h.index(k)
    assert 5850000<i<5900000, i
    add='\n'+open(os.path.join(D,'ormodK.js'),encoding='utf8').read()+'\n'+open(os.path.join(D,'v104mod.js'),encoding='utf8').read()+'\n'
    h=h[:i]+add+h[i:]
    n=h.count('DiZhu v10.3'); h=h.replace('DiZhu v10.3','DiZhu v10.4')
    h=h.replace('<title>DiZhu_v10.3','<title>DiZhu_v10.4')
    return h
