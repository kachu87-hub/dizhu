# v13.1：148 號第二版（壩與固床工 B／C 項平縱橫比照標準圖）；注入 v131mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def rep(h, a, b):
    assert h.count(a) == 1, a[:60]
    return h.replace(a, b)

def apply(h):
    # 畫面／DXF 改用顯示圖元（V.dplan／dsect／delev；沒有時用原本的）
    h = rep(h, "sltPaintPrims(V.plan, map, { lw: i === state.structSel ? 1.6 : 1.2 });", "sltPaintPrims(V.dplan || V.plan, map, { lw: i === state.structSel ? 1.6 : 1.2 });")
    h = rep(h, "const pl = stPlace(st); sltPaintPrims(V.sect, ([u, z]) =>", "const pl = stPlace(st); sltPaintPrims(V.dsect || V.sect, ([u, z]) =>")
    h = rep(h, "const V = sltViews(st); if (V && V.elev) sltPaintPrims(V.elev, map,", "const V = sltViews(st); if (V && V.elev) sltPaintPrims(V.delev || V.elev, map,")
    h = rep(h, "sltDxfPrims(D, V.plan, ([u, x]) => stWorld(st, u, x), 'STRUCT_PLAN', 30);", "sltDxfPrims(D, V.dplan || V.plan, ([u, x]) => stWorld(st, u, x), 'STRUCT_PLAN', 30);")
    h = rep(h, "const pl = stPlace(st); sltDxfPrims(D, V.sect, ([u, z]) =>", "const pl = stPlace(st); sltDxfPrims(D, V.dsect || V.sect, ([u, z]) =>")
    h = rep(h, "if (V && V.elev) sltDxfPrims(D, V.elev, map, 'STRUCT_ELEV', 30);", "if (V && V.elev) sltDxfPrims(D, V.delev || V.elev, map, 'STRUCT_ELEV', 30);")
    # 參數反亮：顯示圖元也認得，比對時用同一套顯示圖元
    a = "const vn = A === V.plan ? 'plan' : A === V.sect ? 'sect' : A === V.elev ? 'elev' : null;"
    assert h.count(a) == 2
    h = h.replace(a, "const vn = A === V.plan || A === V.dplan ? 'plan' : A === V.sect || A === V.dsect ? 'sect' : A === V.elev || A === V.delev ? 'elev' : null;")
    a = "if (!V0 || !V1 || !V0[vn] || !V1[vn]) continue; out = v102Diff(V0[vn], V1[vn]);"
    assert h.count(a) == 2
    h = h.replace(a, "if (!V0 || !V1 || !V0[vn] || !V1[vn]) continue; out = v102Diff(V0['d' + vn] || V0[vn], V1['d' + vn] || V1[vn]);")
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v131mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v13.0', 'DiZhu v13.1')
    return h
