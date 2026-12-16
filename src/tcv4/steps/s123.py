# v12.3：特徵線約束三角網＋地形編輯＋最小化平坦區域（126／127 號）；注入 v123mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def rep(h, a, b):
    assert h.count(a) == 1, ('s123 anchor', a[:60], h.count(a))
    return h.replace(a, b)

def apply(h):
    # 重建三角網：先剝除／加入特徵線點，Delaunay 後強制約束邊、最小化平坦、邊界、重放編輯
    h = rep(h, 'function rebuildTIN() {\n', 'function rebuildTIN() {\n  try { v123Before(); } catch (e) { console.error(\'v123 before\', e); }\n')
    h = rep(h, '  state.triangles = finalTris;\n', '  state.triangles = finalTris;\n  try { v123After(hideSliver, minAngleDeg, userMaxEdge); } catch (e) { console.error(\'v123 after\', e); }\n')
    # 平面：特徵線點、加點不畫成測點
    h = rep(h, '    const p = state.points[i];\n    const sp = worldToScreen2D(p.x, p.y);', '    const p = state.points[i];\n    if (p.brk || p.n2) continue;\n    const sp = worldToScreen2D(p.x, p.y);')
    # 橫斷面：特徵線交點為取樣折點
    a = 'for (let k = 0; k <= numSamples; k++) offs.push(-halfL + ((halfL + halfR) * k) / numSamples);'
    h = rep(h, a, a + ' try { if (typeof v123SecOffs === \'function\') v123SecOffs(cx, cy, nx, ny, halfL, halfR).forEach(o => offs.push(o)); } catch (e) { }')
    # 匯入 DXF：測點（INSERT／高程文字）不再依網格抽稀（只去 5 cm 內重複），等高線點維持抽稀（126 號：路兩側測點被抽掉造成路面變斜）
    a = "    const key = `${gx}_${gy}`;\n    if (!gridMap.has(key)) {\n      gridMap.set(key, true);"
    b = "    const key = `${gx}_${gy}`;\n    const _sv = p.code !== 'CONT' && p.code !== 'DENS', _k5 = Math.round(p.x * 20) + '_' + Math.round(p.y * 20);\n    if (_sv ? !gridMap.has('s' + _k5) : !gridMap.has(key)) {\n      gridMap.set(key, true); if (_sv) gridMap.set('s' + _k5, true);"
    h = rep(h, a, b)
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v123mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v12.2', 'DiZhu v12.3')
    return h
