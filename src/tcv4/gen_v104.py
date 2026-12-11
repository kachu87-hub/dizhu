# v10.4 新標準圖 10 項 → ormodK.js
#   DiZhuCase v8.7 型（window.XXX_GEN = {P0, gen, solveCore}）：丁壩 gro、槽式固床工 tro、梯形混凝土砌塊石固床工 tzs、砌石階梯 sst、
#     防汛階梯與護坡橫樑 fst、塊狀護欄 blk、橫向排水 tdr、土袋溝與 PE 土包袋 pebag、鋼構壩 scd（generateModel）
#     → 原檔主程式原封包進沙盒（document 未定義，匯出 GEN 物件後即停），只取 gen() 畫標準圖；數量由 v104mod.js 依圖面幾何另算
#   ViewBuilder 型：複式階梯式固床工 sgs2（同 v8.7 stepgs 做法，G87.slt 外殼，st104src/sgs2_m.js 幾何模型）
# 原檔存於 tcv4/orig104/
import re, json, os, sys
D = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, D)
import gen_st87 as g87

def main_script(fn):
    h = open(os.path.join(D, 'orig104', fn), encoding='utf8').read()
    scr = re.findall(r'<script(?: [^>]*)?>(.*?)</script>', h, re.S)
    return max(scr, key=len)

CASE = [('gro', 'gro.html', 'spur_dike_p29'), ('tro', 'tro.html', 'groundsill_p17'), ('tzs', 'tzs.html', 'groundsill5_p28'), ('sst', 'sst.html', 'masonry_stair_p28'),
        ('fst', 'fst.html', 'flood_stair_p38'), ('blk', 'blk.html', 'block_barrier_p45'), ('tdr', 'tdr.html', 'cross_drain_p112'), ('pebag', 'pebag.html', 'soilbag_ditch_p22'),
        ('scd', 'scd.html', 'steel_sabo_dam_b14_b22')]

def case_tool(key, fn, cid):
    s = main_script(fn)
    return (f"V104O['{key}'] = (function () {{   // {fn}（原工具沙盒；gen_v104.py 自動產生）\n"
            "  const window = { CASE_LIB: {} }, document = undefined, requestAnimationFrame = () => 0, alert = () => {};\n"
            "  try {\n" + s + "\n  } catch (e) { }\n"
            f"  return window.CASE_LIB['{cid}'] || null;\n}})();\n")

def sgs2_tool():
    s = main_script('sgs2.html')
    s = g87.subs(s, [('window.onload = function () {', 'const __onload_unused = function () {')], 'sgs2')
    s = g87.rename_fn(s, 'computeQuantities', '__origQ')
    s += '\nfunction computeQuantities(p) { const q = __origQ(p), M = MODEL(Object.assign({}, __D87, p)); return Object.assign(q, M.q); }\n'
    tail = ("\n  ;return { draw(PP) { P = Object.assign({}, STD_PARAMS, PP); sheetMode = 'ALL'; showGhostOverlay = false; rebuildAllCADGeometry(); return cadEntities; },\n"
            "    comp: PP => computeQuantities(Object.assign({}, STD_PARAMS, PP)), LC: layers, D0: STD_PARAMS };\n")
    G = ['1. 階梯本體', '2. 分格（左右端格寬分開）、隔牆、側牆與連接榫', '3. 入水口與流向（S 型折返）', '4. A~F 式隔板（1/8 原則）', '5. 漿排塊石護坦（左右分開）', '6. 材料、模板、鋼筋（原圖無鋼筋表，kg/m³ 估算）與植筋']
    R = [('p_N_tiers', '階梯層數', 3, 1, 2, 8, 0), ('p_W_base', '基礎底寬 W_base (cm)', 242, 1, 150, 600, 0), ('p_S_w', '每階踏步寬 S_w (cm)', 100, 5, 50, 300, 0), ('p_t_top', '頂部胸牆厚 (cm)', 35, 1, 20, 100, 0),
         ('p_H_s1', '第 1 階高 (cm)', 110, 5, 50, 300, 0), ('p_H_s2', '第 2 階高 (cm)', 80, 5, 40, 300, 0), ('p_H_s3', '第 3 階以上每階高 (cm)', 80, 5, 40, 300, 0), ('p_H_top', '頂部胸牆高 (cm)', 120, 5, 50, 300, 0),
         ('p_H_back', '既有固床工結合斜坡高 (cm)', 340, 5, 100, 1000, 0), ('p_B_slp', '既有固床工斜坡水平寬 (cm)', 102, 1, 0, 500, 0), ('p_D_pool', '靜水池深（隔牆缺口）(cm)', 100, 5, 30, 200, 0),
         ('p_N_bay', '橫向分格數', 4, 1, 3, 12, 1), ('p_L_net', '本體淨寬 L_net (cm)', 1200, 10, 300, 6000, 1), ('p_B_bayL', '左端分格寬 (cm)', 285, 5, 50, 2000, 1), ('p_B_bayR', '右端分格寬 (cm)', 285, 5, 50, 2000, 1), ('p_t_wall', '隔牆／側牆／隔板厚 (cm)', 30, 1, 15, 60, 1),
         ('p_H_sw1', '側牆下部高 (cm)', 250, 5, 50, 600, 1), ('p_H_sw2', '側牆上部高（3 層時）(cm)', 160, 5, 0, 600, 1), ('p_k_sw', '側牆下部外展斜率', 0.30, 0.01, 0, 1, 1), ('p_W_swTop', '側牆頂寬 (cm)', 165, 5, 30, 500, 1),
         ('p_N_key', '連接榫數', 6, 1, 0, 30, 1), ('p_key_a', '連接榫長邊 (cm)', 115, 1, 0, 300, 1), ('p_key_b', '連接榫中邊 (cm)', 80, 1, 0, 300, 1), ('p_key_c', '連接榫短邊 (cm)', 50, 1, 0, 300, 1),
         ('p_key_h', '連接榫梯形高 (cm)', 50, 1, 0, 200, 1), ('p_key_t', '連接榫頂部厚 (cm)', 20, 1, 0, 100, 1), ('p_key_w', '連接榫寬（每處）(cm)', 100, 5, 0, 300, 1), ('p_key_f', '連接榫端面模板高 (cm)', 70, 1, 0, 200, 1),
         ('opt', 'p_inlet_side', '上游入水口位置', 'RIGHT', [['RIGHT', '右側'], ['LEFT', '左側']], 2), ('opt', 'p_flow_mode', '流向模式', 'AUTO_ALT', [['AUTO_ALT', '自動交替（S 型折返）'], ['ALL_L', '全部往左'], ['ALL_R', '全部往右']], 2),
         ('p_W_inlet', '上游下切缺口寬 (cm)', 600, 10, 100, 6000, 2), ('p_X_inlet', '缺口距左內壁 (cm)', 600, 10, 0, 6000, 2), ('p_N_outlet_bays', '下游出水口格數', 1, 1, 1, 12, 2),
         ('p_slope_inv', '隔板頂斜率 1/n', 8, 1, 2, 20, 3), ('p_w_baf', 'A~C 隔板寬 (cm)', 70, 1, 20, 200, 3), ('p_h_bA', 'A／D 隔板高 (cm)', 100, 5, 20, 300, 3), ('p_h_bB', 'B／E 隔板高 (cm)', 80, 5, 20, 300, 3), ('p_h_bC', 'C／F 隔板高 (cm)', 60, 5, 20, 300, 3),
         ('p_w_bafB', 'D~F 隔板底寬 (cm)', 58, 1, 20, 200, 3), ('p_k_notch', 'D~F 隔板頂寬增量（×高）', 0.30, 0.01, 0, 1, 3), ('p_dh_D', 'D 隔板高差 (cm，1/8 時)', 13, 1, 0, 50, 3), ('p_dh_E', 'E 隔板高差 (cm)', 12, 1, 0, 50, 3), ('p_dh_F', 'F 隔板高差 (cm)', 11, 1, 0, 50, 3),
         ('p_W_stL_up', '左岸護坦上游寬 (cm)', 300, 10, 0, 2000, 4), ('p_W_stL', '左岸護坦下游寬 (cm)', 330, 10, 0, 2000, 4), ('p_W_stR_up', '右岸護坦上游寬 (cm)', 300, 10, 0, 2000, 4), ('p_W_stR', '右岸護坦下游寬 (cm)', 260, 10, 0, 2000, 4),
         ('p_L_apron', '護坦縱向總長 (cm)', 544, 10, 0, 3000, 4), ('p_k_apL', '左岸護坦斜面長度係數', 1.0806, 0.0001, 1, 2, 4), ('p_k_apR', '右岸護坦斜面長度係數', 1.0823, 0.0001, 1, 2, 4), ('p_psi_stone', '塊石平均粒徑 (cm)', 85, 5, 30, 150, 4), ('p_t_pc', '漿排塊石底層混凝土厚 (cm)', 50, 5, 0, 100, 4),
         ('p_fc', '混凝土強度 (kgf/cm²)', 280, 70, 140, 420, 5), ('p_f_art1', '造型模板階梯面高 1（3 層時）(cm)', 150, 5, 0, 500, 5), ('p_f_art2', '造型模板階梯面高 2（3 層時）(cm)', 125, 5, 0, 500, 5),
         ('p_rbk', '鋼筋估算量 (kg/m³)', 29.55, 0.01, 0, 300, 5), ('p_S_dowel', '植筋間距 (cm)', 30, 5, 10, 60, 5), ('p_n_dowel', '每斷面植筋支數', 16, 1, 0, 60, 5)]
    PR = g87.pr_list(R)
    body = "  return G87.slt({ DEF, PR, GT, title: '複式階梯式固床工標準圖', H: __H, model: P => MODEL(P), ints: ['N_tiers', 'N_bay', 'N_key', 'n_dowel', 'N_outlet_bays'] });\n"
    m = open(os.path.join(D, 'st104src', 'sgs2_m.js'), encoding='utf8').read()
    return ("TCO_S['sgs2'] = (function () {   // v10.4 複式階梯式固床工（原工具沙盒；gen_v104.py 自動產生）\n"
            f"  const GT = {json.dumps(G, ensure_ascii=False)};\n  const PR = {json.dumps(PR, ensure_ascii=False)};\n  const DEF = {{}}; PR.forEach(q => {{ DEF[q.k] = q.def; }});\n"
            "  const __D87 = {}; PR.forEach(q => { __D87[q.k.slice(2)] = q.opt ? q.def : +q.def; });\n"
            + g87.SANDBOX + m + "  const __H = (function () {\n" + s + tail + "  })();\n" + body + "})();\n")

if __name__ == '__main__':
    out = ['/* v10.4 新標準圖 10 項（gen_v104.py 自動產生，勿手改；原檔 tcv4/orig104/） */',
           'var TCO_S = window.TCO_S || (window.TCO_S = {}); var V104O = window.V104O || (window.V104O = {});']
    for k, fn, cid in CASE: out.append(case_tool(k, fn, cid))
    out.append(sgs2_tool())
    open(os.path.join(D, 'ormodK.js'), 'w', encoding='utf8').write('\n'.join(out))
    print('ok', sum(len(x) for x in out))
