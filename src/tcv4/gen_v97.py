# v9.7 原工具移植（第 3 批）：紐澤西護欄新設／整修、消能式落石防護柵與土岩釘、木排樁擋土牆、木構擋土柵 → TCO_D
# 產生 ormodI.js。run(R, OV)：原工具繪圖（cm，y 向上），數量表改用本系統（v97mod.js 依圖面幾何×長度）數量
import re
SRC = '/home/claude/tcv4/orig97/'
def scripts(fn):
    h = open(SRC + fn, encoding='utf8').read()
    return re.findall(r'<script[^>]*>(.*?)</script>', h, re.S)

COMMON = r"""
  const __col = c => (typeof c === 'string' && c) ? c : '#e2e8f0';
  const __arc = (cx, cy, r, a1, a2) => { let b = a2; while (b < a1) b += 360; const n = Math.max(6, Math.ceil((b - a1) / 8)), o = []; for (let i = 0; i <= n; i++) { const t = (a1 + (b - a1) * i / n) * Math.PI / 180; o.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return o; };
  function __cc2O(ents) {   // createCollector 圖元 → 標準圖圖元（cm，y 向上）
    const O = [], dsh = t => (t && t !== 'SOLID' ? [4, 3] : []);
    (ents || []).forEach(e => {
      if (e.t === 'L') O.push({ k: 'L', p: [[e.x1, e.y1], [e.x2, e.y2]], c: __col(e.color), w: e.lw || 1, d: dsh(e.ltype), ly: e.layer });
      else if (e.t === 'P') O.push({ k: 'P', p: e.pts.map(q => [q[0], q[1]]), c: __col(e.color), w: e.lw || 1, f: e.fill || null, cl: !!e.closed, d: dsh(e.ltype), ly: e.layer });
      else if (e.t === 'C') O.push({ k: 'C', x: e.cx, y: e.cy, r: e.r, c: __col(e.color), f: e.fill || null, w: e.lw || 1, ly: e.layer });
      else if (e.t === 'A') O.push({ k: 'L', p: __arc(e.cx, e.cy, e.r, e.a1, e.a2), c: __col(e.color), w: e.lw || 1, d: dsh(e.ltype), ly: e.layer });
      else if (e.t === 'T') O.push({ k: 'T', x: e.x, y: e.y, s: String(e.text), h: e.h, c: __col(e.color), al: e.align === 'right' ? 'right' : (e.align === 'left' ? 'left' : 'center'), bl: 'middle', rot: (e.rot || 0) * Math.PI / 180, ly: e.layer });
    });
    return O;
  }
  function __cl2O(r) {   // 案例庫產生器 {S, G, T} → 標準圖圖元
    const O = [], pr = a => { const o = []; for (let i = 0; i + 1 < a.length; i += 2) o.push([a[i], a[i + 1]]); return o; };
    (r.S || []).forEach(s => { const p = pr(s.p); if (p.length < 2) return; O.push(s.cl ? { k: 'P', p, c: '#e2e8f0', w: Math.max(0.6, (s.w || 1) * 1.6), f: null, cl: true, d: s.d ? [4, 3] : [] } : { k: 'L', p, c: '#e2e8f0', w: Math.max(0.6, (s.w || 1) * 1.6), d: s.d ? [4, 3] : [] }); });
    (r.G || []).forEach(a => { const p = pr(a); if (p.length >= 3) O.push({ k: 'P', p, c: null, f: '#e2e8f0', cl: true }); });
    (r.T || []).forEach(t => O.push({ k: 'T', x: t.x, y: t.y, s: String(t.s), h: t.h || 7, c: '#f8fafc', al: t.al === 'c' ? 'center' : (t.al === 'r' ? 'right' : 'left'), bl: t.vb === 'm' ? 'middle' : (t.vb === 't' ? 'top' : 'bottom'), rot: (t.rot || 0) * Math.PI / 180 }));
    return O;
  }
  function __bb(O) { const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity }, t = (x, y) => { if (!Number.isFinite(x) || !Number.isFinite(y)) return; b.x0 = Math.min(b.x0, x); b.x1 = Math.max(b.x1, x); b.y0 = Math.min(b.y0, y); b.y1 = Math.max(b.y1, y); };
    O.forEach(o => { if (o.p) o.p.forEach(q => t(q[0], q[1])); else if (o.k === 'C') { t(o.x - o.r, o.y - o.r); t(o.x + o.r, o.y + o.r); } else if (o.k === 'T') { t(o.x, o.y); t(o.x + String(o.s).length * o.h, o.y + o.h); } }); return b; }
  function __tbl(O, x, y, rows, title, h) {   // 本系統數量表（項次、項目、單位、每m、本段合計、計算式），左上角 (x, y)
    h = h || 7; const W = [12, 92, 14, 26, 34, 150].map(v => v * h / 7), RH = h * 1.9, X = [x]; W.forEach(w => X.push(X[X.length - 1] + w));
    const head = ['項次', '工程項目', '單位', '每m量', '本段合計', '計算式（依圖面幾何×長度）'], all = [head].concat(rows.map((r, i) => [String(i + 1), r.name, r.unit, r.perM === null || r.perM === undefined ? '—' : (+r.perM).toFixed(3), r.int ? String(Math.round(r.qty)) : (+r.qty).toFixed(2), r.formula || '']));
    O.push({ k: 'T', x, y: y + h * 1.2, s: title, h: h * 1.25, c: '#ffd08a', al: 'left', bl: 'bottom', rot: 0 });
    const y1 = y - RH * all.length; O.push({ k: 'P', p: [[x, y], [X[X.length - 1], y], [X[X.length - 1], y1], [x, y1]], c: '#94a3b8', w: 1, f: null, cl: true, d: [] });
    for (let i = 1; i < all.length; i++) O.push({ k: 'L', p: [[x, y - RH * i], [X[X.length - 1], y - RH * i]], c: '#94a3b8', w: i === 1 ? 1 : 0.5, d: [] });
    for (let j = 1; j < X.length - 1; j++) O.push({ k: 'L', p: [[X[j], y], [X[j], y1]], c: '#94a3b8', w: 0.5, d: [] });
    all.forEach((r, i) => r.forEach((s, j) => { const num = j !== 1 && j !== 5, sz0 = j === 5 ? h * 0.78 : h * 0.9, sz = num ? Math.min(sz0, (W[j] - h * 0.4) / Math.max(1, String(s).length * 0.6)) : sz0, mx = Math.floor((W[j] - h * 0.4) / (sz * (j === 5 ? 0.62 : 0.92))), t = !num && String(s).length > mx && mx > 3 ? String(s).slice(0, mx - 1) + '…' : String(s);   /* v10.0：數字欄不截斷，太長時縮字（59 號第 2 項） */
      O.push({ k: 'T', x: j >= 3 && j <= 4 ? X[j + 1] - h * 0.3 : X[j] + h * 0.3, y: y - RH * (i + 0.5), s: t, h: sz, c: i ? '#e2e8f0' : '#7dd3fc', al: j >= 3 && j <= 4 ? 'right' : 'left', bl: 'middle', rot: 0 }); }));
    return y1;
  }
  function __place(Odraw, OV) {   // 原圖在上、本系統數量表在下
    const b = __bb(Odraw), O = Odraw.slice(); if (OV && OV.rows && OV.rows.length) __tbl(O, b.x0, b.y0 - 30, OV.rows, OV.title || '本段數量表', Math.max(5, (b.x1 - b.x0) / 140)); return O;
  }
"""

# ---------------------------------------------------------------------------
# createCollector 型（紐澤西新設／整修、落石柵）：取 IIFE 內至 window.*_GEN 註冊為止
# ---------------------------------------------------------------------------
PCOPY_OLD = 'for (var k in P0) P[k] = (rawP && rawP[k] !== undefined) ? rawP[k] : P0[k];'
PCOPY_NEW = PCOPY_OLD + ' if (rawP) for (var k2 in rawP) if (!(k2 in P)) P[k2] = rawP[k2];'
HOOK_OLD = '    var checks = ['
HOOK_NEW = '    if (rawP && rawP.__OV) rows = rawP.__OV(rows);\n    var checks = ['
dflt = lambda k, v: f'(P.{k} === undefined ? {v} : P.{k})'
CC = [
  dict(key='njn', file='onj.html', gen='NEW_JERSEY_NEW_GEN', subs=[
    ('var H_wood_cm = Math.min(P.H, 70.0);', 'var H_wood_cm = Math.min(P.H, ' + dflt('hWood', 70) + ');'),
    ('var unitWtBar = BAR_UNIT_WT[P.d_bar] || 0.994;', 'var unitWtBar = P.wBar || BAR_UNIT_WT[P.d_bar] || 0.994;'),
    ('var unitWtAnc = BAR_UNIT_WT[P.d_anchor] || 1.560;', 'var unitWtAnc = P.wAnc || BAR_UNIT_WT[P.d_anchor] || 1.560;'),
    ('vSec.addPoly([[r1X - 10, cov], [r1X, cov]', 'vSec.addPoly([[r1X - ' + dflt('hk', 10) + ', cov], [r1X, cov]'),
    ('[cov + 10, cov], [cov, cov], [cov, H_base - 1],', '[cov + ' + dflt('hk', 10) + ', cov], [cov, cov], [cov, H_base - 1],')]),
  dict(key='njr', file='onjr.html', gen='NEW_JERSEY_REPAIR_GEN', subs=[
    ('var W_mid = 5.0, W_bot = 17.5;', 'var W_mid = ' + dflt('W_mid', 5) + ', W_bot = ' + dflt('W_bot', 17.5) + ';'),
    ('var ch = 2.0;', 'var ch = ' + dflt('chamfer', 2) + ';'),
    ('var H_back_repair_cm = P.T_cap + 35.0;', 'var H_back_repair_cm = P.T_cap + ' + dflt('hBack', 35) + ';'),
    ('var N_anc_tot = N_sec * 2;', 'var N_anc_tot = N_sec * ' + dflt('nAnc', 2) + ';')]),
  dict(key='rff', file='orf.html', gen='ROCKFALL_FENCE_GEN', subs=[
    ('var N_seg = Math.ceil(P.N_span / 3);', 'var N_seg = Math.ceil(P.N_span / ' + dflt('spanSeg', 3) + ');'),
    ('var N_base_anchor = N_post * 2;', 'var N_base_anchor = N_post * ' + dflt('nBase', 2) + ';'),
    ('var N_back_anchor = N_post;', 'var N_back_anchor = N_post * ' + dflt('nBack', 1) + ';'),
    ('var N_side_anchor = 4; // 2 lateral + 2 diagonal', 'var N_side_anchor = ' + dflt('nSide', 4) + '; // 2 lateral + 2 diagonal'),
    ('var N_pull_test = Math.max(1, Math.ceil(N_nail_total / 100));', 'var N_pull_test = Math.max(1, Math.ceil(N_nail_total / ' + dflt('kPull', 100) + '));'),
    ('var N_brake_u = N_seg * 2;', 'var N_brake_u = N_seg * ' + dflt('nU', 2) + ';'),
    ('var N_brake_ring = N_seg * 4;', 'var N_brake_ring = N_seg * ' + dflt('nRing', 4) + ';'),
    ('var slopeDeg = 42; // schematic slope angle matching P.5 section', 'var slopeDeg = ' + dflt('slope', 42) + '; // schematic slope angle matching P.5 section'),
    ('dSlope = Math.max(180, Math.min(420, dSlope));', 'dSlope = Math.max(' + dflt('dMin', 180) + ', Math.min(' + dflt('dMax', 420) + ', dSlope));')]),
]

out = ["/* v9.7 原工具移植第 3 批：紐澤西護欄新設／整修、消能式落石防護柵與土岩釘、木排樁擋土牆、木構擋土柵（gen_v97.py 自動產生，勿手改） */",
       "var TCO_D = window.TCO_D || (window.TCO_D = {});", "(function () {", COMMON]
for T in CC:
    sc = scripts(T['file'])[0]
    a = sc.index('"use strict";') + len('"use strict";')
    reg = re.search(r'\n\s*window\.' + T['gen'] + r'\s*=\s*\{.*?\};', sc[a:], re.S)
    assert reg, T['key']
    body = sc[a:a + reg.end()]
    assert body.count(PCOPY_OLD) >= 1, (T['key'], 'pcopy')
    body = body.replace(PCOPY_OLD, PCOPY_NEW, 1)
    assert HOOK_OLD in body, (T['key'], 'hook'); body = body.replace(HOOK_OLD, HOOK_NEW, 1)
    for o, n in T['subs']:
        assert body.count(o) == 1, (T['key'], o[:60], body.count(o)); body = body.replace(o, n)
    out.append(f"""  TCO_D['{T['key']}'] = (function () {{
    const window = {{}};
{body}
    const G = window.{T['gen']};
    function __gen(R, OV) {{ const P = Object.assign({{}}, R || {{}}); if (OV && OV.rowsCC) P.__OV = OV.rowsCC; return G.gen(P); }}
    function run(R, OV) {{ const r = __gen(R, OV); return __cc2O(r.S); }}
    return {{ run, gen: __gen, P0: G.P0 }};
  }})();""")

# ---------------------------------------------------------------------------
# 原圖案例庫型（木排樁擋土牆 LWP_GEN、木構擋土柵 WCF_GEN）：{S, G, T}；數量表另畫本系統數量
# ---------------------------------------------------------------------------
lib = scripts('ocl.html')[1]
lines = lib.split('\n')
def block(start_pat, end_pat):
    i0 = next(i for i, s in enumerate(lines) if start_pat in s)
    i1 = next(i for i in range(i0, len(lines)) if end_pat in lines[i])
    assert lines[i1 + 1].strip() == '})();', end_pat
    return '\n'.join(lines[i0:i1 + 2])
m = re.search(r'\nfunction ciDimFix\(o, opt, h0, defExt\) \{.*?\n\}\n', lib, re.S); assert m
CIDIM = m.group(0)
CL = [dict(key='lwp', gen='LWP_GEN', src=block('/* 木排樁擋土牆原圖符號', "id: 'case4-lwp-gen'")),
      dict(key='wcf', gen='WCF_GEN', src=block('/* 木構擋土柵原圖符號', "id: 'case5-wcf-gen'"))]
for T in CL:
    out.append(f"""  TCO_D['{T['key']}'] = (function () {{
    const window = {{}}, CASE_LIB = [];
{CIDIM}
{T['src']}
    const G = window.{T['gen']};
    function __gen(R) {{ const P = Object.assign({{}}, G.P0); Object.keys(G.P0).forEach(k => {{ if (R && R[k] !== undefined && Number.isFinite(+R[k])) P[k] = +R[k]; }}); return G.gen(P); }}
    function run(R, OV) {{ return __place(__cl2O(__gen(R)), OV); }}
    return {{ run, gen: __gen, P0: G.P0 }};
  }})();""")
out.append("})();")
open('/home/claude/tcv4/ormodI.js', 'w', encoding='utf8').write('\n'.join(out) + '\n'); print('ormodI.js ok')
