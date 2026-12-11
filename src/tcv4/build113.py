import os, sys
D = os.path.dirname(os.path.abspath(__file__))
src = '/mnt/project-files/dizhu/DiZhu_v11.2.html'
if not os.path.exists(src): src = '/mnt/project-files/dizhu/舊版/DiZhu_v11.2.html'
if os.path.exists(os.path.join(D, 'DiZhu_v11.2.html')): src = os.path.join(D, 'DiZhu_v11.2.html')
h = open(src, encoding='utf8').read()
k = '\n\nfunction buildProfileModel()'
i = h.index(k)
h = h[:i] + '\n' + open(os.path.join(D, 'v113mod.js'), encoding='utf8').read() + '\n' + h[i:]
def rep(a, b, n=1):
    global h
    c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
# ---------- 42 拆左右：曲型副壩翼牆頂寬 twt ----------
rep("P.WeR = P.WeL; }", "P.WeR = P.WeL; }\n    P.twtL = P.twt; P.twtR = (RR && RR.p_twtR !== undefined && RR.p_twtR !== null && RR.p_twtR !== '' && Number.isFinite(+RR.p_twtR)) ? +RR.p_twtR : P.twt; if (eq) P.twtR = P.twtL;   // v11.3：翼牆頂寬左右分開（舊檔無右值＝同左）")
rep("ta + P.twt)); P['dS1' + sd]", "ta + P['twt' + sd])); P['dS1' + sd]")
rep("function secWing(P, Hu) { const a = -P.Bw2 + P.mdn * P.Hw, b = P.Bw2 - P.mup * P.Hw, ta = a + P.mdn * Hu, tb = Math.max(ta + 10, Math.min(b, ta + P.twt));",
    "function secWing(P, Hu, tw) { const a = -P.Bw2 + P.mdn * P.Hw, b = P.Bw2 - P.mup * P.Hw, ta = a + P.mdn * Hu, tb = Math.max(ta + 10, Math.min(b, ta + (tw ?? P.twt)));")
rep("const parts = [key, fnd, Wl].concat(Hu > 0.5 ? [secWing(P, Hu)] : []);", "const parts = [key, fnd, Wl].concat(Hu > 0.5 ? [secWing(P, Hu, P['twt' + zn.sd])] : []);")
rep("addRB(rebar(secWing(P, HuAvg), wingL))", "addRB(rebar(secWing(P, HuAvg, (P.twtL * P.LwL + P.twtR * P.LwR) / Math.max(1e-9, P.LwL + P.LwR)), wingL))")
rep("secWing(P, Hu)", "secWing(P, Hu, P.HuL >= P.HuR ? P.twtL : P.twtR)", 3)
rep("Q('p_twt', '翼牆頂寬 (cm)',", "Q('p_twt', '翼牆頂寬（左；右翼在③左右壩翼）(cm)',")
# ---------- 42 拆左右：防砂壩修復 兩端平段 e、漸變段 g ----------
rep("const getParams = R => { const P = {}; S.PR.forEach(q => { const v = n(R || {}, q.k); P[q.k.slice(2)] = q.opt ? +v : v; }); return P; };",
    "const getParams = R => { const P = {}; S.PR.forEach(q => { const v = n(R || {}, q.k); P[q.k.slice(2)] = q.opt ? +v : v; }); Object.keys(R || {}).forEach(k => { if (/^p_\\w+R$/.test(k) && !S.PR.some(q => q.k === k) && R[k] !== '' && R[k] !== null && Number.isFinite(+R[k])) P[k.slice(2)] = +R[k]; }); return P; };   // v11.3：拆左右新增的右側鍵")
rep("const B = P.B, e = Math.min(P.e, B / 2), g = Math.max(0, Math.min(P.g, B / 2 - e)), c = Math.max(0, B - 2 * e - 2 * g), t = P.t, cv = P.cv;\n    const fr = x => { const u = Math.min(x, B - x); return u <= e ? 0 : (u >= e + g || g <= 0 ? 1 : (u - e) / g); };",
    "const B = P.B, eQL = Math.min(P.e, B / 2), eQR = Math.min(P.eR ?? P.e, B / 2), gQL = Math.max(0, Math.min(P.g, B / 2 - eQL)), gQR = Math.max(0, Math.min(P.gR ?? P.g, B / 2 - eQR)), e = eQL, g = gQL, c = Math.max(0, B - eQL - eQR - gQL - gQR), t = P.t, cv = P.cv;   // v11.3：左右分開\n    const fr = x => { const lf = x <= B / 2, u = lf ? x : B - x, E = lf ? eQL : eQR, G = lf ? gQL : gQR; return u <= E ? 0 : (u >= E + G || G <= 0 ? 1 : (u - E) / G); };")
rep("const segX = [0, e, e + g, e + g + c, B - e, B], segL = [e, g, c, g, e];\n    const crestPts = [0, e, e + g, B - e - g, B - e, B].map(x => [x, crest(x)]);",
    "const segX = [0, eQL, eQL + gQL, eQL + gQL + c, B - eQR, B], segL = [eQL, gQL, c, gQR, eQR];\n    const crestPts = [0, eQL, eQL + gQL, B - eQR - gQR, B - eQR, B].map(x => [x, crest(x)]);")
rep("const Vsec = 2 * (e / 100) * A1 + 2 * (g / 100) * (A1 + A2) / 2 + (c / 100) * A2;", "const Vsec = ((eQL + eQR) / 100) * A1 + ((gQL + gQR) / 100) * (A1 + A2) / 2 + (c / 100) * A2;   // v11.3 左右分開")
rep("const Atop = 2 * (e / 100) * P.bt1 / 100 + 2 * (g / 100) * (P.bt1 + P.bt2) / 200 + (c / 100) * P.bt2 / 100;", "const Atop = ((eQL + eQR) / 100) * P.bt1 / 100 + ((gQL + gQR) / 100) * (P.bt1 + P.bt2) / 200 + (c / 100) * P.bt2 / 100;")
rep("`2×${M(e)}×${F(A1, 3)} ＋ 2×${M(g)}×(${F(A1, 3)}＋${F(A2, 3)})/2 ＋ ${M(c)}×${F(A2, 3)}", "`${eQL === eQR ? '2×' + M(e) : '(' + M(eQL) + '＋' + M(eQR) + ')'}×${F(A1, 3)} ＋ ${gQL === gQR ? '2×' + M(g) : '(' + M(gQL) + '＋' + M(gQR) + ')'}×(${F(A1, 3)}＋${F(A2, 3)})/2 ＋ ${M(c)}×${F(A2, 3)}")
rep("function gen(k, R) { const g = G[k], P = Object.assign({}, g.P0); Object.keys(g.P0).forEach(q => { if (R && R[q] !== undefined && R[q] !== '' && Number.isFinite(+R[q])) P[q] = +R[q]; });",
    "function gen(k, R) { const g = G[k], P = Object.assign({}, g.P0); Object.keys(g.P0).forEach(q => { if (R && R[q] !== undefined && R[q] !== '' && Number.isFinite(+R[q])) P[q] = +R[q]; }); Object.keys(R || {}).forEach(q => { if (!(q in g.P0) && /^[a-z]\\w*R$/.test(q) && (q.slice(0, -1) in g.P0) && R[q] !== null && R[q] !== '' && Number.isFinite(+R[q])) P[q] = +R[q]; }); /* v11.3：拆左右的右側鍵 */")
# ---------- 42 一般固床工：卡片打開 r1～r4 ----------
rep("(isSill ? ['ns', 'r5'].includes(q[0]) : (q[0] !== 'ns' && q[0] !== 'wh'))", "(isSill ? ['r1', 'rs', 'r2', 'r3', 'r4', 'ns', 'r5'].includes(q[0]) : (q[0] !== 'ns' && q[0] !== 'wh'))")
rep("hd('wing', isSill ? '③ 左右端面（梯形，左右各自）' : '③ 左右壩翼')", "hd('wing', isSill ? '③ 左右壩翼／端面（左右各自）' : '③ 左右壩翼')")
n = h.count('DiZhu v11.2'); h = h.replace('DiZhu v11.2', 'DiZhu v11.3').replace('<title>DiZhu_v11.2', '<title>DiZhu_v11.3')
open(os.path.join(D, 'DiZhu_v11.3.html'), 'w', encoding='utf8').write(h)
print('ok113', n, len(h))
