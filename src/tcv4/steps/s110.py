# 由 build110.py 轉成步驟函式（內容不變，只把讀檔／寫檔換成參數與回傳值）
import json, os
D = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))  # tcv4

def apply(h):
    k = '\n\nfunction buildProfileModel()'
    i = h.index(k)
    h = h[:i] + '\n' + open(os.path.join(D, 'v110mod.js'), encoding='utf8').read() + '\n' + h[i:]
    def rep(a, b, n=1):
        nonlocal h
        c = h.count(a); assert c == n, (a[:70], c); h = h.replace(a, b)
    def rep1(a, b, start):   # 只換 start 之後第一個
        nonlocal h
        j = h.index(start); p = h.index(a, j); h = h[:p] + b + h[p + len(a):]

    # ---------- A. stepgs／sgs2 鋼筋依配置 ----------
    def SGS(g): return [
      {"k": "p_rbmode", "nm": "鋼筋計算方式", "def": "BAR", "opt": [["BAR", "依配置由幾何計算（預設）"], ["KGM3", "kg/m³ 估算（舊法）"]], "g": g},
      {"k": "p_rb_sm", "nm": "主筋 D16 間距 (cm)", "def": "30", "st": "5", "min": "10", "max": "60", "g": g},
      {"k": "p_rb_sd", "nm": "分布筋 D13 間距 (cm)", "def": "30", "st": "5", "min": "10", "max": "60", "g": g},
      {"k": "p_rb_cov", "nm": "鋼筋保護層 (cm)", "def": "7.5", "st": "0.5", "min": "3", "max": "20", "g": g},
      {"k": "p_rb_hook", "nm": "主筋彎鉤長（每端）(cm)", "def": "30", "st": "5", "min": "0", "max": "80", "g": g},
      {"k": "p_rb_lap", "nm": "主筋搭接長 (cm)", "def": "64", "st": "1", "min": "0", "max": "200", "g": g},
      {"k": "p_rb_ldw", "nm": "植筋長（植入＋外露）(cm)", "def": "40", "st": "5", "min": "10", "max": "200", "g": g},
      {"k": "p_rb_part", "nm": "隔牆配筋", "def": "1", "opt": [["1", "依面積雙向網計入"], ["0", "不計"]], "g": g},
      {"k": "p_rb_wm", "nm": "D16 單位重 (kg/m)", "def": "1.56", "st": "0.001", "min": "0.5", "max": "5", "g": g},
      {"k": "p_rb_wd", "nm": "D13 單位重 (kg/m)", "def": "0.994", "st": "0.001", "min": "0.3", "max": "5", "g": g}]
    PRS = [SGS(4), SGS(5)]
    def prj(L): return ', '.join(json.dumps(q, ensure_ascii=False).replace('":', '": ').replace(',"', ', "') for q in L)
    rep('{"k": "p_rbk", "nm": "鋼筋估算量 (kg/m³)", "def": "29.55", "st": "0.01", "min": "0", "max": "300", "g": 4}',
        prj(PRS[0]) + ', {"k": "p_rbk", "nm": "鋼筋估算量（kg/m³ 估算時用）", "def": "29.55", "st": "0.01", "min": "0", "max": "300", "g": 4}')
    rep('{"k": "p_rbk", "nm": "鋼筋估算量 (kg/m³)", "def": "29.55", "st": "0.01", "min": "0", "max": "300", "g": 5}',
        prj(PRS[1]) + ', {"k": "p_rbk", "nm": "鋼筋估算量（kg/m³ 估算時用）", "def": "29.55", "st": "0.01", "min": "0", "max": "300", "g": 5}')
    rep("const Wr = Vc * p.rbk, sp = p.s_bar / 100, Nd = Math.round(Lm / sp * p.n_dowel);",
        "const RB = v110SgsRb(p, g, Lm, A_sw, A_part, nP, Vc, f, p.s_bar), Wr = RB.W, sp = p.s_bar / 100, Nd = Math.round(Lm / sp * p.n_dowel);")
    rep("const Wr = Vc * p.rbk, sp = p.S_dowel / 100, Nd = Math.round(Lm / sp * p.n_dowel);",
        "const RB = v110SgsRb(p, g, Lm, A_sw, A_part, nP, Vc, f, p.S_dowel), Wr = RB.W, sp = p.S_dowel / 100, Nd = Math.round(Lm / sp * p.n_dowel);")
    rep("G87.row(4, '鋼筋（估算）', 'kg', Wr, `混凝土 ${f(Vc, 3)} m³ × ${p.rbk} kg/m³`, '以 kg/m³ 估算（預設＝原圖鋼筋量÷原圖混凝土）')",
        "G87.row(4, RB.nm, 'kg', Wr, RB.str, RB.note)", 2)
    rep('str_rebar: `${f(Vc, 3)}×${p.rbk}（估算）`', 'str_rebar: RB.str', 2)
    for a in ['"5. 材料、模板與鋼筋（原圖無鋼筋表，kg/m³ 估算）"']:
        pass
    h = h.replace('材料、模板與鋼筋（原圖無鋼筋表，kg/m³ 估算）', '材料、模板與鋼筋（鋼筋依配置由幾何計算）')
    rep1('材料、模板、鋼筋（原圖無鋼筋表，kg/m³ 估算）', '材料、模板、鋼筋（依配置由幾何計算）', "TCO_S['sgs2']")

    # ---------- B. 擋土牆 ----------
    RWC_BH = os.environ.get('RWC_BH', '0.5')   # 使用者選 0.7H 時改 0.4；預設維持 0.5（0.7H 路邊 3～4 m 檢核不過，待使用者決定）
    if RWC_BH != '0.5': rep("{ k: 'Bh', nm: '踵板長 Bh', u: 'm', st: 0.05, def: H => tcR2(Math.max(0.8, 0.5 * H)), g: 'found', tip: '豎壁背面到底版後緣（上方土重壓住）' }",
        "{ k: 'Bh', nm: '踵板長 Bh', u: 'm', st: 0.05, def: H => tcR2(Math.max(0.8, " + RWC_BH + " * H)), g: 'found', tip: '豎壁背面到底版後緣（上方土重壓住）' }")
    rep("note: '懸臂式（倒 T 形）鋼筋混凝土擋土牆：豎壁＋趾板＋踵板；無標準圖，鋼筋以 kg/m³ 估算並在圖上註明',",
        "note: '懸臂式（倒 T 形）鋼筋混凝土擋土牆：豎壁＋趾板＋踵板；無標準圖，預設底寬約 " + ('0.7H' if RWC_BH == '0.4' else '0.8H') + "；鋼筋依配筋表計算（可切 kg/m³）',")
    rep("note: '半重力式擋土牆（以重力式護岸引擎建置，少量配筋）；無標準圖，預設值同重力式護岸；鋼筋以 kg/m³ 估算',",
        "note: '半重力式擋土牆（以重力式護岸引擎建置，少量配筋）；無標準圖，預設值同重力式護岸；鋼筋依配筋表計算（可切 kg/m³）',")
    rep("{ k: 'rbk', nm: '鋼筋估算量', u: 'kg/m³', st: 5, def: 80, g: 'main', tip: '無配筋表：以每立方公尺混凝土鋼筋量估算（kg/m³），圖上與數量表註明' }",
        "{ k: 'rbk', nm: '鋼筋估算量（切 kg/m³ 時用）', u: 'kg/m³', st: 5, def: 80, g: 'main', tip: '預設依配筋表計算；配筋卡切到「kg/m³」時才用此值' }")
    rep("tip: '半重力式擋土牆無配筋表：以每立方公尺混凝土的鋼筋量估算（kg/m³），標準圖與數量表會註明' }",
        "tip: '預設依配筋表計算；配筋卡切到「kg/m³」時才用此值' }")
    # 被動土壓：只擋土牆預設計入
    rep("const R = _w.apply(this, arguments); R.rv = rv; const o = R.P.ov || {}; if (o.pp === 0 || o.pp === '0' || o.pp === false) return R;",
        "const R = _w.apply(this, arguments); R.rv = rv; const o = R.P.ov || {}; if (!v110PPOn(rv, o)) return R;")
    rep("o = ((state.wc || {})[rv.id]) || {}, pp = !(o.pp === 0 || o.pp === '0' || o.pp === false);",
        "o = ((state.wc || {})[rv.id]) || {}, pp = v110PPOn(rv, o);")
    rep("function v107PP(rv) { const o = (state.wc || {})[rv.id] || {}; return !(o.pp === 0 || o.pp === '0' || o.pp === false); }",
        "function v107PP(rv) { return v110PPOn(rv); }")
    rep("title=\"勾選＝計入牆趾前方（河床或地面以下）被動土壓為抵抗力（根入 D>0 時預設計入）；取消勾選＝不計（偏安全）\"",
        "title=\"勾選＝計入牆趾前方（河床或地面以下）被動土壓為抵抗力（擋土牆根入 D>0 時預設計入；護岸預設不計，趾前可能被沖刷）；取消勾選＝不計（偏安全）\"")
    rep("計入前方被動土壓（Rankine Kp；根入 D>0 預設計入）</label>`;",
        "計入前方被動土壓（Rankine Kp；${rv.type === 'grav' ? '護岸預設不計' : '擋土牆根入 D>0 預設計入'}）</label>`;")
    rep("h = h.replace('不計前方被動土壓（偏安全）', pp ? '前方被動土壓：根入 D>0 時預設計入（本牆可在下方取消）' : '不計前方被動土壓（本牆已取消，偏安全）');",
        "h = h.replace('不計前方被動土壓（偏安全）', pp ? '前方被動土壓：已計入（本牆可在下方取消）' : (rv.type === 'grav' ? '不計前方被動土壓（護岸預設不計，偏安全；可在下方勾選）' : '不計前方被動土壓（本牆已取消，偏安全）'));")
    # 擋土牆平面獨立顏色（螢幕、DXF、出圖包、圖例）
    rep("const sel = i === state.rvSel, hov = i === state.rvHover && !sel, col = RV_PLAN_COL;", "const sel = i === state.rvSel, hov = i === state.rvHover && !sel, col = v110RvCol(rv);")
    rep("if (!P) return; const col = 7;", "if (!P) return; const col = v110RvAci(rv);")
    rep("{ k: 'wall', nm: '擋土牆', css: 'background:#f8fafc;height:2px;box-shadow:0 3px 0 -1px #f8fafc;', aci: 7,",
        "{ k: 'wall', nm: '擋土牆', css: 'background:#9ae6a0;height:2px;box-shadow:0 3px 0 -1px #9ae6a0;', aci: 91,")

    # ---------- F. 分頁改名（不合併） ----------
    rep('<div class="sec-title"><span>⛰ 整地／崩塌地整治</span>', '<div class="sec-title"><span>⛰ 整地</span>')
    rep('<div class="sec-card"><div class="sec-title"><span>⛰ 崩塌地整治</span></div>', '<div class="sec-card"><div class="sec-title"><span>⛰ 崩塌地</span></div>')

    # ---------- C. 規範選單說明 ----------
    rep("依甲乙丙種林道設計規範與人工林作業道原則列出。", "依甲乙丙種林道設計規範、人工林作業道原則與農路設計規範（一～四級）列出。")

    n = h.count('DiZhu v10.9'); h = h.replace('DiZhu v10.9', 'DiZhu v11.0').replace('<title>DiZhu_v10.9', '<title>DiZhu_v11.0')
    return h
