import os
D=os.path.dirname(os.path.abspath(__file__))
src='/mnt/project-files/dizhu/舊版/DiZhu_v10.5.html'
if not os.path.exists(src): src='/mnt/project-files/dizhu/舊版/DiZhu_v10.5.html'
h=open(src,encoding='utf8').read()
k='\n\nfunction buildProfileModel()'
i=h.index(k)
h=h[:i]+'\n'+open(os.path.join(D,'v106mod.js'),encoding='utf8').read()+'\n'+h[i:]
n=h.count('DiZhu v10.5'); h=h.replace('DiZhu v10.5','DiZhu v10.6').replace('<title>DiZhu_v10.5','<title>DiZhu_v10.6')
open(os.path.join(D,'DiZhu_v10.6.html'),'w',encoding='utf8').write(h)
print('ok',n,len(h))
