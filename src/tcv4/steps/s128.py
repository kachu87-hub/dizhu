# v12.8：78 控制點套合、79 專頁地形線開關＋同岸護岸重疊不重複計量、專案健康檢查；注入 v128mod.js
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    # 79a：專頁「顯示地形線」關閉時，縱斷面地面線與中心樁地面點不畫（橫斷面由 v128mod 包 demStrokeGround）
    rep = [
        ("  // 原地面線\n  ctx.strokeStyle = '#fff'; ctx.lineWidth = 0.8; ctx.beginPath();",
         "  // 原地面線\n  ctx.strokeStyle = (typeof v128HideGround === 'function' && v128HideGround()) ? 'rgba(0,0,0,0)' : '#fff'; ctx.lineWidth = 0.8; ctx.beginPath();"),
        ("  secs.forEach((s, i) => { ctx.fillStyle = i === state.selectedStaIdx ? '#00f0ff' : '#00e676';",
         "  if (!(typeof v128HideGround === 'function' && v128HideGround())) secs.forEach((s, i) => { ctx.fillStyle = i === state.selectedStaIdx ? '#00f0ff' : '#00e676';"),
    ]
    # p70 開關掃描發現：「工作內容表」畫面浮框 v8.6 起已改由下方「物件清單」取代，勾選只影響 DXF；說明文字改正
    rep.append(('<label class="chk-item" title="平面圖右下角列出各工作項目（名稱、樁號範圍、長度）；DXF 置於平面圖右側"><input type="checkbox" id="lyrWorkTbl" checked onchange="requestRedraw()"> 工作內容表</label>',
                '<label class="chk-item" title="匯出 DXF 時，在平面圖右側列出各工作項目（名稱、樁號範圍、長度）。畫面上請看下方資料表的「物件清單」。"><input type="checkbox" id="lyrWorkTbl" checked onchange="requestRedraw()"> 工作內容表（DXF）</label>'))
    for a, b in rep:
        assert h.count(a) == 1, a[:60]
        h = h.replace(a, b)
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v128mod.js'), encoding='utf8').read() + '\n' + h[i:]
    assert 'DiZhu v12.7' in h
    h = h.replace('DiZhu v12.7', 'DiZhu v12.8')
    return h
