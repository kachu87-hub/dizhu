/* v9.7 原工具移植第 3 批：紐澤西護欄新設／整修、消能式落石防護柵與土岩釘、木排樁擋土牆、木構擋土柵（gen_v97.py 自動產生，勿手改） */
var TCO_D = window.TCO_D || (window.TCO_D = {});
(function () {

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

  TCO_D['njn'] = (function () {
    const window = {};


  // =========================================================================
  // 1. DiZhu v8.7 CI Engine: window.NEW_JERSEY_NEW_GEN
  // =========================================================================
  var P0 = {
    H: 120, W_top: 27.5, W_mid: 5.0, W_bot: 17.5,
    H_up: 47.5, H_mid: 25.0, chamfer: 2.0, W_toe: 10.0,
    cover: 5.0, d_bar: 13, S_bar: 30,
    d_anchor: 16, S_anchor: 30, L_anchor: 50, D_embed: 20,
    L_run: 18.5, show_table: true, show_notes: true
  };

  var DEF = [
    { k: "H",        lbl: "護欄總高",     unit: "cm", min: 80,  max: 160, step: 5 },
    { k: "W_top",    lbl: "頂寬",         unit: "cm", min: 15,  max: 40,  step: 0.5 },
    { k: "W_mid",    lbl: "上斜水平展開", unit: "cm", min: 0,   max: 15,  step: 0.5 },
    { k: "W_bot",    lbl: "下斜水平展開", unit: "cm", min: 5,   max: 30,  step: 0.5 },
    { k: "H_up",     lbl: "上斜垂直高",   unit: "cm", min: 25,  max: 70,  step: 0.5 },
    { k: "H_mid",    lbl: "下斜垂直高",   unit: "cm", min: 10,  max: 40,  step: 0.5 },
    { k: "chamfer",  lbl: "頂角隅角",     unit: "cm", min: 0,   max: 5,   step: 0.5 },
    { k: "W_toe",    lbl: "背面銜接寬",   unit: "cm", min: 0,   max: 25,  step: 1 },
    { k: "cover",    lbl: "鋼筋保護層",   unit: "cm", min: 3.5, max: 8,   step: 0.5 },
    { k: "S_bar",    lbl: "鋼筋間距",     unit: "cm", min: 15,  max: 40,  step: 5 },
    { k: "L_anchor", lbl: "植筋總長",     unit: "cm", min: 30,  max: 80,  step: 5 },
    { k: "D_embed",  lbl: "植筋埋深",     unit: "cm", min: 15,  max: 40,  step: 5 },
    { k: "L_run",    lbl: "新設段總長",   unit: "m",  min: 1,   max: 500, step: 0.5 }
  ];

  var BAR_UNIT_WT = { 10: 0.560, 13: 0.994, 16: 1.560, 19: 2.250 };

  function polyArea(pts) {
    var a = 0;
    for (var i = 0; i < pts.length; i++) {
      var p1 = pts[i], p2 = pts[(i + 1) % pts.length];
      a += p1[0] * p2[1] - p2[0] * p1[1];
    }
    return Math.abs(a) * 0.5;
  }

  function createCollector() {
    var ents = [];
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    function touch(x, y) {
      if (isNaN(x) || isNaN(y)) return;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    function addLine(x1, y1, x2, y2, layer, color, lw, ltype) {
      ents.push({ t: "L", x1: x1, y1: y1, x2: x2, y2: y2, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.3, ltype: ltype || "SOLID" });
      touch(x1, y1); touch(x2, y2);
    }
    function addPoly(pts, closed, layer, color, lw, ltype, fill) {
      if (!pts || pts.length < 2) return;
      ents.push({ t: "P", pts: pts, closed: !!closed, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.3, ltype: ltype || "SOLID", fill: fill || null });
      for (var i = 0; i < pts.length; i++) touch(pts[i][0], pts[i][1]);
    }
    function addRect(x, y, w, h, layer, color, lw, ltype, fill) {
      addPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, layer, color, lw, ltype, fill);
    }
    function addCircle(cx, cy, r, layer, color, lw, ltype, fill) {
      ents.push({ t: "C", cx: cx, cy: cy, r: r, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.2, ltype: ltype || "SOLID", fill: fill || null });
      touch(cx - r, cy - r); touch(cx + r, cy + r);
    }
    function addText(x, y, text, h, align, rot, layer, color) {
      var th = h || 6;
      ents.push({ t: "T", x: x, y: y, text: String(text), h: th, align: align || "center", rot: rot || 0, layer: layer || "TEXT", color: color || "#f8fafc" });
      var estW = String(text).length * th * 0.72;
      var rad = (rot || 0) * Math.PI / 180;
      touch(x - Math.abs(Math.cos(rad) * estW * 0.55) - th, y - Math.abs(Math.sin(rad) * estW * 0.55) - th);
      touch(x + Math.abs(Math.cos(rad) * estW * 0.55) + th, y + Math.abs(Math.sin(rad) * estW * 0.55) + th);
    }
    function addDimH(x1, x2, yRef, yDim, text, gap, th) {
      var g = gap || 8;
      var dir = yDim >= yRef ? 1 : -1;
      addLine(x1, yRef + dir * g, x1, yDim + dir * 4, "DIM", "#38bdf8", 0.9);
      addLine(x2, yRef + dir * g, x2, yDim + dir * 4, "DIM", "#38bdf8", 0.9);
      addLine(x1, yDim, x2, yDim, "DIM", "#38bdf8", 1.0);
      var tk = Math.min(3.5, Math.abs(x2 - x1) * 0.25);
      addLine(x1 - tk * 0.6, yDim - tk * 0.6, x1 + tk * 0.6, yDim + tk * 0.6, "DIM", "#38bdf8", 1.1);
      addLine(x2 - tk * 0.6, yDim - tk * 0.6, x2 + tk * 0.6, yDim + tk * 0.6, "DIM", "#38bdf8", 1.1);
      var fsz = th || 5.5;
      addText((x1 + x2) * 0.5, yDim + fsz * 0.72, text, fsz, "center", 0, "DIM", "#7dd3fc");
    }
    function addDimV(y1, y2, xRef, xDim, text, gap, th) {
      var g = gap || 8;
      var dir = xDim >= xRef ? 1 : -1;
      addLine(xRef + dir * g, y1, xDim + dir * 4, y1, "DIM", "#38bdf8", 0.9);
      addLine(xRef + dir * g, y2, xDim + dir * 4, y2, "DIM", "#38bdf8", 0.9);
      addLine(xDim, y1, xDim, y2, "DIM", "#38bdf8", 1.0);
      var tk = Math.min(3.5, Math.abs(y2 - y1) * 0.2);
      addLine(xDim - tk * 0.6, y1 - tk * 0.6, xDim + tk * 0.6, y1 + tk * 0.6, "DIM", "#38bdf8", 1.1);
      addLine(xDim - tk * 0.6, y2 - tk * 0.6, xDim + tk * 0.6, y2 + tk * 0.6, "DIM", "#38bdf8", 1.1);
      var fsz = th || 5.5;
      addText(xDim - fsz * 0.85, (y1 + y2) * 0.5, text, fsz, "center", 90, "DIM", "#7dd3fc");
    }
    function addLeader(xPt, yPt, xKnee, yKnee, xEnd, text, align, th) {
      addLine(xPt, yPt, xKnee, yKnee, "LEADER", "#94a3b8", 0.9);
      if (xEnd !== xKnee) addLine(xKnee, yKnee, xEnd, yKnee, "LEADER", "#94a3b8", 0.9);
      addCircle(xPt, yPt, 1.0, "LEADER", "#94a3b8", 0.9, "SOLID", "#94a3b8");
      var fsz = th || 5.5;
      var lines = String(text).split("\n");
      for (var i = 0; i < lines.length; i++) {
        addText(xEnd + (align === "left" ? 2.5 : align === "right" ? -2.5 : 0), yKnee + (lines.length - 1 - i) * fsz * 1.3 - (lines.length - 1) * fsz * 0.5, lines[i], fsz, align || "left", 0, "TEXT", "#e2e8f0");
      }
    }
    function getBBox() {
      if (minX === Infinity) return { minX: 0, maxX: 100, minY: 0, maxY: 100, w: 100, h: 100 };
      return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, w: maxX - minX, h: maxY - minY };
    }
    function shiftAndPush(target, dx, dy) {
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        if (e.t === "L") target.push({ t: "L", x1: e.x1 + dx, y1: e.y1 + dy, x2: e.x2 + dx, y2: e.y2 + dy, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype });
        else if (e.t === "P") {
          var np = []; for (var j = 0; j < e.pts.length; j++) np.push([e.pts[j][0] + dx, e.pts[j][1] + dy]);
          target.push({ t: "P", pts: np, closed: e.closed, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype, fill: e.fill });
        } else if (e.t === "C") target.push({ t: "C", cx: e.cx + dx, cy: e.cy + dy, r: e.r, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype, fill: e.fill });
        else if (e.t === "T") target.push({ t: "T", x: e.x + dx, y: e.y + dy, text: e.text, h: e.h, align: e.align, rot: e.rot, layer: e.layer, color: e.color });
      }
    }
    return { ents: ents, addLine: addLine, addPoly: addPoly, addRect: addRect, addCircle: addCircle, addText: addText, addDimH: addDimH, addDimV: addDimV, addLeader: addLeader, getBBox: getBBox, shiftAndPush: shiftAndPush };
  }

  function pointInPoly(px, py, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function gen(rawP) {
    var P = {};
    for (var k in P0) P[k] = (rawP && rawP[k] !== undefined) ? rawP[k] : P0[k]; if (rawP) for (var k2 in rawP) if (!(k2 in P)) P[k2] = rawP[k2];

    var W_tot = P.W_top + P.W_mid + P.W_bot;
    var H_base = Math.max(5, P.H - P.H_up - P.H_mid);
    var ch = Math.min(P.chamfer, P.W_top * 0.25);
    var xTopL = P.W_bot + P.W_mid;

    // Outer New Jersey barrier polygon (clockwise from bottom-left (0,0))
    var poly = [
      [0, 0],
      [0, H_base],
      [P.W_bot, H_base + P.H_mid],
      [xTopL, P.H - ch],
      [xTopL + ch, P.H],
      [W_tot - ch, P.H],
      [W_tot, P.H - ch],
      [W_tot, 0]
    ];

    // Exact area via Shoelace formula
    var A_conc_cm2 = polyArea(poly);
    var A_conc_m2 = A_conc_cm2 / 10000;

    // Formwork perimeters (m2 per m)
    var lenMid = Math.sqrt(P.H_mid * P.H_mid + P.W_bot * P.W_bot);
    var lenUp = Math.sqrt(P.H_up * P.H_up + P.W_mid * P.W_mid);
    var P_front_cm = H_base + lenMid + lenUp;
    // Back side: lower 70cm (capped at H) is ordinary wood form, upper exposed back + front is steel form
    var H_wood_cm = Math.min(P.H, (P.hWood === undefined ? 70 : P.hWood));
    var H_back_steel_cm = Math.max(0, P.H - H_wood_cm);
    var A_steel_m2 = (P_front_cm + H_back_steel_cm) / 100;
    var A_wood_m2 = H_wood_cm / 100;

    // Rebar geometry & weight (R1 right vertical, R2 left bent, R3 longitudinal dots)
    var cov = P.cover;
    var L_R1_cm = (P.H - 2 * cov) + 28; // with top/bottom hooks
    var L_R2_cm = Math.max(10, H_base - cov) + lenMid + Math.max(10, P.H_up - cov) + 28;
    var nTransPerM = 100 / P.S_bar;
    var nR3_left = Math.max(2, Math.floor((P.H - 2 * cov) / P.S_bar) + 1);
    var nR3_right = Math.max(2, Math.floor((P.H - 2 * cov) / P.S_bar) + 1);
    var nR3_tot = nR3_left + nR3_right;
    var unitWtBar = P.wBar || BAR_UNIT_WT[P.d_bar] || 0.994;
    var L_rebar_per_m = ((L_R1_cm + L_R2_cm) / 100) * nTransPerM + nR3_tot * 1.0;
    var W_rebar_per_m = L_rebar_per_m * unitWtBar;

    // Chemical anchors (phi16@30, L=50, embed=20)
    var L_ext = Math.max(5, P.L_anchor - P.D_embed);
    var N_anc_tot = Math.ceil((P.L_run * 100) / P.S_anchor) + 1;
    var unitWtAnc = P.wAnc || BAR_UNIT_WT[P.d_anchor] || 1.560;
    var W_anc_tot = N_anc_tot * (P.L_anchor / 100) * unitWtAnc;

    var rows = [
      { name: "210 kgf/cm² 混凝土", unit: "m³", perM: A_conc_m2, tot: A_conc_m2 * P.L_run,
        fx: "斷面積 " + A_conc_cm2.toFixed(0) + "cm²/10000 = " + A_conc_m2.toFixed(3) + " × " + P.L_run.toFixed(1) + "m" },
      { name: "普通模板 (背面封模)", unit: "m²", perM: A_wood_m2, tot: A_wood_m2 * P.L_run,
        fx: H_wood_cm.toFixed(1) + "cm/100 = " + A_wood_m2.toFixed(2) + " × " + P.L_run.toFixed(1) + "m" },
      { name: "鋼模板 (正面折線+露出背)", unit: "m²", perM: A_steel_m2, tot: A_steel_m2 * P.L_run,
        fx: "(" + H_base.toFixed(1) + "+" + lenMid.toFixed(1) + "+" + lenUp.toFixed(1) + "+" + H_back_steel_cm.toFixed(1) + ")/100 × " + P.L_run.toFixed(1) + "m" },
      { name: "鋼筋 (R1/R2/R3 " + P.d_bar + "φ@" + P.S_bar + ")", unit: "kg", perM: W_rebar_per_m, tot: W_rebar_per_m * P.L_run,
        fx: "[(" + (L_R1_cm/100).toFixed(2) + "+" + (L_R2_cm/100).toFixed(2) + ")×" + nTransPerM.toFixed(2) + "+" + nR3_tot + "支]×" + unitWtBar.toFixed(3) + " × " + P.L_run.toFixed(1) + "m" },
      { name: "化學植筋 (φ" + P.d_anchor + "@" + P.S_anchor + " L=" + P.L_anchor + ")", unit: "支", perM: 100 / P.S_anchor, tot: N_anc_tot,
        fx: "ceil(" + P.L_run.toFixed(1) + "×100/" + P.S_anchor + ")+1 (植筋重 " + W_anc_tot.toFixed(1) + "kg 另計)" }
    ];

    if (rawP && rawP.__OV) rows = rawP.__OV(rows);
    var checks = [
      { lbl: "化學植筋埋深 D_embed≧20cm", val: P.D_embed + "cm", ok: P.D_embed >= 20 },
      { lbl: "鋼筋保護層 cover≧5.0cm",     val: P.cover + "cm",   ok: P.cover >= 5.0 },
      { lbl: "護欄高度 110≦H≦130cm",     val: P.H + "cm",       ok: P.H >= 110 && P.H <= 130 },
      { lbl: "底部現地調整段 H_base>0",   val: H_base.toFixed(1) + "cm", ok: P.H - P.H_up - P.H_mid > 0 }
    ];

    // =======================================================================
    // View 1: Standard Cross Section (S=1/25, Unit: cm)
    // =======================================================================
    var vSec = createCollector();

    // Existing retaining wall top reference block below y=0 (matching P.7)
    var wallL = P.W_bot - 4;
    var wallR = W_tot + P.W_toe;
    var wallBot = -Math.max(36, P.D_embed + 16);
    var wallPoly = [[wallL, 0], [W_tot, 0], [wallR, wallBot], [wallL, wallBot]];
    vSec.addPoly(wallPoly, true, "EXIST", "#64748b", 1.2, "SOLID", "rgba(100,116,139,0.16)");
    // 45-deg hatch inside existing retaining wall
    for (var hx = wallL - 40; hx <= wallR + 20; hx += 8) {
      var xA = Math.max(wallL, hx), yA = wallBot + Math.max(0, wallL - hx);
      var xB = Math.min(wallR, hx + Math.abs(wallBot)), yB = Math.min(0, wallBot + (xB - hx));
      // Clip simply via midpoint check
      if (yB > yA + 2 && pointInPoly((xA + xB) * 0.5, (yA + yB) * 0.5, wallPoly)) {
        vSec.addLine(xA, yA, xB, yB, "EXIST_HATCH", "#475569", 0.7);
      }
    }
    vSec.addText((wallL + W_tot) * 0.5 + 2, wallBot * 0.55, "既設擋土牆", 5.5, "center", 0, "TEXT", "#94a3b8");

    // Short ground reference tick on left (no natural terrain line)
    vSec.addLine(-26, 0, 0, 0, "GROUND", "#64748b", 1.0);
    for (var gx = -24; gx <= -2; gx += 6) vSec.addLine(gx, 0, gx - 3.5, -5, "GROUND", "#64748b", 0.75);

    // New Jersey Barrier Concrete Outline
    vSec.addPoly(poly, true, "STRUCT", "#f8fafc", 2.0, "SOLID", "rgba(248,250,252,0.08)");

    // AR-CONC subtle concrete aggregate dots & triangles inside barrier
    for (var cx = 6; cx < W_tot - 4; cx += 11) {
      for (var cy = 8; cy < P.H - 6; cy += 13) {
        var jx = cx + ((cy * 7) % 5) - 2;
        var jy = cy + ((cx * 5) % 5) - 2;
        if (pointInPoly(jx, jy, poly)) {
          vSec.addPoly([[jx, jy], [jx + 2.2, jy + 0.8], [jx + 0.8, jy + 2.4]], true, "HATCH", "#475569", 0.6);
        }
      }
    }

    // Rebar R1 (Right vertical bar) & R2 (Left bent bar) — CNS 560 Red
    var r1X = W_tot - cov;
    vSec.addPoly([[r1X - (P.hk === undefined ? 10 : P.hk), cov], [r1X, cov], [r1X, P.H - cov], [xTopL + cov, P.H - cov]], false, "REBAR", "#ef4444", 1.8);
    var r2Pts = [
      [cov + (P.hk === undefined ? 10 : P.hk), cov], [cov, cov], [cov, H_base - 1],
      [P.W_bot + cov * 0.85, H_base + P.H_mid - 1],
      [xTopL + cov, P.H - cov]
    ];
    vSec.addPoly(r2Pts, false, "REBAR", "#ef4444", 1.8);

    // R3 Longitudinal distribution bars (red dots along both sides)
    for (var i3 = 0; i3 < nR3_right; i3++) {
      var y3 = cov + 4 + (i3 / Math.max(1, nR3_right - 1)) * (P.H - 2 * cov - 8);
      vSec.addCircle(r1X - 1.8, y3, 1.35, "REBAR", "#ef4444", 1.0, "SOLID", "#ef4444");
      // Compute left x along R2 at y3
      var lx3 = cov + 1.8;
      if (y3 > H_base + P.H_mid) {
        var tUp = (y3 - (H_base + P.H_mid)) / Math.max(1, P.H_up);
        lx3 = P.W_bot + tUp * P.W_mid + cov + 1.8;
      } else if (y3 > H_base) {
        var tMid = (y3 - H_base) / Math.max(1, P.H_mid);
        lx3 = tMid * P.W_bot + cov + 1.8;
      }
      vSec.addCircle(lx3, y3, 1.35, "REBAR", "#ef4444", 1.0, "SOLID", "#ef4444");
    }

    // Chemical anchor dowel (phi16@30, L=50, embed=20)
    var ancX = W_tot - P.W_toe - 4;
    if (ancX < wallL + 6) ancX = (wallL + W_tot) * 0.5;
    vSec.addLine(ancX, -P.D_embed, ancX, L_ext, "ANCHOR", "#f59e0b", 2.4);
    vSec.addLine(ancX - 2.2, 0, ancX - 2.2, -P.D_embed, "ANCHOR_GROUT", "#f59e0b", 0.8, "DASHED");
    vSec.addLine(ancX + 2.2, 0, ancX + 2.2, -P.D_embed, "ANCHOR_GROUT", "#f59e0b", 0.8, "DASHED");

    // Dimensions (retracted extension lines)
    // Top widths: 17.5 / 5 / 27.5 and total 50
    vSec.addDimH(0, P.W_bot, P.H, P.H + 18, P.W_bot.toFixed(1), 8, 5.2);
    if (P.W_mid > 0) vSec.addDimH(P.W_bot, xTopL, P.H, P.H + 18, P.W_mid.toFixed(1), 8, 5.2);
    vSec.addDimH(xTopL, W_tot, P.H, P.H + 18, P.W_top.toFixed(1), 8, 5.2);
    vSec.addDimH(0, W_tot, P.H + 20, P.H + 34, W_tot.toFixed(1), 6, 5.8);

    // Left heights: H_base (現地調整), H_mid, H_up and Total H
    vSec.addDimV(0, H_base, 0, -18, H_base.toFixed(1) + "(現地調整)", 8, 5.0);
    vSec.addDimV(H_base, H_base + P.H_mid, 0, -18, P.H_mid.toFixed(1), 8, 5.2);
    vSec.addDimV(H_base + P.H_mid, P.H, 0, -18, P.H_up.toFixed(1), 8, 5.2);
    vSec.addDimV(0, P.H, -22, -36, "H=" + P.H.toFixed(0) + " (約110~130)", 8, 5.6);

    // Toe width 10
    if (P.W_toe > 0) vSec.addDimH(W_tot, W_tot + P.W_toe, 0, -14, P.W_toe.toFixed(0), 6, 4.8);

    // Leaders
    vSec.addLeader(xTopL + ch * 0.5, P.H - ch * 0.5, xTopL - 12, P.H + 10, xTopL - 28, P.chamfer + "cm隅角", "right", 5.2);
    vSec.addLeader(W_tot - 4, P.H - 18, W_tot + 18, P.H - 8, W_tot + 38, "210kgf/cm²混凝土", "left", 5.5);
    vSec.addLeader(r1X, P.H * 0.42, W_tot + 18, P.H * 0.42, W_tot + 36, "R1 " + P.d_bar + "φ@" + P.S_bar, "left", 5.4);
    vSec.addLeader(P.W_bot * 0.5 + cov, H_base + P.H_mid * 0.5, -16, H_base + P.H_mid * 0.75, -36, "R2 " + P.d_bar + "φ@" + P.S_bar, "right", 5.4);
    vSec.addLeader(cov + 2, H_base * 0.65, -16, H_base * 0.65, -36, "R3 " + P.d_bar + "φ@" + P.S_bar, "right", 5.4);
    vSec.addLeader(ancX, -P.D_embed * 0.5, W_tot + 20, -24, W_tot + 36, "植筋φ" + P.d_anchor + "@" + P.S_anchor + "cm\nL=" + P.L_anchor + "cm (埋深" + P.D_embed + "cm)", "left", 5.3);

    // Title
    vSec.addText(W_tot * 0.5, wallBot - 22, "新設紐澤西護欄標準圖", 8.5, "center", 0, "TITLE", "#f8fafc");
    vSec.addLine(W_tot * 0.5 - 46, wallBot - 28, W_tot * 0.5 + 46, wallBot - 28, "TITLE", "#f8fafc", 1.2);
    vSec.addText(W_tot * 0.5, wallBot - 36, "S=1/25, Unit: cm  ｜  施作長度 L=" + P.L_run.toFixed(1) + "m", 5.4, "center", 0, "TEXT", "#94a3b8");

    // =======================================================================
    // View 2: Right Panel — Per-m Table + ciTable + Notes
    // =======================================================================
    var vTbl = createCollector();
    var yC = 0;

    function drawTable(x0, yTop, widths, headers, dataRows, rowH, fsz) {
      var totW = 0; for (var i = 0; i < widths.length; i++) totW += widths[i];
      var nR = dataRows.length + 1, totH = nR * rowH;
      vTbl.addRect(x0, yTop - totH, totW, totH, "TABLE", "#94a3b8", 1.2);
      vTbl.addRect(x0, yTop - rowH, totW, rowH, "TABLE", "#94a3b8", 1.2, "SOLID", "rgba(56,189,248,0.14)");
      for (var r = 1; r < nR; r++) vTbl.addLine(x0, yTop - r * rowH, x0 + totW, yTop - r * rowH, "TABLE", "#64748b", 0.8);
      var vx = x0;
      for (var col = 0; col < widths.length; col++) {
        if (col > 0) vTbl.addLine(vx, yTop, vx, yTop - totH, "TABLE", "#64748b", 0.8);
        vTbl.addText(vx + widths[col] * 0.5, yTop - rowH * 0.5, headers[col], fsz, "center", 0, "TABLE_TXT", "#7dd3fc");
        vx += widths[col];
      }
      for (var dr = 0; dr < dataRows.length; dr++) {
        var ry = yTop - (dr + 1.5) * rowH;
        vx = x0;
        for (var dc = 0; dc < widths.length; dc++) {
          var leftCol = (dc === 1 || (widths.length === 6 && dc === 3));
          vTbl.addText(leftCol ? vx + 3 : vx + widths[dc] * 0.5, ry, dataRows[dr][dc], fsz * 0.94, leftCol ? "left" : "center", 0, "TABLE_TXT", "#e2e8f0");
          vx += widths[dc];
        }
      }
      return yTop - totH;
    }

    if (P.show_table) {
      var cols = [16, 78, 20, 128, 30, 32];
      var tw = 0; for (var ci = 0; ci < cols.length; ci++) tw += cols[ci];
      vTbl.addText(tw * 0.5, yC + 8, "新設紐澤西式護欄工程數量計算式表 (L=" + P.L_run.toFixed(1) + "m)", 7.2, "center", 0, "TITLE", "#f8fafc");
      yC -= 4;
      var tData = [];
      for (var ri = 0; ri < rows.length; ri++) {
        var r = rows[ri];
        tData.push([String(ri + 1), r.name, r.unit, r.fx, r.perM.toFixed(2), r.tot.toFixed(2)]);
      }
      yC = drawTable(0, yC, cols, ["項次", "工程項目", "單位", "明文幾何計算式", "每m量", "全段合計"], tData, 13, 4.9);
    }

    if (P.show_notes) {
      yC -= 14;
      var notes = [
        "【設計與植筋說明 (依原圖 D-4)】",
        "1. 鋼筋保護層 " + P.cover + "cm；化學植筋深度 " + P.D_embed + "cm (不得低於20cm)，植筋鋼筋另計。",
        "2. 配合現況既有擋土牆位置施作 (0K+104~122.5，兩端銜接處理配合既有擋土牆)。",
        "3. 施工前須提送化學植筋藥劑測試報告、購買證明及1年內合格報告。",
        "4. 鑽孔後須將孔內粉屑灰塵清除乾淨，藥劑未完全硬化前不得觸碰或矯正鋼筋。"
      ];
      for (var ni = 0; ni < notes.length; ni++) {
        vTbl.addText(0, yC - ni * 9.5, notes[ni], ni === 0 ? 5.6 : 4.8, "left", 0, "NOTE", ni === 0 ? "#7dd3fc" : "#cbd5e1");
      }
    }

    // Dynamic Bounding-Box Layout (Section Left, Tables Right)
    var bbSec = vSec.getBBox();
    var bbTbl = vTbl.getBBox();
    var gapX = Math.max(36, 0.25 * bbSec.w);
    var S_ents = [];
    vSec.shiftAndPush(S_ents, 0, 0);
    var dxTbl = bbSec.maxX + gapX - bbTbl.minX;
    var dyTbl = bbSec.maxY - bbTbl.maxY;
    vTbl.shiftAndPush(S_ents, dxTbl, dyTbl);

    var zones = {
      all: {
        minX: Math.min(bbSec.minX, bbTbl.minX + dxTbl),
        maxX: Math.max(bbSec.maxX, bbTbl.maxX + dxTbl),
        minY: Math.min(bbSec.minY, bbTbl.minY + dyTbl),
        maxY: Math.max(bbSec.maxY, bbTbl.maxY + dyTbl)
      },
      sec: bbSec,
      tbl: { minX: bbTbl.minX + dxTbl, maxX: bbTbl.maxX + dxTbl, minY: bbTbl.minY + dyTbl, maxY: bbTbl.maxY + dyTbl }
    };

    return {
      S: S_ents,
      G: { bbox: zones.all, zones: zones, checks: checks },
      T: { title: "新設紐澤西護欄標準圖 (D-4 左)", project: "裡冷林道18k+400崩塌地處理工程" },
      rows: rows,
      info: {
        summary: "H=" + P.H + "cm ｜ W=" + W_tot.toFixed(1) + "cm ｜ 混凝土 " + A_conc_m2.toFixed(2) + "m³/m ｜ 總長 " + P.L_run.toFixed(1) + "m"
      }
    };
  }

  window.NEW_JERSEY_NEW_GEN = { id: "new_jersey_new", name: "新設紐澤西護欄標準圖 (D-4)", version: "v8.7-CI", P0: P0, DEF: DEF, gen: gen };
    const G = window.NEW_JERSEY_NEW_GEN;
    function __gen(R, OV) { const P = Object.assign({}, R || {}); if (OV && OV.rowsCC) P.__OV = OV.rowsCC; return G.gen(P); }
    function run(R, OV) { const r = __gen(R, OV); return __cc2O(r.S); }
    return { run, gen: __gen, P0: G.P0 };
  })();
  TCO_D['njr'] = (function () {
    const window = {};


  // =========================================================================
  // 1. DiZhu v8.7 CI Engine: window.NEW_JERSEY_REPAIR_GEN
  // =========================================================================
  var P0 = {
    H: 120, W_top: 27.5, T_cap: 20.0, T_face: 10.0, W_toe: 10.0,
    H_up: 47.5, H_mid: 25.0,
    d_anchor: 16, S_anchor: 30, L_anchor: 35, D_embed: 20,
    L_run: 133.0, show_table: true, show_notes: true
  };

  var DEF = [
    { k: "H",        lbl: "整修後總高",   unit: "cm", min: 80,  max: 160,  step: 5 },
    { k: "W_top",    lbl: "整修後頂寬",   unit: "cm", min: 15,  max: 40,   step: 0.5 },
    { k: "T_cap",    lbl: "頂部包覆厚",   unit: "cm", min: 10,  max: 35,   step: 1 },
    { k: "T_face",   lbl: "正面包覆厚",   unit: "cm", min: 5,   max: 20,   step: 0.5 },
    { k: "W_toe",    lbl: "底部伸出寬",   unit: "cm", min: 0,   max: 25,   step: 1 },
    { k: "H_up",     lbl: "上斜垂直高",   unit: "cm", min: 25,  max: 70,   step: 0.5 },
    { k: "H_mid",    lbl: "下斜垂直高",   unit: "cm", min: 10,  max: 40,   step: 0.5 },
    { k: "L_anchor", lbl: "植筋平均長",   unit: "cm", min: 25,  max: 60,   step: 5 },
    { k: "D_embed",  lbl: "植筋埋深",     unit: "cm", min: 15,  max: 35,   step: 5 },
    { k: "L_run",    lbl: "整修段總長",   unit: "m",  min: 1,   max: 1000, step: 1 }
  ];

  var BAR_UNIT_WT = { 10: 0.560, 13: 0.994, 16: 1.560, 19: 2.250 };

  function polyArea(pts) {
    var a = 0;
    for (var i = 0; i < pts.length; i++) {
      var p1 = pts[i], p2 = pts[(i + 1) % pts.length];
      a += p1[0] * p2[1] - p2[0] * p1[1];
    }
    return Math.abs(a) * 0.5;
  }

  function pointInPoly(px, py, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }

  function createCollector() {
    var ents = [];
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    function touch(x, y) {
      if (isNaN(x) || isNaN(y)) return;
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
    function addLine(x1, y1, x2, y2, layer, color, lw, ltype) {
      ents.push({ t: "L", x1: x1, y1: y1, x2: x2, y2: y2, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.3, ltype: ltype || "SOLID" });
      touch(x1, y1); touch(x2, y2);
    }
    function addPoly(pts, closed, layer, color, lw, ltype, fill) {
      if (!pts || pts.length < 2) return;
      ents.push({ t: "P", pts: pts, closed: !!closed, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.3, ltype: ltype || "SOLID", fill: fill || null });
      for (var i = 0; i < pts.length; i++) touch(pts[i][0], pts[i][1]);
    }
    function addRect(x, y, w, h, layer, color, lw, ltype, fill) {
      addPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, layer, color, lw, ltype, fill);
    }
    function addCircle(cx, cy, r, layer, color, lw, ltype, fill) {
      ents.push({ t: "C", cx: cx, cy: cy, r: r, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.2, ltype: ltype || "SOLID", fill: fill || null });
      touch(cx - r, cy - r); touch(cx + r, cy + r);
    }
    function addText(x, y, text, h, align, rot, layer, color) {
      var th = h || 6;
      ents.push({ t: "T", x: x, y: y, text: String(text), h: th, align: align || "center", rot: rot || 0, layer: layer || "TEXT", color: color || "#f8fafc" });
      var estW = String(text).length * th * 0.72;
      var rad = (rot || 0) * Math.PI / 180;
      touch(x - Math.abs(Math.cos(rad) * estW * 0.55) - th, y - Math.abs(Math.sin(rad) * estW * 0.55) - th);
      touch(x + Math.abs(Math.cos(rad) * estW * 0.55) + th, y + Math.abs(Math.sin(rad) * estW * 0.55) + th);
    }
    function addDimH(x1, x2, yRef, yDim, text, gap, th) {
      var g = gap || 8, dir = yDim >= yRef ? 1 : -1;
      addLine(x1, yRef + dir * g, x1, yDim + dir * 4, "DIM", "#38bdf8", 0.9);
      addLine(x2, yRef + dir * g, x2, yDim + dir * 4, "DIM", "#38bdf8", 0.9);
      addLine(x1, yDim, x2, yDim, "DIM", "#38bdf8", 1.0);
      var tk = Math.min(3.5, Math.abs(x2 - x1) * 0.25);
      addLine(x1 - tk * 0.6, yDim - tk * 0.6, x1 + tk * 0.6, yDim + tk * 0.6, "DIM", "#38bdf8", 1.1);
      addLine(x2 - tk * 0.6, yDim - tk * 0.6, x2 + tk * 0.6, yDim + tk * 0.6, "DIM", "#38bdf8", 1.1);
      var fsz = th || 5.5;
      addText((x1 + x2) * 0.5, yDim + fsz * 0.72, text, fsz, "center", 0, "DIM", "#7dd3fc");
    }
    function addDimV(y1, y2, xRef, xDim, text, gap, th) {
      var g = gap || 8, dir = xDim >= xRef ? 1 : -1;
      addLine(xRef + dir * g, y1, xDim + dir * 4, y1, "DIM", "#38bdf8", 0.9);
      addLine(xRef + dir * g, y2, xDim + dir * 4, y2, "DIM", "#38bdf8", 0.9);
      addLine(xDim, y1, xDim, y2, "DIM", "#38bdf8", 1.0);
      var tk = Math.min(3.5, Math.abs(y2 - y1) * 0.2);
      addLine(xDim - tk * 0.6, y1 - tk * 0.6, xDim + tk * 0.6, y1 + tk * 0.6, "DIM", "#38bdf8", 1.1);
      addLine(xDim - tk * 0.6, y2 - tk * 0.6, xDim + tk * 0.6, y2 + tk * 0.6, "DIM", "#38bdf8", 1.1);
      var fsz = th || 5.5;
      addText(xDim - fsz * 0.85, (y1 + y2) * 0.5, text, fsz, "center", 90, "DIM", "#7dd3fc");
    }
    function addLeader(xPt, yPt, xKnee, yKnee, xEnd, text, align, th) {
      addLine(xPt, yPt, xKnee, yKnee, "LEADER", "#94a3b8", 0.9);
      if (xEnd !== xKnee) addLine(xKnee, yKnee, xEnd, yKnee, "LEADER", "#94a3b8", 0.9);
      addCircle(xPt, yPt, 1.0, "LEADER", "#94a3b8", 0.9, "SOLID", "#94a3b8");
      var fsz = th || 5.5;
      var lines = String(text).split("\n");
      for (var i = 0; i < lines.length; i++) {
        addText(xEnd + (align === "left" ? 2.5 : align === "right" ? -2.5 : 0), yKnee + (lines.length - 1 - i) * fsz * 1.3 - (lines.length - 1) * fsz * 0.5, lines[i], fsz, align || "left", 0, "TEXT", "#e2e8f0");
      }
    }
    function getBBox() {
      if (minX === Infinity) return { minX: 0, maxX: 100, minY: 0, maxY: 100, w: 100, h: 100 };
      return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, w: maxX - minX, h: maxY - minY };
    }
    function shiftAndPush(target, dx, dy) {
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        if (e.t === "L") target.push({ t: "L", x1: e.x1 + dx, y1: e.y1 + dy, x2: e.x2 + dx, y2: e.y2 + dy, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype });
        else if (e.t === "P") {
          var np = []; for (var j = 0; j < e.pts.length; j++) np.push([e.pts[j][0] + dx, e.pts[j][1] + dy]);
          target.push({ t: "P", pts: np, closed: e.closed, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype, fill: e.fill });
        } else if (e.t === "C") target.push({ t: "C", cx: e.cx + dx, cy: e.cy + dy, r: e.r, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype, fill: e.fill });
        else if (e.t === "T") target.push({ t: "T", x: e.x + dx, y: e.y + dy, text: e.text, h: e.h, align: e.align, rot: e.rot, layer: e.layer, color: e.color });
      }
    }
    return { ents: ents, addLine: addLine, addPoly: addPoly, addRect: addRect, addCircle: addCircle, addText: addText, addDimH: addDimH, addDimV: addDimV, addLeader: addLeader, getBBox: getBBox, shiftAndPush: shiftAndPush };
  }

  function gen(rawP) {
    var P = {};
    for (var k in P0) P[k] = (rawP && rawP[k] !== undefined) ? rawP[k] : P0[k]; if (rawP) for (var k2 in rawP) if (!(k2 in P)) P[k2] = rawP[k2];

    // Standard New Jersey outer envelope (W_bot=17.5, W_mid=5, W_top=27.5 -> W_tot=50)
    var W_mid = (P.W_mid === undefined ? 5 : P.W_mid), W_bot = (P.W_bot === undefined ? 17.5 : P.W_bot);
    var W_tot = P.W_top + W_mid + W_bot;
    var H_base = Math.max(5, P.H - P.H_up - P.H_mid);
    var xTopL = W_bot + W_mid;
    var ch = (P.chamfer === undefined ? 2 : P.chamfer);

    // Outer repaired envelope polygon
    var polyOuter = [
      [0, 0],
      [0, H_base],
      [W_bot, H_base + P.H_mid],
      [xTopL, P.H - ch],
      [xTopL + ch, P.H],
      [W_tot - ch, P.H],
      [W_tot, P.H - ch],
      [W_tot, 0]
    ];

    // Inner existing damaged barrier polygon (inset by T_cap on top, T_face on front, W_toe at base)
    var H_ex = Math.max(20, P.H - P.T_cap);
    var xExBot = Math.min(W_tot - 12, Math.max(P.W_toe, P.T_face));
    var xExMid = Math.min(W_tot - 10, W_bot + P.T_face);
    var xExTop = Math.min(W_tot - 8, xTopL + P.T_face);
    var yExBase = Math.min(H_ex - 15, H_base);
    var yExMid = Math.min(H_ex - 5, H_base + P.H_mid);

    var polyExist = [
      [xExBot, 0],
      [xExBot, yExBase],
      [xExMid, yExMid],
      [xExTop, H_ex],
      [W_tot, H_ex],
      [W_tot, 0]
    ];

    var A_outer_cm2 = polyArea(polyOuter);
    var A_exist_cm2 = polyArea(polyExist);
    var A_conc_cm2 = Math.max(0, A_outer_cm2 - A_exist_cm2);
    var A_conc_m2 = A_conc_cm2 / 10000;

    // Formwork perimeters (m2/m): Front uses steel form (~0.90), Back uses ordinary wood form (~0.55)
    var lenMid = Math.sqrt(P.H_mid * P.H_mid + W_bot * W_bot);
    var lenUp = Math.sqrt(P.H_up * P.H_up + W_mid * W_mid);
    var P_front_repair_cm = Math.min(H_base, 12) + lenMid + lenUp; // exposed upper/mid front + repair lip (~90 cm)
    var A_steel_m2 = P_front_repair_cm / 100;
    var H_back_repair_cm = P.T_cap + (P.hBack === undefined ? 35 : P.hBack); // top cap back + upper back repair form (~55 cm)
    var A_wood_m2 = H_back_repair_cm / 100;

    // Chemical anchors: 2 per cross section (top + front face), phi16@30, L=35cm (avg)
    var L_ext = Math.max(4, P.L_anchor - P.D_embed);
    var N_sec = Math.ceil((P.L_run * 100) / P.S_anchor) + 1;
    var N_anc_tot = N_sec * (P.nAnc === undefined ? 2 : P.nAnc);
    var unitWtAnc = BAR_UNIT_WT[P.d_anchor] || 1.560;
    var W_anc_tot = N_anc_tot * (P.L_anchor / 100) * unitWtAnc;

    var rows = [
      { name: "210 kgf/cm² 混凝土 (整修包覆)", unit: "m³", perM: A_conc_m2, tot: A_conc_m2 * P.L_run,
        fx: "(外" + A_outer_cm2.toFixed(0) + "-既設" + A_exist_cm2.toFixed(0) + ")cm²/10000 = " + A_conc_m2.toFixed(3) + " × " + P.L_run.toFixed(1) + "m" },
      { name: "普通模板 (背面使用)", unit: "m²", perM: A_wood_m2, tot: A_wood_m2 * P.L_run,
        fx: "(頂包覆" + P.T_cap.toFixed(0) + "+背修補35)/100 = " + A_wood_m2.toFixed(2) + " × " + P.L_run.toFixed(1) + "m" },
      { name: "鋼模板 (正面使用)", unit: "m²", perM: A_steel_m2, tot: A_steel_m2 * P.L_run,
        fx: "(12+" + lenMid.toFixed(1) + "+" + lenUp.toFixed(1) + ")/100 = " + A_steel_m2.toFixed(2) + " × " + P.L_run.toFixed(1) + "m" },
      { name: "化學植筋 (φ" + P.d_anchor + "@" + P.S_anchor + " L=" + P.L_anchor + ")", unit: "支", perM: (100 / P.S_anchor) * 2, tot: N_anc_tot,
        fx: "2支/斷面 × [ceil(" + P.L_run.toFixed(1) + "×100/" + P.S_anchor + ")+1] (約" + W_anc_tot.toFixed(0) + "kg 另計)" }
    ];

    if (rawP && rawP.__OV) rows = rawP.__OV(rows);
    var checks = [
      { lbl: "化學植筋埋深 D_embed≧20cm", val: P.D_embed + "cm", ok: P.D_embed >= 20 },
      { lbl: "護欄高度 110≦H≦130cm",     val: P.H + "cm",       ok: P.H >= 110 && P.H <= 130 },
      { lbl: "頂部包覆厚 T_cap≧15cm",     val: P.T_cap + "cm",   ok: P.T_cap >= 15 },
      { lbl: "植筋伸出段 L_ext≧10cm",     val: L_ext + "cm",     ok: L_ext >= 10 }
    ];

    // =======================================================================
    // View 1: Existing Barrier Repair Cross Section (S=1/25, Unit: cm)
    // =======================================================================
    var vSec = createCollector();

    // Existing retaining wall top reference below y=0
    var wallL = xExBot;
    var wallR = W_tot + 8;
    var wallBot = -32;
    var wallPoly = [[wallL, 0], [W_tot, 0], [wallR, wallBot], [wallL, wallBot]];
    vSec.addPoly(wallPoly, true, "EXIST", "#64748b", 1.2, "SOLID", "rgba(100,116,139,0.16)");
    vSec.addText((wallL + W_tot) * 0.5 + 2, wallBot * 0.55, "既設擋土牆", 5.4, "center", 0, "TEXT", "#94a3b8");

    // Short ground tick on left
    vSec.addLine(-24, 0, 0, 0, "GROUND", "#64748b", 1.0);
    for (var gx = -22; gx <= -2; gx += 6) vSec.addLine(gx, 0, gx - 3.5, -5, "GROUND", "#64748b", 0.75);

    // Repaired Concrete Outer Envelope
    vSec.addPoly(polyOuter, true, "STRUCT", "#f8fafc", 2.0, "SOLID", "rgba(56,189,248,0.10)");

    // AR-CONC texture only in the NEW concrete jacket zone (inside polyOuter, outside polyExist)
    for (var cx = 4; cx < W_tot - 3; cx += 9) {
      for (var cy = 5; cy < P.H - 4; cy += 10) {
        if (pointInPoly(cx, cy, polyOuter) && !pointInPoly(cx, cy, polyExist)) {
          vSec.addPoly([[cx, cy], [cx + 2.0, cy + 0.7], [cx + 0.7, cy + 2.1]], true, "HATCH", "#38bdf8", 0.65);
        }
      }
    }

    // Existing Damaged Barrier inner zone with 45-deg hatch
    vSec.addPoly(polyExist, true, "EXIST", "#94a3b8", 1.4, "SOLID", "rgba(100,116,139,0.24)");
    for (var hx = xExBot - H_ex; hx <= W_tot + 10; hx += 7) {
      // Trace 45-deg line from (hx, 0) to (hx + H_ex, H_ex) in small steps
      var seg = [];
      for (var st = 0; st <= H_ex; st += 2) {
        var px = hx + st, py = st;
        if (pointInPoly(px, py, polyExist)) {
          seg.push([px, py]);
        } else if (seg.length >= 2) {
          vSec.addLine(seg[0][0], seg[0][1], seg[seg.length - 1][0], seg[seg.length - 1][1], "EXIST_HATCH", "#64748b", 0.7);
          seg = [];
        } else {
          seg = [];
        }
      }
      if (seg.length >= 2) vSec.addLine(seg[0][0], seg[0][1], seg[seg.length - 1][0], seg[seg.length - 1][1], "EXIST_HATCH", "#64748b", 0.7);
    }
    vSec.addText((xExTop + W_tot) * 0.5, H_ex * 0.52, "既設受損護欄", 5.5, "center", 90, "TEXT", "#cbd5e1");

    // Chemical Anchor 1: Vertical at top of existing barrier
    var ancTopX = (xExTop + W_tot) * 0.5;
    vSec.addLine(ancTopX, H_ex - P.D_embed, ancTopX, Math.min(P.H - 4, H_ex + L_ext), "ANCHOR", "#f59e0b", 2.4);
    vSec.addLine(ancTopX - 2, H_ex, ancTopX - 2, H_ex - P.D_embed, "ANCHOR_GROUT", "#f59e0b", 0.8, "DASHED");
    vSec.addLine(ancTopX + 2, H_ex, ancTopX + 2, H_ex - P.D_embed, "ANCHOR_GROUT", "#f59e0b", 0.8, "DASHED");

    // Chemical Anchor 2: Horizontal/slightly inclined on front face of existing barrier
    var ancFaceY = H_ex * 0.65;
    var ancFaceX = xExMid + (ancFaceY - yExMid) / Math.max(1, H_ex - yExMid) * (xExTop - xExMid);
    vSec.addLine(ancFaceX - Math.min(P.T_face - 2.5, L_ext), ancFaceY, ancFaceX + P.D_embed, ancFaceY, "ANCHOR", "#f59e0b", 2.4);

    // Dimensions (retracted extension lines)
    vSec.addDimH(xTopL, W_tot, P.H, P.H + 18, P.W_top.toFixed(1), 8, 5.5);
    vSec.addDimV(H_ex, P.H, W_tot, W_tot + 20, "平均" + P.T_cap.toFixed(0), 8, 5.2);
    vSec.addDimV(0, P.H, 0, -24, "H=" + P.H.toFixed(0) + " (約110~130)", 8, 5.6);
    if (P.W_toe > 0) vSec.addDimH(0, xExBot, 0, -14, P.W_toe.toFixed(0), 6, 4.8);
    vSec.addText(-10, H_base * 0.35, "現地調整", 4.8, "center", 90, "TEXT", "#94a3b8");

    // Leaders
    vSec.addLeader(xTopL + 4, P.H - 4, xTopL - 12, P.H + 12, xTopL - 36, "210kgf/cm²混凝土", "right", 5.5);
    vSec.addLeader(ancTopX, H_ex + L_ext * 0.6, W_tot + 16, P.H + 10, W_tot + 34, "植筋φ" + P.d_anchor + "@" + P.S_anchor + "cm\nL=" + P.L_anchor + "cm(平均)", "left", 5.3);
    vSec.addLeader(ancFaceX + P.D_embed * 0.6, ancFaceY, W_tot + 16, ancFaceY, W_tot + 34, "植筋φ" + P.d_anchor + "@" + P.S_anchor + "cm\n(埋深" + P.D_embed + "cm)", "left", 5.3);

    vSec.addText(W_tot * 0.5, wallBot - 22, "既有紐澤西護欄整修標準圖", 8.5, "center", 0, "TITLE", "#f8fafc");
    vSec.addLine(W_tot * 0.5 - 52, wallBot - 28, W_tot * 0.5 + 52, wallBot - 28, "TITLE", "#f8fafc", 1.2);
    vSec.addText(W_tot * 0.5, wallBot - 36, "S=1/25, Unit: cm  ｜  整修長度 L=" + P.L_run.toFixed(1) + "m", 5.4, "center", 0, "TEXT", "#94a3b8");

    // =======================================================================
    // View 2: Right Panel — Quantity Table + Notes
    // =======================================================================
    var vTbl = createCollector();
    var yC = 0;

    function drawTable(x0, yTop, widths, headers, dataRows, rowH, fsz) {
      var totW = 0; for (var i = 0; i < widths.length; i++) totW += widths[i];
      var nR = dataRows.length + 1, totH = nR * rowH;
      vTbl.addRect(x0, yTop - totH, totW, totH, "TABLE", "#94a3b8", 1.2);
      vTbl.addRect(x0, yTop - rowH, totW, rowH, "TABLE", "#94a3b8", 1.2, "SOLID", "rgba(56,189,248,0.14)");
      for (var r = 1; r < nR; r++) vTbl.addLine(x0, yTop - r * rowH, x0 + totW, yTop - r * rowH, "TABLE", "#64748b", 0.8);
      var vx = x0;
      for (var col = 0; col < widths.length; col++) {
        if (col > 0) vTbl.addLine(vx, yTop, vx, yTop - totH, "TABLE", "#64748b", 0.8);
        vTbl.addText(vx + widths[col] * 0.5, yTop - rowH * 0.5, headers[col], fsz, "center", 0, "TABLE_TXT", "#7dd3fc");
        vx += widths[col];
      }
      for (var dr = 0; dr < dataRows.length; dr++) {
        var ry = yTop - (dr + 1.5) * rowH;
        vx = x0;
        for (var dc = 0; dc < widths.length; dc++) {
          var leftCol = (dc === 1 || (widths.length === 6 && dc === 3));
          vTbl.addText(leftCol ? vx + 3 : vx + widths[dc] * 0.5, ry, dataRows[dr][dc], fsz * 0.94, leftCol ? "left" : "center", 0, "TABLE_TXT", "#e2e8f0");
          vx += widths[dc];
        }
      }
      return yTop - totH;
    }

    if (P.show_table) {
      var cols = [16, 78, 20, 128, 30, 32];
      var tw = 0; for (var ci = 0; ci < cols.length; ci++) tw += cols[ci];
      vTbl.addText(tw * 0.5, yC + 8, "既有護欄整修工程數量計算式表 (L=" + P.L_run.toFixed(1) + "m)", 7.2, "center", 0, "TITLE", "#f8fafc");
      yC -= 4;
      var tData = [];
      for (var ri = 0; ri < rows.length; ri++) {
        var r = rows[ri];
        tData.push([String(ri + 1), r.name, r.unit, r.fx, r.perM.toFixed(2), r.tot.toFixed(2)]);
      }
      yC = drawTable(0, yC, cols, ["項次", "工程項目", "單位", "明文幾何計算式", "每m量", "全段合計"], tData, 13, 4.9);
    }

    if (P.show_notes) {
      yC -= 14;
      var notes = [
        "【整修與植筋說明 (依原圖 D-4)】",
        "1. 正面使用鋼模板、背面使用普通模板；化學植筋深度 " + P.D_embed + "cm (不得低於20cm)，鋼筋另計。",
        "2. 約於 0K+020~104 及 0K+122~170，配合下邊坡既有擋土牆頂既有受損護欄施設。",
        "3. 施工前須提送化學植筋藥劑測試報告、購買證明及1年內合格報告。",
        "4. 鑽孔後須將孔內粉屑灰塵清除乾淨，藥劑未完全硬化前不得觸碰或矯正鋼筋。"
      ];
      for (var ni = 0; ni < notes.length; ni++) {
        vTbl.addText(0, yC - ni * 9.5, notes[ni], ni === 0 ? 5.6 : 4.8, "left", 0, "NOTE", ni === 0 ? "#7dd3fc" : "#cbd5e1");
      }
    }

    var bbSec = vSec.getBBox(), bbTbl = vTbl.getBBox();
    var gapX = Math.max(36, 0.25 * bbSec.w);
    var S_ents = [];
    vSec.shiftAndPush(S_ents, 0, 0);
    var dxTbl = bbSec.maxX + gapX - bbTbl.minX;
    var dyTbl = bbSec.maxY - bbTbl.maxY;
    vTbl.shiftAndPush(S_ents, dxTbl, dyTbl);

    var zones = {
      all: {
        minX: Math.min(bbSec.minX, bbTbl.minX + dxTbl),
        maxX: Math.max(bbSec.maxX, bbTbl.maxX + dxTbl),
        minY: Math.min(bbSec.minY, bbTbl.minY + dyTbl),
        maxY: Math.max(bbSec.maxY, bbTbl.maxY + dyTbl)
      },
      sec: bbSec,
      tbl: { minX: bbTbl.minX + dxTbl, maxX: bbTbl.maxX + dxTbl, minY: bbTbl.minY + dyTbl, maxY: bbTbl.maxY + dyTbl }
    };

    return {
      S: S_ents,
      G: { bbox: zones.all, zones: zones, checks: checks },
      T: { title: "既有紐澤西護欄整修標準圖 (D-4 右)", project: "裡冷林道18k+400崩塌地處理工程" },
      rows: rows,
      info: {
        summary: "H=" + P.H + "cm ｜ 頂包覆" + P.T_cap + "cm ｜ 混凝土 " + A_conc_m2.toFixed(2) + "m³/m ｜ 總長 " + P.L_run.toFixed(1) + "m"
      }
    };
  }

  window.NEW_JERSEY_REPAIR_GEN = { id: "new_jersey_repair", name: "既有紐澤西護欄整修標準圖 (D-4)", version: "v8.7-CI", P0: P0, DEF: DEF, gen: gen };
    const G = window.NEW_JERSEY_REPAIR_GEN;
    function __gen(R, OV) { const P = Object.assign({}, R || {}); if (OV && OV.rowsCC) P.__OV = OV.rowsCC; return G.gen(P); }
    function run(R, OV) { const r = __gen(R, OV); return __cc2O(r.S); }
    return { run, gen: __gen, P0: G.P0 };
  })();
  TCO_D['rff'] = (function () {
    const window = {};


  // =========================================================================
  // 1. DiZhu v8.7 CI Engine Module: window.ROCKFALL_FENCE_GEN
  // =========================================================================
  var P0 = {
    N_span: 3,
    S_post: 800,
    H: 320,
    dH: 20,
    E_kj: 300,
    ang_cable: 55,
    ang_tilt: 10,
    D_pipe: 16.5,
    t_pipe: 0.6,
    L_brake: 100,
    D_nail: 3.2,
    L_base: 200,
    E_base: 15,
    L_back: 250,
    E_back: 20,
    L_side: 250,
    E_side: 20,
    nail_view: "back",
    show_table: true,
    show_notes: true
  };

  var DEF = [
    { k: "N_span",    lbl: "總跨數",         unit: "跨",  min: 1,   max: 10,   step: 1 },
    { k: "S_post",    lbl: "鋼管柱間距",     unit: "cm",  min: 400, max: 1200, step: 50 },
    { k: "H",         lbl: "設計鋼管柱高",   unit: "cm",  min: 200, max: 600,  step: 10 },
    { k: "dH",        lbl: "設計下陷量",     unit: "cm",  min: 0,   max: 50,   step: 5 },
    { k: "E_kj",      lbl: "承受衝擊能量",   unit: "kJ",  min: 100, max: 2000, step: 50 },
    { k: "ang_cable", lbl: "柱與背向索夾角", unit: "°",   min: 35,  max: 75,   step: 1 },
    { k: "ang_tilt",  lbl: "鋼管安裝傾角",   unit: "°",   min: -25, max: 25,   step: 1 },
    { k: "D_pipe",    lbl: "鋼管柱外徑",     unit: "cm",  min: 10,  max: 30,   step: 0.5 },
    { k: "t_pipe",    lbl: "鋼管柱壁厚",     unit: "cm",  min: 0.4, max: 1.6,  step: 0.1 },
    { k: "L_brake",   lbl: "緩衝器滑動長",   unit: "cm",  min: 50,  max: 200,  step: 10 },
    { k: "D_nail",    lbl: "土岩釘外徑",     unit: "cm",  min: 2.4, max: 5.2,  step: 0.2 },
    { k: "L_base",    lbl: "基礎錨栓總長",   unit: "cm",  min: 150, max: 500,  step: 10 },
    { k: "E_base",    lbl: "基礎錨栓突出",   unit: "cm",  min: 10,  max: 40,   step: 5 },
    { k: "L_back",    lbl: "背向錨栓總長",   unit: "cm",  min: 150, max: 600,  step: 10 },
    { k: "E_back",    lbl: "背向錨栓突出",   unit: "cm",  min: 10,  max: 40,   step: 5 },
    { k: "L_side",    lbl: "側/斜向錨栓長",  unit: "cm",  min: 150, max: 600,  step: 10 },
    { k: "E_side",    lbl: "側/斜向突出",    unit: "cm",  min: 10,  max: 40,   step: 5 }
  ];

  // Primitive Builder for Local Views (Coordinate System: +X right, +Y up, unit: cm)
  function createCollector() {
    var ents = [];
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    function touch(x, y) {
      if (isNaN(x) || isNaN(y)) return;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    function addLine(x1, y1, x2, y2, layer, color, lw, ltype) {
      ents.push({ t: "L", x1: x1, y1: y1, x2: x2, y2: y2, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.2, ltype: ltype || "SOLID" });
      touch(x1, y1); touch(x2, y2);
    }

    function addPoly(pts, closed, layer, color, lw, ltype, fill) {
      if (!pts || pts.length < 2) return;
      ents.push({ t: "P", pts: pts, closed: !!closed, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.2, ltype: ltype || "SOLID", fill: fill || null });
      for (var i = 0; i < pts.length; i++) touch(pts[i][0], pts[i][1]);
    }

    function addRect(x, y, w, h, layer, color, lw, ltype, fill) {
      addPoly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], true, layer, color, lw, ltype, fill);
    }

    function addCircle(cx, cy, r, layer, color, lw, ltype, fill) {
      ents.push({ t: "C", cx: cx, cy: cy, r: r, layer: layer || "STRUCT", color: color || "#e2e8f0", lw: lw || 1.2, ltype: ltype || "SOLID", fill: fill || null });
      touch(cx - r, cy - r); touch(cx + r, cy + r);
    }

    function addArc(cx, cy, r, a1, a2, layer, color, lw, ltype) {
      ents.push({ t: "A", cx: cx, cy: cy, r: r, a1: a1, a2: a2, layer: layer || "DIM", color: color || "#38bdf8", lw: lw || 1.0, ltype: ltype || "SOLID" });
      touch(cx - r, cy - r); touch(cx + r, cy + r);
    }

    function addText(x, y, text, h, align, rot, layer, color) {
      var th = h || 24;
      ents.push({ t: "T", x: x, y: y, text: String(text), h: th, align: align || "center", rot: rot || 0, layer: layer || "TEXT", color: color || "#f8fafc" });
      var estW = String(text).length * th * 0.72;
      var rad = (rot || 0) * Math.PI / 180;
      var dx = Math.cos(rad) * estW * 0.55;
      var dy = Math.sin(rad) * estW * 0.55;
      touch(x - Math.abs(dx) - th, y - Math.abs(dy) - th);
      touch(x + Math.abs(dx) + th, y + Math.abs(dy) + th);
    }

    // Dimension with retracted extension lines (never touches structure)
    function addDimH(x1, x2, yRef, yDim, text, gap, th) {
      var g = gap || 16;
      var dir = yDim >= yRef ? 1 : -1;
      var yStart = yRef + dir * g;
      var yOver = yDim + dir * 10;
      addLine(x1, yStart, x1, yOver, "DIM", "#38bdf8", 0.9);
      addLine(x2, yStart, x2, yOver, "DIM", "#38bdf8", 0.9);
      addLine(x1, yDim, x2, yDim, "DIM", "#38bdf8", 1.0);
      // Arrow ticks
      var tk = Math.min(12, Math.abs(x2 - x1) * 0.12);
      addLine(x1, yDim, x1 + tk, yDim + tk * 0.35, "DIM", "#38bdf8", 1.0);
      addLine(x1, yDim, x1 + tk, yDim - tk * 0.35, "DIM", "#38bdf8", 1.0);
      addLine(x2, yDim, x2 - tk, yDim + tk * 0.35, "DIM", "#38bdf8", 1.0);
      addLine(x2, yDim, x2 - tk, yDim - tk * 0.35, "DIM", "#38bdf8", 1.0);
      var fsz = th || 24;
      addText((x1 + x2) * 0.5, yDim + fsz * 0.65, text, fsz, "center", 0, "DIM", "#7dd3fc");
    }

    function addDimV(y1, y2, xRef, xDim, text, gap, th) {
      var g = gap || 16;
      var dir = xDim >= xRef ? 1 : -1;
      var xStart = xRef + dir * g;
      var xOver = xDim + dir * 10;
      addLine(xStart, y1, xOver, y1, "DIM", "#38bdf8", 0.9);
      addLine(xStart, y2, xOver, y2, "DIM", "#38bdf8", 0.9);
      addLine(xDim, y1, xDim, y2, "DIM", "#38bdf8", 1.0);
      var tk = Math.min(12, Math.abs(y2 - y1) * 0.12);
      var yLo = Math.min(y1, y2), yHi = Math.max(y1, y2);
      addLine(xDim, yLo, xDim - tk * 0.35, yLo + tk, "DIM", "#38bdf8", 1.0);
      addLine(xDim, yLo, xDim + tk * 0.35, yLo + tk, "DIM", "#38bdf8", 1.0);
      addLine(xDim, yHi, xDim - tk * 0.35, yHi - tk, "DIM", "#38bdf8", 1.0);
      addLine(xDim, yHi, xDim + tk * 0.35, yHi - tk, "DIM", "#38bdf8", 1.0);
      var fsz = th || 24;
      addText(xDim - fsz * 0.75, (y1 + y2) * 0.5, text, fsz, "center", 90, "DIM", "#7dd3fc");
    }

    function addLeader(xPt, yPt, xKnee, yKnee, xEnd, text, align, th) {
      addLine(xPt, yPt, xKnee, yKnee, "LEADER", "#94a3b8", 0.9);
      if (xEnd !== xKnee) addLine(xKnee, yKnee, xEnd, yKnee, "LEADER", "#94a3b8", 0.9);
      // Small arrow dot at xPt, yPt
      addCircle(xPt, yPt, 3.2, "LEADER", "#94a3b8", 0.9, "SOLID", "#94a3b8");
      var fsz = th || 21;
      var lines = String(text).split("\n");
      for (var i = 0; i < lines.length; i++) {
        addText(xEnd + (align === "left" ? 6 : align === "right" ? -6 : 0), yKnee + (lines.length - 1 - i) * fsz * 1.25 - (lines.length - 1) * fsz * 0.5, lines[i], fsz, align || "left", 0, "TEXT", "#e2e8f0");
      }
    }

    function addGroundTick(x1, x2, y, len) {
      addLine(x1, y, x2, y, "GROUND", "#64748b", 1.0);
      var step = 14;
      var d = len || 12;
      for (var x = x1 + 6; x <= x2 - 4; x += step) {
        addLine(x, y, x - d * 0.7, y - d, "GROUND", "#64748b", 0.8);
      }
    }

    function getBBox() {
      if (minX === Infinity) return { minX: 0, maxX: 100, minY: 0, maxY: 100, w: 100, h: 100 };
      return { minX: minX, maxX: maxX, minY: minY, maxY: maxY, w: maxX - minX, h: maxY - minY };
    }

    function shiftAndPush(target, dx, dy) {
      for (var i = 0; i < ents.length; i++) {
        var e = ents[i];
        if (e.t === "L") {
          target.push({ t: "L", x1: e.x1 + dx, y1: e.y1 + dy, x2: e.x2 + dx, y2: e.y2 + dy, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype });
        } else if (e.t === "P") {
          var npts = [];
          for (var j = 0; j < e.pts.length; j++) npts.push([e.pts[j][0] + dx, e.pts[j][1] + dy]);
          target.push({ t: "P", pts: npts, closed: e.closed, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype, fill: e.fill });
        } else if (e.t === "C") {
          target.push({ t: "C", cx: e.cx + dx, cy: e.cy + dy, r: e.r, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype, fill: e.fill });
        } else if (e.t === "A") {
          target.push({ t: "A", cx: e.cx + dx, cy: e.cy + dy, r: e.r, a1: e.a1, a2: e.a2, layer: e.layer, color: e.color, lw: e.lw, ltype: e.ltype });
        } else if (e.t === "T") {
          target.push({ t: "T", x: e.x + dx, y: e.y + dy, text: e.text, h: e.h, align: e.align, rot: e.rot, layer: e.layer, color: e.color });
        }
      }
    }

    return {
      ents: ents, addLine: addLine, addPoly: addPoly, addRect: addRect,
      addCircle: addCircle, addArc: addArc, addText: addText,
      addDimH: addDimH, addDimV: addDimV, addLeader: addLeader,
      addGroundTick: addGroundTick, getBBox: getBBox, shiftAndPush: shiftAndPush
    };
  }

  // Helper: Draw a Soil/Rock Nail shaft vertically (for elevation)
  function drawVertNail(c, cx, yTop, L_cm, E_cm, D_cm) {
    var r = Math.max(4.5, D_cm * 1.4);
    var yBot = yTop - (L_cm - E_cm);
    var yTip = yTop + E_cm;
    // Grout borehole outline (dashed)
    c.addPoly([[cx - r * 1.7, yTop], [cx - r * 1.7, yBot - 8], [cx, yBot - 16], [cx + r * 1.7, yBot - 8], [cx + r * 1.7, yTop]], false, "ANCHOR_GROUT", "#64748b", 0.85, "DASHED");
    // Nail body
    c.addRect(cx - r * 0.55, yBot, r * 1.1, L_cm, "ANCHOR", "#f59e0b", 1.2);
    // Thread hatch ticks
    for (var y = yBot + 10; y < yTip - 6; y += 14) {
      c.addLine(cx - r * 0.55, y, cx + r * 0.55, y + 6, "ANCHOR", "#f59e0b", 0.7);
    }
    // Washer / plate at ground
    c.addRect(cx - r * 2.1, yTop - 3, r * 4.2, 6, "STRUCT", "#cbd5e1", 1.1);
  }

  // =========================================================================
  // View 1: P.5 Plan View (Local X: 0..L_total, Y=0 is fence line)
  // =========================================================================
  function buildPlanView(P, derived) {
    var c = createCollector();
    var L_tot = derived.L_total;
    var N = P.N_span;
    var S = P.S_post;
    var D_back_plan = Math.min(560, Math.max(320, derived.D_back_horiz));
    var sideDx = Math.min(480, Math.max(300, S * 0.55));
    var sideDy = 65;
    var diagDx = sideDx * 0.82;
    var diagDy = -D_back_plan * 0.72;

    // Horizontal main wire rope & aluminum-zinc mesh wavy line
    c.addLine(0, 0, L_tot, 0, "CABLE", "#38bdf8", 1.8);
    // Wavy mesh representation
    var wavePts = [];
    var nWave = Math.max(24, Math.round(L_tot / 28));
    for (var w = 0; w <= nWave; w++) {
      var wx = (w / nWave) * L_tot;
      var wy = (w % 2 === 0 ? 1 : -1) * 5.5 - 8;
      wavePts.push([wx, wy]);
    }
    c.addPoly(wavePts, false, "MESH", "#94a3b8", 0.9);

    // Posts, base plates, U-shape brakes, and backstay anchors
    for (var i = 0; i <= N; i++) {
      var px = i * S;
      // Base plate (square 34x34 cm schematic)
      c.addRect(px - 18, -18, 36, 36, "STRUCT", "#f8fafc", 1.4);
      c.addCircle(px, 0, Math.max(8, P.D_pipe * 0.55), "STRUCT", "#f8fafc", 1.4);
      // Backstay cable & anchor
      c.addLine(px, -18, px, -D_back_plan, "CABLE", "#f59e0b", 1.3);
      // Back anchor washer + nut
      c.addRect(px - 10, -D_back_plan - 12, 20, 20, "ANCHOR", "#f59e0b", 1.2);
      c.addCircle(px, -D_back_plan - 2, 4, "ANCHOR", "#f59e0b", 1.1);

      // U-shape energy absorber at segment ends (every 3 spans)
      if (i === 0 || i === N || (i % 3 === 0)) {
        if (i < N) {
          c.addPoly([[px + 34, 0], [px + 34, 16], [px + 66, 16], [px + 66, 0]], false, "BRAKE", "#22c55e", 1.5);
        }
        if (i > 0) {
          c.addPoly([[px - 66, 0], [px - 66, 16], [px - 34, 16], [px - 34, 0]], false, "BRAKE", "#22c55e", 1.5);
        }
      }
    }

    // Left end lateral & diagonal cables + anchors
    c.addLine(0, 0, -sideDx, sideDy, "CABLE", "#f59e0b", 1.3);
    c.addRect(-sideDx - 12, sideDy - 10, 24, 20, "ANCHOR", "#f59e0b", 1.2);
    c.addLine(0, 0, -diagDx, diagDy, "CABLE", "#f59e0b", 1.3);
    c.addRect(-diagDx - 12, diagDy - 10, 24, 20, "ANCHOR", "#f59e0b", 1.2);

    // Right end lateral & diagonal cables + anchors
    c.addLine(L_tot, 0, L_tot + sideDx, sideDy, "CABLE", "#f59e0b", 1.3);
    c.addRect(L_tot + sideDx - 12, sideDy - 10, 24, 20, "ANCHOR", "#f59e0b", 1.2);
    c.addLine(L_tot, 0, L_tot + diagDx, diagDy, "CABLE", "#f59e0b", 1.3);
    c.addRect(L_tot + diagDx - 12, diagDy - 10, 24, 20, "ANCHOR", "#f59e0b", 1.2);

    // Span dimensions (Tier 1: per span, Tier 2: total / 3-span segment)
    var yDim1 = 120;
    var yDim2 = 215;
    for (var s = 0; s < N; s++) {
      var xA = s * S, xB = (s + 1) * S;
      var role = (s === 0 || s === N - 1) ? "(端部)" : "(中間部)";
      c.addDimH(xA, xB, 18, yDim1, "鋼管柱@" + (S / 100).toFixed(1) + "m " + role, 20, 24);
    }
    var segText = N <= 3 ? ("橫向鋼索連續區間 (" + N + "跨≦3跨) 總長=" + (L_tot / 100).toFixed(1) + "m")
                         : ("總長=" + (L_tot / 100).toFixed(1) + "m (每3跨為1連續區間，共" + derived.N_seg + "區間)");
    c.addDimH(0, L_tot, yDim1 + 14, yDim2, segText, 18, 25);

    // Leaders matching P.5 Plan View
    c.addLeader(-sideDx, sideDy, -sideDx - 60, sideDy + 75, -sideDx - 140, "鍍鋅墊片(錨栓用)", "right", 21);
    c.addLeader(-sideDx * 0.5, sideDy * 0.5, -sideDx * 0.6, sideDy - 80, -sideDx * 0.65, "側向鋼索", "right", 21);
    c.addLeader(-diagDx * 0.55, diagDy * 0.55, -diagDx * 0.7, diagDy - 70, -diagDx * 0.75, "斜向鋼索", "right", 21);
    c.addLeader(0, 12, -55, 85, -120, "鋼管柱組(含吊耳)", "right", 21);
    c.addLeader(10, 14, 55, 78, 120, "基礎鈑", "left", 21);
    c.addLeader(50, 14, 110, -110, 155, "消能裝置(U形)", "left", 21);
    c.addLeader(S * 0.35, -10, S * 0.42, -70, S * 0.46, "鍍鋁鋅金屬網", "left", 21);
    c.addLeader(0, -D_back_plan * 0.55, 65, -D_back_plan * 0.88, 110, "背向鋼索", "left", 21);

    c.addLeader(L_tot + sideDx, sideDy, L_tot + sideDx + 60, sideDy - 60, L_tot + sideDx + 115, "側向錨栓", "left", 21);
    c.addLeader(L_tot + diagDx, diagDy, L_tot + diagDx + 50, diagDy - 65, L_tot + diagDx + 100, "斜向錨栓", "left", 21);
    c.addLeader(L_tot, -D_back_plan, L_tot + 45, -D_back_plan - 55, L_tot + 95, "背向錨栓", "left", 21);

    // View Title
    c.addText(L_tot * 0.5, -D_back_plan - 75, "平面圖 (P.5 D-2)", 34, "center", 0, "TITLE", "#f8fafc");
    c.addLine(L_tot * 0.5 - 155, -D_back_plan - 95, L_tot * 0.5 + 155, -D_back_plan - 95, "TITLE", "#f8fafc", 1.3);
    c.addText(L_tot * 0.5, -D_back_plan - 122, "N.T.S  標註單位: mm / m", 20, "center", 0, "TEXT", "#94a3b8");

    return c;
  }

  // =========================================================================
  // View 2: P.5 Front Elevation (Local X: 0..L_total — 1:1 aligned with Plan)
  // =========================================================================
  function buildFrontView(P, derived) {
    var c = createCollector();
    var L_tot = derived.L_total;
    var N = P.N_span;
    var S = P.S_post;
    var H = P.H;
    var H_eff = derived.H_eff;
    var sideDx = Math.min(480, Math.max(300, S * 0.55));
    var diagDx = sideDx * 0.82;

    // Short ground reference ticks at ends & under posts (no long natural terrain line)
    c.addGroundTick(-sideDx - 60, 40, 0, 12);
    c.addGroundTick(L_tot - 40, L_tot + sideDx + 60, 0, 12);

    // Aluminum-zinc diamond mesh (fixed pitch, dynamically increases count with S_post & H)
    var meshPitch = 36; // visual pitch in cm (maintains constant 45-deg diamond aspect ratio)
    for (var s = 0; s < N; s++) {
      var x0 = s * S;
      var x1 = (s + 1) * S;
      // Diagonal +45 lines
      for (var d = -H; d <= S; d += meshPitch) {
        var ax = x0 + Math.max(0, d);
        var ay = Math.max(0, -d);
        var bx = x0 + Math.min(S, d + H);
        var by = Math.min(H, S - d);
        if (bx > ax + 1 && by > ay + 1) {
          c.addLine(ax, ay, bx, by, "MESH", "#475569", 0.65);
        }
      }
      // Diagonal -45 lines
      for (var d2 = 0; d2 <= S + H; d2 += meshPitch) {
        var cx1 = x0 + Math.max(0, d2 - H);
        var cy1 = Math.min(H, d2);
        var cx2 = x0 + Math.min(S, d2);
        var cy2 = Math.max(0, d2 - S);
        if (cx2 > cx1 + 1 && cy1 > cy2 + 1) {
          c.addLine(cx1, cy1, cx2, cy2, "MESH", "#475569", 0.65);
        }
      }
      // Cross wire ropes (X-bracing per span)
      c.addLine(x0, 0, x1, H, "CABLE_CROSS", "#38bdf8", 1.35);
      c.addLine(x0, H, x1, 0, "CABLE_CROSS", "#38bdf8", 1.35);
    }

    // Top & bottom horizontal wire ropes
    c.addLine(0, H, L_tot, H, "CABLE", "#38bdf8", 1.9);
    c.addLine(0, 0, L_tot, 0, "CABLE", "#38bdf8", 1.9);
    // Effective height sagged reference line (dashed)
    if (P.dH > 0) {
      c.addLine(0, H_eff, L_tot, H_eff, "DIM", "#f59e0b", 0.85, "DASHED");
    }

    // Steel pipe posts, base plates, twin base anchors, ring & U-brakes
    var halfPipe = Math.max(7, P.D_pipe * 0.5);
    for (var i = 0; i <= N; i++) {
      var px = i * S;
      c.addRect(px - halfPipe, 0, halfPipe * 2, H, "STRUCT", "#f8fafc", 1.5, "SOLID", "rgba(248,250,252,0.12)");
      // Base plate
      c.addRect(px - halfPipe * 2.2, 0, halfPipe * 4.4, 8, "STRUCT", "#f8fafc", 1.4);
      // Twin base anchors (D32 x L_base)
      drawVertNail(c, px - halfPipe * 1.3, 0, P.L_base, P.E_base, P.D_nail);
      drawVertNail(c, px + halfPipe * 1.3, 0, P.L_base, P.E_base, P.D_nail);

      // Ring energy absorber at segment ends
      if (i === 0 || i === N || (i % 3 === 0)) {
        if (i < N) {
          c.addCircle(px + 38, H - 22, 14, "BRAKE", "#22c55e", 1.4);
          c.addCircle(px + 38, 22, 14, "BRAKE", "#22c55e", 1.4);
        }
        if (i > 0) {
          c.addCircle(px - 38, H - 22, 14, "BRAKE", "#22c55e", 1.4);
          c.addCircle(px - 38, 22, 14, "BRAKE", "#22c55e", 1.4);
        }
      }
    }

    // Left lateral & diagonal cables + anchors (aligned X with Plan View)
    c.addLine(0, H, -sideDx, 0, "CABLE", "#f59e0b", 1.3);
    c.addLine(0, H, -diagDx, 0, "CABLE", "#f59e0b", 1.3);
    drawVertNail(c, -sideDx, 0, P.L_side, P.E_side, P.D_nail);
    drawVertNail(c, -diagDx, 0, P.L_side, P.E_side, P.D_nail);

    // Right lateral & diagonal cables + anchors
    c.addLine(L_tot, H, L_tot + sideDx, 0, "CABLE", "#f59e0b", 1.3);
    c.addLine(L_tot, H, L_tot + diagDx, 0, "CABLE", "#f59e0b", 1.3);
    drawVertNail(c, L_tot + sideDx, 0, P.L_side, P.E_side, P.D_nail);
    drawVertNail(c, L_tot + diagDx, 0, P.L_side, P.E_side, P.D_nail);

    // Dimensions: Top spans (aligned with Plan)
    var yDim1 = H + 95;
    var yDim2 = H + 185;
    for (var s2 = 0; s2 < N; s2++) {
      var role2 = (s2 === 0 || s2 === N - 1) ? "(端部)" : "(中間部)";
      c.addDimH(s2 * S, (s2 + 1) * S, H, yDim1, "鋼管柱@" + (S / 100).toFixed(1) + "m " + role2, 18, 24);
    }
    c.addDimH(0, L_tot, yDim1 + 14, yDim2, "橫向鋼索連續區間為3跨距以內 (總長=" + (L_tot / 100).toFixed(1) + "m)", 18, 24);

    // Left Height Dimensions (H, H', dH) with retracted extension lines
    var xDimEff = -sideDx - 125;
    var xDimH = -sideDx - 215;
    c.addDimV(0, H_eff, -sideDx - 20, xDimEff, "有效鋼管柱高 H'=" + Math.round(H_eff * 10), 22, 23);
    c.addDimV(0, H, -sideDx - 20, xDimH, "設計鋼管柱高 H=" + Math.round(H * 10), 22, 23);
    if (P.dH > 0) {
      c.addText(xDimH - 25, H + 42, "(下陷量=" + Math.round(P.dH * 10) + "≦200)", 21, "center", 0, "DIM", "#fbbf24");
    }

    // Leaders
    c.addLeader(0, H, -75, H + 60, -145, "鋼管柱組(含吊耳)", "right", 21);
    c.addLeader(52, H, 105, H + 52, 165, "鋼索夾×4", "left", 20);
    c.addLeader(S * 0.45, H * 0.55, S * 0.45 + 65, H + 52, S * 0.45 + 125, "交叉鋼索", "left", 20);
    c.addLeader(38, 22, 110, -75, 165, "消能裝置(環形)", "left", 20);
    c.addLeader(0, 4, -85, -75, -145, "基礎鈑", "right", 20);
    c.addLeader(halfPipe * 1.3, -P.L_base * 0.85, 85, -P.L_base - 35, 145, "基礎錨栓(D" + Math.round(P.D_nail * 10) + "×" + Math.round(P.L_base * 10) + ")", "left", 20);
    c.addLeader(-sideDx, -P.L_side * 0.45, -sideDx - 70, -P.L_side * 0.45, -sideDx - 120, "側向錨栓", "right", 20);
    c.addLeader(-diagDx, -P.L_side * 0.85, -sideDx - 70, -P.L_side - 25, -sideDx - 120, "斜向錨栓", "right", 20);
    c.addLeader(L_tot + sideDx, 0, L_tot + sideDx + 75, 110, L_tot + sideDx + 135, "鍍鋅墊片(錨栓用)", "left", 20);

    // View Title
    var yTitle = -Math.max(P.L_base, P.L_side) - 105;
    c.addText(L_tot * 0.5, yTitle, "正立面圖 (P.5 D-2)", 34, "center", 0, "TITLE", "#f8fafc");
    c.addLine(L_tot * 0.5 - 165, yTitle - 20, L_tot * 0.5 + 165, yTitle - 20, "TITLE", "#f8fafc", 1.3);
    c.addText(L_tot * 0.5, yTitle - 46, "N.T.S  標註單位: mm", 20, "center", 0, "TEXT", "#94a3b8");

    return c;
  }

  // =========================================================================
  // View 3: P.5 Section View (Local (0,0) = Post Base Hinge on Slope)
  // =========================================================================
  function buildSectionView(P, derived) {
    var c = createCollector();
    var H = P.H;
    var H_eff = derived.H_eff;
    var slopeDeg = (P.slope === undefined ? 42 : P.slope); // schematic slope angle matching P.5 section
    var slopeRad = slopeDeg * Math.PI / 180;
    // Slope vector going UP-LEFT (mountain side is left/up, road side is right/down)
    var sx = -Math.cos(slopeRad), sy = Math.sin(slopeRad);
    // Normal to slope pointing UP-RIGHT
    var nx = Math.sin(slopeRad), ny = Math.cos(slopeRad);
    // Post tilted by ang_tilt from normal
    var postAngleRad = (90 - slopeDeg - P.ang_tilt) * Math.PI / 180;
    var ux = Math.cos(postAngleRad), uy = Math.sin(postAngleRad);
    // Perpendicular to post
    var vx = -uy, vy = ux;

    // Short slope reference line (not full natural terrain)
    c.addLine(-sx * 120, -sy * 120, sx * 360, sy * 360, "GROUND", "#64748b", 1.2);
    for (var t = -90; t <= 330; t += 24) {
      var gx = sx * t, gy = sy * t;
      c.addLine(gx, gy, gx - nx * 12 - sx * 6, gy - ny * 12 - sy * 6, "GROUND", "#64748b", 0.75);
    }

    // Steel pipe post (double line)
    var rP = Math.max(7, P.D_pipe * 0.5);
    var pTopX = ux * H, pTopY = uy * H;
    var pEffX = ux * H_eff, pEffY = uy * H_eff;
    c.addPoly([
      [-vx * rP, -vy * rP], [pTopX - vx * rP, pTopY - vy * rP],
      [pTopX + vx * rP, pTopY + vy * rP], [vx * rP, vy * rP]
    ], true, "STRUCT", "#f8fafc", 1.6, "SOLID", "rgba(248,250,252,0.12)");

    // Base plate & base anchor perpendicular to slope
    c.addPoly([
      [-sx * 26, -sy * 26], [sx * 26, sy * 26],
      [sx * 26 + nx * 10, sy * 26 + ny * 10], [-sx * 26 + nx * 10, -sy * 26 + ny * 10]
    ], true, "STRUCT", "#f8fafc", 1.4);
    var baseLenDraw = Math.min(180, P.L_base * 0.75);
    c.addLine(0, 0, -nx * baseLenDraw, -ny * baseLenDraw, "ANCHOR", "#f59e0b", 2.4);
    c.addLine(sx * 14, sy * 14, sx * 14 - nx * baseLenDraw, sy * 14 - ny * baseLenDraw, "ANCHOR_GROUT", "#64748b", 0.85, "DASHED");

    // Backstay cable & back anchor (angle ang_cable between post and backstay cable)
    var cableDeg = (90 - slopeDeg - P.ang_tilt) + P.ang_cable;
    // Intersect ray from pTop in direction (-cos, -sin) or solve intersection with slope line
    // Simpler exact geometry: back anchor along slope at distance dSlope
    var angRad = P.ang_cable * Math.PI / 180;
    // Angle between post and slope-up vector:
    var beta = Math.acos(Math.max(-0.99, Math.min(0.99, ux * sx + uy * sy)));
    var gamma = Math.PI - angRad - beta;
    var dSlope = (gamma > 0.15) ? (H * Math.sin(angRad) / Math.sin(gamma)) : (H * 1.15);
    dSlope = Math.max((P.dMin === undefined ? 180 : P.dMin), Math.min((P.dMax === undefined ? 420 : P.dMax), dSlope));
    var ancX = sx * dSlope, ancY = sy * dSlope;

    // Backstay cable
    c.addLine(pTopX, pTopY, ancX, ancY, "CABLE", "#38bdf8", 1.8);
    // Back anchor into slope
    var backLenDraw = Math.min(210, P.L_back * 0.75);
    c.addLine(ancX, ancY, ancX - nx * backLenDraw, ancY - ny * backLenDraw, "ANCHOR", "#f59e0b", 2.6);
    c.addCircle(ancX, ancY, 8, "STRUCT", "#f8fafc", 1.3); // anchor connector
    // Energy absorber & stopper on backstay cable
    var brkX = ancX + (pTopX - ancX) * 0.22, brkY = ancY + (pTopY - ancY) * 0.22;
    c.addCircle(brkX, brkY, 12, "BRAKE", "#22c55e", 1.5);
    var stpX = ancX + (pTopX - ancX) * 0.34, stpY = ancY + (pTopY - ancY) * 0.34;
    c.addRect(stpX - 6, stpY - 6, 12, 12, "BRAKE", "#22c55e", 1.3);

    // Turnbuckle & shackle schematic near post middle
    c.addLine(pTopX - vx * 16, pTopY - vy * 16, -vx * 16, -vy * 16, "MESH", "#94a3b8", 1.2, "DASHED");
    c.addCircle(pTopX, pTopY, 9, "STRUCT", "#fbbf24", 1.3); // shackle 20
    c.addCircle(ux * H * 0.12, uy * H * 0.12, 7, "STRUCT", "#fbbf24", 1.2); // shackle 16

    // Inclined dimension lines along post (H and H_eff)
    var off1 = 46, off2 = 96;
    // H_eff
    c.addLine(-vx * 14, -vy * 14, -vx * (off1 + 8), -vy * (off1 + 8), "DIM", "#38bdf8", 0.9);
    c.addLine(pEffX - vx * 14, pEffY - vy * 14, pEffX - vx * (off1 + 8), pEffY - vy * (off1 + 8), "DIM", "#38bdf8", 0.9);
    c.addLine(-vx * off1, -vy * off1, pEffX - vx * off1, pEffY - vy * off1, "DIM", "#38bdf8", 1.0);
    c.addText(pEffX * 0.5 - vx * (off1 + 16), pEffY * 0.5 - vy * (off1 + 16), "有效鋼管柱高 H'=" + Math.round(H_eff * 10), 20, "center", 90 - slopeDeg - P.ang_tilt, "DIM", "#7dd3fc");

    // H
    c.addLine(-vx * (off1 + 14), -vy * (off1 + 14), -vx * (off2 + 8), -vy * (off2 + 8), "DIM", "#38bdf8", 0.9);
    c.addLine(pTopX - vx * 14, pTopY - vy * 14, pTopX - vx * (off2 + 8), pTopY - vy * (off2 + 8), "DIM", "#38bdf8", 0.9);
    c.addLine(-vx * off2, -vy * off2, pTopX - vx * off2, pTopY - vy * off2, "DIM", "#38bdf8", 1.0);
    c.addText(pTopX * 0.5 - vx * (off2 + 16), pTopY * 0.5 - vy * (off2 + 16), "設計鋼管柱高 H=" + Math.round(H * 10), 20, "center", 90 - slopeDeg - P.ang_tilt, "DIM", "#7dd3fc");

    // Angle arc between post and backstay cable
    var aPost = Math.atan2(-uy, -ux) * 180 / Math.PI;
    var aCab = Math.atan2(ancY - pTopY, ancX - pTopX) * 180 / Math.PI;
    c.addArc(pTopX, pTopY, 68, Math.min(aPost, aCab), Math.max(aPost, aCab), "DIM", "#fbbf24", 1.1);
    c.addText(pTopX - 68, pTopY - 42, "約" + P.ang_cable + "°±", 20, "center", 0, "DIM", "#fbbf24");

    // Leaders
    c.addLeader(pTopX, pTopY, pTopX + 55, pTopY + 55, pTopX + 115, "繞線夾16φ用 / 卸克(標稱徑20)", "left", 19);
    c.addLeader(pTopX * 0.65, pTopY * 0.65, pTopX * 0.65 + 70, pTopY * 0.65 + 10, pTopX * 0.65 + 125, "鋼管柱(φ" + Math.round(P.D_pipe * 10) + "×t" + Math.round(P.t_pipe * 10) + ")", "left", 19);
    c.addLeader(brkX, brkY, brkX - 25, brkY + 75, brkX - 75, "消能裝置 / 停止器", "right", 19);
    c.addLeader(ancX, ancY, ancX - 65, ancY + 10, ancX - 115, "錨栓連結具 / 背向錨栓", "right", 19);
    c.addLeader((pTopX + ancX) * 0.5, (pTopY + ancY) * 0.5, (pTopX + ancX) * 0.5, (pTopY + ancY) * 0.5 + 70, (pTopX + ancX) * 0.5 + 30, "背向鋼索 / 鍍鋁鋅金屬網 φ4.0-50×50", "left", 19);
    c.addLeader(-nx * baseLenDraw * 0.6, -ny * baseLenDraw * 0.6, -nx * baseLenDraw * 0.6 - 70, -ny * baseLenDraw * 0.6, -nx * baseLenDraw * 0.6 - 120, "基礎鈑 / 基礎錨栓", "right", 19);

    var bb = c.getBBox();
    var cxT = (bb.minX + bb.maxX) * 0.5;
    c.addText(cxT, bb.minY - 45, "剖面圖 (P.5 D-2)", 32, "center", 0, "TITLE", "#f8fafc");
    c.addLine(cxT - 135, bb.minY - 65, cxT + 135, bb.minY - 65, "TITLE", "#f8fafc", 1.2);
    c.addText(cxT, bb.minY - 90, "N.T.S  標註單位: mm", 19, "center", 0, "TEXT", "#94a3b8");

    return c;
  }

  // =========================================================================
  // View 4: Steel Pipe Installation Angle Diagram (±15°)
  // =========================================================================
  function buildInstallView(P) {
    var c = createCollector();
    var h = 210;
    // Base hinge
    c.addRect(-36, -12, 72, 12, "STRUCT", "#f8fafc", 1.3);
    c.addCircle(0, 8, 9, "STRUCT", "#f8fafc", 1.3);
    c.addLine(-18, -12, -18, -42, "ANCHOR", "#f59e0b", 2.0);
    c.addLine(18, -12, 18, -42, "ANCHOR", "#f59e0b", 2.0);
    // Center normal axis
    c.addLine(0, 8, 0, h + 35, "DIM", "#64748b", 0.9, "DASHED");
    // ±15° envelope
    var a15 = 15 * Math.PI / 180;
    c.addLine(0, 8, -Math.sin(a15) * h, 8 + Math.cos(a15) * h, "DIM", "#38bdf8", 1.0, "DASHED");
    c.addLine(0, 8, Math.sin(a15) * h, 8 + Math.cos(a15) * h, "DIM", "#38bdf8", 1.0, "DASHED");
    c.addArc(0, 8, h * 0.72, 75, 105, "DIM", "#38bdf8", 1.1);
    // Current tilt post
    var aCur = P.ang_tilt * Math.PI / 180;
    var tx = Math.sin(aCur) * h, ty = 8 + Math.cos(aCur) * h;
    var px = Math.cos(aCur) * 8, py = -Math.sin(aCur) * 8;
    var colTilt = Math.abs(P.ang_tilt) <= 15 ? "#22c55e" : "#ef4444";
    c.addPoly([[-px, 8 - py], [tx - px, ty - py], [tx + px, ty + py], [px, 8 + py]], true, "STRUCT", colTilt, 1.6);

    c.addText(-55, h + 48, "道路側", 20, "right", 0, "TEXT", "#cbd5e1");
    c.addText(55, h + 48, "山側", 20, "left", 0, "TEXT", "#cbd5e1");
    c.addText(85, h * 0.65, "±15°以內\n(目前 " + P.ang_tilt + "°)", 20, "left", 0, "DIM", colTilt);

    c.addText(0, -82, "鋼管安裝示意圖", 26, "center", 0, "TITLE", "#f8fafc");
    c.addLine(-100, -100, 100, -100, "TITLE", "#f8fafc", 1.1);
    return c;
  }

  // =========================================================================
  // View 5: φ16 Wire Rope End Detail + Energy Absorber Detail (Stacked)
  // =========================================================================
  function buildHardwareDetails(P) {
    var c = createCollector();

    // --- Upper: φ16 Wire Rope End Detail (120 / 300 / >=100 mm -> scaled 1:0.55 for clear legibility) ---
    var yRope = 170;
    var sc = 0.55; // visual scale factor (mm -> cm display)
    // Thimble loop
    c.addArc(24, yRope, 18, 90, 270, "CABLE", "#38bdf8", 1.8);
    c.addLine(24, yRope + 18, 80, yRope + 5, "CABLE", "#38bdf8", 1.8);
    c.addLine(24, yRope - 18, 80, yRope - 5, "CABLE", "#38bdf8", 1.8);
    // Double rope through 4 clips
    c.addLine(80, yRope + 5, 420, yRope + 5, "CABLE", "#38bdf8", 1.6);
    c.addLine(80, yRope - 5, 295, yRope - 5, "CABLE", "#38bdf8", 1.6);
    // 4 rope clips
    var clipXs = [95, 145, 195, 245];
    for (var i = 0; i < clipXs.length; i++) {
      var cx = clipXs[i];
      c.addRect(cx - 8, yRope - 14, 16, 28, "STRUCT", "#f8fafc", 1.3);
      c.addLine(cx, yRope - 19, cx, yRope + 19, "STRUCT", "#fbbf24", 1.1);
    }
    c.addDimH(6, 95, yRope - 18, yRope - 58, "120", 14, 20);
    c.addDimH(95, 245, yRope - 18, yRope - 58, "300", 14, 20);
    c.addDimH(245, 295, yRope - 18, yRope - 58, "≧100", 14, 20);
    c.addLeader(40, yRope + 16, 65, yRope + 60, 105, "鋼索套環", "left", 19);
    c.addLeader(195, yRope + 14, 235, yRope + 60, 275, "鋼索夾×4", "left", 19);
    c.addText(190, yRope - 105, "φ16鋼索端部詳圖 (單位:mm)", 24, "center", 0, "TITLE", "#f8fafc");

    // --- Lower: Energy Absorber Buffer Detail (L_brake) ---
    var yBrk = -60;
    var brkLen = Math.max(150, Math.min(340, P.L_brake * 2.1));
    // Stopper
    c.addRect(20, yBrk - 14, 24, 28, "BRAKE", "#22c55e", 1.5);
    // Sliding wire loop
    c.addLine(44, yBrk + 6, 44 + brkLen, yBrk + 6, "CABLE", "#38bdf8", 1.6);
    c.addLine(44, yBrk - 6, 44 + brkLen, yBrk - 6, "CABLE", "#38bdf8", 1.6);
    // Buffer housing
    c.addRect(44 + brkLen, yBrk - 18, 46, 36, "BRAKE", "#22c55e", 1.6);
    c.addLine(44 + brkLen + 46, yBrk, 44 + brkLen + 95, yBrk, "CABLE", "#38bdf8", 1.8);
    c.addDimH(44, 44 + brkLen, yBrk - 18, yBrk - 62, "設定滑動長: " + Math.round(P.L_brake * 10) + " mm", 14, 20);
    c.addLeader(32, yBrk + 14, 52, yBrk + 55, 88, "停止器", "left", 19);
    c.addLeader(44 + brkLen + 23, yBrk + 18, 44 + brkLen + 45, yBrk + 55, 44 + brkLen + 80, "緩衝器", "left", 19);
    c.addText(190, yBrk - 108, "消能緩衝器詳圖 (單位:mm)", 24, "center", 0, "TITLE", "#f8fafc");

    return c;
  }

  // =========================================================================
  // View 6: P.6 Soil/Rock Nail Detail + Nut Detail + Drill Bit Detail
  // =========================================================================
  function buildNailP6View(P) {
    var c = createCollector();
    var isBase = (P.nail_view === "base");
    var L_sel = isBase ? P.L_base : P.L_back;
    var E_sel = isBase ? P.E_base : P.E_back;
    var labelMode = isBase ? "基礎錨釘" : "背拉／側拉錨釘";

    // Draw horizontal soil/rock nail (visual length scaled clearly: 620..880 cm)
    var drawTotal = Math.max(580, Math.min(920, L_sel * 3.1));
    var drawProtrude = Math.max(90, Math.min(180, drawTotal * (E_sel / L_sel) * 1.45));
    var drawEmbed = drawTotal - drawProtrude;
    var xTip = 0;
    var xPlate = drawEmbed;
    var xEnd = drawTotal;
    var rShaft = 11;
    var rGrout = 30;

    // Borehole & cement grout zone (short rock/soil interface lines per P.6)
    c.addPoly([
      [xTip - 28, rGrout], [xPlate - 18, rGrout], [xPlate - 18, -rGrout], [xTip - 28, -rGrout]
    ], true, "ANCHOR_GROUT", "#64748b", 1.0, "DASHED");

    // Stopper / wet cement bag plug at collar
    c.addPoly([
      [xPlate - 32, rGrout + 10], [xPlate - 4, rGrout + 20],
      [xPlate - 4, -(rGrout + 20)], [xPlate - 32, -(rGrout + 10)]
    ], true, "GROUT_PLUG", "#94a3b8", 1.1, "SOLID", "rgba(148,163,184,0.28)");

    // Base plate / bearing plate
    c.addRect(xPlate - 4, -82, 8, 164, "STRUCT", "#f8fafc", 1.8);

    // Drill bit at left tip (xTip .. xTip+46)
    c.addPoly([
      [xTip, -18], [xTip + 46, -15], [xTip + 46, 15], [xTip, 18]
    ], true, "STRUCT", "#f59e0b", 1.5);
    c.addLine(xTip + 36, -15, xTip + 36, 15, "STRUCT", "#f59e0b", 1.1);
    c.addLine(xTip, -5, xTip + 22, -5, "STRUCT", "#f59e0b", 1.0);
    c.addLine(xTip, 5, xTip + 22, 5, "STRUCT", "#f59e0b", 1.0);

    // Hollow threaded nail shaft (outer & inner walls + thread ticks)
    c.addRect(xTip + 46, -rShaft, xEnd - (xTip + 46), rShaft * 2, "ANCHOR", "#f59e0b", 1.5);
    c.addLine(xTip + 46, -rShaft * 0.45, xEnd, -rShaft * 0.45, "ANCHOR", "#fbbf24", 0.8);
    c.addLine(xTip + 46, rShaft * 0.45, xEnd, rShaft * 0.45, "ANCHOR", "#fbbf24", 0.8);
    for (var tx = xTip + 56; tx < xEnd - 8; tx += 12) {
      c.addLine(tx, rShaft * 0.45, tx + 5, rShaft, "ANCHOR", "#f59e0b", 0.75);
      c.addLine(tx, -rShaft, tx + 5, -rShaft * 0.45, "ANCHOR", "#f59e0b", 0.75);
    }

    // Nut on protruding section
    var nutX = xPlate + drawProtrude * 0.36;
    c.addRect(nutX, -24, 42, 48, "STRUCT", "#f8fafc", 1.6, "SOLID", "#1e293b");
    c.addRect(nutX + 12, -12, 30, 24, "STRUCT", "#cbd5e1", 1.0);

    // Dimensions (Total L and Protrusion)
    c.addDimH(xTip, xEnd, rGrout + 15, 138, "L = " + (L_sel / 100).toFixed(2) + " m (" + labelMode + ", 外徑D" + Math.round(P.D_nail * 10) + ")", 20, 24);
    c.addDimH(xPlate, xEnd, 30, 82, "桿體凸出 " + Math.round(E_sel * 10) + "mm", 16, 20);

    // Leaders matching P.6
    c.addLeader(xTip + 18, -14, xTip + 55, -88, xTip + 100, "土岩釘鑽頭內設灌漿孔，\n或工程司可因地質考量進行調整", "left", 19);
    c.addLeader(drawEmbed * 0.42, -rShaft, drawEmbed * 0.42 + 15, -75, drawEmbed * 0.42 + 45, "土岩釘桿體 (S45C)", "left", 19);
    c.addLeader(drawEmbed * 0.65, -rGrout, drawEmbed * 0.65 + 15, -62, drawEmbed * 0.65 + 45, "水泥砂漿 (1:1, W/C=0.35~0.45)", "left", 19);
    c.addLeader(xPlate - 18, -rGrout - 8, xPlate - 45, -95, xPlate - 85, "以沾濕水泥袋或止漿封孔", "right", 19);
    c.addLeader(xPlate, -82, xPlate - 25, -135, xPlate - 65, "基礎鈑或固定具墊片(依送審文件)", "right", 19);
    c.addLeader(nutX + 21, -24, nutX + 35, -72, nutX + 68, "螺帽 (SW44×40以上)", "left", 19);

    c.addText(drawTotal * 0.5, -180, "土岩釘示意圖 (P.6 D-3)", 32, "center", 0, "TITLE", "#f8fafc");
    c.addLine(drawTotal * 0.5 - 165, -200, drawTotal * 0.5 + 165, -200, "TITLE", "#f8fafc", 1.2);

    // --- Sub-Detail Left: Nut Schematic (SW44 x 40 mm) ---
    var nx0 = 90, ny0 = -430;
    var nw = 115, nh = 128;
    c.addRect(nx0, ny0, nw, nh, "STRUCT", "#f8fafc", 1.6);
    c.addLine(nx0, ny0 + 26, nx0 + nw, ny0 + 26, "STRUCT", "#94a3b8", 1.0);
    c.addLine(nx0, ny0 + nh - 26, nx0 + nw, ny0 + nh - 26, "STRUCT", "#94a3b8", 1.0);
    c.addRect(nx0 + 28, ny0 + 38, nw - 28, nh - 76, "STRUCT", "#cbd5e1", 1.2);
    c.addDimH(nx0, nx0 + nw, ny0 + nh, ny0 + nh + 38, "≧40", 14, 20);
    c.addDimV(ny0, ny0 + nh, nx0, nx0 - 42, "≧44", 14, 20);
    c.addText(nx0 + nw * 0.5, ny0 - 42, "螺帽示意圖 (mm)", 22, "center", 0, "TITLE", "#f8fafc");

    // --- Sub-Detail Right: Cross-Wing Rock Drill Bit (>=50 / >=35 mm) ---
    var bx0 = 420, by0 = -430;
    var bwTop = 126, bwBot = 94, bh = 148;
    // Cylinder body
    c.addLine(bx0 - bwBot * 0.5, by0 + 18, bx0 - bwBot * 0.5, by0 + bh - 32, "STRUCT", "#f8fafc", 1.6);
    c.addLine(bx0 + bwBot * 0.5, by0 + 18, bx0 + bwBot * 0.5, by0 + bh - 32, "STRUCT", "#f8fafc", 1.6);
    // Bottom curve
    c.addArc(bx0, by0 + 24, bwBot * 0.5, 200, 340, "STRUCT", "#f8fafc", 1.6);
    // 4-wing crown schematic
    c.addPoly([
      [bx0 - bwTop * 0.5, by0 + bh - 12], [bx0 - bwBot * 0.5, by0 + bh - 32],
      [bx0 - 12, by0 + bh - 44], [bx0, by0 + bh - 8], [bx0 + 12, by0 + bh - 44],
      [bx0 + bwBot * 0.5, by0 + bh - 32], [bx0 + bwTop * 0.5, by0 + bh - 12],
      [bx0 + 14, by0 + bh + 6], [bx0 - 14, by0 + bh + 6]
    ], true, "STRUCT", "#f59e0b", 1.5);
    c.addLine(bx0 - bwTop * 0.45, by0 + bh - 12, bx0 + bwTop * 0.45, by0 + bh - 12, "STRUCT", "#f59e0b", 1.2);
    c.addLine(bx0, by0 + bh + 6, bx0, by0 + bh - 44, "STRUCT", "#f59e0b", 1.2);
    // Grout hole
    c.addCircle(bx0 + 18, by0 + bh - 18, 7, "ANCHOR", "#38bdf8", 1.4);
    c.addLeader(bx0 + 22, by0 + bh - 16, bx0 + 68, by0 + bh + 6, bx0 + 96, "灌漿孔", "left", 19);

    c.addDimH(bx0 - bwTop * 0.5, bx0 + bwTop * 0.5, by0 + bh + 8, by0 + bh + 44, "≧50", 14, 20);
    c.addDimH(bx0 - bwBot * 0.5, bx0 + bwBot * 0.5, by0 - 4, by0 - 38, "≧35", 14, 20);
    c.addText(bx0, by0 - 82, "鑽頭示意圖 (mm)", 22, "center", 0, "TITLE", "#f8fafc");

    return c;
  }

  // =========================================================================
  // View 7: Anchor Spec Table (P.5) + Engineering Quantity Calculation Table
  // =========================================================================
  function buildTablesView(P, derived, rows) {
    var c = createCollector();
    var yCur = 0;

    // --- Table 1: Anchor Specification Table (P.5 D-2) ---
    var aCols = [220, 175, 115, 130, 180];
    var aTotalW = 0; for (var k = 0; k < aCols.length; k++) aTotalW += aCols[k];
    var rh = 44;

    c.addText(aTotalW * 0.5, yCur + 24, "消能式落石防護柵錨栓規格表 (單位: mm / N)", 26, "center", 0, "TITLE", "#f8fafc");
    yCur -= 14;
    var aHeaders = ["名 稱", "錨 栓 規 格", "突 出 量", "貫 入 深 度", "設計拉拔強度(N)"];
    var aRows = [
      ["基礎錨栓", "D" + Math.round(P.D_nail * 10) + "×" + Math.round(P.L_base * 10), String(Math.round(P.E_base * 10)), String(Math.round(derived.P_base * 10)), "32500"],
      ["背向錨栓", "D" + Math.round(P.D_nail * 10) + "×" + Math.round(P.L_back * 10), String(Math.round(P.E_back * 10)), String(Math.round(derived.P_back * 10)), "65000"],
      ["側、斜向錨栓", "D" + Math.round(P.D_nail * 10) + "×" + Math.round(P.L_side * 10), String(Math.round(P.E_side * 10)), String(Math.round(derived.P_side * 10)), "65000"]
    ];

    function drawTable(x0, yTop, widths, headers, dataRows, rowH, fontSz) {
      var totW = 0; for (var i = 0; i < widths.length; i++) totW += widths[i];
      var nRows = dataRows.length + 1;
      var totH = nRows * rowH;
      c.addRect(x0, yTop - totH, totW, totH, "TABLE", "#94a3b8", 1.3);
      // Header bg
      c.addRect(x0, yTop - rowH, totW, rowH, "TABLE", "#94a3b8", 1.3, "SOLID", "rgba(56,189,248,0.14)");
      // Horizontal grid lines
      for (var r = 1; r < nRows; r++) {
        c.addLine(x0, yTop - r * rowH, x0 + totW, yTop - r * rowH, "TABLE", "#64748b", 0.9);
      }
      // Vertical grid lines
      var vx = x0;
      for (var col = 0; col < widths.length; col++) {
        if (col > 0) c.addLine(vx, yTop, vx, yTop - totH, "TABLE", "#64748b", 0.9);
        c.addText(vx + widths[col] * 0.5, yTop - rowH * 0.5 - fontSz * 0.35, headers[col], fontSz, "center", 0, "TABLE_TXT", "#7dd3fc");
        vx += widths[col];
      }
      // Data cells
      for (var dr = 0; dr < dataRows.length; dr++) {
        var ry = yTop - (dr + 1.5) * rowH - fontSz * 0.35;
        vx = x0;
        for (var dc = 0; dc < widths.length; dc++) {
          var isLeft = (widths.length === 5 && (dc === 1 || dc === 3) && fontSz <= 19);
          var tx = isLeft ? (vx + 10) : (vx + widths[dc] * 0.5);
          c.addText(tx, ry, dataRows[dr][dc], fontSz, isLeft ? "left" : "center", 0, "TABLE_TXT", "#e2e8f0");
          vx += widths[dc];
        }
      }
      return yTop - totH;
    }

    yCur = drawTable(0, yCur, aCols, aHeaders, aRows, rh, 20);

    // --- Table 2: Engineering Quantity Calculation Table (ciTable) ---
    if (P.show_table) {
      yCur -= 75;
      var qCols = [65, 290, 70, 485, 115];
      var qTotalW = 0; for (var j = 0; j < qCols.length; j++) qTotalW += qCols[j];
      c.addText(qTotalW * 0.5, yCur + 24, "工程數量計算式表 (與圖面尺寸100%對照)", 26, "center", 0, "TITLE", "#f8fafc");
      yCur -= 14;
      var qHeaders = ["項次", "工程項目", "單位", "明文幾何計算式", "數量"];
      var qData = [];
      for (var r = 0; r < rows.length; r++) {
        qData.push([String(r + 1), rows[r].name, rows[r].unit, rows[r].fx, rows[r].valStr]);
      }
      yCur = drawTable(0, yCur, qCols, qHeaders, qData, 42, 18);
    }

    // --- Notes Block (P.5 & P.6 Key Spec Summary) ---
    if (P.show_notes) {
      yCur -= 60;
      var notes = [
        "【設計與施工規範摘錄 (依原圖 D-2 / D-3)】",
        "1. 有效鋼管柱高 H'≧3.0m，承受衝擊能量≧" + P.E_kj + " kJ；鋼管柱採 CNS 4435 STK400 (φ" + Math.round(P.D_pipe*10) + "×t" + Math.round(P.t_pipe*10) + "mm)，熱浸鍍鋅≧550 g/m²。",
        "2. 鍍鋁鋅金屬網：CNS 14302，線徑≧4.0mm、抗拉≧780 N/mm²、網目 50×50mm，鍍鋁鋅附著量≧300 g/m²。",
        "3. 鋼索：φ16mm (CNS 941 G3011 G種)，橫/背/斜/側向斷裂載重≧118 kN (鍍鋅≧350 g/m²)；交叉鋼索≧117 kN (鍍鋁鋅≧130 g/m²)。",
        "4. 土岩釘桿體：CNS 3828 / JIS G4051 S45C 無縫鋼管 (外徑" + Math.round(P.D_nail*10) + "mm±5%，破壞荷重≧20 ton)；螺帽 SW44×40mm以上。",
        "5. 灌漿與檢驗：水泥砂漿 1:1、水灰比 0.35~0.45、3天強度 fc'≧300 kgf/cm²；每100支任選1支辦理拉拔試驗。"
      ];
      for (var ni = 0; ni < notes.length; ni++) {
        c.addText(0, yCur - ni * 32, notes[ni], ni === 0 ? 21 : 18, "left", 0, "NOTE", ni === 0 ? "#7dd3fc" : "#cbd5e1");
      }
    }

    return c;
  }

  // =========================================================================
  // Core Generator: gen(P) -> { S, G, T, rows, info }
  // =========================================================================
  function gen(rawP) {
    var P = {};
    for (var k in P0) P[k] = (rawP && rawP[k] !== undefined) ? rawP[k] : P0[k]; if (rawP) for (var k2 in rawP) if (!(k2 in P)) P[k2] = rawP[k2];

    // Derived engineering geometry
    var H_eff = Math.max(0, P.H - P.dH);
    var L_total = P.N_span * P.S_post;
    var N_post = P.N_span + 1;
    var N_seg = Math.ceil(P.N_span / (P.spanSeg === undefined ? 3 : P.spanSeg));
    var P_base = Math.max(0, P.L_base - P.E_base);
    var P_back = Math.max(0, P.L_back - P.E_back);
    var P_side = Math.max(0, P.L_side - P.E_side);

    var N_base_anchor = N_post * (P.nBase === undefined ? 2 : P.nBase);
    var N_back_anchor = N_post * (P.nBack === undefined ? 1 : P.nBack);
    var N_side_anchor = (P.nSide === undefined ? 4 : P.nSide); // 2 lateral + 2 diagonal
    var N_nail_total = N_base_anchor + N_back_anchor + N_side_anchor;
    var N_pull_test = Math.max(1, Math.ceil(N_nail_total / (P.kPull === undefined ? 100 : P.kPull)));

    // Backstay cable length & horizontal projection (exact trigonometry)
    var angRad = P.ang_cable * Math.PI / 180;
    var L_back_cable_cm = P.H / Math.cos(angRad * 0.55); // realistic sloped backstay length
    var D_back_horiz = P.H * Math.tan(angRad);

    // Pipe unit steel weight (kg/m)
    var pipeArea_cm2 = (Math.PI / 4) * (P.D_pipe * P.D_pipe - Math.pow(P.D_pipe - 2 * P.t_pipe, 2));
    var pipeWeightOne_kg = (pipeArea_cm2 / 10000) * (P.H / 100) * 7850;
    var pipeWeightTotal_kg = pipeWeightOne_kg * N_post;

    // Areas & lengths in meters
    var L_tot_m = L_total / 100;
    var H_m = P.H / 100;
    var H_eff_m = H_eff / 100;
    var S_m = P.S_post / 100;
    var A_net_m2 = L_tot_m * H_m;

    var L_base_sum_m = N_base_anchor * (P.L_base / 100);
    var L_back_sum_m = N_back_anchor * (P.L_back / 100);
    var L_side_sum_m = N_side_anchor * (P.L_side / 100);
    var L_nail_all_m = L_base_sum_m + L_back_sum_m + L_side_sum_m;

    var L_horiz_rope_m = 2 * L_tot_m;
    var diagOne_m = Math.sqrt(S_m * S_m + H_m * H_m);
    var L_cross_rope_m = P.N_span * 2 * diagOne_m;
    var L_back_rope_m = N_post * (L_back_cable_cm / 100);
    var L_rope_all_m = L_horiz_rope_m + L_cross_rope_m + L_back_rope_m;
    var N_brake_u = N_seg * (P.nU === undefined ? 2 : P.nU);
    var N_brake_ring = N_seg * (P.nRing === undefined ? 4 : P.nRing);

    var derived = {
      H_eff: H_eff, L_total: L_total, N_post: N_post, N_seg: N_seg,
      P_base: P_base, P_back: P_back, P_side: P_side,
      N_base_anchor: N_base_anchor, N_back_anchor: N_back_anchor,
      N_side_anchor: N_side_anchor, N_nail_total: N_nail_total,
      N_pull_test: N_pull_test, D_back_horiz: D_back_horiz,
      L_back_cable_cm: L_back_cable_cm, pipeWeightOne_kg: pipeWeightOne_kg
    };

    // Explicit formula rows (ciTable & CSV)
    var rows = [
      {
        name: "消能式落石防護柵 (H'=" + H_eff_m.toFixed(2) + "m, " + P.E_kj + "kJ)",
        unit: "m",
        fx: P.N_span + "跨 × " + S_m.toFixed(2) + "m",
        val: L_tot_m, valStr: L_tot_m.toFixed(2)
      },
      {
        name: "鍍鋁鋅金屬網 (φ4.0-50×50)",
        unit: "m²",
        fx: L_tot_m.toFixed(2) + "m × " + H_m.toFixed(2) + "m",
        val: A_net_m2, valStr: A_net_m2.toFixed(2)
      },
      {
        name: "鋼管柱組 (φ" + Math.round(P.D_pipe*10) + "×t" + Math.round(P.t_pipe*10) + " 含基礎鈑)",
        unit: "支",
        fx: "(" + P.N_span + "跨+1) [約" + pipeWeightTotal_kg.toFixed(0) + "kg]",
        val: N_post, valStr: String(N_post)
      },
      {
        name: "基礎錨栓 (土岩釘 D" + Math.round(P.D_nail*10) + "×" + Math.round(P.L_base*10) + ")",
        unit: "m",
        fx: N_post + "柱 × 2支 × " + (P.L_base/100).toFixed(2) + "m (" + N_base_anchor + "支)",
        val: L_base_sum_m, valStr: L_base_sum_m.toFixed(2)
      },
      {
        name: "背向錨栓 (土岩釘 D" + Math.round(P.D_nail*10) + "×" + Math.round(P.L_back*10) + ")",
        unit: "m",
        fx: N_post + "柱 × 1支 × " + (P.L_back/100).toFixed(2) + "m (" + N_back_anchor + "支)",
        val: L_back_sum_m, valStr: L_back_sum_m.toFixed(2)
      },
      {
        name: "側向及斜向錨栓 (D" + Math.round(P.D_nail*10) + "×" + Math.round(P.L_side*10) + ")",
        unit: "m",
        fx: "(2側+2斜) × " + (P.L_side/100).toFixed(2) + "m (4支)",
        val: L_side_sum_m, valStr: L_side_sum_m.toFixed(2)
      },
      {
        name: "土岩釘總長度與拉拔試驗",
        unit: "m",
        fx: L_base_sum_m.toFixed(1) + "+" + L_back_sum_m.toFixed(1) + "+" + L_side_sum_m.toFixed(1) + " [共" + N_nail_total + "支, 試驗" + N_pull_test + "支]",
        val: L_nail_all_m, valStr: L_nail_all_m.toFixed(2)
      },
      {
        name: "φ16鋼索估算 (橫+交+背) 與消能器",
        unit: "m",
        fx: "橫" + L_horiz_rope_m.toFixed(1) + "+交" + L_cross_rope_m.toFixed(1) + "+背" + L_back_rope_m.toFixed(1) + " [U形" + N_brake_u + "/環形" + N_brake_ring + "]",
        val: L_rope_all_m, valStr: L_rope_all_m.toFixed(2)
      }
    ];

    // Spec compliance checks
    if (rawP && rawP.__OV) rows = rawP.__OV(rows);
    var checks = [
      { lbl: "有效鋼管柱高 H'≧3000mm", val: Math.round(H_eff * 10) + "mm", ok: H_eff >= 300 },
      { lbl: "設計下陷量 dH≦200mm",     val: Math.round(P.dH * 10) + "mm",  ok: P.dH <= 20 },
      { lbl: "柱間距 6.0m≦S≦10.0m",    val: S_m.toFixed(1) + "m",          ok: P.S_post >= 600 && P.S_post <= 1000 },
      { lbl: "鋼管安裝傾角 ±15°以內",   val: P.ang_tilt + "°",              ok: Math.abs(P.ang_tilt) <= 15 },
      { lbl: "基礎錨栓 L_base≧2000mm",  val: Math.round(P.L_base*10) + "mm",ok: P.L_base >= 200 },
      { lbl: "背/側錨栓 L≧2500mm",      val: Math.round(Math.min(P.L_back, P.L_side)*10) + "mm", ok: P.L_back >= 250 && P.L_side >= 250 }
    ];

    // =======================================================================
    // Dynamic Bounding-Box Relative Layout Engine (3-Tier Anti-Overlap)
    // =======================================================================
    var vPlan = buildPlanView(P, derived);
    var vFront = buildFrontView(P, derived);
    var vInst = buildInstallView(P);
    var vSect = buildSectionView(P, derived);
    var vHard = buildHardwareDetails(P);
    var vNail = buildNailP6View(P);
    var vTbls = buildTablesView(P, derived, rows);

    var bbPlan = vPlan.getBBox();
    var bbFront = vFront.getBBox();
    var bbInst = vInst.getBBox();
    var bbSect = vSect.getBBox();
    var bbHard = vHard.getBBox();
    var bbNail = vNail.getBBox();
    var bbTbls = vTbls.getBBox();

    var gapX = Math.max(180, 0.16 * Math.max(bbSect.w, bbNail.w));
    var gapY = Math.max(180, 0.22 * Math.max(bbFront.h, bbSect.h));

    var S_ents = [];

    // Tier 1: Plan View at (0, 0), Front View directly below with 1:1 X alignment (dx = 0)
    vPlan.shiftAndPush(S_ents, 0, 0);
    var yFrontShift = bbPlan.minY - gapY - bbFront.maxY;
    vFront.shiftAndPush(S_ents, 0, yFrontShift);

    var tier1MinY = bbFront.minY + yFrontShift;
    var tier1CenterX = (bbPlan.minX + bbPlan.maxX) * 0.5;

    // Tier 2: [Install] + [Section] + [Hardware Details] horizontally centered under Tier 1
    var tier2TotalW = bbInst.w + gapX + bbSect.w + gapX + bbHard.w;
    var tier2MaxH = Math.max(bbInst.h, bbSect.h, bbHard.h);
    var tier2TopY = tier1MinY - gapY;
    var xT2Start = tier1CenterX - tier2TotalW * 0.5;

    var dxInst = xT2Start - bbInst.minX;
    var dyInst = tier2TopY - bbInst.maxY;
    vInst.shiftAndPush(S_ents, dxInst, dyInst);

    var dxSect = xT2Start + bbInst.w + gapX - bbSect.minX;
    var dySect = tier2TopY - bbSect.maxY;
    vSect.shiftAndPush(S_ents, dxSect, dySect);

    var dxHard = xT2Start + bbInst.w + gapX + bbSect.w + gapX - bbHard.minX;
    var dyHard = tier2TopY - bbHard.maxY;
    vHard.shiftAndPush(S_ents, dxHard, dyHard);

    var tier2MinY = Math.min(bbInst.minY + dyInst, bbSect.minY + dySect, bbHard.minY + dyHard);

    // Tier 3: [P.6 Soil/Rock Nail + Nut + Bit] + [Anchor Spec Table & Quantity Table]
    var tier3GapX = Math.max(200, gapX * 1.15);
    var tier3TotalW = bbNail.w + tier3GapX + bbTbls.w;
    var tier3TopY = tier2MinY - gapY;
    var xT3Start = tier1CenterX - tier3TotalW * 0.5;

    var dxNail = xT3Start - bbNail.minX;
    var dyNail = tier3TopY - bbNail.maxY;
    vNail.shiftAndPush(S_ents, dxNail, dyNail);

    var dxTbls = xT3Start + bbNail.w + tier3GapX - bbTbls.minX;
    var dyTbls = tier3TopY - bbTbls.maxY;
    vTbls.shiftAndPush(S_ents, dxTbls, dyTbls);

    // Compute overall world bounding box & focus zones
    var wMinX = Infinity, wMaxX = -Infinity, wMinY = Infinity, wMaxY = -Infinity;
    function expand(bb, dx, dy) {
      wMinX = Math.min(wMinX, bb.minX + dx);
      wMaxX = Math.max(wMaxX, bb.maxX + dx);
      wMinY = Math.min(wMinY, bb.minY + dy);
      wMaxY = Math.max(wMaxY, bb.maxY + dy);
    }
    expand(bbPlan, 0, 0);
    expand(bbFront, 0, yFrontShift);
    expand(bbInst, dxInst, dyInst);
    expand(bbSect, dxSect, dySect);
    expand(bbHard, dxHard, dyHard);
    expand(bbNail, dxNail, dyNail);
    expand(bbTbls, dxTbls, dyTbls);

    var zones = {
      all: { minX: wMinX, maxX: wMaxX, minY: wMinY, maxY: wMaxY },
      p5:  { minX: Math.min(bbPlan.minX, bbFront.minX, bbInst.minX + dxInst),
             maxX: Math.max(bbPlan.maxX, bbFront.maxX, bbHard.maxX + dxHard),
             minY: tier2MinY, maxY: bbPlan.maxY },
      p6:  { minX: bbNail.minX + dxNail, maxX: bbNail.maxX + dxNail,
             minY: bbNail.minY + dyNail, maxY: bbNail.maxY + dyNail },
      tbl: { minX: bbTbls.minX + dxTbls, maxX: bbTbls.maxX + dxTbls,
             minY: bbTbls.minY + dyTbls, maxY: bbTbls.maxY + dyTbls }
    };

    return {
      S: S_ents,
      G: { bbox: zones.all, zones: zones, checks: checks, derived: derived },
      T: { title: "消能式落石防護柵與土岩釘標準圖 (D-2 / D-3)", project: "裡冷林道18k+400崩塌地處理工程" },
      rows: rows,
      info: {
        summary: "總長 " + L_tot_m.toFixed(1) + "m ｜ " + P.N_span + "跨 ｜ " + N_post + "柱 ｜ 土岩釘 " + N_nail_total + "支",
        L_total_m: L_tot_m, N_post: N_post, N_nail_total: N_nail_total
      }
    };
  }

  // Register to DiZhu v8.7 CASE_LIB
  window.ROCKFALL_FENCE_GEN = {
    id: "rockfall_fence_d2d3",
    name: "消能式落石防護柵與土岩釘標準圖 (D-2/D-3)",
    version: "v8.7-CI",
    P0: P0,
    DEF: DEF,
    gen: gen
  };
    const G = window.ROCKFALL_FENCE_GEN;
    function __gen(R, OV) { const P = Object.assign({}, R || {}); if (OV && OV.rowsCC) P.__OV = OV.rowsCC; return G.gen(P); }
    function run(R, OV) { const r = __gen(R, OV); return __cc2O(r.S); }
    return { run, gen: __gen, P0: G.P0 };
  })();
  TCO_D['lwp'] = (function () {
    const window = {}, CASE_LIB = [];

function ciDimFix(o, opt, h0, defExt) {
  /* 柱 11-16：尺寸線照原圖離結構物約 5 倍字高（原圖量測：第一排 4.5～5h、排距約 3h）。
     先把太近的補到 3h，再整體外推 2h（多排尺寸線間距不變）；opt.keep 表示不外推。 */
  opt = opt || {}; const h = opt.h || h0, mn = 3 * h, add = opt.keep || Math.abs(o) < 1 ? 0 : 2 * h;
  if (!o) return [o, opt];
  const o2 = Math.sign(o) * (Math.max(Math.abs(o), mn) + add), d = o2 - o, e = opt.ext || defExt; opt = Object.assign({}, opt);
  if (!d) return [o, opt];
  if (e) opt.ext = [e[0] - d, e[1]];
  return [o2, opt];
}

/* 木排樁擋土牆原圖符號（鹿寮南溪 P.67 向量）：WP_RAIL 鋼軌平面斷面（cm，原點＝中心、上緣，y 向上）；WP_LOG 疏伐木側視（單位半徑） */
window.WP_RAIL=[{"p": [-4.85, 0.0, -4.85, -0.1, -4.75, -0.6, -4.25, -1.0, -1.25, -1.6, -0.75, -1.9, -0.55, -2.4, -0.55, -6.1, -0.65, -6.6, -0.95, -6.9, -1.35, -7.0, -1.95, -7.1, -2.45, -7.6, -2.65, -8.3, -2.65, -9.0, -2.55, -9.4, -2.25, -9.7, -1.75, -9.8, 1.85, -9.8, 2.25, -9.7, 2.55, -9.4, 2.65, -9.0, 2.65, -8.3, 2.55, -7.6, 2.05, -7.1, 1.45, -7.0, 1.35, -7.0, 0.95, -6.9, 0.75, -6.6, 0.65, -6.1, 0.65, -2.4, 0.75, -1.9, 1.25, -1.6, 4.25, -1.0, 4.75, -0.6, 4.95, -0.1, 4.95, 0.0, -4.85, 0.0], "w": 0.8}, {"p": [-5.25, 0.0, -5.05, -0.5, -4.95, -1.2, -4.95, -1.3, -4.85, -1.7, -4.75, -2.1, -4.75, -2.7, -4.65, -2.7, -4.65, -3.0, -4.55, -3.4, -4.45, -3.7, -4.45, -4.0, -4.35, -4.2, -4.25, -4.6, -4.15, -4.9, -4.15, -5.2, -4.05, -5.3, -4.05, -5.6, -3.95, -5.8, -3.75, -6.1, -3.65, -6.4, -3.55, -6.7, -3.55, -6.9, -3.45, -7.1, -3.35, -7.4, -3.25, -7.6, -3.15, -7.8, -3.15, -7.9, -3.05, -8.2, -2.95, -8.4, -2.85, -8.6, -2.75, -8.8, -2.65, -9.1, -2.65, -9.2, -2.55, -9.3, -2.55, -9.4, -2.45, -9.5, -2.35, -9.6, -2.25, -9.6, -2.25, -9.7, -2.15, -9.7, -1.95, -9.7, -1.85, -9.7, -1.85, -9.8, -1.75, -9.8, -1.65, -9.8, -1.55, -9.8, -1.45, -9.8, -1.35, -9.8, -1.25, -9.8, -1.15, -9.8, -1.05, -9.8, -0.95, -9.8, -0.75, -9.8, -0.65, -9.8, -0.45, -9.8, -0.35, -9.8, -0.05, -9.8, 0.05, -9.8, 0.25, -9.8, 0.35, -9.8, 0.45, -9.8, 0.65, -9.8, 0.75, -9.8, 0.95, -9.8, 1.05, -9.8, 1.15, -9.8, 1.25, -9.8, 1.35, -9.8, 1.45, -9.8, 1.55, -9.8, 1.75, -9.8, 1.85, -9.8, 1.95, -9.8, 2.05, -9.7, 2.15, -9.7, 2.25, -9.7, 2.35, -9.6, 2.45, -9.6, 2.45, -9.5, 2.55, -9.5, 2.55, -9.4, 2.55, -9.3, 2.65, -9.3, 2.65, -9.2, 2.65, -9.1, 2.65, -9.0, 2.75, -8.6, 2.85, -8.3, 2.95, -7.9, 3.05, -7.6, 3.15, -7.2, 3.15, -6.9, 3.25, -6.6, 3.35, -6.3, 3.55, -5.9, 3.65, -5.5, 3.75, -5.1, 3.75, -5.0, 3.95, -4.6, 4.05, -4.1, 4.15, -3.7, 4.25, -3.2, 4.45, -2.8, 4.55, -2.4, 4.65, -1.9, 4.85, -1.3, 4.85, -1.2, 5.15, -0.4, 5.35, 0.0], "w": 0.8}, {"p": [-5.85, 0.0, -5.75, -0.1, -5.75, -0.2, -5.75, -0.3, -5.75, -0.4, -5.75, -0.5, -5.55, -0.6, -5.55, -0.7, -5.55, -0.9, -5.55, -1.0, -5.55, -1.1, -5.45, -1.2, -5.45, -1.4, -5.45, -1.5, -5.45, -1.6, -5.35, -1.7, -5.35, -1.8, -5.35, -1.9, -5.35, -2.0, -5.35, -2.1, -5.25, -2.2, -5.25, -2.3, -5.25, -2.4, -5.25, -2.5, -5.15, -2.7, -5.15, -2.8, -5.15, -2.9, -5.15, -3.0, -5.15, -3.1, -5.05, -3.2, -5.05, -3.3, -5.05, -3.4, -5.05, -3.5, -4.95, -3.6, -4.95, -3.7, -4.95, -3.8, -4.95, -3.9, -4.95, -4.0, -4.85, -4.1, -4.85, -4.2, -4.85, -4.3, -4.85, -4.5, -4.75, -4.5, -4.75, -4.6, -4.75, -4.7, -4.75, -4.8, -4.75, -4.9, -4.65, -5.0, -4.65, -5.1, -4.65, -5.2, -4.65, -5.3, -4.55, -5.4, -4.55, -5.5, -4.55, -5.6, -4.45, -5.7, -4.45, -5.8, -4.45, -5.9, -4.35, -6.0, -4.35, -6.1, -4.35, -6.3, -4.35, -6.4, -4.25, -6.5, -4.25, -6.6, -4.15, -6.7, -4.15, -6.8, -4.15, -6.9, -4.15, -7.0, -4.05, -7.1, -4.05, -7.2, -4.05, -7.3, -3.95, -7.4, -3.95, -7.5, -3.75, -7.6, -3.75, -7.7, -3.75, -7.8, -3.65, -7.9, -3.65, -8.1, -3.65, -8.2, -3.55, -8.3, -3.55, -8.4, -3.45, -8.5, -3.45, -8.6, -3.45, -8.7, -3.35, -8.8, -3.35, -8.9, -3.25, -9.0, -3.25, -9.1, -3.15, -9.2, -3.15, -9.3, -3.05, -9.4, -3.05, -9.5, -3.05, -9.6, -2.95, -9.6, -2.95, -9.7, -2.85, -9.7, -2.85, -9.8, -2.85, -10.0, -2.75, -10.0, -2.75, -10.1, -2.65, -10.1, -2.55, -10.1, -2.55, -10.2, -2.45, -10.2, -2.35, -10.2, -2.35, -10.3, -2.25, -10.3, -2.15, -10.3, -1.95, -10.3, -1.85, -10.4, -1.75, -10.4, -1.65, -10.4, -1.55, -10.4, -1.45, -10.4, -1.35, -10.4, -1.25, -10.4, -1.15, -10.4, -1.05, -10.4, -0.95, -10.4, -0.85, -10.4, -0.75, -10.4, -0.65, -10.4, -0.55, -10.4, -0.45, -10.4, -0.35, -10.4, -0.25, -10.4, -0.05, -10.4, 0.05, -10.4, 0.15, -10.4, 0.25, -10.4, 0.35, -10.4, 0.45, -10.4, 0.55, -10.4, 0.65, -10.4, 0.75, -10.4, 0.85, -10.4, 0.95, -10.4, 1.05, -10.4, 1.15, -10.4, 1.25, -10.4, 1.35, -10.4, 1.45, -10.4, 1.55, -10.4, 1.75, -10.4, 1.85, -10.4, 1.95, -10.4, 2.05, -10.4, 2.05, -10.3, 2.15, -10.3, 2.25, -10.3, 2.35, -10.3, 2.45, -10.3, 2.45, -10.2, 2.55, -10.2, 2.65, -10.2, 2.65, -10.1, 2.75, -10.1, 2.75, -10.0, 2.85, -10.0, 2.85, -9.8, 2.95, -9.8, 2.95, -9.7, 2.95, -9.6, 3.05, -9.6, 3.05, -9.5, 3.05, -9.4, 3.15, -9.4, 3.15, -9.3, 3.15, -9.2, 3.15, -9.1, 3.25, -9.0, 3.25, -8.9, 3.25, -8.8, 3.25, -8.7, 3.25, -8.6, 3.35, -8.5, 3.35, -8.4, 3.35, -8.3, 3.55, -8.2, 3.55, -8.1, 3.55, -7.9, 3.55, -7.8, 3.55, -7.7, 3.65, -7.6, 3.65, -7.5, 3.65, -7.4, 3.65, -7.3, 3.75, -7.3, 3.75, -7.2, 3.75, -7.1, 3.75, -7.0, 3.85, -6.9, 3.85, -6.8, 3.85, -6.7, 3.85, -6.6, 3.95, -6.5, 3.95, -6.4, 3.95, -6.3, 3.95, -6.1, 4.05, -6.0, 4.05, -5.9, 4.05, -5.8, 4.05, -5.7, 4.15, -5.6, 4.15, -5.5, 4.15, -5.4, 4.25, -5.3, 4.25, -5.2, 4.25, -5.1, 4.25, -5.0, 4.35, -5.0, 4.35, -4.9, 4.35, -4.8, 4.35, -4.7, 4.45, -4.6, 4.45, -4.5, 4.45, -4.3, 4.55, -4.2, 4.55, -4.1, 4.55, -4.0, 4.55, -3.9, 4.65, -3.8, 4.65, -3.7, 4.65, -3.6, 4.75, -3.5, 4.75, -3.4, 4.75, -3.3, 4.85, -3.2, 4.85, -3.1, 4.95, -2.9, 4.95, -2.7, 5.05, -2.5, 5.05, -2.3, 5.15, -2.1, 5.15, -2.0, 5.35, -1.8, 5.35, -1.6, 5.45, -1.5, 5.45, -1.3, 5.55, -1.1, 5.55, -1.0, 5.65, -0.7, 5.65, -0.6, 5.65, -0.5, 5.75, -0.5, 5.75, -0.4, 5.75, -0.3, 5.75, -0.2, 5.75, -0.1, 5.85, -0.1, 5.85, 0.0], "w": 0.8}];
window.WP_LOG=[{"p": [0.0, 0.0, 0.928, 0.496], "w": 0.8}, {"p": [0.0, 0.0, -0.608, 0.856], "w": 0.8}, {"p": [0.0, 0.0, -0.104, 1.048], "w": 0.8}, {"p": [0.0, 0.0, -0.88, -0.568], "w": 0.8}, {"p": [0.0, 0.0, -1.056, -0.056], "w": 0.8}, {"p": [0.0, 0.0, 0.592, -0.872], "w": 0.8}, {"p": [1.248, 0.0, 0.0, 0.0], "w": 0.8}, {"p": [1.056, 0.0, 1.04, 0.184, 0.992, 0.352, 0.912, 0.52, 0.808, 0.672, 0.672, 0.8, 0.528, 0.912, 0.36, 0.992, 0.184, 1.032, 0.0, 1.048, -0.184, 1.032, -0.36, 0.992, -0.528, 0.912, -0.68, 0.8, -0.808, 0.672, -0.912, 0.52, -0.984, 0.352, -1.032, 0.184, -1.056, 0.0, -1.032, -0.184, -0.984, -0.368, -0.912, -0.528, -0.808, -0.68, -0.68, -0.808, -0.528, -0.92, -0.36, -0.992, -0.184, -1.04, 0.0, -1.048, 0.184, -1.04, 0.36, -0.992, 0.528, -0.92, 0.672, -0.808, 0.808, -0.68, 0.912, -0.528, 0.992, -0.368, 1.04, -0.184, 1.056, 0.0], "w": 0.3}, {"p": [-0.64, 0.888, -0.504, 0.968, -0.352, 1.032, -0.2, 1.072, -0.048, 1.088, 0.112, 1.088, 0.264, 1.056, 0.416, 1.008, 0.56, 0.936, 0.696, 0.848, 0.808, 0.736, 0.904, 0.608, 0.984, 0.472, 1.048, 0.328, 1.08, 0.176, 1.096, 0.016, 1.088, -0.144, 1.056, -0.304, 1.0, -0.456, 0.92, -0.592, 0.832, -0.72, 0.72, -0.832, 0.592, -0.92, 0.456, -1.0, 0.304, -1.056], "w": 0.3}, {"p": [-0.296, -1.056, -0.344, -1.04, -0.392, -1.024, -0.432, -1.008, -0.48, -0.984, -0.52, -0.968, -0.56, -0.944, -0.6, -0.92, -0.64, -0.888], "w": 0.3}, {"p": [-0.64, -1.216, -0.6, -1.192, -0.56, -1.168, -0.52, -1.144, -0.48, -1.12, -0.432, -1.104, -0.392, -1.088, -0.344, -1.072, -0.296, -1.056], "w": 0.3}, {"p": [0.6, 0.0, 0.592, 0.136, 0.536, 0.264, 0.472, 0.368, 0.376, 0.464, 0.264, 0.544, 0.136, 0.584, 0.0, 0.6, -0.128, 0.584, -0.256, 0.544, -0.376, 0.464, -0.472, 0.368, -0.544, 0.264, -0.584, 0.136, -0.6, 0.0, -0.584, -0.136, -0.544, -0.264, -0.472, -0.376, -0.376, -0.472, -0.256, -0.544, -0.128, -0.584, 0.0, -0.6, 0.136, -0.584, 0.264, -0.544, 0.376, -0.472, 0.472, -0.376, 0.536, -0.264, 0.592, -0.136, 0.6, 0.0], "w": 0.8}, {"p": [0.408, 0.0, 0.384, 0.096, 0.352, 0.2, 0.288, 0.288, 0.2, 0.344, 0.104, 0.384, 0.0, 0.4, -0.104, 0.384, -0.2, 0.344, -0.28, 0.288, -0.352, 0.2, -0.384, 0.096, -0.4, 0.0, -0.384, -0.104, -0.352, -0.208, -0.28, -0.288, -0.2, -0.352, -0.104, -0.392, 0.0, -0.408, 0.104, -0.392, 0.2, -0.352, 0.288, -0.288, 0.352, -0.208, 0.384, -0.104, 0.408, 0.0], "w": 0.8}, {"p": [0.864, 0.0, 0.848, 0.168, 0.792, 0.328, 0.72, 0.472, 0.608, 0.608, 0.48, 0.712, 0.328, 0.792, 0.168, 0.848, 0.0, 0.864, -0.16, 0.848, -0.336, 0.792, -0.48, 0.712, -0.608, 0.608, -0.712, 0.472, -0.8, 0.328, -0.84, 0.168, -0.856, 0.0, -0.84, -0.168, -0.8, -0.328, -0.712, -0.488, -0.608, -0.608, -0.48, -0.72, -0.336, -0.8, -0.16, -0.848, 0.0, -0.864, 0.168, -0.848, 0.328, -0.8, 0.48, -0.72, 0.608, -0.608, 0.72, -0.488, 0.792, -0.328, 0.848, -0.168, 0.864, 0.0], "w": 0.8}];

/* ============================================================================
   木排樁擋土牆（22kg/m 鋼軌＋疏伐木，分階）：參數化產生器（2026-11-16）
   來源：原圖第 67 頁（木排樁擋土牆標準圖 S=1/25：平面圖、側立面圖、正面圖、每m數量表）
   座標：cm，y 向上。正面圖原點＝左端斷線、設計溪床線；平面圖在其上；側立面圖在右。
   鋼軌平面斷面、疏伐木側視符號沿用原圖向量（lwp_tex.js）。
   ============================================================================ */
(function () {
  const P0 = {
    nT: 2, st: 150, stT: 20, L: 513, Lw: 1,
    hp: 75, emb: 75, s: 180, sT: 20, a0: 112, off: 90, rb: 9.4, tip: 19, wR: 22,
    nL: 3, Lst: 360, jo: 31, dmn: 20, dmx: 35, wd: 3.2, bk: 150
  };
  const DEF = [
    ['分階與長度', [['nT', '階數（每階一排鋼軌＋木排）', 1, 6, 1], ['st', '階距（前後排鋼軌水平距）', 50, 400, 5], ['stT', '階距容許差 ±', 0, 50, 5], ['bk', '最上階背後稻草蓆示意長', 0, 400, 10], ['L', '圖示長度（平面、正面）', 200, 1500, 10], ['Lw', '施作長度 m（數量用）', 1, 500, 1]]],
    ['22kg/m 鋼軌', [['hp', '露出高（每階高）', 20, 300, 5], ['emb', '打入深', 20, 300, 5], ['s', '鋼軌間距', 50, 400, 5], ['sT', '間距容許差 ±', 0, 50, 5], ['a0', '第一階第一支位置（距左斷線）', 0, 400, 1], ['off', '上下階錯開', 0, 400, 5], ['rb', '鋼軌斷面寬', 5, 20, 0.1], ['tip', '端部削尖長', 0, 50, 1], ['wR', '單位重 kg/m', 5, 60, 0.5]]],
    ['疏伐木', [['nL', '每階木層數（木徑＝露出高／層數）', 1, 8, 1], ['Lst', '每支原木長', 100, 600, 10], ['jo', '接頭起點（距左斷線）', 0, 400, 1], ['dmn', '標示木徑下限', 10, 50, 1], ['dmx', '標示木徑上限', 10, 60, 1], ['wd', '鐵線徑 mm', 1, 6, 0.1]]]
  ];
  const F = (v, n = 2) => (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n);
  const N = v => String(Math.round(v * 100) / 100);
  const M = v => N(v / 100);
  const hyp = Math.hypot;

  function gen(P) {
    const S = [], G = [], T = [];
    const L = (pts, w = 1.5, d = 0, cl = 0) => { const p = []; pts.forEach(q => p.push(q[0], q[1])); if (p.length >= 4) S.push({ p, w, d, cl }); };
    const R = (x0, y0, x1, y1, w = 1.5, d = 0) => L([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], w, d, 1);
    const tx = (x, y, s, h = 22, o = {}) => T.push(Object.assign({ x, y, s: String(s), h, al: 'l', vb: 'b', f: 1 }, o));
    const fillPoly = pts => { const a = []; pts.forEach(q => a.push(q[0], q[1])); G.push(a); };
    const arrow = (tip, from, len = 10, wd = 3.3) => { const dx = from[0] - tip[0], dy = from[1] - tip[1], l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, bx = tip[0] + ux * len, by = tip[1] + uy * len; fillPoly([tip, [bx - uy * wd / 2, by + ux * wd / 2], [bx + uy * wd / 2, by - ux * wd / 2]]); };
    const dot = (x, y, r = 2.2) => { const a = []; for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * Math.PI; a.push([x + r * Math.cos(t), y + r * Math.sin(t)]); } fillPoly(a); };
    const circ = (x, y, r, w = 0.6) => { const a = []; for (let i = 0; i <= 28; i++) { const t = i / 28 * 2 * Math.PI; a.push([x + r * Math.cos(t), y + r * Math.sin(t)]); } L(a, w); };
    const tw = (s, h) => { let w = 0; for (const ch of String(s)) w += /[⺀-￿]/.test(ch) ? h : h * 0.55; return w; };
    function dim(a, b, o, lab, opt = {}) {
      [o, opt] = ciDimFix(o, opt, 20);
      const dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy); if (l < 1e-6) return; const ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
      const A = [a[0] + nx * o, a[1] + ny * o], B = [b[0] + nx * o, b[1] + ny * o], h = opt.h || 20, e = opt.ext || (o >= 0 ? [-o + 3, 6] : [-o - 3, -6]), as = opt.as || 0.55;
      [A, B].forEach(p => L([[p[0] + nx * e[0], p[1] + ny * e[0]], [p[0] + nx * e[1], p[1] + ny * e[1]]], 0.1));
      const rot = Math.atan2(uy, ux) * 180 / Math.PI, r = rot > 90.01 || rot < -89.99 ? rot + (rot > 0 ? -180 : 180) : rot, Mm = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      const g = tw(lab, h) / 2 + 4;
      if (l < 2 * g + 4 * as) {   // 尺寸太短：箭頭在外、文字移到旁邊
        arrow(A, [A[0] - ux * 10, A[1] - uy * 10], 9 * as, 3 * as); arrow(B, [B[0] + ux * 10, B[1] + uy * 10], 9 * as, 3 * as);
        L([[A[0] - ux * 12 * as, A[1] - uy * 12 * as], [B[0] + ux * 12 * as, B[1] + uy * 12 * as]], 0.1);
        const side = opt.side || 1, tp = side > 0 ? [B[0] + ux * (14 * as + g), B[1] + uy * (14 * as + g)] : [A[0] - ux * (14 * as + g), A[1] - uy * (14 * as + g)];
        tx(tp[0] + nx * h * 0.6, tp[1] + ny * h * 0.6, lab, h, { al: 'c', vb: 'm', rot: r }); return;
      }
      arrow(A, B, 9 * as, 3 * as); arrow(B, A, 9 * as, 3 * as);
      L([[A[0] + ux * 9 * as, A[1] + uy * 9 * as], [Mm[0] - ux * g, Mm[1] - uy * g]], 0.1); L([[Mm[0] + ux * g, Mm[1] + uy * g], [B[0] - ux * 9 * as, B[1] - uy * 9 * as]], 0.1);
      tx(Mm[0], Mm[1], lab, h, { al: 'c', vb: 'm', rot: r });
    }
    // 引線：文字底線起點 (x,y)，引線轉折後指到目標 tgt（目標由參數即時算出，文字跟著目標移動）
    const leader = (x, y, s, tgt, h = 7, left = false) => { const w = tw(s, h); tx(x, y, s, h); L([[x, y - 1.5], [x + w, y - 1.5]], 0.1); const st = left ? [x, y - 1.5] : [x + w, y - 1.5]; L([st, tgt], 0.1); arrow(tgt, st, 6, 2.2); };
    const title = (x, y, s, h = 10) => { const w = tw(s, h); tx(x - w / 2, y, s, h); L([[x - w / 2, y - 2.5], [x + w / 2, y - 2.5]], 0.8); };
    // 折線引線：目標 tgt → 轉折點 k → 水平線（文字在上）往右（dir=1）或往左
    const lead2 = (tgt, k, s, dir = 1, h = 7, gap = 0) => { const w = tw(s, h) + 2; L([tgt, k, [k[0] + dir * gap, k[1]]], 0.15); const x0 = dir > 0 ? k[0] + gap : k[0] - gap - w; tx(x0 + 1, gap ? k[1] - h * 0.5 : k[1] + 1, s, h); if (!gap) L([[x0, k[1]], [x0 + w, k[1]]], 0.15); dot(tgt[0], tgt[1], 0.6); };
    const nT = Math.max(1, Math.round(P.nT)), nL = Math.max(1, Math.round(P.nL)), dl = P.hp / nL, rb = P.rb, Lg = P.L;
    const pm = (v, t) => t > 0 ? `${N(v)}±${N(t)}` : N(v);
    const sKey = `${N(P.s)}`, railTxt = `${N(P.wR)}kg/m鋼軌`, logTxt = `D${N(P.dmn)}~${N(P.dmx)}cm L=${N(P.Lst)}cm疏伐木`, wireTxt = `鐵線固定，D${N(P.wd)}mm${Math.abs(P.wd - 3.2) < 0.01 ? '(#10)' : ''}`;
    const railsOf = t => { const a = [], b = P.a0 + t * P.off; for (let k = -40; k <= 40; k++) { const x = b + k * P.s; if (x - rb / 2 >= 2 && x + rb / 2 <= Lg - 2) a.push(x); } return a; };
    const jointsOf = (t, j) => { const a = [], b = P.jo + t * P.off + (j % 2) * P.Lst / 2; for (let k = -20; k <= 20; k++) { const x = b + k * P.Lst; if (x > 2 && x < Lg - 2) a.push(x); } return a; };
    const brk = (x, y0, y1) => { const m = (y0 + y1) / 2; L([[x, y0], [x, m - 4], [x - 4, m - 1], [x + 4, m + 1], [x, m + 4], [x, y1]], 0.8); };
    const sym = (lib, ox, oy, k, kx = k) => lib.forEach(o => { const p = []; for (let i = 0; i < o.p.length; i += 2) p.push([ox + o.p[i] * kx, oy + o.p[i + 1] * k]); L(p, o.w); });
    const logSide = (cx, cy, r) => sym(window.WP_LOG || [], cx, cy, r);
    const hseg = (y, x0, x1, skip, w, d) => { let xs = x0; skip.forEach(([a, b]) => { if (b <= xs || a >= x1) return; if (a > xs) L([[xs, y], [a, y]], w, d); xs = Math.max(xs, b); }); if (xs < x1) L([[xs, y], [x1, y]], w, d); };

    /* ================= 正面圖（第一階） ================= */
    const R0 = railsOf(0), skip0 = R0.map(x => [x - rb / 2, x + rb / 2]);
    for (let j = 0; j < nL; j++) {
      const y0 = j * dl, y1 = y0 + dl;
      hseg(y1, 0, Lg, skip0, j === nL - 1 ? 0.6 : 0.4, 0); hseg(y0 + dl / 2, 0, Lg, skip0, 0.3, 0);
      hseg(y0 + dl / 4, 0, Lg, skip0, 0.3, 1); hseg(y0 + dl * 3 / 4, 0, Lg, skip0, 0.3, 1);
      jointsOf(0, nL - 1 - j).forEach(x => { if (!skip0.some(([a, b]) => x > a - 1 && x < b + 1)) L([[x, y0], [x, y1]], 0.4); });
    }
    hseg(0, 0, Lg, [], 0.6, 0);
    R0.forEach(x => { R(x - rb / 2, -P.emb, x + rb / 2, P.hp, 0.6); for (let j = 0; j < nL; j++) { L([[x - rb / 2, j * dl], [x + rb / 2, (j + 1) * dl]], 0.3); L([[x + rb / 2, j * dl], [x - rb / 2, (j + 1) * dl]], 0.3); } });
    { const hb = 14, sp = 10; for (let u = -hb; u < Lg; u += sp) [1, -1].forEach(sg => { let a = [u, 0], b = [u + hb, -hb]; if (sg < 0) { a = [u + hb, 0]; b = [u, -hb]; } const segs = [[Math.max(0, Math.min(a[0], b[0])), Math.min(Lg, Math.max(a[0], b[0]))]]; const xa = segs[0][0], xb = segs[0][1]; if (xb <= xa) return; const yAt = x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); let xs = xa; skip0.concat([[1e9, 1e9]]).forEach(([p, q]) => { if (q <= xs) return; const e = Math.min(p, xb); if (e > xs) L([[xs, yAt(xs)], [e, yAt(e)]], 0.2); xs = Math.max(xs, q); }); }); }
    brk(0, -10, P.hp + 16); brk(Lg, -10, P.hp + 16);
    { const xd = (R0[1] !== undefined ? R0[1] : R0[0]) - 50; dim([xd - 28, -P.emb], [xd - 28, P.hp], 0, N(P.hp + P.emb), { ext: [-8, 8], h: 7 }); dim([xd, 0], [xd, P.hp], 0, N(P.hp), { ext: [-8, 8], h: 7 }); dim([xd, -P.emb], [xd, 0], 0, N(P.emb), { ext: [-8, 8], h: 7 }); }
    R0.forEach(x => lead2([x, -P.emb * 0.53], [x + 8, -P.emb * 0.75], railTxt, 1, 7, 25));
    { const i = Math.min(1, R0.length - 1), xa = R0[i] + P.s * 0.4; lead2([xa, P.hp - dl / 4], [xa, P.hp + 33], logTxt, 1, 7, 50); }
    tx(Lg + 2, 1.5, '設計溪床線', 7);
    title(Lg / 2, -P.emb - 25, '木排樁擋土牆  正面圖（第一階）', 10);

    /* ================= 平面圖 ================= */
    const YP = P.hp + 190;
    for (let t = 0; t < nT; t++) {
      const yf = YP + t * P.st, yk = yf + dl, Rt = railsOf(t);
      L([[0, yf], [Lg, yf]], 0.4); L([[0, yk], [Lg, yk]], 0.4); L([[0, yf + dl / 2], [Lg, yf + dl / 2]], 0.3); L([[0, yf + dl / 4], [Lg, yf + dl / 4]], 0.3, 1); L([[0, yf + dl * 3 / 4], [Lg, yf + dl * 3 / 4]], 0.3, 1);
      jointsOf(t, nL - 1).forEach(x => L([[x, yf], [x, yk]], 0.3));
      brk(0, yf - 9, yk + 9); brk(Lg, yf - 9, yk + 9);
      const kR = rb / 9.4;
      Rt.forEach(x => { sym(window.WP_RAIL || [], x, yf, kR); L([[x, yk], [x - 4.6 * kR, yf]], 0.2); L([[x, yk], [x + 4.6 * kR, yf]], 0.2); dot(x, yk, 0.7);
        lead2([x, yk], [x, yk + 23], wireTxt, 1, 7, 33);
        lead2([x + 1.5, yf - 8], [x + 7, yf - 20], railTxt, 1, 7, 26); });
      for (let i = 0; i + 1 < Rt.length && i < 2; i++) dim([Rt[i], yf - 30], [Rt[i + 1], yf - 30], 0, pm(P.s, P.sT), { ext: [-6, 22], h: 7 });
      const xl = Rt.length > 1 ? Rt[Rt.length - 1] - 18 : Lg * 0.8; lead2([xl, yf + dl * 0.2], [xl, yf - 37], logTxt, 1, 7, 50);
      L([[Lg * 0.43 - 25, yk + 35], [Lg * 0.43 + 25, yk + 35]], 0.2); arrow([Lg * 0.43 - 25, yk + 35], [Lg * 0.43 + 25, yk + 35], 12, 3);
      if (t > 0) { const xd = Lg * 0.6; dim([xd, YP + (t - 1) * P.st + dl], [xd, yk], 0, pm(P.st, P.stT), { ext: [-18, 4], h: 7 }); }
    }
    title(Lg * 0.4, YP - 60, '木排樁擋土牆  平面圖', 10);

    /* ================= 側立面圖 ================= */
    const XS = Lg + 330, YS = YP - (nT - 1) * P.hp - 60;
    const so = (u, v) => [XS + u, YS + v];
    L([so(-110, 0), so(0, 0)], 0.6); tx(so(-110, 1.5)[0], so(0, 1.5)[1], '設計溪床線', 7);
    for (let t = 0; t < nT; t++) {
      const xr = t * P.st, yb = t * P.hp, yt = yb + P.hp, ybt = yb - P.emb;
      L([so(xr, yt), so(xr, ybt)], 0.6); L([so(xr + rb, yt), so(xr + rb, ybt + P.tip)], 0.6); L([so(xr + rb, ybt + P.tip), so(xr, ybt)], 0.6); L([so(xr, yt), so(xr + rb, yt)], 0.6);
      for (let j = 0; j < nL; j++) { const c = so(xr + rb + dl / 2, yb + dl / 2 + j * dl); logSide(c[0], c[1], dl / 2); L([so(xr, yb + dl / 2 + j * dl), [c[0], c[1] + dl / 2]], 0.2); L([so(xr, yb + dl / 2 + j * dl), [c[0], c[1] - dl / 2]], 0.2); }
      const xe = t < nT - 1 ? (t + 1) * P.st : xr + rb + P.bk; L([so(xr + rb + 1, yt), so(xe, yt)], 1.6);
      dim(so(xr - 45, ybt), so(xr - 45, yt), 0, N(P.hp + P.emb), { ext: [-45, 4], h: 7 }); dim(so(xr - 18, yb), so(xr - 18, yt), 0, N(P.hp), { ext: [-18, 4], h: 7 }); dim(so(xr - 18, ybt), so(xr - 18, yb), 0, N(P.emb), { ext: [-18, 4], h: 7 });
      lead2(so(xr + 2, yt - 1), so(xr - 6, yt + 14), railTxt, -1, 7, 20);
      lead2(so(xr + rb + 45, yt), so(xr + 20, yt + 48), '回填裸露面鋪設稻草蓆', -1, 7, 0);
    }
    lead2(so(rb + dl / 2, dl / 2), so(rb + dl, dl / 2), wireTxt, 1, 7, 30);
    lead2(so(rb + dl / 2, P.hp - dl / 2), so(rb + dl, P.hp - dl / 2), logTxt, 1, 7, 0);
    lead2(so(rb * 0.5, -P.emb * 0.2), so(rb + 2, -P.emb * 0.2), railTxt, 1, 7, 25);
    lead2(so(rb * 0.4, -P.emb + P.tip * 0.4), so(rb + 1, -P.emb - 10), '端部削尖處理', 1, 7, 25);
    for (let t = 0; t + 1 < nT; t++) dim(so(t * P.st, (nT - 1) * P.hp + P.hp + 37), so((t + 1) * P.st, (nT - 1) * P.hp + P.hp + 37), 0, pm(P.st, P.stT), { ext: [-((nT - 1 - t) * P.hp + 37) + 4, 4], h: 7 });
    title(so((nT - 1) * P.st / 2 + 40, 0)[0], so(0, -P.emb - 30)[1], '木排樁擋土牆  側立面圖', 10);

    /* ================= 說明 ================= */
    const XN = 0, YN = -P.emb - 200 - (nT - 1) * P.hp - 140;
    ['◎說明：', '1.標示尺寸除另有註明外，均以cm為單位。', '2.鋼軌端部須削尖處理以利打設。', '3.疏伐木為護坡初期穩定功能，故不另行防腐處理。', '4.疏伐木皆以分署提供之規格進行施作，惟施作高度及總長度須符合圖說規定。', '5.鐵絲、螺桿等構件須有防鏽處理。', '6.木材因採用未加工之疏伐材，胸徑較不統一，粗細應交錯設置。']
      .forEach((s, i) => tx(XN, YN + (nT - 1) * P.hp + 120 + 140 - i * 9, s, 6));

    /* ================= 數量（算式數字取自圖面） ================= */
    const r = (n, u, m, note) => ({ k: 'X', auto: 1, n, u, m, fxs: m + (note ? '　' + note : '') });
    const fR = `${N(P.wR)}*${M(P.hp + P.emb)}/${M(P.s)}`, fW = `${nL}/${M(P.Lst)}`;
    const pw = P.st - rb - dl;
    const rows = [
      r(`${N(P.wR)}kg/m鋼軌（每階每m，同原表）`, 'kg', fR),
      r('疏伐木（每階每m，同原表）', '支', fW),
      r(`${N(P.wR)}kg/m鋼軌（${nT} 階×${N(P.Lw)}m）`, 'kg', `${fR}*${nT}*${N(P.Lw)}`),
      r(`疏伐木（${nT} 階×${N(P.Lw)}m）`, '支', `${fW}*${nT}*${N(P.Lw)}`),
      r(`鐵線綁紮處（每支鋼軌 ${nL} 處，${nT} 階×${N(P.Lw)}m）`, '處', `${nL}/${M(P.s)}*${nT}*${N(P.Lw)}`)
    ];
    if (nT > 1) rows.push(r('稻草蓆（階間平台，原表未列；最上階依現場另計）', 'm²', `(${M(P.st)}-${+(rb / 100).toFixed(3)}-${+(dl / 100).toFixed(3)})*${nT - 1}*${N(P.Lw)}`));
    const info = `${nT} 階，總露出高 ${N(nT * P.hp)}cm、每階 ${N(P.hp)}＋打入 ${N(P.emb)}＝鋼軌長 ${N(P.hp + P.emb)}cm；木徑 ${F(dl, 1)}cm（${N(P.hp)}/${nL} 層，標示 D${N(P.dmn)}~${N(P.dmx)}）；鋼軌間距 ${pm(P.s, P.sT)}、上下階錯開 ${N(P.off)}；原木 ${N(P.Lst)}cm 每層接頭錯開 ${N(P.Lst / 2)}`
      + (pw < 0 ? '　⚠ 階距小於鋼軌寬＋木徑，前後排會重疊' : '') + (dl < P.dmn || dl > P.dmx ? `　⚠ 木徑 ${F(dl, 1)} 不在標示 D${N(P.dmn)}~${N(P.dmx)} 範圍` : '');
    return { S, G, T, rows, info };
  }
  window.LWP_GEN = { P0, DEF, gen };
  window.CASE_LIB = window.CASE_LIB || [];
  CASE_LIB.unshift({ id: 'case4-lwp-gen', builtin: 1, gen: 'LWP_GEN', name: '木排樁擋土牆', src: '原圖第 67 頁（標準圖 S=1/25：平面圖、側立面圖、正面圖、每m數量表）', scale: 25, S: [], G: [] });
})();
    const G = window.LWP_GEN;
    function __gen(R) { const P = Object.assign({}, G.P0); Object.keys(G.P0).forEach(k => { if (R && R[k] !== undefined && Number.isFinite(+R[k])) P[k] = +R[k]; }); return G.gen(P); }
    function run(R, OV) { return __place(__cl2O(__gen(R)), OV); }
    return { run, gen: __gen, P0: G.P0 };
  })();
  TCO_D['wcf'] = (function () {
    const window = {}, CASE_LIB = [];

function ciDimFix(o, opt, h0, defExt) {
  /* 柱 11-16：尺寸線照原圖離結構物約 5 倍字高（原圖量測：第一排 4.5～5h、排距約 3h）。
     先把太近的補到 3h，再整體外推 2h（多排尺寸線間距不變）；opt.keep 表示不外推。 */
  opt = opt || {}; const h = opt.h || h0, mn = 3 * h, add = opt.keep || Math.abs(o) < 1 ? 0 : 2 * h;
  if (!o) return [o, opt];
  const o2 = Math.sign(o) * (Math.max(Math.abs(o), mn) + add), d = o2 - o, e = opt.ext || defExt; opt = Object.assign({}, opt);
  if (!d) return [o, opt];
  if (e) opt.ext = [e[0] - d, e[1]];
  return [o2, opt];
}

/* 木構擋土柵原圖符號（P.36 向量）：WCF_POST 樁木平面（含鐵線圈，單位半徑）；WCF_LOG 橫木端面（單位半徑） */
window.WCF_POST=[{"p": [1.0076, 0.0, -1.0076, 0.0], "w": 0.6}, {"p": [0.1521, 3.0228, 1.0456, 0.3422], "w": 0.25}, {"p": [0.0, 0.0, 0.8745, 0.4753], "w": 0.6}, {"p": [0.038, 3.0228, 0.9506, 0.3042], "w": 0.25}, {"p": [-0.057, 3.0228, 0.038, 3.0228], "w": 0.25}, {"p": [-0.1521, 3.0228, -1.0456, 0.3422], "w": 0.25}, {"p": [0.0, 0.0, -0.8555, -0.5513], "w": 0.6}, {"p": [-0.057, 3.0228, -0.9506, 0.3042], "w": 0.25}, {"p": [0.9886, 0.0, 0.9696, 0.2091, 0.9125, 0.3802, 0.8175, 0.5513, 0.7034, 0.7034, 0.5513, 0.8365, 0.3802, 0.9125, 0.1901, 0.9886, -0.019, 1.0076, -0.2091, 0.9886, -0.3992, 0.9125, -0.5703, 0.8365, -0.7224, 0.7034, -0.8365, 0.5513, -0.9316, 0.3802, -0.9886, 0.2091, -1.0076, 0.0, -0.9886, -0.2091, -0.9316, -0.3992, -0.8365, -0.5513, -0.7224, -0.7034, -0.5703, -0.8365, -0.3992, -0.9316, -0.2091, -0.9886, -0.019, -1.0076, 0.1901, -0.9886, 0.3802, -0.9316, 0.5513, -0.8365, 0.7034, -0.7034, 0.8175, -0.5513, 0.9125, -0.3992, 0.9696, -0.2091, 0.9886, 0.0], "w": 0.25}, {"p": [-1.0646, 0.3422, -1.1027, 0.1711, -1.1217, 0.0, -1.1027, -0.1711, -1.0646, -0.3422, -0.9886, -0.4943, -0.9125, -0.6464, -0.7985, -0.7795, -0.6654, -0.8935, -0.5133, -0.9886, -0.3422, -1.0456, -0.1901, -1.0837, -0.019, -1.1027, 0.1521, -1.0837, 0.3232, -1.0456, 0.4943, -0.9886, 0.6464, -0.8935, 0.7795, -0.7795, 0.8745, -0.6464, 0.9696, -0.4943, 1.0456, -0.3422, 1.0837, -0.1711, 1.0837, 0.0, 1.0837, 0.1711, 1.0266, 0.3422], "w": 0.25}, {"p": [0.7985, 0.0, 0.7985, 0.1711, 0.7414, 0.3232, 0.6654, 0.4563, 0.5703, 0.5703, 0.4373, 0.6844, 0.3042, 0.7605, 0.1521, 0.7985, -0.019, 0.8175, -0.1711, 0.7985, -0.3232, 0.7605, -0.4753, 0.6844, -0.5894, 0.5703, -0.6844, 0.4563, -0.7605, 0.3232, -0.8175, 0.1711, -0.8365, 0.0, -0.8175, -0.1711, -0.7605, -0.3232, -0.6844, -0.4563, -0.5894, -0.5894, -0.4753, -0.6844, -0.3232, -0.7605, -0.1711, -0.7985, -0.019, -0.8175, 0.1521, -0.7985, 0.3042, -0.7605, 0.4373, -0.6844, 0.5703, -0.5894, 0.6654, -0.4563, 0.7414, -0.3232, 0.7985, -0.1711, 0.7985, 0.0], "w": 0.6}, {"p": [0.1141, 3.27, 0.1141, 3.27, 0.1141, 3.289, 0.1331, 3.289, 0.1331, 3.289, 0.1331, 3.289, 0.1331, 3.308, 0.1331, 3.308, 0.1331, 3.308, 0.1331, 3.308, 0.1331, 3.327, 0.1331, 3.327, 0.1331, 3.327, 0.1331, 3.327, 0.1141, 3.346, 0.1141, 3.346, 0.1141, 3.346], "w": 0.25}, {"p": [0.1141, 3.346, 0.076, 3.346, 0.038, 3.346, 0.019, 3.346, -0.019, 3.346, -0.038, 3.327, -0.076, 3.327, -0.0951, 3.327, -0.1331, 3.308], "w": 0.25}, {"p": [-0.076, 3.365, -0.076, 3.365, -0.076, 3.346, -0.0951, 3.346, -0.0951, 3.346, -0.0951, 3.346, -0.1141, 3.327, -0.1141, 3.327, -0.1331, 3.327], "w": 0.25}, {"p": [-0.019, 3.346, -0.038, 3.346, -0.038, 3.346, -0.057, 3.365, -0.076, 3.365, -0.076, 3.365, -0.0951, 3.365, -0.1141, 3.384, -0.1331, 3.384], "w": 0.25}, {"p": [0.1331, 3.0228, 0.1331, 3.0418, 0.1141, 3.0608, 0.0951, 3.0798, 0.076, 3.0989, 0.057, 3.0989, 0.038, 3.1179, 0.019, 3.1179, -0.019, 3.1179, -0.038, 3.1179, -0.057, 3.1179, -0.076, 3.0989, -0.1141, 3.0989, -0.1331, 3.0798, -0.1331, 3.0608, -0.1521, 3.0418, -0.1711, 3.0228], "w": 0.25}, {"p": [0.5513, -0.8365, 0.0, 0.0, -0.0951, 0.9886], "w": 0.6}, {"p": [0.1141, 3.1369, 0.076, 3.1369, 0.057, 3.1369, 0.019, 3.1369, 0.0, 3.1369, -0.038, 3.1179, -0.057, 3.1179, -0.0951, 3.1179, -0.1141, 3.0989], "w": 0.25}, {"p": [0.1141, 3.27, 0.076, 3.27, 0.057, 3.27, 0.019, 3.27, -0.019, 3.27, -0.038, 3.27, -0.076, 3.27, -0.0951, 3.251, -0.1331, 3.251], "w": 0.25}, {"p": [0.1141, 3.2129, 0.1141, 3.2129, 0.1141, 3.2129, 0.1331, 3.2129, 0.1331, 3.2129, 0.1331, 3.2319, 0.1331, 3.2319, 0.1331, 3.2319, 0.1331, 3.2319, 0.1331, 3.251, 0.1331, 3.251, 0.1331, 3.251, 0.1331, 3.251, 0.1331, 3.27, 0.1141, 3.27, 0.1141, 3.27, 0.1141, 3.27], "w": 0.25}, {"p": [0.1141, 3.1369, 0.1141, 3.1369, 0.1141, 3.1369, 0.1331, 3.1369, 0.1331, 3.1559, 0.1331, 3.1559, 0.1331, 3.1559, 0.1331, 3.1559, 0.1331, 3.1749, 0.1331, 3.1749, 0.1331, 3.1749, 0.1331, 3.1749, 0.1331, 3.1939, 0.1331, 3.1939, 0.1141, 3.1939, 0.1141, 3.1939, 0.1141, 3.1939], "w": 0.25}, {"p": [0.1141, 3.1939, 0.076, 3.2129, 0.057, 3.1939, 0.019, 3.1939, -0.019, 3.1939, -0.038, 3.1939, -0.076, 3.1939, -0.0951, 3.1749, -0.1331, 3.1749], "w": 0.25}, {"p": [-0.1331, 3.1749, -0.1331, 3.1749, -0.1331, 3.1749, -0.1331, 3.1559, -0.1521, 3.1559, -0.1521, 3.1559, -0.1521, 3.1559, -0.1521, 3.1369, -0.1521, 3.1369, -0.1521, 3.1369, -0.1521, 3.1179, -0.1521, 3.1179, -0.1331, 3.1179, -0.1331, 3.1179, -0.1331, 3.1179, -0.1331, 3.0989, -0.1141, 3.0989], "w": 0.25}, {"p": [-0.1331, 3.2319, -0.1331, 3.2319, -0.1331, 3.2319, -0.1331, 3.2319, -0.1521, 3.2319, -0.1521, 3.2319, -0.1521, 3.2129, -0.1521, 3.2129, -0.1521, 3.2129, -0.1521, 3.2129, -0.1521, 3.1939, -0.1521, 3.1939, -0.1521, 3.1939, -0.1331, 3.1939, -0.1331, 3.1749, -0.1331, 3.1749, -0.1331, 3.1749], "w": 0.25}, {"p": [-0.1331, 3.308, -0.1331, 3.308, -0.1331, 3.308, -0.1331, 3.308, -0.1331, 3.308, -0.1521, 3.289, -0.1521, 3.289, -0.1521, 3.289, -0.1521, 3.27, -0.1521, 3.27, -0.1521, 3.27, -0.1521, 3.27, -0.1331, 3.251, -0.1331, 3.251, -0.1331, 3.251, -0.1331, 3.251, -0.1331, 3.251], "w": 0.25}, {"p": [0.3612, 0.0, 0.3612, 0.076, 0.3422, 0.1521, 0.3042, 0.2091, 0.2471, 0.2662, 0.1901, 0.3042, 0.1331, 0.3422, 0.057, 0.3612, -0.019, 0.3802, -0.0951, 0.3612, -0.1521, 0.3422, -0.2281, 0.3042, -0.2852, 0.2662, -0.3232, 0.2091, -0.3612, 0.1521, -0.3802, 0.076, -0.3992, 0.0, -0.3802, -0.076, -0.3612, -0.1521, -0.3232, -0.2091, -0.2852, -0.2662, -0.2281, -0.3042, -0.1521, -0.3422, -0.0951, -0.3612, -0.019, -0.3802, 0.057, -0.3612, 0.1331, -0.3422, 0.1901, -0.3042, 0.2471, -0.2662, 0.3042, -0.2091, 0.3422, -0.1521, 0.3612, -0.076, 0.3612, 0.0], "w": 0.6}, {"p": [0.5513, 0.0, 0.5513, 0.1141, 0.5133, 0.2281, 0.4563, 0.3232, 0.3802, 0.3992, 0.3042, 0.4753, 0.2091, 0.5323, 0.0951, 0.5513, -0.019, 0.5703, -0.1331, 0.5513, -0.2281, 0.5323, -0.3232, 0.4753, -0.4183, 0.3992, -0.4753, 0.3232, -0.5323, 0.2281, -0.5703, 0.1141, -0.5894, 0.0, -0.5703, -0.1141, -0.5323, -0.2281, -0.4753, -0.3232, -0.4183, -0.3992, -0.3232, -0.4753, -0.2281, -0.5323, -0.1331, -0.5513, -0.019, -0.5703, 0.0951, -0.5513, 0.2091, -0.5323, 0.3042, -0.4753, 0.3802, -0.3992, 0.4563, -0.3232, 0.5133, -0.2281, 0.5513, -0.1141, 0.5513, 0.0], "w": 0.6}, {"p": [-0.5894, 0.8175, 0.0, 0.0, -1.0076, -0.057], "w": 0.6}, {"p": [0.1331, 3.384, 0.1521, 3.384, 0.1521, 3.384, 0.1521, 3.403, 0.1521, 3.403, 0.1521, 3.403, 0.1521, 3.4221, 0.1521, 3.4221, 0.1521, 3.4221, 0.1521, 3.4411, 0.1521, 3.4411, 0.1331, 3.4411, 0.1331, 3.4411, 0.1331, 3.4601, 0.1331, 3.4601, 0.1141, 3.4601, 0.1141, 3.4601], "w": 0.25}, {"p": [0.1331, 3.384, 0.1331, 3.384, 0.1141, 3.384, 0.1141, 3.384, 0.1141, 3.384, 0.0951, 3.384, 0.0951, 3.365, 0.076, 3.365, 0.076, 3.365], "w": 0.25}, {"p": [0.1141, 3.346, 0.0951, 3.365, 0.057, 3.384, 0.038, 3.384, 0.0, 3.403, -0.019, 3.4221, -0.057, 3.4221, -0.076, 3.4411, -0.0951, 3.4411], "w": 0.25}, {"p": [0.1141, 3.4601, 0.0951, 3.4601, 0.076, 3.4411, 0.076, 3.4411, 0.057, 3.4411, 0.038, 3.4221, 0.038, 3.4221, 0.019, 3.4221, 0.0, 3.403], "w": 0.25}, {"p": [-0.0951, 3.4411, -0.1141, 3.4411, -0.1141, 3.4411, -0.1141, 3.4411, -0.1141, 3.4411, -0.1141, 3.4411, -0.1141, 3.4221, -0.1331, 3.4221, -0.1331, 3.4221, -0.1331, 3.403, -0.1331, 3.403, -0.1331, 3.403, -0.1331, 3.384, -0.1331, 3.384, -0.1331, 3.384, -0.1331, 3.384, -0.1141, 3.384, -0.1141, 3.384, -0.1141, 3.384, -0.1141, 3.384, -0.1141, 3.384, -0.1141, 3.384, -0.0951, 3.384, -0.0951, 3.403, -0.0951, 3.403, -0.0951, 3.403, -0.0951, 3.4221, -0.0951, 3.4221, -0.0951, 3.4221, -0.0951, 3.4411, -0.0951, 3.4411, -0.0951, 3.4411, -0.0951, 3.4411], "w": 0.25}];
window.WCF_LOG=[{"p": [-0.9981, 0.9981, -0.9981, 0.789], "w": 0.25}, {"p": [-0.9981, 0.9981, -0.9981, 0.789], "w": 0.25}, {"p": [0.0095, -0.0095, 0.884, 0.4658], "w": 0.6}, {"p": [0.0095, -0.0095, 0.5798, -0.846], "w": 0.6}, {"p": [-0.3517, 0.9791, -0.1616, 0.9791], "w": 0.25}, {"p": [-0.3707, 1.0361, -0.1806, 1.0551], "w": 0.25}, {"p": [-0.9981, 0.7129, -0.9981, -0.7319], "w": 0.25}, {"p": [-0.9981, 0.7129, -0.9981, -0.7319], "w": 0.25}, {"p": [0.9981, -0.0095, 0.9791, 0.1996, 0.9221, 0.3897, 0.827, 0.5608, 0.7129, 0.7129, 0.5608, 0.827, 0.3897, 0.9221, 0.1996, 0.9791, 0.0095, 0.9981, -0.1996, 0.9791, -0.3897, 0.9221, -0.5608, 0.827, -0.7129, 0.7129, -0.827, 0.5608, -0.9221, 0.3897, -0.9791, 0.1996, -0.9981, -0.0095, -0.9791, -0.1996, -0.9221, -0.3897, -0.827, -0.5608, -0.7129, -0.7129, -0.5608, -0.827, -0.3897, -0.9221, -0.1996, -0.9791, 0.0095, -0.9981, 0.1996, -0.9791, 0.3897, -0.9221, 0.5608, -0.827, 0.7129, -0.7129, 0.827, -0.5608, 0.9221, -0.3897, 0.9791, -0.1996, 0.9981, -0.0095], "w": 0.25}, {"p": [0.1616, -0.0095, 0.1426, 0.0665, 0.0095, -0.0095], "w": 0.25}, {"p": [0.1426, 0.0665, 0.0095, -0.0095, 0.0856, 0.1236], "w": 0.25}, {"p": [0.0095, -0.0095, 0.0856, 0.1236, 0.0095, 0.1426], "w": 0.25}, {"p": [0.0095, 0.1426, -0.0665, 0.1236, 0.0095, -0.0095], "w": 0.25}, {"p": [-0.0665, 0.1236, 0.0095, -0.0095, -0.1046, 0.0665], "w": 0.25}, {"p": [0.0095, -0.0095, -0.1046, 0.0665, -0.1426, -0.0095], "w": 0.25}, {"p": [-0.1426, -0.0095, -0.1046, -0.0856, 0.0095, -0.0095], "w": 0.25}, {"p": [-0.1046, -0.0856, 0.0095, -0.0095, -0.0665, -0.1426], "w": 0.25}, {"p": [0.0095, -0.0095, -0.0665, -0.1426, 0.0095, -0.1616], "w": 0.25}, {"p": [0.0095, -0.1616, 0.0856, -0.1426, 0.0095, -0.0095], "w": 0.25}, {"p": [0.0856, -0.1426, 0.0095, -0.0095, 0.1426, -0.0856], "w": 0.25}, {"p": [0.0095, -0.0095, 0.1426, -0.0856, 0.1616, -0.0095], "w": 0.25}, {"p": [0.827, -0.0095, 0.808, 0.1616, 0.751, 0.3137, 0.6749, 0.4658, 0.5798, 0.5798, 0.4658, 0.6749, 0.3137, 0.751, 0.1616, 0.808, 0.0095, 0.827, -0.1616, 0.808, -0.3137, 0.751, -0.4468, 0.6749, -0.5798, 0.5798, -0.6749, 0.4658, -0.751, 0.3137, -0.808, 0.1616, -0.827, -0.0095, -0.808, -0.1616, -0.751, -0.3137, -0.6749, -0.4658, -0.5798, -0.5798, -0.4468, -0.6749, -0.3137, -0.751, -0.1616, -0.808, 0.0095, -0.827, 0.1616, -0.808, 0.3137, -0.751, 0.4658, -0.6749, 0.5798, -0.5798, 0.6749, -0.4658, 0.751, -0.3137, 0.808, -0.1616, 0.827, -0.0095], "w": 0.6}, {"p": [0.3707, -0.0095, 0.3707, 0.0665, 0.3517, 0.1426, 0.3137, 0.2186, 0.2757, 0.2567, 0.2186, 0.3137, 0.1426, 0.3517, 0.0856, 0.3707, 0.0095, 0.3707, -0.0665, 0.3707, -0.1426, 0.3517, -0.1996, 0.3137, -0.2567, 0.2567, -0.3137, 0.2186, -0.3517, 0.1426, -0.3707, 0.0665, -0.3707, -0.0095, -0.3707, -0.0856, -0.3517, -0.1426, -0.3137, -0.2186, -0.2567, -0.2757, -0.1996, -0.3137, -0.1426, -0.3517, -0.0665, -0.3707, 0.0095, -0.3707, 0.0856, -0.3707, 0.1426, -0.3517, 0.2186, -0.3137, 0.2757, -0.2757, 0.3137, -0.2186, 0.3517, -0.1426, 0.3707, -0.0856, 0.3707, -0.0095], "w": 0.6}, {"p": [0.5798, -0.0095, 0.5608, 0.1046, 0.5228, 0.2186, 0.4658, 0.3137, 0.4087, 0.4087, 0.3137, 0.4658, 0.2186, 0.5228, 0.1236, 0.5608, 0.0095, 0.5608, -0.1046, 0.5608, -0.2186, 0.5228, -0.3137, 0.4658, -0.4087, 0.4087, -0.4658, 0.3137, -0.5228, 0.2186, -0.5608, 0.1046, -0.5608, -0.0095, -0.5608, -0.1236, -0.5228, -0.2186, -0.4658, -0.3137, -0.4087, -0.4087, -0.3137, -0.4658, -0.2186, -0.5228, -0.1046, -0.5608, 0.0095, -0.5608, 0.1236, -0.5608, 0.2186, -0.5228, 0.3137, -0.4658, 0.4087, -0.4087, 0.4658, -0.3137, 0.5228, -0.2186, 0.5608, -0.1236, 0.5798, -0.0095], "w": 0.6}, {"p": [-0.5608, 0.808, 0.0095, -0.0095, -0.0856, 0.9981], "w": 0.6}, {"p": [-0.827, -0.5418, 0.0095, -0.0095, -0.9981, -0.0475], "w": 0.6}, {"p": [-0.4658, -0.9221, -0.4278, -0.9411, -0.3897, -0.9411, -0.3517, -0.9601, -0.3137, -0.9601, -0.2757, -0.9601, -0.2376, -0.9791, -0.1996, -0.9791, -0.1616, -0.9791], "w": 0.25}];

/* ============================================================================
   木構擋土柵（D10 樁木＋D10 橫木疊排，鐵線固定）：參數化產生器（2026-11-16）
   來源：原圖 PDF 第 36 頁（木構擋土柵標準圖 S=1/25：平面圖、正立面圖、側立面圖）；
         數量對照單價分析表「木構擋土柵 每M：φ10cm 國產材 13.430 M」、詳細表 14.4 M。
   座標：cm，y 向上。正立面圖原點＝左端斷線、地面線 GL；平面圖在其上；側立面圖在右。
   樁木平面符號（年輪＋鐵線圈）、橫木端面符號沿用原圖向量（wcf_tex.js）。
   ============================================================================ */
(function () {
  const P0 = { L: 400, Lw: 14.4, a0: 33.5, s: 80, Dp: 10, emb: 160, nL: 10, D: 10, Lst: 200, jo: 52, jd: 33, wd: 3.2, bk: 60 };
  const DEF = [
    ['長度', [['L', '圖示長度（平面、正立面）', 160, 1200, 10], ['Lw', '施作長度 m（數量用，原表 14.4）', 1, 500, 0.1]]],
    ['樁木', [['s', '樁木間距', 30, 300, 5], ['a0', '第一支樁位置（距左斷線）', 0, 200, 0.5], ['Dp', '樁木直徑 D', 5, 30, 1], ['emb', '埋入深', 30, 400, 5]]],
    ['橫木', [['nL', '橫木層數（露出高＝層數×D）', 1, 20, 1], ['D', '橫木直徑 D', 5, 30, 1], ['Lst', '每支橫木長 L', 50, 600, 10], ['jo', '頂層接頭位置（距左斷線）', 0, 400, 1], ['jd', '上下層接頭錯開', 0, 200, 1], ['bk', '側立面背填示意長', 0, 200, 10]]],
    ['鐵線', [['wd', '鐵線徑 mm', 1, 6, 0.1]]]
  ];
  const F = (v, n = 2) => (Math.round(v * Math.pow(10, n)) / Math.pow(10, n)).toFixed(n);
  const N = v => String(Math.round(v * 100) / 100);
  const M = v => N(v / 100);
  const hyp = Math.hypot;

  function gen(P) {
    const S = [], G = [], T = [];
    const L = (pts, w = 1.5, d = 0, cl = 0) => { const p = []; pts.forEach(q => p.push(q[0], q[1])); if (p.length >= 4) S.push({ p, w, d, cl }); };
    const tx = (x, y, s, h = 22, o = {}) => T.push(Object.assign({ x, y, s: String(s), h, al: 'l', vb: 'b', f: 1 }, o));
    const fillPoly = pts => { const a = []; pts.forEach(q => a.push(q[0], q[1])); G.push(a); };
    const arrow = (tip, from, len = 10, wd = 3.3) => { const dx = from[0] - tip[0], dy = from[1] - tip[1], l = hyp(dx, dy) || 1, ux = dx / l, uy = dy / l, bx = tip[0] + ux * len, by = tip[1] + uy * len; fillPoly([tip, [bx - uy * wd / 2, by + ux * wd / 2], [bx + uy * wd / 2, by - ux * wd / 2]]); };
    const dot = (x, y, r = 2.2) => { const a = []; for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * Math.PI; a.push([x + r * Math.cos(t), y + r * Math.sin(t)]); } fillPoly(a); };
    const tw = (s, h) => { let w = 0; for (const ch of String(s)) w += /[⺀-￿]/.test(ch) ? h : h * 0.55; return w; };
    function dim(a, b, o, lab, opt = {}) {
      [o, opt] = ciDimFix(o, opt, 20);
      const dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy); if (l < 1e-6) return; const ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
      const A = [a[0] + nx * o, a[1] + ny * o], B = [b[0] + nx * o, b[1] + ny * o], h = opt.h || 20, e = opt.ext || (o >= 0 ? [-o + 3, 6] : [-o - 3, -6]), as = opt.as || 0.55;
      [A, B].forEach(p => L([[p[0] + nx * e[0], p[1] + ny * e[0]], [p[0] + nx * e[1], p[1] + ny * e[1]]], 0.1));
      const rot = Math.atan2(uy, ux) * 180 / Math.PI, r = rot > 90.01 || rot < -89.99 ? rot + (rot > 0 ? -180 : 180) : rot, Mm = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
      const g = tw(lab, h) / 2 + 4;
      if (l < 2 * g + 4 * as) {   // 尺寸太短：箭頭在外、文字移到旁邊
        arrow(A, [A[0] - ux * 10, A[1] - uy * 10], 9 * as, 3 * as); arrow(B, [B[0] + ux * 10, B[1] + uy * 10], 9 * as, 3 * as);
        L([[A[0] - ux * 12 * as, A[1] - uy * 12 * as], [B[0] + ux * 12 * as, B[1] + uy * 12 * as]], 0.1);
        const side = opt.side || 1, tp = side > 0 ? [B[0] + ux * (14 * as + g), B[1] + uy * (14 * as + g)] : [A[0] - ux * (14 * as + g), A[1] - uy * (14 * as + g)];
        tx(tp[0] + nx * h * 0.6, tp[1] + ny * h * 0.6, lab, h, { al: 'c', vb: 'm', rot: r }); return;
      }
      arrow(A, B, 9 * as, 3 * as); arrow(B, A, 9 * as, 3 * as);
      L([[A[0] + ux * 9 * as, A[1] + uy * 9 * as], [Mm[0] - ux * g, Mm[1] - uy * g]], 0.1); L([[Mm[0] + ux * g, Mm[1] + uy * g], [B[0] - ux * 9 * as, B[1] - uy * 9 * as]], 0.1);
      tx(Mm[0], Mm[1], lab, h, { al: 'c', vb: 'm', rot: r });
    }
    const title = (x, y, s, h = 10) => { const w = tw(s, h); tx(x - w / 2, y, s, h); L([[x - w / 2, y - 2.5], [x + w / 2, y - 2.5]], 0.8); };
    // 折線引線：目標 tgt（由參數即時算出）→ 轉折點 k → 水平線（文字在上）往右（dir=1）或往左；文字與轉折點跟著目標移動
    const lead2 = (tgt, k, s, dir = 1, h = 7, gap = 0) => { const w = tw(s, h) + 2; L([tgt, k, [k[0] + dir * gap, k[1]]], 0.15); const x0 = dir > 0 ? k[0] + gap : k[0] - gap - w; tx(x0 + 1, gap ? k[1] - h * 0.5 : k[1] + 1, s, h); tx(x0 + w + 2, k[1], '', h); if (!gap) L([[x0, k[1]], [x0 + w, k[1]]], 0.15); dot(tgt[0], tgt[1], 0.6); };
    const brk = (x, y0, y1) => { const m = (y0 + y1) / 2; L([[x, y0], [x, m - 3], [x - 4, m - 1], [x + 4, m + 1], [x, m + 3], [x, y1]], 0.6); };
    const sym = (lib, ox, oy, k) => lib.forEach(o => { const p = []; for (let i = 0; i < o.p.length; i += 2) p.push([ox + o.p[i] * k, oy + o.p[i + 1] * k]); L(p, o.w); });
    const hseg = (y, x0, x1, skip, w, d) => { let xs = x0; skip.forEach(([a, b]) => { if (b <= xs || a >= x1) return; if (a > xs) L([[xs, y], [a, y]], w, d); xs = Math.max(xs, b); }); if (xs < x1) L([[xs, y], [x1, y]], w, d); };

    const nL = Math.max(1, Math.round(P.nL)), D = P.D, Dp = P.Dp, rp = Dp / 2, H = nL * D, Lp = H + P.emb, Lg = P.L;
    const postTxt = `D${N(Dp)}cm L=${N(Lp)}cm樁木`, logTxt = `D${N(D)}cm L=${N(P.Lst)}cm橫木`, wireTxt = `鐵線固定，D${N(P.wd)}mm${Math.abs(P.wd - 3.2) < 0.01 ? '(#10)' : ''}`;
    const posts = (() => { const a = []; for (let k = 0; k < 200; k++) { const x = P.a0 + k * P.s; if (x + rp > Lg - 2) break; if (x - rp >= 2) a.push(x); } return a; })();
    // 第 j 層（由上往下，0＝頂層）的接頭位置：頂層由 jo 起每 Lst 一處，往下逐層錯開 jd（原圖兩層交替）
    const joints = j => { const a = [], b = P.jo - (j % 2) * P.jd; for (let k = -20; k <= 20; k++) { const x = b + k * P.Lst; if (x > 2 && x < Lg - 2) a.push(x); } return a; };
    const skip = posts.map(x => [x - rp, x + rp]);

    /* ================= 正立面圖 ================= */
    for (let j = 0; j < nL; j++) {      // j：由下往上第 j 層
      const y0 = j * D, y1 = y0 + D, jt = nL - 1 - j;
      hseg(y1, 0, Lg, skip, 0.6, 0); hseg(y1 - D * 0.13, 0, Lg, skip, 0.2, 0);
      joints(jt).forEach(x => { if (!skip.some(([a, b]) => x > a - 1 && x < b + 1)) L([[x, y0], [x, y1]], 0.3); });
    }
    L([[0, 0], [Lg, 0]], 0.6);
    posts.forEach(x => {
      L([[x - rp, H], [x - rp, -P.emb]], 0.6); L([[x + rp, H], [x + rp, -P.emb]], 0.6); L([[x - rp, H], [x + rp, H]], 0.6); L([[x - rp, -P.emb], [x + rp, -P.emb]], 0.6);
      L([[x - rp * 0.7, H], [x - rp * 0.7, -P.emb]], 0.15); L([[x + rp * 0.7, H], [x + rp * 0.7, -P.emb]], 0.15);
      for (let j = 0; j < nL; j++) { L([[x - rp, j * D], [x + rp, (j + 1) * D]], 0.2); L([[x + rp, j * D], [x - rp, (j + 1) * D]], 0.2); }   // 鐵線交叉綁紮
    });
    { const hb = 12, sp = 9; for (let u = -hb; u < Lg; u += sp) [1, -1].forEach(sg => { let a = [u, 0], b = [u + hb, -hb]; if (sg < 0) { a = [u + hb, 0]; b = [u, -hb]; } const xa = Math.max(0, Math.min(a[0], b[0])), xb = Math.min(Lg, Math.max(a[0], b[0])); if (xb <= xa) return; const yAt = x => a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); let xs = xa; skip.concat([[1e9, 1e9]]).forEach(([p, q]) => { if (q <= xs) return; const e = Math.min(p, xb); if (e > xs) L([[xs, yAt(xs)], [e, yAt(e)]], 0.2); xs = Math.max(xs, q); }); }); }
    brk(0, -14, H + 4); brk(Lg, -14, H + 4);
    tx(Lg + 3, 1.5, 'GL', 7);
    // 尺寸：左側高度、上方間距與橫木長
    dim([-28, -P.emb], [-28, H], 0, N(Lp), { ext: [28 + (posts[0] || 0) - rp, -4], h: 7 });
    dim([-14, 0], [-14, H], 0, N(H), { ext: [14, -4], h: 7 }); dim([-14, -P.emb], [-14, 0], 0, N(P.emb), { ext: [14 + (posts[0] || 0) - rp, -4], h: 7 });
    if (nL >= 2) { dim([-5, H - D], [-5, H], 0, N(D), { ext: [5, -3], h: 5, side: 1 }); dim([-5, H - 2 * D], [-5, H - D], 0, N(D), { ext: [5, -3], h: 5, side: -1 }); }
    if (posts.length) dim([posts[0] - rp, H + 5], [posts[0] + rp, H + 5], 0, N(Dp), { ext: [-4, 3], h: 6 });
    for (let i = 0; i + 1 < posts.length; i++) dim([posts[i], H + 18], [posts[i + 1], H + 18], 0, N(P.s), { ext: [-16, 3], h: 7 });
    { const jt = joints(0), x0 = jt[0]; if (x0 !== undefined && x0 + P.Lst < Lg) dim([x0, H + 33], [x0 + P.Lst, H + 33], 0, N(P.Lst), { ext: [-31, 3], h: 7 }); }
    if (posts.length) { const xl = posts[posts.length - 1]; lead2([xl + rp * 0.3, H - D * 0.3], [xl + rp * 0.3, H + 48], wireTxt, 1, 7, Math.max(20, Lg - xl + 10)); }
    { const xa = posts.length > 1 ? (posts[posts.length - 2] + posts[posts.length - 1]) / 2 + P.s * 0.35 : Lg * 0.8; lead2([xa, H * 0.45], [xa, H + 38], logTxt, 1, 7, Math.max(20, Lg - xa + 10)); }
    if (posts.length > 1) { const xp = posts[posts.length - 2]; lead2([xp, -P.emb + 3], [xp, -P.emb - 7], postTxt, 1, 7, 30); }
    title(Lg / 2, -P.emb - 32, '木構擋土柵  正立面圖', 10);

    /* ================= 平面圖 ================= */
    const YP = H + 120, yb = YP, yt = YP + D;     // 橫木帶（上方＝背填側），樁木在下方貼齊
    L([[0, yb], [Lg, yb]], 0.6); L([[0, yt], [Lg, yt]], 0.6); L([[0, yb + D * 0.13], [Lg, yb + D * 0.13]], 0.2); L([[0, yt - D * 0.13], [Lg, yt - D * 0.13]], 0.2);
    joints(0).forEach(x => L([[x, yb], [x, yt]], 0.3));
    [0, Lg].forEach(x => { L([[x, yb - 4], [x, yt + 4]], 0.15); });
    L([[-6, yb + D * 0.3], [0, yt - D * 0.15]], 0.6); L([[Lg, yb + D * 0.15], [Lg + 6, yt - D * 0.3]], 0.6);
    // 樁木平面符號（原圖向量）：年輪照樁徑縮放；鐵線圈原圖由樁頂（+1R）繞到橫木背面（+3.1R），依實際橫木徑伸縮
    const wy = v => v <= 1 ? v : 1 + (v - 1) * (D / rp + 0.2) / 2.1;
    posts.forEach(x => sym((window.WCF_POST || []).map(o => ({ w: o.w, p: o.p.map((v, i) => i % 2 ? wy(v) : v) })), x, yb - rp, rp));
    for (let i = 0; i + 1 < posts.length; i++) dim([posts[i], yb - Dp - 6], [posts[i + 1], yb - Dp - 6], 0, N(P.s), { ext: [Dp - 3, -3], h: 7 });
    { const jt = joints(0), x0 = jt[0]; if (x0 !== undefined && x0 + P.Lst < Lg) dim([x0, yt + 18], [x0 + P.Lst, yt + 18], 0, N(P.Lst), { ext: [-16, 3], h: 7 }); }
    if (posts.length) { const xl = posts[posts.length - 1]; lead2([xl, yt + 2], [xl, yt + 28], wireTxt, 1, 7, Math.max(20, Lg - xl + 10));
      lead2([xl + rp * 0.6, yb - rp * 1.6], [xl + rp + 4, yb - 18], postTxt, 1, 7, Math.max(20, Lg - xl + 4)); }
    { const xa = posts.length ? posts[posts.length - 1] - P.s * 0.4 : Lg * 0.8; lead2([xa, yb + D * 0.5], [xa, yb - 30], logTxt, 1, 7, Math.max(20, Lg - xa + 10)); }
    title(Lg / 2, YP - 52, '木構擋土柵  平面圖', 10);

    /* ================= 側立面圖 ================= */
    const XS = Lg + 260, so = (u, v) => [XS + u, v];
    L([so(-90, 0), so(0, 0)], 0.6); tx(so(-90, 1.5)[0], 1.5, 'GL', 7);
    L([so(0, H), so(0, -P.emb)], 0.6); L([so(Dp, H), so(Dp, -P.emb)], 0.6); L([so(0, H), so(Dp, H)], 0.6); L([so(0, -P.emb), so(Dp, -P.emb)], 0.6);
    L([so(rp * 0.3, H), so(rp * 0.3, -P.emb)], 0.15); L([so(Dp - rp * 0.3, H), so(Dp - rp * 0.3, -P.emb)], 0.15);
    for (let j = 0; j < nL; j++) { const c = so(Dp + D / 2, D / 2 + j * D); sym(window.WCF_LOG || [], c[0], c[1], D / 2); L([so(0, j * D + D / 2), [c[0], c[1] + D / 2]], 0.15); L([so(0, j * D + D / 2), [c[0], c[1] - D / 2]], 0.15); }
    L([so(Dp + D, H), so(Dp + D + P.bk, H)], 0.6);
    if (P.bk > 0) tx(so(Dp + D + 4, H + 2)[0], H + 2, '背填（示意）', 6);
    dim(so(-40, -P.emb), so(-40, H), 0, N(Lp), { ext: [40, -4], h: 7 }); dim(so(-20, 0), so(-20, H), 0, N(H), { ext: [20, -4], h: 7 }); dim(so(-20, -P.emb), so(-20, 0), 0, N(P.emb), { ext: [20, -4], h: 7 });
    lead2(so(Dp + D / 2, H - D / 2), so(Dp + D + 12, H - D / 2), logTxt, 1, 7, 18);
    lead2(so(Dp / 2, H - D * 3.5), so(Dp + D + 12, H - D * 3.5), wireTxt, 1, 7, 18);
    lead2(so(Dp / 2, -P.emb * 0.25), so(Dp + D + 12, -P.emb * 0.25), postTxt, 1, 7, 18);
    title(XS + 20, -P.emb - 32, '木構擋土柵  側立面圖', 10);

    /* ================= 說明 ================= */
    const YN = -P.emb - 60;
    ['說明：', '1.標示尺寸除另有註明外，均以cm為單位。', '2.地質完全為土壤時，木樁端部可削尖，不進行現場開挖以敲打方式埋入土中。', '3.木構材料均依照AWPA標準加以ACQ防腐處理（由設計單位依CNS3000之危害等級決定木材防腐藥劑吸收量基準）。', '4.所有木料構件皆為完整原木進行加工裁切成品。', '5.鐵絲須有防鏽處理。', '6.圓斷面構件一律以D表示直徑。', '7.木材須為國產材，木材種類由施工廠商提送監造單位審核後方得使用。']
      .forEach((s, i) => tx(0, YN - i * 9, s, 6));

    /* ================= 數量（算式數字取自圖面） ================= */
    const Lw = P.Lw, nP = Math.ceil(Lw * 100 / P.s - 1e-6) + 1, LpM = Lp / 100, mP = nP * LpM, mH = nL * Lw, mT = mP + mH;
    const nPf = Math.abs(Lw * 100 / P.s - Math.round(Lw * 100 / P.s)) < 1e-6 ? `${N(Lw)}/${M(P.s)}+1` : `無條件進位(${N(Lw)}/${M(P.s)})+1`;
    const r = (n, u, m, fxs) => ({ k: 'X', auto: 1, n, u, m: String(+m.toFixed(6)), fxs });
    const rows = [
      r(`樁木 D${N(Dp)}cm L=${N(Lp)}cm（${N(Lw)}m）`, '支', nP, `${nPf}`),
      r('樁木長度', 'm', mP, `${nP}*${M(Lp)}`),
      r(`橫木 D${N(D)}cm（${nL} 層×${N(Lw)}m）`, 'm', mH, `${nL}*${N(Lw)}`),
      r(D === Dp ? `φ${N(D)}cm 圓木材合計` : '圓木材合計', 'm', mT, `${F(mP, 2)}+${F(mH, 2)}`),
      r('每m 圓木材（全長平均，同原表 13.43）', 'm/m', mT / Lw, `(${nL}*${N(Lw)}+${nP}*${M(Lp)})/${N(Lw)}`),
      r('每m 圓木材（單一跨距，不含端樁）', 'm/m', nL + LpM / (P.s / 100), `${nL}+${M(Lp)}/${M(P.s)}`),
      r(`橫木約略支數（L=${N(P.Lst)}cm，未計搭接損耗）`, '支', Math.ceil(mH / (P.Lst / 100) - 1e-6), `無條件進位(${F(mH, 2)}/${M(P.Lst)})`),
      r(`鐵線綁紮處（D${N(P.wd)}mm，每樁每層 1 處）`, '處', nP * nL, `${nP}*${nL}`),
      r('木材體積（參考）', 'm³', 0.785398 * (Dp / 100) ** 2 * mP + 0.785398 * (D / 100) ** 2 * mH, `0.7854*${M(Dp)}²*${F(mP, 2)}+0.7854*${M(D)}²*${F(mH, 2)}`)
    ];
    const joinOnPost = Math.abs(P.Lst / P.s - Math.round(P.Lst / P.s)) < 1e-6;
    const info = `露出高 ${N(H)}cm（${nL} 層×D${N(D)}）＋埋入 ${N(P.emb)}＝樁木長 ${N(Lp)}cm；樁距 ${N(P.s)}、施作 ${N(Lw)}m 共 ${nP} 支樁；橫木 L=${N(P.Lst)}、上下層接頭錯開 ${N(P.jd)}`
      + (joinOnPost ? '' : `　⚠ 橫木長 ${N(P.Lst)} 不是樁距 ${N(P.s)} 的整數倍，接頭落在兩樁之間（原圖即如此）`);
    return { S, G, T, rows, info };
  }
  window.WCF_GEN = { P0, DEF, gen };
  window.CASE_LIB = window.CASE_LIB || [];
  CASE_LIB.unshift({ id: 'case5-wcf-gen', builtin: 1, gen: 'WCF_GEN', name: '木構擋土柵', src: '原圖第 36 頁（木構擋土柵標準圖 S=1/25：平面圖、正立面圖、側立面圖）', scale: 25, S: [], G: [] });
})();
    const G = window.WCF_GEN;
    function __gen(R) { const P = Object.assign({}, G.P0); Object.keys(G.P0).forEach(k => { if (R && R[k] !== undefined && Number.isFinite(+R[k])) P[k] = +R[k]; }); return G.gen(P); }
    function run(R, OV) { return __place(__cl2O(__gen(R)), OV); }
    return { run, gen: __gen, P0: G.P0 };
  })();
})();
