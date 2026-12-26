# v13.7：177 壩下游附屬構造沿中心線＋護坦材料／巨石；178 第 1 組＋L1 緩和曲線（v137mod.js）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

R = [
    # X3 表頭避讓
    ("const lbl = `樁號: ${sec.staLabel}`; ctx.fillText(lbl, bx + 8, by + 16);",
     "const _h7 = v137Hdr(sec, bw, isLarge, ppm), lbl = _h7.lbl; ctx.fillText(lbl, bx + 8, by + 16);"),
    ("const info = `GL=${sec.groundCenter.toFixed(2)}  DL=${sec.desCenterZ.toFixed(2)}  ${dzSecCFtxt(sec, '㎡')}`;\n  ctx.fillStyle = '#cbd5e1'; ctx.font = isLarge ? '12px \"JetBrains Mono\"' : '10px \"JetBrains Mono\"';",
     "const info = _h7.info;\n  ctx.fillStyle = '#cbd5e1'; ctx.font = _h7.ifont;"),
    # X1 矩陣有區帶時每頁最多 3 列
    ('const rows = Math.min(4, Math.ceil(secs.length / cols));', 'const rows = Math.min(v137BandRows().length ? 3 : 4, Math.ceil(secs.length / cols));'),
    # X1 全圖 DXF 橫斷面區帶
    ('const PADL = 5, PADR = 2, PADT = 7, PADB = 3.2, GAP = 6, COLS = 3, TH = 0.5;',
     'const PADL = 5, PADR = 2, PADT = 7, PADB = 3.2 + v137BandDx(), GAP = 6, COLS = 3, TH = 0.5;'),
    ("    rvDxfCross(D, sec, sx, sy, TH);\n    (sec.gv || []).forEach(v =>",
     "    rvDxfCross(D, sec, sx, sy, TH); v137DxfBand(D, SS, r, sx, bx, by + 0.2, TH);\n    (sec.gv || []).forEach(v =>"),
    # L1 緩和曲線：曲線樁 TS／SC／MC／CS／ST
    ("          keyStations.push({ s: ip.bcSta, ptName: 'BC' + i, priority: 2, isCurveTick: true });",
     "          if (ip.spiral) { [[ip.bcSta, 'TS'], [ip.scSta, 'SC'], [ip.csSta, 'CS']].forEach(([q, t]) => keyStations.push({ s: q, ptName: t + i, priority: 2, isCurveTick: true })); keyStations.push({ s: ip.mcSta, ptName: 'MC' + i, priority: 2, isCurveTick: true }); keyStations.push({ s: ip.ecSta, ptName: 'ST' + i, priority: 2, isCurveTick: true }); continue; }\n          keyStations.push({ s: ip.bcSta, ptName: 'BC' + i, priority: 2, isCurveTick: true });"),
    ("(BP|EP|BC|MC|EC|BCC|ECC|BVC|EVC)", "(BP|EP|BC|MC|EC|BCC|ECC|BVC|EVC|TS|SC|CS|ST)"),
]

def apply(h):
    for a, b in R:
        n = h.count(a)
        assert n == 1, (n, a[:70])
        h = h.replace(a, b)
    i = h.rindex('</script>')
    add = open(os.path.join(D, 'v137mod.js'), encoding='utf8').read()
    h = h[:i] + '\n' + add + '\n' + h[i:]
    assert 'DiZhu v13.6' in h
    h = h.replace('DiZhu v13.6', 'DiZhu v13.7')
    return h
