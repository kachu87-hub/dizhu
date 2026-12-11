import os
D=os.path.dirname(os.path.abspath(__file__))
# v10.8＝v10.7＋配筋使用者回覆（根入段、鋼筋等級），仍用 v107mod.js
src='/mnt/project-files/dizhu/DiZhu_v10.6.html'
if not os.path.exists(src): src='/mnt/project-files/dizhu/舊版/DiZhu_v10.6.html'
h=open(src,encoding='utf8').read()
k='\n\nfunction buildProfileModel()'
i=h.index(k)
h=h[:i]+'\n'+open(os.path.join(D,'v107mod.js'),encoding='utf8').read()+'\n'+h[i:]
n=h.count('DiZhu v10.6'); h=h.replace('DiZhu v10.6','DiZhu v10.8').replace('<title>DiZhu_v10.6','<title>DiZhu_v10.8')
open(os.path.join(D,'DiZhu_v10.8.html'),'w',encoding='utf8').write(h)
print('ok',n,len(h))
