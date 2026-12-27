# v14.0：104 石樑原尺寸複製排滿、105 階梯式固床工兩端貼護岸、106 丁壩貼護岸基礎、107 魚道貼牆腳（v140mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

# ---------------- 104 石樑固床工 r0607：石塊原尺寸，主力石置中、副力石／從力石貼兩岸，中間照原圖連結石群間距複製排滿 ----------------
LAY = r'''
  // v14.0（104）：石塊一律原尺寸，不隨溪床寬拉寬。主力石置中；副力石、從力石（與其外側墊石）整組平移到兩岸；
  // 主～副之間的連結石群（連結石＋其範圍內的墊石／間隙石）依原圖群寬為間距複製排滿（無條件進位，超過副力石的不畫）。
  // 回傳 { role, closed, pts }，pts 為原圖座標（m）平移後的值；平面圖原圖比例與正面圖不同，k＝平面→正面比例。
  function __r607Lay(v, P) {
    const R = RAW_DXF_VIEWS[v], x0 = R.x0, k = v === 'plan' ? 0.593 : 1, out = [];
    const cx = s => s.pts.reduce((t, p) => t + p[0], 0) / s.pts.length * 100 - x0 * 100;
    const SP = R.splines.map(s => ({ s, c: cx(s) })), ext_ = {};
    [-1, 1].forEach(sg => {
      const Wh = sg < 0 ? (P.WhL ?? P.W_bed / 2) : (P.WhR ?? P.W_bed / 2), mine = SP.filter(o => (o.c < 0 ? -1 : 1) === sg);
      let base = 0; mine.forEach(o => o.s.pts.forEach(p => { base = Math.max(base, Math.abs(p[0] * 100 - x0 * 100)); }));   // 原圖該側最外緣
      const ext = Wh / k - base; ext_[sg] = ext;
      const conn = mine.filter(o => o.s.role === 'conn');
      let inner = Infinity, outer = 0; conn.forEach(o => o.s.pts.forEach(p => { const a = Math.abs(p[0] * 100 - x0 * 100); inner = Math.min(inner, a); outer = Math.max(outer, a); }));
      const pitch = outer - inner, n = ext > 0 && pitch > 1 ? Math.ceil(ext / pitch - 1e-6) : 0, lim = outer + ext;
      const put = (s, dx) => out.push({ role: s.role, closed: s.closed, pts: s.pts.map(p => [p[0] + dx / 100, p[1]]) });
      mine.forEach(o => {
        const a = Math.abs(o.c), end = /^(sub|minor)/.test(o.s.role) || a >= outer;
        if (end) put(o.s, sg * ext);
        else if (a < inner) put(o.s, 0);
        else for (let i = 0; i <= n; i++) { if (a + i * pitch < lim - 1e-6) put(o.s, sg * i * pitch); }
      });
    });
    out.shift = x => { const a = Math.abs(x * 100 - x0 * 100), sg = x * 100 - x0 * 100 < 0 ? -1 : 1;
      return a >= (v === 'plan' ? 470 : 200) ? x + sg * ext_[sg] / 100 : x; };
    return out;
  }
'''
R104 = [
    ('  function __sx(dx, P) { return dx < 0 ? dx * P.fL : dx * P.fR; }',
     '  function __sx(dx, P) { return dx < 0 ? dx * P.fL : dx * P.fR; }' + LAY),
    ('  RAW_DXF_VIEWS.front.splines.forEach(sp => {', '  __r607Lay(\'front\', P).forEach(sp => {'),
    ('      frOx + __sx((p[0] - RAW_DXF_VIEWS.front.x0) * 100 * kxFr, P),', '      frOx + (p[0] - RAW_DXF_VIEWS.front.x0) * 100,'),
    ('  RAW_DXF_VIEWS.plan.centerLines.forEach(cl => {', '  const __LP = __r607Lay(\'plan\', P);\n  RAW_DXF_VIEWS.plan.centerLines.map(cl => cl.map(q => [__LP.shift(q[0]), q[1]])).forEach(cl => {'),
    ('    const p1 = [plOx + __sx((cl[0][0] - RAW_DXF_VIEWS.plan.x0) * 100 * kxPl, P), plOy + (cl[0][1] - RAW_DXF_VIEWS.plan.y0) * 100 * kyPl];\n'
     '    const p2 = [plOx + __sx((cl[1][0] - RAW_DXF_VIEWS.plan.x0) * 100 * kxPl, P), plOy + (cl[1][1] - RAW_DXF_VIEWS.plan.y0) * 100 * kyPl];',
     '    const p1 = [plOx + (cl[0][0] - RAW_DXF_VIEWS.plan.x0) * 100, plOy + (cl[0][1] - RAW_DXF_VIEWS.plan.y0) * 100 * kyPl];\n'
     '    const p2 = [plOx + (cl[1][0] - RAW_DXF_VIEWS.plan.x0) * 100, plOy + (cl[1][1] - RAW_DXF_VIEWS.plan.y0) * 100 * kyPl];'),
    ('  RAW_DXF_VIEWS.plan.splines.forEach(sp => {', '  __LP.forEach(sp => {'),
    ('      plOx + __sx((p[0] - RAW_DXF_VIEWS.plan.x0) * 100 * kxPl, P),', '      plOx + (p[0] - RAW_DXF_VIEWS.plan.x0) * 100,'),
    # 本系統視圖：石塊原尺寸（正面 1 cm＝1 cm；平面原圖比例 0.593），中心＝左右分界（V107LR 會再減 (l−r)/2，這裡先加回）
    ("      elev: sltTf(F, ([x, y]) => [(x - (fb.x0 + fb.x1) / 2) * fx, (y - fb.y1) * fz]),\n"
     "      plan: sltTf(Pl, ([x, y]) => [-(y - pcy) * 0.01 / (L.kyPl || 1), (x - pcx) * e.w / ((pb.x1 - pb.x0) || 1)]) }; }",
     "      elev: sltTf(F, ([x, y]) => [(x - L.frOx) * 0.01 + dLR, (y - fb.y1) * fz]),\n"
     "      plan: sltTf(Pl, ([x, y]) => [-(y - pcy) * 0.00593 / (L.kyPl || 1), (x - L.plOx) * 0.00593 + dLR]) }; }"),
    ("const F = sltPick(O, [mx1, my2, mx2, 1e9], o => o.ly === '塊石'), fb = sltBB(F), fx = e.w / ((fb.x1 - fb.x0) || 1),",
     "const wL = P.WhL ?? P.W_bed / 2, wR = P.WhR ?? P.W_bed / 2, F = sltPick(O, [L.frOx - wL - 60, my2, L.frOx + wR + 60, 1e9], o => o.ly === '塊石'), fb = sltBB(F), dLR = (wL - wR) / 200,"),
    ("    const Pl = sltPick(O, [mx2, -1e9, 1e9, 1e9], o => o.ly === '塊石'), pb = sltBB(Pl),",
     "    const Pl = sltPick(O, [L.plOx - wL / 0.593 - 60, -1e9, 1e9, 1e9], o => o.ly === '塊石'), pb = sltBB(Pl),"),
]

# ---------------- 105 階梯式固床工 stf：兩端依護岸前緣（牆面＋基礎前緣）逐高程裁切（P.__xe 由 v140mod.js 提供，無則照原圖斜邊） ----------------
R105 = [
    ("    const oL = Math.min(segs[0].w - 10, segs[0].w - P.bL), oR = Math.min(segs[ns - 1].w - 10, segs[ns - 1].w - P.bR), /* 負值＝往下游放寬 */ kL = oL / Hs, kR = oR / Hs, xl = y => kL * (Hs - y), xr = y => Wt - kR * (Hs - y);",
     "    const XE = P.__xe && P.__xe.L && P.__xe.R && P.__xe.L.length > 1 && P.__xe.R.length > 1 ? P.__xe : null, xeI = (A, y) => { if (y <= A[0][0]) return A[0][1]; for (let i = 1; i < A.length; i++) if (y <= A[i][0]) { const a = A[i - 1], b = A[i]; return b[0] - a[0] < 1e-9 ? b[1] : a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]); } return A[A.length - 1][1]; };   // v14.0：兩端貼護岸（[y, 內縮 cm]，y 由下而上）\n"
     "    const oL = XE ? xeI(XE.L, 0) : Math.min(segs[0].w - 10, segs[0].w - P.bL), oR = XE ? xeI(XE.R, 0) : Math.min(segs[ns - 1].w - 10, segs[ns - 1].w - P.bR), /* 負值＝往下游放寬 */ kL = oL / Hs, kR = oR / Hs, xl = XE ? y => xeI(XE.L, y) : y => kL * (Hs - y), xr = XE ? y => Wt - xeI(XE.R, y) : y => Wt - kR * (Hs - y);"),
    ("      const out = [E(0, Hs), E(Wt, Hs), E(xr(-Tf), -Tf), E(xl(-Tf), -Tf)];",
     "      const out = XE ? [E(0, Hs), ...XE.R.slice().reverse().map(([y, v]) => E(Wt - v, y)), ...XE.L.slice(0, -1).map(([y, v]) => E(v, y))] : [E(0, Hs), E(Wt, Hs), E(xr(-Tf), -Tf), E(xl(-Tf), -Tf)];"),
    ("      const out = [Pl(0, 0), Pl(Wt, 0), Pl(Wt, Lp), Pl(xEdgeR(Lt), Lt), Pl(xEdgeL(Lt), Lt), Pl(0, Lp)];",
     "      const pe = (A, r) => [[0, xeI(A, 0)], ...A.filter(q => q[0] > 1e-6)].map(([y, v]) => Pl(r ? Wt - v : v, Lt - Math.min(y, Hs) * Lst / Hs));\n"
     "      const out = XE ? [Pl(0, 0), Pl(Wt, 0), ...pe(XE.R, 1).reverse(), ...pe(XE.L, 0)] : [Pl(0, 0), Pl(Wt, 0), Pl(Wt, Lp), Pl(xEdgeR(Lt), Lt), Pl(xEdgeL(Lt), Lt), Pl(0, Lp)];"),
    ("    const edgeL = z => kL * (Hs - z), edgeR = z => Wt - kR * (Hs - z);",
     "    const edgeL = z => xl(z), edgeR = z => xr(z);"),
    ("    if (kL >= 0) { Fb.push([0, Hs], [edgeL(zb0), zb0]); Ft.push([0, Hs]); } else { Fb.push([edgeL(zb0), zb0]); Ft.push([edgeL(zb0), zb0], [0, Hs]); }",
     "    if (XE) { XE.L.slice().reverse().forEach(([y, v]) => { if (y >= zb0 - 1e-6) Fb.push([v, y]); }); XE.R.forEach(([y, v]) => { if (y >= zb0 - 1e-6) Fb.push([Wt - v, y]); }); Ft.push([0, Hs], [Wt, Hs]); }\n"
     "    else if (kL >= 0) { Fb.push([0, Hs], [edgeL(zb0), zb0]); Ft.push([0, Hs]); } else { Fb.push([edgeL(zb0), zb0]); Ft.push([edgeL(zb0), zb0], [0, Hs]); }"),
    ("    if (kR >= 0) { Fb.push([edgeR(zb0), zb0], [Wt, Hs]); Ft.push([Wt, Hs]); } else { Fb.push([edgeR(zb0), zb0]); Ft.push([Wt, Hs], [edgeR(zb0), zb0]); }",
     "    if (XE) { } else if (kR >= 0) { Fb.push([edgeR(zb0), zb0], [Wt, Hs]); Ft.push([Wt, Hs]); } else { Fb.push([edgeR(zb0), zb0]); Ft.push([Wt, Hs], [edgeR(zb0), zb0]); }"),
    # 兩端貼護岸時，端部切片加密（每 5 cm），正視外形才貼得準
    ("    try { const Y = v100StfLay(g.P); Y.segs.forEach(s => [s.x0, s.x1, s.x1 + Y.tw].forEach(y => { if (y > g.y0 && y < g.y1) ys.push(y); })); } catch (e) { }",
     "    try { const Y = v100StfLay(g.P); Y.segs.forEach(s => [s.x0, s.x1, s.x1 + Y.tw].forEach(y => { if (y > g.y0 && y < g.y1) ys.push(y); })); } catch (e) { }\n"
     "    try { const X = typeof V140 !== 'undefined' && V140.xe; if (X) { const Y = v100StfLay(g.P), mL = Math.max(...X.L.map(q => q[1])), mR = Math.max(...X.R.map(q => q[1])), add = y => { if (y > g.y0 && y < g.y1) ys.push(y); }; for (let y = 0; y <= mL + 5; y += 5) add(y); for (let y = Y.Wt - mR - 5; y <= Y.Wt; y += 5) add(y); } } catch (e) { }"),
]

# ---------------- 106 數量卡：無混凝土時顯示主材料 ----------------
R106 = [
    ("set('qty', q ? `混凝土 ${stf(q.V)} m³｜開挖 ${stf(q.ex)} m³` : '');",
     "set('qty', q ? `${typeof v140Mat === 'function' ? v140Mat(q, stf) : '混凝土 ' + stf(q.V) + ' m³'}｜開挖 ${stf(q.ex)} m³` : '');"),
    ('      <div class="pg-ln">混凝土 ${f(q.V)} m³｜開挖 ${f(q.ex)} m³</div>',
     '      <div class="pg-ln">${typeof v140Mat === \'function\' ? v140Mat(q, f) : \'混凝土 \' + f(q.V) + \' m³\'}｜開挖 ${f(q.ex)} m³</div>'),
]


def apply(h):
    for a, b in R104 + R105 + R106:
        n = h.count(a)
        assert n == 1, (n, a[:90])
        h = h.replace(a, b)
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v140mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v13.9' in h
    h = h.replace('DiZhu v13.9', 'DiZhu v14.0')
    return h
