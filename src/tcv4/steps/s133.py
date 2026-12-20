# v13.3：88／87／89 號（護岸橫斷面照原工具斷面圖、B 型乾砌石、重力式／擋土牆細部、護岸高程基準）；注入 v133mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

R = [
    # 橫斷面畫面：B 類型式改疊原圖斷面圖（先畫外形，再疊原圖線條）
    ("if (R.T.orig && G.A) { const S = tcoSecPrims(R.T, R); tcoCanvas(S.O, (x, y) => [X(G.A(x)), Y(G.Z(y))], Math.abs(sx(1) - sx(0)) / 100, { lite: !isLarge }); }",
     "const V3 = typeof v133SecFor === 'function' ? v133SecFor(R) : null; if (!V3 && R.T.orig && G.A) { const S = tcoSecPrims(R.T, R); tcoCanvas(S.O, (x, y) => [X(G.A(x)), Y(G.Z(y))], Math.abs(sx(1) - sx(0)) / 100, { lite: !isLarge }); }"),
    ("    ctx.beginPath(); ctx.moveTo(X(B.e), Y(g.zc)); ctx.lineTo(X(B.a0b), Y(g.zc));",
     "    if (V3) tcoCanvas(V3.O, (u, v) => [X(R.e + u / 100), Y(g.zc + v / 100)], Math.abs(sx(1) - sx(0)) / 100, { lite: !isLarge });   // v13.3 原圖斷面圖\n    ctx.beginPath(); ctx.moveTo(X(B.e), Y(g.zc)); ctx.lineTo(X(B.a0b), Y(g.zc));"),
    # 橫斷面 DXF
    ("if (R.T.orig && g.G.A) { const S = tcoSecPrims(R.T, R); tcoDxf(D, S.O, (x, y) => [X(g.G.A(x)), Y(g.G.Z(y))], 0.01, 'REV_'); }",
     "const V3 = typeof v133SecFor === 'function' ? v133SecFor(R) : null; if (!V3 && R.T.orig && g.G.A) { const S = tcoSecPrims(R.T, R); tcoDxf(D, S.O, (x, y) => [X(g.G.A(x)), Y(g.G.Z(y))], 0.01, 'REV_'); }"),
    ("    D.line(X(B.e), Y(g.zc), 0, X(B.a0b), Y(g.zc), 0, 'REV_WALL', 8, 'DASHED');",
     "    if (V3) tcoDxf(D, V3.O, (u, v) => [X(R.e + u / 100), Y(g.zc + v / 100)], 0.01, 'REV_');   // v13.3 原圖斷面圖\n    D.line(X(B.e), Y(g.zc), 0, X(B.a0b), Y(g.zc), 0, 'REV_WALL', 8, 'DASHED');"),
    # 高程基準（固定高程）
    ("const R = B.R, zc = sec.desCenterZ, sg = rvSgS(sd)", "const R = B.R, zc = (typeof v133Zc === 'function' ? v133Zc(B.R, sec.desCenterZ) : sec.desCenterZ), sg = rvSgS(sd)"),
    ("return R ? (sec.desCenterZ + R.H).toFixed(2) : '—';", "return R ? ((typeof v133Zc === 'function' ? v133Zc(R, sec.desCenterZ) : sec.desCenterZ) + R.H).toFixed(2) : '—';"),
    ("return R ? (sec.desCenterZ + rvGeo(R, 0).zf).toFixed(2) : '—';", "return R ? ((typeof v133Zc === 'function' ? v133Zc(R, sec.desCenterZ) : sec.desCenterZ) + rvGeo(R, 0).zf).toFixed(2) : '—';"),
    ("R = rvAt(rv, q, 7), zd = getDesignZ(q);", "R = rvAt(rv, q, 7), zd = (typeof v133Zc === 'function' ? v133Zc(R, getDesignZ(q)) : getDesignZ(q));"),
    ("dzNoCode(T.note) : (T.note || '')}</div>", "dzNoCode(T.note) : (T.note || '')}</div>${typeof v133ZbHTML === 'function' ? v133ZbHTML(rv) : ''}"),
    # PC 打底：開挖底＝PC 底
    ("  G = G || rvGeo(R, zc); const zf = G.zf, aF0 = G.aF0, aB0 = G.aB0, ec = Math.max(R.ec, 1e-3)", "  G = G || rvGeo(R, zc); const zf = G.zfEx ?? G.zf, aF0 = G.aF0, aB0 = G.aB0, ec = Math.max(R.ec, 1e-3)"),
    ("  const zf = G.zf, aF0 = G.aF0, aB0 = G.aB0, ec = Math.max(R.ec, 1e-3);", "  const zf = G.zfEx ?? G.zf, aF0 = G.aF0, aB0 = G.aB0, ec = Math.max(R.ec, 1e-3);"),
    # 擋土牆安定檢核：PC 打底不算牆體
    ("q.m !== 'gravel' && q.pts && q.pts.length > 2", "q.m !== 'gravel' && q.m !== 'pc' && q.pts && q.pts.length > 2"),
]

def apply(h):
    for a, b in R:
        assert h.count(a) == 1, a[:60]
        h = h.replace(a, b)
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v133mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v13.2' in h
    h = h.replace('DiZhu v13.2', 'DiZhu v13.3')
    return h
