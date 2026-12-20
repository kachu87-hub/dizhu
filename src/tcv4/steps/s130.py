# v13.0：148 號第一版（護岸、擋土牆平縱橫比照標準圖）＋85 攔石工＋控制點修正＋踏步式總高；注入 v130mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def rep(h, a, b):
    assert h.count(a) == 1, a[:60]
    return h.replace(a, b)

def apply(h):
    # 86 縱斷面護岸頂線／基礎底線預設打開
    for k in ['TL', 'TR', 'BL', 'BR']:
        h = rep(h, f'<input type="checkbox" id="pfRv{k}" onchange="pfRead()">', f'<input type="checkbox" id="pfRv{k}" checked onchange="pfRead()">')
    # 控制點地圖：專案座標像 TWD97 時開在紫色◇原位置
    h = rep(h, "  if (T && Number.isFinite(T.E)) { E = T.E; N = T.N; }\n  else if (Number.isFinite(c.px))",
               "  if (ctlRawOK() && Number.isFinite(c.px)) { E = c.px; N = c.py; }\n  else if (T && Number.isFinite(T.E)) { E = T.E; N = T.N; }\n  else if (Number.isFinite(c.px))")
    # 青色（套合後）可關：TWD97 專案預設關
    h = rep(h, '<label class="chk-item" title="以紫色顯示測點、中心線在專案座標的原位置（不經套合）"><input type="checkbox" id="ctlRawOv" checked> 疊原座標</label>',
               '<label class="chk-item" title="以紫色顯示測點、中心線在專案座標的原位置（不經套合）"><input type="checkbox" id="ctlRawOv" checked> 疊原座標</label>'
               '<label class="chk-item" title="以青色顯示依目前控制點套合後的中心線、測點（專案座標像 TWD97 時預設關）"><input type="checkbox" id="ctlFitOv" ${ctlRawOK() ? \'\' : \'checked\'}> 套合後（青色）</label>')
    h = rep(h, "    const Gc = dzGeo(), P = p => { const t = Gc.f(p[0], p[1]); return twScr(t.E, t.N); };\n    ctx2.save(); ctx2.strokeStyle = 'rgba(8,145,178,0.95)';",
               "    const Gc = dzGeo(), P = p => { const t = Gc.f(p[0], p[1]); return twScr(t.E, t.N); }, fitOn = !ov.querySelector('#ctlFitOv') || ov.querySelector('#ctlFitOv').checked;\n    ctx2.save(); if (!fitOn) ctx2.globalAlpha = 0; ctx2.strokeStyle = 'rgba(8,145,178,0.95)';")
    h = rep(h, "    ctx2.restore();\n    const rawTW = ctlRawOK(), rawOv = ov.querySelector('#ctlRawOv');",
               "    ctx2.restore();\n    const rawTW = ctlRawOK(), rawOv = ov.querySelector('#ctlRawOv');\n"
               "    { const B = ctlBox(), Q = (x, y) => rawTW ? twScr(x, y) : P([x, y]); if (B) { const c = [[B.x0, B.y0], [B.x1, B.y0], [B.x1, B.y1], [B.x0, B.y1]].map(p => Q(p[0], p[1])); ctx2.save(); ctx2.strokeStyle = '#f97316'; ctx2.lineWidth = 2; ctx2.setLineDash([10, 5]); ctx2.beginPath(); c.forEach((p, i) => i ? ctx2.lineTo(p.x, p.y) : ctx2.moveTo(p.x, p.y)); ctx2.closePath(); ctx2.stroke(); ctx2.setLineDash([]); ctx2.font = 'bold 12px \"Noto Sans TC\"'; ctx2.fillStyle = '#f97316'; const t = c.reduce((m, p) => p.y < m.y ? p : m, c[0]); ctx2.fillText('測量範圍', t.x + 4, t.y - 6); ctx2.restore(); }\n"
               "      if (line.length >= 1) { const s = Q(line[0][0], line[0][1]); ctx2.save(); ctx2.fillStyle = '#f97316'; ctx2.strokeStyle = '#111'; ctx2.lineWidth = 1; ctx2.beginPath(); ctx2.arc(s.x, s.y, 5, 0, 7); ctx2.fill(); ctx2.stroke(); ctx2.font = 'bold 12px \"Noto Sans TC\"'; ctx2.lineWidth = 3; ctx2.strokeStyle = 'rgba(255,255,255,.85)'; const lb = typeof formatStation === 'function' && S.length ? formatStation(S[0].sta) : '0K+000'; ctx2.strokeText(lb, s.x + 8, s.y - 8); ctx2.fillStyle = '#c2410c'; ctx2.fillText(lb, s.x + 8, s.y - 8); ctx2.restore(); } }")
    h = rep(h, "      if (Number.isFinite(c.px)) { const s = P([c.px, c.py]); ctx2.strokeStyle = '#0891b2';", "      if (fitOn && Number.isFinite(c.px)) { const s = P([c.px, c.py]); ctx2.strokeStyle = '#0891b2';")
    h = rep(h, "  ov.querySelector('#ctlRawOv').onchange = draw;", "  ov.querySelector('#ctlRawOv').onchange = draw;\n  ov.querySelector('#ctlFitOv').onchange = draw;")
    h = rep(h, '<span style="color:#0891b2;">青色</span>＝目前套合後的中心線／測點，', '<span style="color:#0891b2;">青色</span>＝目前套合後的中心線／測點（勾「套合後」才畫），<span style="color:#f97316;">橙色框</span>＝測量範圍、橙點＝起點樁號，')
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v130mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v12.9' in h
    h = h.replace('DiZhu v12.9', 'DiZhu v13.0')
    return h
