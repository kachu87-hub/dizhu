import os
D=os.path.dirname(os.path.abspath(__file__))
h=open('/mnt/project-files/dizhu/舊版/DiZhu_v10.4.html',encoding='utf8').read()
k='\n\nfunction buildProfileModel()'
i=h.index(k)
add='\n'+open(os.path.join(D,'v105mod.js'),encoding='utf8').read()+'\n'
h=h[:i]+add+h[i:]
R=[("if (nodes.some((n, i) => ps[i] && Math.abs(ps[i].sta - w.sta) < 3)) continue;","if (nodes.some((n, i) => ps[i] && Math.abs(ps[i].sta - w.sta) < v105IpGap(rNew))) continue;"),
 ("pts.push([s, Math.max(0.05, base + sg * (rvActive(rv.side, s) === rv ? dAt(s) : 0))]);","pts.push(v105CenOld(rv, s, base, Math.max(0.05, base + sg * (rvActive(rv.side, s) === rv ? dAt(s) : 0))));"),
 ("const pts = eNew.get(rv).map(([s, e]) => ({ s: M(s), e }));","const pts = eNew.get(rv).map(([s, e, wx, wy]) => v105CenPt(rv, s, e, wx, wy, M)).sort((a, b) => a.s - b.s);"),
 ("let w = null, wd = 0.02; pts.forEach(p => {","let w = null, wd = V105.tol; pts.forEach(p => { if (keep.some(k => Math.abs(k.s - p.s) < V105.gap)) return;")]
for a,b in R:
    assert h.count(a)==1,a
    h=h.replace(a,b)
n=h.count('DiZhu v10.4'); h=h.replace('DiZhu v10.4','DiZhu v10.5')
h=h.replace('<title>DiZhu_v10.4','<title>DiZhu_v10.5')
open(os.path.join(D,'DiZhu_v10.5.html'),'w',encoding='utf8').write(h)
print('ok',n,len(h))
