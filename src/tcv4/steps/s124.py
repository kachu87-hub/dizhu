# v12.4：63 DXF 既有擋土牆、67 橫斷文字、66 平面詳圖跨框、65＋68 出圖縮頁、64 匯出 HEC-RAS；注入 v124mod.js
import os, re
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def rep(h, a, b, n=1):
    assert h.count(a) == n, ('s124 anchor', a[:70], h.count(a))
    return h.replace(a, b)

def cut(h, a, z, b):
    """把從 a 開始到第一個 z（含）的整段換成 b；a 須唯一"""
    assert h.count(a) == 1, ('s124 cut', a[:70], h.count(a))
    i = h.index(a); j = h.index(z, i) + len(z)
    return h[:i] + b + h[j:]

V124_FFD = """  const sheets = [], fit = [];
  units.forEach(u => { const w = u.x1 - u.x0, h = u.y1 - u.y0;
    if (w > UW + 1e-6 || h > UH + 1e-6) { const f = pkgFitScale(u, 0), F = pkgFrameAt(u, f.S); sheets.push({ S: f.S, F, parts: u.cs.map(c => ({ X, ents: c.E, dx: 0, dy: 0 })), own: true }); return; }
    fit.push({ u, w, h }); });
  v124Shelf(fit, UW, UH, gap).forEach(P => { const sh = { S, parts: [] }; sheets.push(sh); P.items.forEach(t => { const dx = ux0 + t.x - t.u.u.x0, dy = uy1 - t.y - t.u.u.y1; t.u.u.cs.forEach(c => sh.parts.push({ X, ents: c.E, dx, dy })); }); });
"""

def apply(h):
    # 63A 斷面讀取寬含既有物
    h = rep(h, "Math.max(params.eL + secExt, reach(params.HL, params.nL, 'L'), stReachAt(s)));", "Math.max(params.eL + secExt, reach(params.HL, params.nL, 'L'), stReachAt(s), v124ExReach(s, 'L')));")
    h = rep(h, "Math.max(params.eR + secExt, reach(params.HR, params.nR, 'R'), stReachAt(s)));", "Math.max(params.eR + secExt, reach(params.HR, params.nR, 'R'), stReachAt(s), v124ExReach(s, 'R')));")
    # 63B 橫斷引線：改由 v124 畫（含翻邊）
    h = cut(h, "    try { const M = v116CrossItems(sec); if (!M.length) return r; const m = ctx.getTransform()", "console.error('v116 cross', e); }", "    try { v124CrossCanvas(sec, sx, sy); } catch (e) { console.error('v124 cross', e); }")
    h = cut(h, "    try { v116CrossItems(sec).forEach(k => { k.sgn = sx(k.o) >= sx(0) ? 1 : -1; const h = TH * 0.7", "console.error('v116 cross dxf', e); }", "    try { v124CrossDxf(D, sec, sx, sy, TH); } catch (e) { console.error('v124 cross dxf', e); }")
    # 63C 平面 DXF 底圖：ACI 7 提亮、擋土牆類刻線
    h = rep(h, "      ctx.strokeStyle = poly.color;\n", "      ctx.strokeStyle = v124RawCol(poly);\n")
    a = "        if (k === 0) ctx.moveTo(sp.x, sp.y); else ctx.lineTo(sp.x, sp.y);\n      }\n      ctx.stroke();\n    }\n"
    h = rep(h, a, a + "    v124RawTicks();\n")
    # 67 拿掉斜交字（畫面頂列操作提示保留）、頂寬改 cm
    # （if…else 結構保留：只拿掉寫字那一句）
    h = rep(h, "ctx.fillText(`斜交 ${Math.abs(k.deg).toFixed(1)}°（斷面所見寬 ×${k.f.toFixed(3)}）`, X(at), Y(zt) - 30);", "void 0;")
    h = rep(h, "D.text(X(at), Y(zt) + TH * 2.2, TH * 0.7, `斜交 ${Math.abs(k.deg).toFixed(1)}°（斷面所見寬 ×${k.f.toFixed(3)}）`, 'REV_DIM', 2, { align: 'c' });", "void 0;")
    h = rep(h, "function secRotTxt(sec) { return sec && sec.rot ? `　斜交 ${secRotFmt(sec.rot)}` : ''; }", "function secRotTxt(sec) { return ''; }   // v12.4：出圖不寫斜交角")
    h = rep(h, "s: rvF(G.a0b - G.a0), rot: false }", "s: String(Math.round((G.a0b - G.a0) * 100)), rot: false }")
    # 65 縱斷：同張分段基準高
    h = cut(h, "  for (let s0 = a0; s0 < b0 - 1e-6;) {\n    let s1 = Math.min(b0, s0 + spanMax); if (b0 - s1 < 2) s1 = b0; let zr = pfZRangeIn(s0, s1, wL, wR);", "RG.push([s0, s1, zr]); s0 = s1;\n  }\n", "  v124ProfRanges(a0, b0, spanMax, availZ, wL, wR).forEach(r => RG.push(r));\n")
    h = rep(h, "    const secs = ALL.filter(s => s.sta >= s0 - 1e-6 && s.sta <= s1 + 1e-6);\n    // 高程尺、基準線\n", "    const secs = ALL.filter(s => s.sta >= s0 - 1e-6 && s.sta <= s1 + 1e-6);\n    try { v124DatumBreak(D, RG[kk], X, Y, datum, zStep, yBase, yTop, F, kH, Vs, pm, xP0); } catch (e) { console.error('v124 datum', e); }\n    // 高程尺、基準線\n")
    # 68b 標準圖拆張：層架式首次適配遞減（回填前面張的空位）
    h = cut(h, "  const sheets = []; let sh = null, cx = 0, cy = 0, rowH = 0;\n  const newSheet = (S2) =>", "cx += w + gap; rowH = Math.max(rowH, h);\n  });\n", V124_FFD)
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v124mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v12.3', 'DiZhu v12.4')
    return h
