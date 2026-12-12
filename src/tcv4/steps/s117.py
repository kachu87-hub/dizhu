# v11.7（114 號）：注入 v117mod.js＋字串替換（A5 收斂、A7 案場字樣、A8 外部字型）
import os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    def rep(a, b, n=1):
        nonlocal h
        c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
    # A5：收斂不足時的再次重建改在同一輪（microtask）完成，不先畫一次中間結果
    rep("if (need && !ST_BUSY && !noUI) { ST_BUSY = true; setTimeout(() => { ST_BUSY = false; rebuildAlignmentAndSections(); }, 0); }",
        "if (need && !ST_BUSY && !noUI) { ST_BUSY = true; queueMicrotask(() => { ST_BUSY = false; rebuildAlignmentAndSections(); }); }   // v11.7：不再隔一格重畫")
    # A7：畫面上的測試案場字樣改成通用說明
    rep('<span class="brand-sub">✔ 實測通過《烏石坑唐山寮.dxf》+ 圖面點擊加樁功能</span>', '<span class="brand-sub">水保構造物縱橫斷面 CAD</span>')
    rep('已支援《烏石坑唐山寮.dxf》之 POINT 圖塊高程屬性 (ELEV/PNTS/DESC)<br>', '支援 AutoCAD DXF 圖塊屬性（ELEV／PNTS／DESC）與等高線匯入<br>')
    rep('系統就緒。已實測通過《烏石坑唐山寮下游坑溝防砂壩整建工程1121220.dxf》！', '系統就緒。支援 AutoCAD DXF 圖塊屬性（ELEV／PNTS）與等高線匯入。')
    rep('- Tested directly against《烏石坑唐山寮下游坑溝防砂壩整建工程1121220.dxf》', '- Tested against field survey DXF files')
    rep('(Tested on 烏石坑唐山寮1121220.dxf!)', '(tested on field survey DXF)')
    rep('(Used heavily in 烏石坑唐山寮1121220.dxf for contours & features!)', '(used for contours & features)')
    rep('in 烏石坑唐山寮1121220.dxf!)', 'in survey DXF)')
    # A8：不再向 fonts.googleapis.com 要字型（離線、內網可用；字型改用系統字型堆疊）
    rep('<link rel="preconnect" href="https://fonts.googleapis.com">', '')
    rep('<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>', '')
    rep("window.addEventListener('load',function(){setTimeout(function(){var l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;600;700&family=JetBrains+Mono:wght@400;500;600&family=Noto+Sans+TC:wght@400;500;700&display=swap';l.onload=function(){try{v88FontsIn();}catch(e){}};document.head.appendChild(l);},0);});",
        "window.addEventListener('load',function(){setTimeout(function(){try{v88FontsIn();}catch(e){}if(!navigator.onLine)return;var l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;500;700&display=swap';l.onload=function(){try{v88FontsIn();}catch(e){}};document.head.appendChild(l);},0);});")   # 中文 Noto Sans TC 只在有網路時載入（離線用系統字型）
    # 介面英數字型改內嵌（tcv4/fonts，SIL OFL 1.1，latin 子集）；中文用系統字型（Windows 微軟正黑體、Mac 蘋方）
    import base64
    def ff(fam, w, fn, rng):
        b = base64.b64encode(open(os.path.join(D, 'fonts', fn), 'rb').read()).decode()
        return f"@font-face{{font-family:'{fam}';font-style:normal;font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b}) format('woff2');unicode-range:{rng};}}"
    LAT = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
    css = ''.join([ff('Chakra Petch', w, f'chakra-petch-{w}.woff2', LAT) for w in (500, 600, 700)] + [ff('JetBrains Mono', '100 800', 'jetbrains-mono-var.woff2', LAT)])
    rep('</head>', '<style id="v117Fonts">' + css + '</style>\n</head>')
    rep("--font-display: 'Chakra Petch', 'Noto Sans TC', sans-serif", "--font-display: 'Chakra Petch', 'Noto Sans TC', 'Microsoft JhengHei', 'PingFang TC', sans-serif")
    assert h.count('googleapis') == 1 and '烏石坑' not in h
    i = h.rindex('</script>')
    h = h[:i] + '\n' + open(os.path.join(D, 'v117mod.js'), encoding='utf8').read() + '\n' + h[i:]
    h = h.replace('DiZhu v11.6', 'DiZhu v11.7').replace('<title>DiZhu_v11.6', '<title>DiZhu_v11.7')
    return h
