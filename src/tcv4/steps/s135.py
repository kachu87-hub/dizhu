# v13.5：下一步 92～97（v135mod.js）；縮圖預先畫好表 v135thumbs.js（tools/gen_thumbs135.cjs 產生，沒有就執行時再畫）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

R = [
    # 94 B1：平面 DXF 護岸端頭收邊：三線點數不同時各取自己的首末點
    ("      D.poly([pc.toe[0], pc.top[0], pc.back[0]], 'REV_BACK', col); const n = pc.toe.length - 1; D.poly([pc.toe[n], pc.top[n], pc.back[n]], 'REV_BACK', col); });",
     "      { const E = v135Ends(pc); if (E.a.length > 1) D.poly(E.a, 'REV_BACK', col); if (E.b.length > 1) D.poly(E.b, 'REV_BACK', col); } });"),
    # 94 B2：全線數量總表件數用各段取整後的數量列加總；件數 0 位小數
    ("    const val = (t, k) => (k.k === 'EX' ? t.EX : k.k === 'BF' ? t.BF : k.k === 'nP' ? t.nP : k.k === 'nJ' ? t.nJ : k.k === 'nW' ? t.nW : (t.I[k.k] || 0));",
     "    const val = (t, k) => v135TotVal(t, k);"),
    ("${[T2[0], T2[1], TT].map(t => `<td style=\"text-align:right;\">${rvF(val(t, k), ['處', '支', '座'].includes(k.u) ? 0 : 1)}</td>`).join('')}",
     "${[T2[0], T2[1], TT].map(t => `<td style=\"text-align:right;\">${rvF(val(t, k), v135Dec(k.u, ['處', '支', '座'].includes(k.u) ? 0 : 1))}</td>`).join('')}"),
    ("${q.rows.map(r => `${r.it} <b>${rvF(r.v, ['處', '支', '座'].includes(r.u) ? 0 : (r.u === 'kg' ? 1 : 2))}</b> ${r.u}`).join('　')}",
     "${q.rows.map(r => `${r.it} <b>${rvF(r.v, v135Dec(r.u, ['處', '支', '座'].includes(r.u) ? 0 : (r.u === 'kg' ? 1 : 2)))}</b> ${r.u}`).join('　')}"),
    # 92：小預覽圖有標準圖斷面線時畫原圖線條、不畫計算外形
    ("  G.polys.forEach(pg => { const M = RV_MAT[pg.m] || RV_MAT.conc; c.fillStyle = M.f.replace(/0\\.\\d+\\)$/, '0.25)');",
     "  const V3w = v135WizSec(R); if (V3w) v135DrawO(c, V3w.O, (u, v) => [X(R.e + u / 100), Y(v / 100)], k / 100, thumb);\n  else G.polys.forEach(pg => { const M = RV_MAT[pg.m] || RV_MAT.conc; c.fillStyle = M.f.replace(/0\\.\\d+\\)$/, '0.25)');"),
    ("  c.strokeStyle = '#38bdf8'; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(X(x0), Y(0)); c.lineTo(X(R.e), Y(0));",
     "  if (!V3w) v135WizA(c, T, R, G, X, Y, thumb);\n  c.strokeStyle = '#38bdf8'; c.setLineDash([4, 3]); c.beginPath(); c.moveTo(X(x0), Y(0)); c.lineTo(X(R.e), Y(0));"),
    # 97 B5：橫斷單樁「右岸／面向上游」行避開圖框標題列
    ("y = typeof PG !== 'undefined' && PG.on ? 64 : 124;", "y = v135LblY(typeof PG !== 'undefined' && PG.on ? 64 : 124);"),
    # 97 B1：斷面樁號去重（同樁號有落差前／後一律保留）
    ("    const uniqueSta = [];\n    for (const st of allStations) {",
     "    const uniqueSta = [];\n    const v135U = typeof v135Unique === 'function' ? v135Unique(allStations) : null; if (v135U) uniqueSta.push(...v135U);\n    else for (const st of allStations) {"),
]

def apply(h):
    for a, b in R:
        n = h.count(a)
        assert n == 1, (n, a[:70])
        h = h.replace(a, b)
    i = h.rindex('</script>')
    add = ''
    th = os.path.join(D, 'v135thumbs.js')
    if os.path.exists(th):
        add += open(th, encoding='utf8').read() + '\n'
    add += open(os.path.join(D, 'v135mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v13.4' in h
    h = h.replace('DiZhu v13.4', 'DiZhu v13.5')
    return h
