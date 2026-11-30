# v9.8 原工具移植（第 4 批，最後）：崁石固床工、雪山坑固床工、雪山坑階梯式固床工、既有損壞防砂壩修復、魚道、生態槽框預鑄護岸、護坡蜂巢格框乾砌石（原圖案例庫產生器）＋靜水池（原工具）
# 產生 ormodJ.js：V98G＝案例庫產生器（含 CICUT 切面模組，攔截 CICUT.run 取得 3D 幾何模型）；V98STILL＝靜水池原工具（參數、數量、繪圖）
import re
O98 = '/home/claude/tcv4/orig98/'
O96 = '/home/claude/tcv4/orig96/'
rd = lambda p: open(p, encoding='utf8').read()
g97 = rd('/home/claude/tcv4/gen_v97.py')
COMMON = re.search(r'COMMON = r"""(.*?)"""', g97, re.S).group(1)   # __cl2O、__bb、__tbl、__place（與 v9.7 相同）
GENS = ['CST_GEN', 'GCG_GEN', 'DSR_GEN', 'STF_GEN', 'FW_GEN', 'ECO_GEN', 'HP_GEN']
out = ["/* v9.8 原工具移植第 4 批（gen_v98.py 自動產生，勿手改；原始碼 tcv4/orig98/、orig96/ostill.html） */",
       "var TCO_S = window.TCO_S || (window.TCO_S = {}); var TCO_D = window.TCO_D || (window.TCO_D = {});",
       "const V98G = (function () {", "  const window = {}, CASE_LIB = [];", COMMON,
       rd(O98 + 'texdata98.js'), rd(O98 + 'cicut.js'), "  const CICUT = window.CICUT, __run = CICUT.run; CICUT.run = function (o, M, P) { o.__M = M; return __run.apply(this, arguments); };"]
for g in GENS:
    out.append(rd(O98 + g + '.js'))
out.append("""  const ev = s => { s = String(s == null ? '' : s).trim(); if (!s) return NaN; if (!/^[0-9+\\-*/().\\s×÷]+$/.test(s)) return NaN; try { return Function('return (' + s.replace(/×/g, '*').replace(/÷/g, '/') + ')')(); } catch (e) { return NaN; } };
  const G = {}; %s.forEach(k => { G[k] = window[k]; });
  function gen(k, R) { const g = G[k], P = Object.assign({}, g.P0); Object.keys(g.P0).forEach(q => { if (R && R[q] !== undefined && R[q] !== '' && Number.isFinite(+R[q])) P[q] = +R[q]; }); const r = g.gen(P); r.P = P; return r; }
  function defOf(k, P) { const D = G[k].DEF; return typeof D === 'function' ? D(P || G[k].P0) : D; }
  return { G, gen, defOf, ev, CICUT, cl2O: __cl2O, place: __place, bb: __bb, tbl: __tbl };
})();
""" % repr(GENS).replace("'", '"'))
# 案例庫型護岸（生態槽框、護坡）：標準圖＝原圖＋本系統數量表（同 v9.7 木排樁擋土牆）
for key, g in [('eco', 'ECO_GEN'), ('hp', 'HP_GEN')]:
    out.append(f"TCO_D['{key}'] = {{ run: (R, OV) => V98G.place(V98G.cl2O(V98G.gen('{g}', R)), OV), gen: R => V98G.gen('{g}', R), P0: V98G.G['{g}'].P0 }};")
# 靜水池原工具：getParams（數量）＋繪圖（全圖配置），cad* 改為記錄圖元；鋼筋單位重改參數（預設＝原值）
h = rd(O96 + 'ostill.html'); s = h[h.rindex('<script>') + 8:h.rindex('</script>')]
SUBS = [('let showGhost = true;', 'let showGhost = false;'), ("station: str('inp_station', '0K+24-30')", "station: str('inp_station', '')"),
        ('p.H_tot_B = p.H_up_B + p.H_emb;', 'p.H_tot_B = p.H_up_B + p.H_emb; p.w16 = __n(\'w16\', 1.56); p.w13 = __n(\'w13\', 0.995);'),
        ('p.q_rebar16 = +(nBarsTot * avgBar16Len_m * 1.56).toFixed(2);', 'p.q_rebar16 = +(nBarsTot * avgBar16Len_m * p.w16).toFixed(2); p.nBarsTot = nBarsTot; p.nBarsL = nBarsL; p.nBarsR = nBarsR; p.avgBar16Len_m = avgBar16Len_m;'),
        ('p.q_rebar13 = +(nRows13 * L_walls_sum * 0.995).toFixed(2);', 'p.q_rebar13 = +(nRows13 * L_walls_sum * p.w13).toFixed(2); p.nRows13 = nRows13; p.L_walls_sum = L_walls_sum;'),
        ('m * 0.995`;', 'm * ${p.w13}`;')]
for a, b in SUBS:
    assert s.count(a) == 1, (a, s.count(a)); s = s.replace(a, b)
assert s.count('m]*1.56`') == 2; s = s.replace('m]*1.56`', 'm]*${p.w16}`')
g96 = rd('/home/claude/tcv4/gen_v96.py')
SHIM = re.search(r'SHIM = r"""(.*?)"""', g96, re.S).group(1)
HEAD = re.search(r'HEAD = r"""(.*?)"""', g96, re.S).group(1)
KEYS = ['W_A', 'W_B', 'L_basin', 'T_apron', 'D_stone', 'H_drop', 'W_wing', 'L_wall_L', 'L_wall_R', 'H_up_A', 'H_up_B', 'H_emb', 'T_top', 'B_base_A', 'B_base_B', 'm_slope', 't_pc', 'rebar_sp']
out.append("const V98STILL = (function () {" + HEAD + s + SHIM + """
  const __n = (k, d) => { const v = parseFloat(RR ? RR[k] : undefined); return Number.isFinite(v) ? v : d; };
  const KEYS = %s;
  function params(R) { RR = R || {}; try { KEYS.forEach(k => { el('inp_' + k).value = R && R[k] !== undefined && R[k] !== null && R[k] !== '' ? String(R[k]) : ''; }); el('inp_station').value = (R && R.station) || ''; return getParams(); } finally { RR = null; } }
  function draw(R) { const p = params(R); RR = R || {}; try { O = []; const pal = getPalette(), sX = 0.36, sY = 0.36, cx = 485;
      const bPlan = drawStillingBasinPlanView(CTX, cx, 15, sX, sY, p, pal), bAA = drawCrossSectionAB(CTX, cx, bPlan.bottomY + 15, sX, sY, 'AA', p, pal), bBB = drawCrossSectionAB(CTX, cx, bAA.bottomY + 12, sX, sY, 'BB', p, pal);
      drawLongitudinalDetailAndTitle(CTX, Math.max(bPlan.rightX + 55, bAA.rightX + 35), 25, p, pal); drawExplicitFormulaTableOnCanvas(CTX, 55, bBB.bottomY + 42, p, pal);
      const k = 1 / sX; return O.map(o => { const q = Object.assign({}, o); if (q.p) q.p = q.p.map(([x, y]) => [x * k, y * k]); if (q.x !== undefined) { q.x *= k; q.y *= k; } if (q.r) q.r *= k; if (q.h) q.h *= k; return q; }); } finally { RR = null; } }
  return { params, draw, ORIG: ORIG_BASIN, KEYS };
})();
""" % repr(KEYS).replace("'", '"'))
open('/home/claude/tcv4/ormodJ.js', 'w', encoding='utf8').write('\n'.join(out) + '\n'); print('ormodJ.js ok')
