import os
D=os.path.dirname(os.path.abspath(__file__))
h=open('/mnt/project-files/dizhu/DiZhu_v10.3.html',encoding='utf8').read()
k='\n\nfunction buildProfileModel()'
i=h.index(k)
assert 5850000<i<5900000, i
add='\n'+open(os.path.join(D,'ormodK.js'),encoding='utf8').read()+'\n'+open(os.path.join(D,'v104mod.js'),encoding='utf8').read()+'\n'
h=h[:i]+add+h[i:]
n=h.count('DiZhu v10.3'); h=h.replace('DiZhu v10.3','DiZhu v10.4')
h=h.replace('<title>DiZhu_v10.3','<title>DiZhu_v10.4')
open(os.path.join(D,'DiZhu_v10.4.html'),'w',encoding='utf8').write(h)
print('ok',n,len(h))
