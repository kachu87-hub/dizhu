# v9.6 原工具移植（第 2 批）：A 型護岸、0413 堆疊式蜂巢、0411 木樁捲包、木排樁護岸 → TCO_T；L 型溝、固定框 0202、預鑄格框植生 → TCO_D
# 產生 ormodH.js。model(R)：本系統幾何（cm）與每公尺數量（由斷面幾何量測）；prims(m)／run(R,OV)：原工具繪圖（數量表以本系統幾何覆寫）
import re
SRC = '/home/claude/tcv4/orig96/'
SHIM = r"""
  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }
"""
HEAD = r"""
  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };
"""
COMMON = r"""
  function __A(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  const __n = (k, d) => { const v = parseFloat(RR ? RR[k] : undefined); return Number.isFinite(v) ? v : d; };
  const __ell = (cx, cz, rx, rz, n) => Array.from({ length: n || 24 }, (_, i) => { const a = i / (n || 24) * 2 * Math.PI; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
  const __f = (v, d) => (+v).toFixed(d === undefined ? 2 : d);
  function setInputs(R, keys) { keys.forEach(k => { if (R && R[k] !== undefined && R[k] !== null && R[k] !== '') el('inp_' + k).value = String(R[k]); else el('inp_' + k).value = ''; }); }
  function sheet(fn, s, m) { O = []; const PAL = getPalette(), p = Object.assign({}, m.p, m.OV); fn(p, PAL); const sc = 1 / s; return O.map(o => { const q = Object.assign({}, o); if (q.p) q.p = q.p.map(([x, y]) => [x * sc, y * sc]); if (q.x !== undefined) { q.x *= sc; q.y *= sc; } if (q.r) q.r *= sc; if (q.h) q.h *= sc; return q; }); }
  const __def = (p, D) => { Object.keys(D).forEach(k => { p[k] = __n(k, D[k]); }); };
"""
STRIP = r"""
  const STRIP = s => String(s).replace(/\s*[（(]\s*圖號[^）)]*[）)]/g, '').replace(/\s*[（(]\s*\d{4}-\d\s*[/／]\s*\d{3}\s*[）)]/g, '').replace(/\s*圖號\s*[：:]?\s*[0-9A-Za-z#\-／/ ]+/g, ' ');
"""
def script_of(fn):
    h = open(SRC + fn, encoding='utf8').read()
    return h[h.rindex('<script>') + 8:h.rindex('</script>')]

# =====================================================================================
# A 型護岸（A型護岸.html）
# =====================================================================================
A_SUBS = [('let showGhost = true;', 'let showGhost = false;')]
A_JS = r"""
  const KEYS = ['H_cm', 'H_embed', 'b_cm', 'B_cm', 'm_front', 'm_back', 'W_top_stone', 'W_top_soil', 'H_stake', 'H_trench', 'sp1', 'sp2', 'W_bed', 'L_draw_cm', 'N_bay'];
  function model(R) {
    RR = R || {}; setInputs(R, KEYS);
    try {
      const p = getParams(); __def(p, { w19: 2.240, w13: 0.994, hRc: 200 });
      const H = p.H_cm, mf = p.m_front, mb = p.m_back, B = p.B_cm, b = p.b_cm, Wts = p.W_top_stone, Htr = p.H_trench, Hemb = Math.min(p.H_embed, H);
      const xCi = H * mf, xCm = xCi + Wts, xSb = B - b, xWt = B + (H - Htr) * mb, xSk = xCi + Math.max(Wts, p.W_top_soil);
      const stone = [[0, 0], [xCi, H], [xCm, H], [xSb, 0]], rc = [[xCm, H], [xWt, H - Htr], [B, 0], [xSb, 0]];
      const kF = Math.hypot(1, mf), hExp = p.H_cm <= p.H_embed ? H : H - Hemb, zBed = p.H_cm <= p.H_embed ? 0 : Hemb, xBed = zBed * mf, Lb = Math.hypot(xWt - B, H - Htr), noRc = H <= p.hRc;
      const r1 = noRc ? 0 : p.w19 * p.r1_len_cm / 100 * p.r1_cnt, r2 = noRc ? 0 : p.w13 * p.r2_len_m * p.r2_cnt;
      const Q = { stone: hExp * kF / 100, form: noRc ? 0 : Lb / 100, conc: __A(rc) / 1e4, r1, r2, eco: noRc ? 0 : 1 };
      const OV = { q_stone: +Q.stone.toFixed(3), formula_stone: `圖面石面斜長：露出高 ${__f(hExp / 100)}（H ${__f(H / 100)}－埋入 ${__f((H - hExp) / 100)}）× √(1＋${mf}²)`,
        q_form: +Q.form.toFixed(3), formula_form: noRc ? `H ≦ ${__f(p.hRc / 100)} m 免背側模板＝0` : `圖面背面斜長 √((${__f(H - Htr, 0)}×${mb})²＋${__f(H - Htr, 0)}²)/100 ＝ ${__f(Lb / 100, 3)}`,
        q_conc: +Q.conc.toFixed(3), formula_conc: `圖面 RC 牆斷面量測 ${__f(Q.conc, 4)} m² × 1.00 m`,
        r1_wt: +r1.toFixed(2), formula_r1: `(${p.r1_slope}+${p.r1_base}+${p.r1_hook})/100 × ${p.w19} × ${p.r1_cnt} 支（原圖配筋表）`, r2_wt: +r2.toFixed(2), formula_r2: `1.00 × ${p.w13} × ${p.r2_cnt} 支（原圖配筋表）`,
        q_rebar: +(r1 + r2).toFixed(2), formula_rebar: noRc ? '無配筋＝0' : `${__f(r1)}＋${__f(r2)}` };
      return { p, OV, Q, stone, rc, zBed, xBed, H, B, xCi, xCm, xWt, xSk, Htr, Hemb: H - hExp };
    } finally { RR = null; }
  }
  function prims(m) { return sheet((p, PAL) => { const bSec = drawCrossSectionView(CTX, 435, 15, 0.44, p, PAL), bPE = drawPlanAndElevationViews(CTX, Math.max(820, bSec.rightX + 45), 15, p, PAL); drawExplicitFormulaTableOnCanvas(CTX, 55, Math.max(bSec.bottomY, bPE.bottomY) + 48, p, PAL);
    cadText(CTX, `斷面量測（每公尺）：RC 牆 ${m.Q.conc.toFixed(3)} m²、石面露出斜長 ${m.Q.stone.toFixed(2)} m；溪床混凝土跨河床，本系統不列入護岸數量`, 55, -6, 11.5, '#fde047', 'left', '600', 0, 'NOTE'); }, 0.44, m); }
"""

# =====================================================================================
# 堆疊式蜂巢圍束網格護岸 0413
# =====================================================================================
H13_SUBS = [('let showGhost = true;', 'let showGhost = false;'),
            (': (xBaseLeft + 4 * stepX + (r - p.N_emb) * stepX);', ': (xBaseLeft + p.kStep0 * stepX + (r - p.N_emb) * stepX);')]
H13_JS = r"""
  const KEYS = ['N_up', 'N_emb', 'H_cm', 'W1_cm', 'W2_cm', 'N_conc_cells', 'd_cell', 'h_cell', 's_step', 'reinf_step', 'L_reinf', 'pin_cells', 'L_panel', 'W_panel', 'L_pin', 'L_tot_m', 'L_draw_cm', 'N_bay'];
  function model(R) {
    RR = R || {}; setInputs(R, KEYS);
    try {
      const p = getParams(); __def(p, { kStep0: 4, kRebar: 1.25, ripW: 120, kRipH: 1.5, matAdd: 20 });
      const d = p.d_cell, h = p.h_cell, s = p.s_step, Nt = p.N_tot, Ne = p.N_emb, Nc = p.N_conc_cells, L = [];
      for (let r = 0; r < Nt; r++) { const base = r < Ne, n = base ? p.nCells_W2 : p.nCells_W1, x0 = base ? 0 : (p.kStep0 + r - Ne) * s; L.push({ r, n, x0, x1: x0 + n * d, z0: r * h, z1: (r + 1) * h, cc: r === 0 ? n : Math.min(Nc, n) }); }
      const poly = rows => { if (!rows.length) return null; const P = []; rows.forEach(q => P.push([q.lo, q.z0], [q.lo, q.z1])); for (let i = rows.length - 1; i >= 0; i--) P.push([rows[i].hi, rows[i].z1], [rows[i].hi, rows[i].z0]); return P; };
      const cRows = L.filter(q => q.cc > 0).map(q => ({ lo: q.x0, hi: q.x0 + q.cc * d, z0: q.z0, z1: q.z1 })), gRows = L.filter(q => q.cc < q.n).map(q => ({ lo: q.x0 + q.cc * d, hi: q.x1, z0: q.z0, z1: q.z1 }));
      // 連續性：相鄰層區間須重疊，否則分段
      const split = rows => { const out = []; let cur = []; rows.forEach(q => { const pv = cur[cur.length - 1]; if (pv && (Math.abs(pv.z1 - q.z0) > 1e-6 || q.lo >= pv.hi - 1e-6 || q.hi <= pv.lo + 1e-6)) { out.push(cur); cur = []; } cur.push(q); }); if (cur.length) out.push(cur); return out.map(poly); };
      const conc = split(cRows), grav = split(gRows);
      const zBed = Ne * h, xBed = 0, top = L[Nt - 1], hR = Ne * h * p.kRipH, rip = [[-p.ripW, zBed], [0, zBed + hR / 2], [0, zBed - hR / 2]];
      const rf = L.filter(q => (q.r + 1) % p.reinf_step === 0 && q.r < Nt - 1).map(q => ({ z: q.z1, x0: q.x0, len: Math.max((q.n + 2) * d, p.L_reinf) }));
      const geo = L.reduce((a, q) => a + q.n * d, 0) / 100, Vc = conc.reduce((a, P) => a + __A(P), 0) / 1e4, Vg = grav.reduce((a, P) => a + __A(P), 0) / 1e4, pinSp = p.pin_cells * d;
      const pins = rf.reduce((a, q) => a + Math.max(2, Math.floor(q.len / pinSp + 1e-9)), 0), Lrf = rf.reduce((a, q) => a + q.len, 0) / 100, Wb = p.nCells_W2 * d;
      const Q = { geo, conc: Vc, grav: Vg, reinf: Lrf, mat: (Wb + p.matAdd) / 100, pin: pins, rbar: p.nCells_W1 * p.kRebar, rip: __A(rip) / 1e4 };
      const OV = { q_geocell_area: +geo.toFixed(2), formula_geocell_area: `[${Ne} 層基礎 × ${p.nCells_W2} 格 + ${p.N_up} 層牆身 × ${p.nCells_W1} 格] × 格寬 ${__f(d / 100)} m × 1.00 m（圖面）`,
        q_conc_vol: +Vc.toFixed(3), formula_conc_vol: `圖面混凝土格面積量測：底層全格 ${p.nCells_W2} 格＋其餘 ${Nt - 1} 層外側 ${Nc} 格 × ${__f(d / 100)}×${__f(h / 100)} ＝ ${__f(Vc, 3)} m²`,
        q_gravel_vol: +Vg.toFixed(3), formula_gravel_vol: `圖面碎石／沃土格面積量測 ${__f(Vg, 3)} m²（總格面積扣混凝土格）`,
        nReinfLayers: rf.length, q_reinf_area: +Lrf.toFixed(2), formula_reinf_area: `圖面加勁材 ${rf.length} 層（每 ${p.reinf_step} 層一道、頂層不設）× 長 max(格寬＋2 格, L ${p.L_reinf}) ＝ ${__f(Lrf)} m`,
        q_mat_area: +Q.mat.toFixed(2), formula_mat_area: `(基礎寬 ${p.nCells_W2}×${__f(d / 100)}＝${__f(Wb / 100)} m＋兩側預留 ${__f(p.matAdd / 100)} m) × 1.00 m`,
        q_pin_cnt: pins, formula_pin_cnt: `${rf.length} 層加勁材 × [長 / (${p.pin_cells} 格×${__f(d / 100)} m)] 取整數 ＝ ${pins} 支/m`,
        q_rebar_cnt: +Q.rbar.toFixed(2), formula_rebar_cnt: `每層 ${p.nCells_W1} 格 × ${p.kRebar} 支/m（貫穿固定）`,
        q_riprap_vol: +Q.rip.toFixed(3), formula_riprap_vol: `0.5 × 寬 ${__f(p.ripW / 100)} × 高 ${__f(hR / 100)}（基礎 ${Ne} 層 × ${__f(h / 100)} × ${p.kRipH}）` };
      return { p, OV, Q, L, conc, grav, rip, rf, zBed, xBed, top, H: (Nt - Ne) * h, D: zBed, xMax: Math.max(...L.map(q => q.x1)) };
    } finally { RR = null; }
  }
  function prims(m) { return sheet((p, PAL) => { const bSec = drawMainCrossSectionView(CTX, 35, 12, p, PAL), bDetA = drawDetailAView(CTX, 35, bSec.bottomY + 28, p, PAL), mid = Math.max(bSec.rightX, bDetA.rightX) + 30, bPE = drawPlanAndElevationViews(CTX, mid, 12, p, PAL), bR = drawRightDetailsCluster(CTX, bPE.rightX + 25, 12, p, PAL);
    drawExplicitFormulaTableOnCanvas(CTX, 45, Math.max(bDetA.bottomY, bPE.bottomY, bR.bottomY) + 45, p, PAL);
    cadText(CTX, `斷面量測（每公尺）：混凝土格 ${m.Q.conc.toFixed(3)} m²、碎石格 ${m.Q.grav.toFixed(3)} m²、網格展開 ${m.Q.geo.toFixed(2)} m；背填由本系統土方計算`, 45, -6, 11.5, '#fde047', 'left', '600', 0, 'NOTE'); }, 0.725, m); }
"""

# =====================================================================================
# 木樁捲包護岸 0411
# =====================================================================================
COIR_SUBS = [('let showGhost = true;', 'let showGhost = false;'),
             ('p.stepX_roll = Math.round(p.W_roll * 0.53);', "p.stepX_roll = Math.round(p.W_roll * num('inp_kStepX', 0.53));"),
             ('p.stepY_roll = Math.round(p.D_roll * 0.88);', "p.stepY_roll = Math.round(p.D_roll * num('inp_kStepY', 0.88));"),
             ('const riseToCrest = 36 * s;', 'const riseToCrest = p.riseCrest * s;'),
             ('const xCrestEnd = xCrestKnee + 115 * s;', 'const xCrestEnd = xCrestKnee + p.crestW * s;')]
COIR_JS = r"""
  const KEYS = ['L1', 'Lp', 'd1', 'S1', 'L2', 'd2', 'S2', 'N_rolls', 'D_roll', 'W_roll', 'L_roll_m', 'm_back', 'W_rip', 'L_elev', 'L_tot_m', 'kStepX', 'kStepY'];
  function model(R) {
    RR = R || {}; setInputs(R, KEYS);
    try {
      const p = getParams(); __def(p, { kStepX: 0.53, kStepY: 0.88, kRx: 0.95, kRy: 0.25, kSx: 0.12, kSy: 0.92, riseCrest: 36, crestW: 115, kRip: 0.6, tip: 15 });
      const rx = p.W_roll / 2, ry = p.D_roll / 2, he = p.H_exp1, d1 = p.d1, d2 = p.d2, N = p.N_rolls;
      const pile = (cx, zt, L, d) => [[cx - d / 2, zt], [cx + d / 2, zt], [cx + d / 2, zt - L + Math.min(p.tip, L / 3)], [cx, zt - L], [cx - d / 2, zt - L + Math.min(p.tip, L / 3)]];
      const rolls = [], stakes = [];
      for (let i = 0; i < N; i++) { const cx = d1 / 2 + rx * p.kRx + i * p.stepX_roll, cz = he + ry * p.kRy + i * p.stepY_roll; rolls.push({ cx, cz, P: __ell(cx, cz, rx, ry, 24) }); const sx = cx - rx * p.kSx, st = cz + ry * p.kSy; stakes.push(pile(sx, st, p.L2, d2)); }
      const pile1 = pile(0, he, p.L1, d1), hRip = p.D_roll * p.kRip, rip = [[-d1 / 2 - p.W_rip, 0], [-d1 / 2, 0], [-d1 / 2, hRip]];
      const last = rolls[N - 1], x0s = stakes[N - 1][0][0] + d2 / 2 - d2 * 0.8, z0s = last.cz + ry * 0.72, xKnee = x0s + p.riseCrest * p.m_back, zCrest = z0s + p.riseCrest, xEnd = xKnee + p.crestW;
      const Hrev = (N - 1) * p.stepY_roll + p.D_roll, aRoll = Math.PI * rx * ry;
      const Q = { p1n: 100 / p.S1, p1L: 100 / p.S1 * p.L1 / 100, p2n: N * 100 / p.S2, p2L: N * 100 / p.S2 * p.L2 / 100, rollL: N, rollV: N * aRoll / 1e4, seam: N / p.L_roll_m, geo: (Hrev + p.W_roll) / 100, rip: __A(rip) / 1e4 };
      const OV = { q_pile1_cnt: +Q.p1n.toFixed(2), q_pile1_len: +Q.p1L.toFixed(2), q_pile2_cnt: +Q.p2n.toFixed(2), q_pile2_len: +Q.p2L.toFixed(2), q_roll_len: N, q_seam_cnt: +Q.seam.toFixed(2),
        q_roll_vol: +Q.rollV.toFixed(3), formula_roll_vol: `${N} 層 × 圖面捲包橢圓 π×${__f(rx / 100)}×${__f(ry / 100)} ＝ ${__f(aRoll / 1e4, 4)} m²/層`,
        q_geo_area: +Q.geo.toFixed(2), formula_geo_area: `(圖面護岸高 ${__f(Hrev / 100)}［${p.D_roll}＋${N - 1}×${p.stepY_roll}］＋底部 L 型折入 ${__f(p.W_roll / 100)}) × 1.00 m`,
        q_riprap_vol: +Q.rip.toFixed(3), formula_riprap_vol: `0.5 × ${__f(p.W_rip / 100)} × ${__f(hRip / 100)}（${p.kRip}×D）× 1.00 m`, H_revet_cm: Math.round(Hrev) };
      const face = [[-d1 / 2, 0], [-d1 / 2, he]].concat(rolls.map(q => [q.cx - rx * 0.5, q.cz + ry * 0.87]), [[x0s, z0s], [xKnee, zCrest], [xEnd, zCrest]]);
      return { p, OV, Q, pile1, stakes, rolls, rip, face, zBed: 0, xBed: -d1 / 2, zTop: zCrest, xKnee, xEnd, H: zCrest, D: p.L1 - he, zf: he - p.L1, xMax: last.cx + rx, Hrev };
    } finally { RR = null; }
  }
  function prims(m) { return sheet((p, PAL) => { const s = 1.25, bL = drawElevationAndPlanViews(CTX, 45, 15, s, p, PAL), rx = bL.rightX + 55, bD = drawCoirRollDetailsCluster(CTX, rx, 12, p, PAL), bS = drawCrossSectionView(CTX, rx + 10, bD.bottomY + 18, s * 0.96, p, PAL);
    drawExplicitFormulaTableOnCanvas(CTX, 55, Math.max(bL.bottomY, bS.bottomY) + 45, p, PAL);
    cadText(CTX, `斷面量測（每公尺）：捲包 ${m.p.N_rolls} 層（橢圓 ${m.p.W_roll}×${m.p.D_roll}）、護岸高 ${(m.Hrev / 100).toFixed(2)} m；背填由本系統土方計算`, 55, -6, 11.5, '#fde047', 'left', '600', 0, 'NOTE'); }, 1.25, m); }
"""

# =====================================================================================
# 木排樁護岸
# =====================================================================================
WPR_SUBS = [('let showGhost = true;', 'let showGhost = false;'),
            ('const nLaths = Math.max(5, Math.round((p.H_step * 0.88) / p.D_lath));', 'const nLaths = Math.max(5, Math.round((p.H_step * p.kLath) / p.D_lath));')]
WPR_JS = r"""
  const KEYS = ['N_tiers', 'L_pile', 'Lp_embed', 'D_pile', 'D_lath', 'S_strut', 'm_slope', 'W_step', 'H_step', 'T_cobble', 'T_soil', 'L_geo_lap', 'W_rip', 'H_rip', 'L_plan', 'L_tot_m'];
  function model(R) {
    RR = R || {}; setInputs(R, KEYS);
    try {
      const p = getParams(); __def(p, { kLath: 0.88, tip: 22, strutDn: 8, strutUp: 22, strutT: 11, soilDrop: 14, crestRise: 8, kCrest: 0.95, kRipTop: 0.8, kRipUp: 0.45 });
      const N = p.N_tiers, W = p.W_step, Hs = p.H_step, Dp = p.D_pile, Dl = p.D_lath, he = p.H_exp, Lp = p.L_pile, nL = Math.max(5, Math.round(Hs * p.kLath / Dl));
      const T = []; for (let t = 0; t < N; t++) { const xb = t * W, zt = he + t * Hs; T.push({ t, xb, xf: xb - Dp, zt, zb: zt - Lp }); }
      const piles = T.map(q => [[q.xf, q.zt], [q.xb, q.zt], [q.xb, q.zb + p.tip], [q.xf + Dp / 2, q.zb], [q.xf, q.zb + p.tip]]);
      const laths = T.map(q => [[q.xb, q.zt], [q.xb + Dl, q.zt], [q.xb + Dl, q.zt - nL * Dl * 1.01], [q.xb, q.zt - nL * Dl * 1.01]]);
      let strut = null, cob = null; const soils = [];
      T.forEach(q => { const nf = q.xb + W - Dp;
        if (q.t === 0 && N >= 2) { const a = [q.xb + Dl, q.zt - p.strutDn], b = [nf, q.zt + p.strutUp]; strut = [a, b, [b[0], b[1] - p.strutT], [a[0], a[1] - p.strutT]]; cob = [a, b, [b[0], b[1] + p.T_cobble], [a[0], a[1] + p.T_cobble]]; }
        else { const xe = q.t < N - 1 ? nf : q.xb + W * p.kCrest, ze = q.t < N - 1 ? q.zt + Hs - p.soilDrop : q.zt + p.crestRise; soils.push([[q.xb, q.zt], [xe, ze], [xe, ze - p.T_soil], [q.xb, q.zt - p.T_soil]]); } });
      const rip = [[-Dp - p.W_rip, -p.H_rip * (1 - p.kRipUp)], [-Dp, -p.H_rip * (1 - p.kRipUp)], [-Dp, p.H_rip * p.kRipUp], [-Dp - p.W_rip * p.kRipTop, p.H_rip * p.kRipUp]];
      const sp2 = 2 * p.S_strut / 100, strutL = strut ? Math.hypot(strut[1][0] - strut[0][0], strut[1][1] - strut[0][1]) / 100 / sp2 : 0;
      const grass = soils.reduce((a, P) => a + Math.hypot(P[1][0] - P[0][0], P[1][1] - P[0][1]), 0) / 100, soil = soils.reduce((a, P) => a + __A(P), 0) / 1e4;
      const geoH = nL * Dl * 1.01, Q = { pn: N * 3 / sp2, pL: N * 3 / sp2 * Lp / 100, lath: N * nL * 1 + strutL, cob: cob ? __A(cob) / 1e4 : 0, rip: __A(rip) / 1e4, geo: N * (geoH + p.L_geo_lap) / 100, grass, soil };
      const OV = { q_pile_cnt: +Q.pn.toFixed(2), q_pile_len: +Q.pL.toFixed(2),
        q_lath_len: +Q.lath.toFixed(2), formula_lath_len: `${N} 階 × 圖面橫木 ${nL} 支（${Hs}×${p.kLath}/${Dl}）× 1.0 m` + (strut ? `＋木橫桿 圖面斜長 ${__f(strutL * sp2)} m / ${__f(sp2)} m` : ''),
        q_cobble_vol: +Q.cob.toFixed(3), formula_cobble_vol: cob ? `圖面橫桿上卵塊石帶：水平寬 ${__f((W - Dp - Dl) / 100)}（${W}－樁 ${Dp}－橫木 ${Dl}）× 厚 ${__f(p.T_cobble / 100)}` : '單階無橫桿間卵塊石＝0',
        q_riprap_vol: +Q.rip.toFixed(3), formula_riprap_vol: `圖面梯形 (底 ${__f(p.W_rip / 100)}＋頂 ${__f(p.W_rip * p.kRipTop / 100)})/2 × 高 ${__f(p.H_rip / 100)}`,
        q_geo_area: +Q.geo.toFixed(2), formula_geo_area: `${N} 階 × (圖面橫木高 ${__f(geoH / 100)}＋折入 ${__f(p.L_geo_lap / 100)}) × 1.00 m`,
        q_grass_area: +grass.toFixed(2), formula_grass_area: `圖面客土植生帶 ${soils.length} 段斜長合計 ${__f(grass)} m × 1.00 m`, q_soil_vol: +soil.toFixed(3), formula_soil_vol: `圖面客土帶面積 ${__f(soil, 3)} m²（厚 ${p.T_soil} cm）` };
      const face = [[-Dp, 0], [-Dp, he]]; T.forEach(q => { if (q.t > 0) face.push([q.xf, q.zt]); face.push([q.xb, q.zt]); if (q.t === 0 && cob) face.push([cob[3][0], cob[3][1]], [cob[2][0], cob[2][1]]); }); const lt = T[N - 1]; face.push([lt.xb + W * p.kCrest, lt.zt + p.crestRise]);
      return { p, OV, Q, T, piles, laths, strut, cob, soils, rip, face, zBed: 0, xBed: -Dp, zTop: lt.zt + p.crestRise, xTop0: lt.xb, xTop1: lt.xb + W * p.kCrest, zf: he - Lp, H: lt.zt + p.crestRise, D: Lp - he, nL };
    } finally { RR = null; }
  }
  function prims(m) { return sheet((p, PAL) => { const s = 0.62, bP = drawTimberPilePlanView(CTX, 85, 15, s, p, PAL);
    for (let t = 0; t < p.N_tiers; t++) { const gx = bP.x0 + t * (p.W_step * s); cadLine(CTX, gx, bP.bottomY - 35, gx, bP.bottomY + 25, PAL.secondaryLine, 0.85, [4, 5], 'ALIGN_GUIDE'); }
    const bS = drawTerracedCrossSectionView(CTX, bP.x0, bP.bottomY + 18, s, p, PAL), rx = Math.max(bP.rightX + 65, bS.rightX + 45), bE = drawTimberPileElevationView(CTX, rx, 20, s, p, PAL), bD = drawTimberPileDetailView(CTX, rx + 45, bE.bottomY + 20, p, PAL);
    drawExplicitFormulaTableOnCanvas(CTX, 75, Math.max(bS.bottomY, bD.bottomY) + 48, p, PAL);
    cadText(CTX, `斷面量測（每公尺）：${p.N_tiers} 階、每階橫木 ${m.nL} 支、客土帶 ${m.soils.length} 段；背填由本系統土方計算`, 75, -6, 11.5, '#fde047', 'left', '600', 0, 'NOTE'); }, 0.62, m); }
"""

REV = [('arev', 'A型護岸.html', A_SUBS, A_JS), ('hc13', 'o0413.html', H13_SUBS, H13_JS), ('coir', 'o0411.html', COIR_SUBS, COIR_JS), ('wpr', 'owpr.html', WPR_SUBS, WPR_JS)]
FILES = {'A型護岸.html': 'oa.html'}

# =====================================================================================
# TCO_D 型（run(R, OV)）：L 型溝、固定框、預鑄格框植生
# =====================================================================================
LG_SUBS = [('let showGhost = true;', 'let showGhost = false;'),
           ('const x2_botL = x1_wallBotR - 16 * s;', 'const x2_botL = x1_wallBotR - p.cOff * s;'),
           ('const x2_topL = x2_botL - 7.5 * s;', 'const x2_topL = x2_botL - p.cBat * s;'),
           ('[x3_0 + 6 * s, y3_topL],', '[x3_0 + p.sA * s, y3_topL],'), ('y3_botInv - 18 * s', 'y3_botInv - p.sB * s'), ('[x3_right - 4 * s, y3_topR],', '[x3_right - p.sC * s, y3_topR],'),
           ('const y3_topR = y3_topL + 16 * s;', 'const y3_topR = y3_topL + p.sD * s;'), ('[x3_right, y3_topR + 18 * s],', '[x3_right, y3_topR + p.sE * s],'), ('[x3_mid + 4 * s, y3_botInv],', '[x3_mid + p.sF * s, y3_botInv],'),
           ('[x3_mid - 5 * s, y3_botInv],', '[x3_mid - p.sG * s, y3_botInv],'), ('const y3_leftBot = y3_topL + 24.3 * s;', 'const y3_leftBot = y3_topL + p.sH * s;'),
           ('const rLongCob = (p.D_cob_cm * 0.52) * s;', 'const rLongCob = (p.D_cob_cm * p.kL) * s;'), ('const rShortCob = (p.D_cob_cm * 0.36) * s;', 'const rShortCob = (p.D_cob_cm * p.kS) * s;')]
D_TOOLS = [
  dict(key='lgut', file='ol.html', s=1.95, subs=LG_SUBS, pre="Object.entries({ cOff: 16, cBat: 7.5, sA: 6, sB: 18, sC: 4, sD: 16, sE: 18, sF: 4, sG: 5, sH: 24.3, kL: 0.52, kS: 0.36 }).forEach(([k, v]) => { p[k] = +(R && R[k] !== undefined ? R[k] : v); });",
       draw="""const bSec = drawThreeOriginalCrossSections(CTX, 20, 10, p, PAL), bPP = drawPlanAndLongitudinalViews(CTX, bSec.rightX + 25, 10, p, PAL); drawExplicitFormulaTableOnCanvas(CTX, 30, Math.max(bSec.bottomY, bPP.bottomY) + 38, p, PAL);"""),
  dict(key='fix', file='ofix.html', s=1.0, subs=[('let showGhost = true;', 'let showGhost = false;')], pre='',
       draw="""const bSec = drawSlopedSectionView(CTX, 15, 10, p, PAL), rx = bSec.rightX + 15, bPlan = drawSynthesizedPlanView(CTX, rx, 10, p, PAL), bT = drawOriginalDesignTableOnCanvas(CTX, rx + 15, bPlan.bottomY + 8, p, PAL); drawExplicitFormulaTableOnCanvas(CTX, 25, Math.max(bSec.bottomY, bT.bottomY) + 38, p, PAL);"""),
  dict(key='pcf', file='opcf.html', s=1.0, subs=[('let showGhost = true;', 'let showGhost = false;')], pre='',
       draw="""const bPS = drawPlanAndSectionViews(CTX, 20, 10, p, PAL), bD = drawPrecastBarAndJointDetails(CTX, bPS.rightX + 20, 10, p, PAL); drawExplicitFormulaTableOnCanvas(CTX, 25, Math.max(bPS.bottomY, bD.bottomY) + 38, p, PAL);"""),
]

out = ["/* v9.6 原工具移植第 2 批：A 型護岸、堆疊式蜂巢 0413、木樁捲包 0411、木排樁護岸、L 型溝、固定框 0202、預鑄格框植生（gen_v96.py 自動產生，勿手改） */",
       "var TCO_T = window.TCO_T || (window.TCO_T = {}); var TCO_D = window.TCO_D || (window.TCO_D = {});"]
for key, fn, subs, js in REV:
    sc = script_of(FILES.get(fn, fn))
    for o, n in subs:
        assert o in sc, (key, o[:60]); sc = sc.replace(o, n)
    out.append(f"TCO_T['{key}'] = (function () {{\n{HEAD}\n{sc}\n{SHIM}\n{COMMON}\n{js}\n  return {{ model, prims }};\n}})();")
for T in D_TOOLS:
    sc = script_of(T['file'])
    for o, n in T['subs']:
        assert o in sc, (T['key'], o[:60]); sc = sc.replace(o, n)
    out.append(f"""TCO_D['{T['key']}'] = (function () {{
{HEAD}
{sc}
{SHIM}
{STRIP}
  function params(R) {{ Object.keys(R || {{}}).forEach(k => {{ el('inp_' + k).value = String(R[k]); }}); const p = getParams(); {T['pre']} return p; }}
  function run(R, OV) {{
    O = []; const PAL = getPalette(), p = params(R); Object.assign(p, R || {{}}, OV || {{}});
    {T['draw']}
    const sc = 1 / {T['s']}; return O.map(o => {{ const r = Object.assign({{}}, o); if (r.p) r.p = r.p.map(([x, y]) => [x * sc, y * sc]); if (r.x !== undefined) {{ r.x *= sc; r.y *= sc; }} if (r.r) r.r *= sc; if (r.h) r.h *= sc; if (r.s !== undefined && r.k === 'T') r.s = STRIP(r.s); return r; }});
  }}
  return {{ run, params }};
}})();""")
out.append("TCO_D.lgw = TCO_D.lgc = TCO_D.lgs = TCO_D.lgut;")
open('/home/claude/tcv4/ormodH.js', 'w', encoding='utf8').write('\n'.join(out) + '\n'); print('ormodH.js ok')
