# v11.8（116 號）：注入 v118mod.js＋字串替換（每座數量格線表、橫斷面 m²／EL／材料引線、縱斷點名、詳圖範圍）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    def rep(a, b, n=1):
        nonlocal h
        c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
    def repline(prefix, new):   # 以行首前綴找到唯一一行，整行替換
        nonlocal h
        L = h.split('\n'); idx = [i for i, s in enumerate(L) if s.startswith(prefix)]
        assert len(idx) == 1, (prefix[:60], len(idx)); L[idx[0]] = new; h = '\n'.join(L)
    # P1：防砂壩、附屬構造、護岸標準圖的數量 → 格線表（項目｜計算式｜＝｜數量｜單位）
    repline("    q.rows.forEach(r => { T(qx, y, TH * 0.85, `${r.it}　${stf(r.v, r.u === '處' ? 0 : 2)} ${r.u}`, ST_SC.txt, 7,",
            "    y = v118QtyTable(P, qx, y, TH, q.rows);   // v11.8：格線數量表")
    repline("  (Q ? Q.rows : []).forEach(r => { T(qx, y, TH * 0.85, `${r.it}　${stf(r.v, r.u === '處' ? 0 : 2)} ${r.u}`, ST_SC",
            "  y = v118QtyTable(P, qx, y, TH, Q ? Q.rows : []);   // v11.8：格線數量表")
    repline("    qq.rows.forEach(r => { T(x, y, TH * 0.85, `${r.it}　${rvF(r.v, ['處', '支', '座'].includes(r.u) ? 0 : 2)} $",
            "    y = v118QtyTable(P, x, y, TH, qq.rows);   // v11.8：格線數量表")
    # P5：橫斷面挖填改標斷面積 m²（體積見數量總表）
    rep("pm.T(vx, ly0 + 2.2, 2.5, `挖方：${v2(E ? E.vc + E.vx : 0)}m3`, {}, 'SEC_TEXT'); pm.T(vx, ly0 - 1.2, 2.5, `填方：${v2(E ? E.vf + E.vk : 0)}m3`, {}, 'SEC_TEXT');",
        "pm.T(vx, ly0 + 2.2, 2.5, `挖方：${v2(E ? E.c + E.x : 0)} m²`, {}, 'SEC_TEXT'); pm.T(vx, ly0 - 1.2, 2.5, `填方：${v2(E ? E.f + E.k : 0)} m²`, {}, 'SEC_TEXT');")
    # P5：中心線標設計高
    rep("  // 尺寸（cm）\n  const cm = v => String(Math.round(v * 100)), ly = 'SEC_DIM';",
        "  pm.T(c0 + 0.8, ym(zc) + 0.8, 2.2, zc.toFixed(2), {}, 'SEC_TEXT');   // v11.8：中心線設計高\n  // 尺寸（cm）\n  const cm = v => String(Math.round(v * 100)), ly = 'SEC_DIM';")
    # P4：護岸引線第二行＝主材料
    rep("const lab = (g.R.T && g.R.T.label) || '護岸', xa = xm(sg * G.a0), ya = ym(g.B.zTop), x2 = xa - sg * 4, y2 = ya + 7, w = pkgTW(lab, 2.4) + 1;\n    pm.P([[xa, ya], [x2, y2], [x2 - sg * w, y2]], 'SEC_LEADER'); pm.T(sg > 0 ? x2 - w + 0.5 : x2 + 0.5, y2 + 0.6, 2.4, lab, {}, 'SEC_LEADER');",
        "const same = gL && gR && ((gL.R.T || {}).label === (gR.R.T || {}).label); if (same && sg < 0) return;   // v11.8：兩岸同型只標一次\n    const lab = ((g.R.T && g.R.T.label) || '護岸') + (same ? '（兩岸）' : ''), mat = v118MatLab(g), xa = xm(sg * G.a0), ya = ym(g.B.zTop), x2 = xa - sg * 4, y2 = ya + 7, w = Math.max(pkgTW(lab, 2.4), mat ? pkgTW(mat, 2.0) : 0) + 1;\n    pm.P([[xa, ya], [x2, y2], [x2 - sg * w, y2]], 'SEC_LEADER'); pm.T(sg > 0 ? x2 - w + 0.5 : x2 + 0.5, y2 + 0.6, 2.4, lab, {}, 'SEC_LEADER'); if (mat) pm.T(sg > 0 ? x2 - w + 0.5 : x2 + 0.5, y2 - 0.8, 2.0, mat, { valign: 't' }, 'SEC_LEADER');   // v11.8：材料")
    # P8：縱斷面樁號欄加註點名（BP、BC、MC、EC…）
    rep("} else show.forEach(i => { const s = secs[i], v = cell(r.key, s, i); if (v) pm.T(xo(s) + 1.0, yb + 1.2, pkgFit(v, 2.2, h - 2.4), v, { rot: 90 }, 'PROF_TABLE'); });",
        "} else show.forEach((i, j) => { const s = secs[i], v = cell(r.key, s, i); if (v) pm.T(xo(s) + 1.0, yb + 1.2, pkgFit(v, 2.2, h - 2.4), v, { rot: 90 }, 'PROF_TABLE');\n          if (r.key === 'sta' && /^(BP|EP|BC|MC|EC|BCC|ECC|BVC|EVC)\\d*$/i.test(s.ptName || '') && (j === 0 || xo(s) - xo(secs[show[j - 1]]) >= 4.6)) { const t = `(${s.ptName})`; pm.T(xo(s) - 1.4, yb + 1.2, pkgFit(t, 2.0, h - 2.4), t, { rot: 90 }, 'PROF_TABLE'); } });   // v11.8：點名")
    # P6：平面詳圖記下範圍（給全區平面畫索引框）
    rep("out.push({ kind: 'detail', title: `平面詳圖(", "out.push({ _rect: r, kind: 'detail', title: `平面詳圖(")
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v118mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v11.7', 'DiZhu v11.8').replace('<title>DiZhu_v11.7', '<title>DiZhu_v11.8')
    return h
