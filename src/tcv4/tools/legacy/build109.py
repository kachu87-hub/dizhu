import os
D=os.path.dirname(os.path.abspath(__file__))
src='/mnt/project-files/dizhu/DiZhu_v10.6.html'
if not os.path.exists(src): src='/mnt/project-files/dizhu/舊版/DiZhu_v10.6.html'
h=open(src,encoding='utf8').read()
k='\n\nfunction buildProfileModel()'
i=h.index(k)
h=h[:i]+'\n'+open(os.path.join(D,'v107mod.js'),encoding='utf8').read()+'\n'+open(os.path.join(D,'v109mod.js'),encoding='utf8').read()+'\n'+h[i:]
def rep(a,b,n=1):
    global h
    c=h.count(a); assert c==n,(a[:60],c); h=h.replace(a,b)
# B3 置中寫回控制點：誤差 > 5 cm 處補點（V109.cenTol，使用者確認 5 cm）
rep("for (let it = 0; it < 80; it++) { const P = keep.slice().sort((a, b) => a.s - b.s); let w = null, wd = V105.tol; pts.forEach(p => { if (keep.some(k => Math.abs(k.s - p.s) < V105.gap)) return;",
    "for (let it = 0, gp = V105.gap; it < 200; it++) { const P = keep.slice().sort((a, b) => a.s - b.s); let w = null, wd = V109.cenTol; pts.forEach(p => { if (keep.some(k => Math.abs(k.s - p.s) < gp)) return;")
rep("if (d > wd) { wd = d; w = p; } }); if (!w) break; keep.push(w); }\n      keep.sort((a, b) => a.s - b.s); rv.e0",
    "if (d > wd) { wd = d; w = p; } }); if (!w) { if (gp > 1) { gp = 1; continue; } break; } keep.push(w); }\n      keep.sort((a, b) => a.s - b.s); rv.e0")
# B3 補：取樣改 1 m；超出新中心線範圍的點剔除，端點以法線與舊趾線交點補
rep("const n = Math.max(2, Math.ceil((L.b - L.a) / 2));\n      for (let k = 0; k <= n; k++) { const s = L.a + (L.b - L.a) * k / n, base = rvERaw(rv, s, ed(s)) - rvWiden(rv, s); pts.push(v105CenOld(",
    "const n = Math.max(2, Math.ceil(L.b - L.a));\n      for (let k = 0; k <= n; k++) { const s = L.a + (L.b - L.a) * k / n, base = rvERaw(rv, s, ed(s)) - rvWiden(rv, s); pts.push(v105CenOld(")
rep("const pts = eNew.get(rv).map(([s, e, wx, wy]) => v105CenPt(rv, s, e, wx, wy, M)).sort((a, b) => a.s - b.s); if (pts.length < 2) return;",
    "const pts = v109CenClip(rv, eNew.get(rv), eNew.get(rv).map(([s, e, wx, wy]) => v105CenPt(rv, s, e, wx, wy, M)).sort((a, b) => a.s - b.s)); if (pts.length < 2) return;")
# ④側欄／專頁對照：專頁控制點列補「圖上加點」「平滑化」
rep('title="在目前橫斷面樁號加控制點，之後可在平面圖拖曳">＋ 於目前樁號加點</button>',
    'title="在目前橫斷面樁號加控制點，之後可在平面圖拖曳">＋ 於目前樁號加點</button> <button class="btn" style="padding:0 6px;" onclick="v109CpPickPg()" title="在平面圖點位置加控制點（點的位置＝新的牆線）">＋ 圖上加點</button> <button class="btn" style="padding:0 6px;" onclick="v105Smooth()" title="控制點多、牆線折來折去時，重新取點讓牆線順">〰 平滑化</button>')
# B10 檢核清單擋土牆訊息依被動土壓勾選
rep("擋土牆穩定檢核不符合：${bad}（未計前方被動土壓，偏保守）","擋土牆穩定檢核不符合：${bad}${v107PP(rv) ? '（已計入前方被動土壓）' : '（未計前方被動土壓，偏保守）'}")
n=h.count('DiZhu v10.6'); h=h.replace('DiZhu v10.6','DiZhu v10.9').replace('<title>DiZhu_v10.6','<title>DiZhu_v10.9')
open(os.path.join(D,'DiZhu_v10.9.html'),'w',encoding='utf8').write(h)
print('ok',n,len(h))
