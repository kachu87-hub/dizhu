# v12.5：71 特徵線卡片好用、72 橫斷面特徵線標記、68d 平面詳圖沿中心線旋轉；注入 v125mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def rep(h, a, b, n=1):
    assert h.count(a) == n, ('s125 anchor', a[:70], h.count(a))
    return h.replace(a, b)

def cut(h, a, z, b):
    assert h.count(a) == 1, ('s125 cut', a[:70], h.count(a))
    i = h.index(a); j = h.index(z, i) + len(z)
    return h[:i] + b + h[j:]

def apply(h):
    # 72b 斷面讀取寬涵蓋 40 m 內的特徵線
    h = rep(h, "v124ExReach(s, 'L')));", "v124ExReach(s, 'L'), v125BrkReach(cx, cy, nx, ny, 'L')));")
    h = rep(h, "v124ExReach(s, 'R')));", "v124ExReach(s, 'R'), v125BrkReach(cx, cy, nx, ny, 'R')));")
    # 72a 橫斷面標記改由 v125 畫
    h = cut(h, "const H = v123SecHits(sec.cx, sec.cy, nx, ny, hl, hr); if (!H.length) return r;", "ctx.restore(); } catch (e) { console.error('v123 cross', e); }",
            "v125CrossMark(sec, sx, sy, hl, hr, nx, ny); } catch (e) { console.error('v125 cross', e); }")
    # 71 卡片：清單分組、名稱旁長度／經過樁號、圖層中文名、路面拉平移到清單上方
    h = rep(h, "<td><a href=\"#\" onclick=\"v123Sel(${i});return false;\" style=\"color:var(--cad-amber);\">${esc(L.name)}</a></td>",
            "<td><a href=\"#\" onclick=\"v123Sel(${i});return false;\" style=\"color:var(--cad-amber);\">${esc(L.name)}</a> <span style=\"color:var(--text-muted);font-size:9.5px;\">${v125Len(L).toFixed(1)} m</span>${sel ? (r => r ? `<div style=\"font-size:9.5px;color:#38bdf8;\">經過 ${fmtSta(r[0])}～${fmtSta(r[1])}</div>` : '')(v125StaRange(L)) : ''}</td>")
    h = rep(h, "  }).join('');\n  const edRows = V123.ed.map", "  }); const rowsG = v125Groups(rows, esc);\n  const edRows = V123.ed.map")
    h = rep(h, "<th style=\"text-align:left;\">高程來源</th><th></th></tr>${rows}</table>", "<th style=\"text-align:left;\">高程來源</th><th></th></tr>${rowsG}</table>")
    h = rep(h, "${layers.map(l => `<option>${esc(l)}</option>`).join('')}", "${layers.map(l => `<option value=\"${esc(l)}\">${esc(v125LyName(l))}</option>`).join('')}")
    h = cut(h, "    ${lines.length >= 2 ? `<div style=\"display:flex;gap:4px;flex-wrap:wrap;align-items:center;\"><span>強制橫向水平</span>", "title=\"兩條路邊線同斷面高程取平均（預設不做，實測高程優先）\">套用</button></div>` : ''}\n", "")
    h = rep(h, "    ${V123.brk.length ? `<table style=\"width:100%;font-size:10.5px;border-collapse:collapse;\">",
            "    ${V125.warn ? `<div style=\"color:var(--cad-amber,#f59e0b);font-size:10px;\">⚠ ${esc(V125.warn)}</div>` : ''}\n    ${v125FlatUI(esc)}\n    ${V123.brk.length ? `<table style=\"width:100%;font-size:10.5px;border-collapse:collapse;\">")
    # 68d 出圖包選項、全區平面上的旋轉範圍框
    h = rep(h, "${sel('pkgDetS', [200, 250, 300, 400, 500, 600, 800, 1000].map(s => [s, '1/' + s]), P.detS)}</div>",
            "${sel('pkgDetS', [200, 250, 300, 400, 500, 600, 800, 1000].map(s => [s, '1/' + s]), P.detS)} <label style=\"display:inline-flex;align-items:center;gap:3px;\" title=\"平面詳圖沿中心線方向旋轉取景，斜向河段可少用幾張（指北針跟著轉）\"><input type=\"checkbox\" id=\"pkgDetRot\"${P.detRot !== false ? ' checked' : ''}> 沿中心線旋轉</label></div>")
    h = rep(h, "P.detS = +v('pkgDetS') || 500;", "P.detS = +v('pkgDetS') || 500; if (el('pkgDetRot')) P.detRot = el('pkgDetRot').checked;")
    h = rep(h, "det = out.filter(s => s.kind === 'detail' && s._rect);", "det = out.filter(s => s.kind === 'detail' && (s._rect || s._poly));")
    h = rep(h, "det.forEach(d => { const r = d._rect, a = mm(r.x0, r.y0)", "det.forEach(d => { if (d._poly) { v125IdxPoly(pm, d, mm); return; } const r = d._rect, a = mm(r.x0, r.y0)")
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v125mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v12.4', 'DiZhu v12.5')
    return h
