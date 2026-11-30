/* v9.6 原工具移植第 2 批：A 型護岸、堆疊式蜂巢 0413、木樁捲包 0411、木排樁護岸、L 型溝、固定框 0202、預鑄格框植生（gen_v96.py 自動產生，勿手改） */
var TCO_T = window.TCO_T || (window.TCO_T = {}); var TCO_D = window.TCO_D || (window.TCO_D = {});
TCO_T['arev'] = (function () {

  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };


    // =========================================================================
    // 1. STANDARD TABLE DATA & GLOBAL STATE (PURE ASCII IDENTIFIERS)
    // =========================================================================
    const STD_A_TABLE = {
      2.00: { H_cm: 200, b_cm: 74,  B_cm: 140, conc: 1.10, form: 0.00, stone: 2.24, rebar: 0.00,  eco: 0.00, r1_slope: 0,   r1_base: 0,  r1_hook: 0,  r1_len: 0,    r1_cnt: 0, r1_wt: 0,     r2_cnt: 0,  r2_wt: 0 },
      4.50: { H_cm: 450, b_cm: 99,  B_cm: 245, conc: 3.10, form: 3.98, stone: 2.80, rebar: 58.35, eco: 1.00, r1_slope: 370, r1_base: 60, r1_hook: 20, r1_len: 4.50, r1_cnt: 5, r1_wt: 50.40, r2_cnt: 8,  r2_wt: 7.95 },
      5.00: { H_cm: 500, b_cm: 104, B_cm: 230, conc: 3.61, form: 4.49, stone: 3.35, rebar: 67.06, eco: 1.00, r1_slope: 425, r1_base: 65, r1_hook: 20, r1_len: 5.10, r1_cnt: 5, r1_wt: 57.12, r2_cnt: 10, r2_wt: 9.94 },
      5.50: { H_cm: 550, b_cm: 109, B_cm: 245, conc: 4.14, form: 5.00, stone: 3.91, rebar: 74.21, eco: 1.00, r1_slope: 475, r1_base: 70, r1_hook: 20, r1_len: 5.65, r1_cnt: 5, r1_wt: 63.28, r2_cnt: 11, r2_wt: 10.93 },
      6.00: { H_cm: 600, b_cm: 114, B_cm: 260, conc: 4.70, form: 5.51, stone: 4.47, rebar: 81.37, eco: 1.00, r1_slope: 525, r1_base: 75, r1_hook: 20, r1_len: 6.20, r1_cnt: 5, r1_wt: 69.44, r2_cnt: 12, r2_wt: 11.93 },
      7.00: { H_cm: 700, b_cm: 124, B_cm: 290, conc: 5.89, form: 6.53, stone: 5.59, rebar: 96.11, eco: 1.00, r1_slope: 625, r1_base: 80, r1_hook: 20, r1_len: 7.25, r1_cnt: 5, r1_wt: 81.20, r2_cnt: 15, r2_wt: 14.91 }
    };

    const REACH_LENGTH_ROWS = [
      { hLabel: '2.00',      len: 2.40 },
      { hLabel: '4.50',      len: 9.10 },
      { hLabel: '5.00~4.50', len: 15.80 },
      { hLabel: '6.00~5.00', len: 26.20 },
      { hLabel: '7.00',      len: 11.40 },
      { hLabel: '7.00~4.50', len: 20.70 }
    ];

    let currentView = 'ALL'; // 'ALL', 'SECTION_FORMULA', 'PLAN_ELEV', 'TABLES_ONLY', 'SKILL'
    let showGhost = false;
    let isDarkTheme = true;

    let viewCam = {
      scale: 0.66,
      offsetX: 35,
      offsetY: 18,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0
    };

    let dxfEntities = [];

    // =========================================================================
    // 2. PARAMETER READER & EXPLICIT FIGURE-NUMBER FORMULA ENGINE
    //    RULE: All formulas MUST be written using the exact numbers shown on the drawing!
    // =========================================================================
    function getParams() {
      const num = (id, def) => {
        const el = document.getElementById(id);
        if (!el) return def;
        const v = parseFloat(el.value);
        return isNaN(v) ? def : v;
      };

      const p = {
        H_cm: Math.max(200, num('inp_H_cm', 500)),
        H_embed: Math.max(80, num('inp_H_embed', 200)),
        b_cm: Math.max(40, num('inp_b_cm', 104)),
        B_cm: Math.max(100, num('inp_B_cm', 230)),
        m_front: Math.max(0.1, num('inp_m_front', 0.5)),
        m_back: Math.max(0.05, num('inp_m_back', 0.2)),
        W_top_stone: Math.max(30, num('inp_W_top_stone', 50)),
        W_top_soil: Math.max(40, num('inp_W_top_soil', 80)),
        H_stake: Math.max(50, num('inp_H_stake', 100)),
        H_trench: Math.max(30, num('inp_H_trench', 60)),
        sp1: Math.max(10, num('inp_sp1', 20)),
        sp2: Math.max(15, num('inp_sp2', 50)),
        W_bed: Math.max(160, num('inp_W_bed', 420)),
        L_draw_cm: Math.max(200, num('inp_L_draw_cm', 600)),
        N_bay: Math.max(1, Math.min(10, Math.round(num('inp_N_bay', 3))))
      };

      p.H_m = +(p.H_cm / 100).toFixed(2);
      p.H_embed_m = +(p.H_embed / 100).toFixed(2);
      p.H_trench_m = +(p.H_trench / 100).toFixed(2);
      p.b_m = +(p.b_cm / 100).toFixed(2);
      p.B_m = +(p.B_cm / 100).toFixed(2);
      p.W_top_stone_m = +(p.W_top_stone / 100).toFixed(2);

      // 1. Explicit Formula for 混凝土砌石 (長徑40~120cm) using Figure Numbers:
      // For H > 200cm: Exposed stone slope height = (H_m - H_embed_m), slope factor = sqrt(1^2 + m_front^2)
      // For H == 200cm: Full height 2.00m * sqrt(1^2 + 0.5^2) = 2.00 * 1.118 = 2.24 M2
      const fSlopeFactor = Math.hypot(1, p.m_front); // sqrt(1 + 0.5^2) = 1.1180
      const hStoneExp_m = p.H_cm <= p.H_embed ? p.H_m : +(p.H_m - p.H_embed_m).toFixed(2);
      p.q_stone = +(hStoneExp_m * fSlopeFactor).toFixed(2);
      p.formula_stone = p.H_cm <= p.H_embed
        ? `${p.H_m.toFixed(2)} * √(1² + ${p.m_front}²) = ${p.H_m.toFixed(2)} * ${fSlopeFactor.toFixed(3)}`
        : `(${p.H_m.toFixed(2)} - ${p.H_embed_m.toFixed(2)}) * √(1² + ${p.m_front}²) = ${hStoneExp_m.toFixed(2)} * ${fSlopeFactor.toFixed(3)}`;

      // 2. Explicit Formula for 場鑄結構混凝土用模板 (金屬模板, 背撐鋼板) using Figure Numbers:
      // Back wall height = (H_m - H_trench_m), back slope = 1 : m_back -> factor = sqrt(1^2 + m_back^2)
      const bSlopeFactor = Math.hypot(1, p.m_back); // sqrt(1 + 0.2^2) = 1.0198
      const hBackWall_m = Math.max(0, +(p.H_m - p.H_trench_m).toFixed(2));
      p.q_form = p.H_cm <= 200 ? 0.00 : +(hBackWall_m * bSlopeFactor).toFixed(2);
      p.formula_form = p.H_cm <= 200
        ? `H=2.00m 免背側高牆模板 = 0.00`
        : `(${p.H_m.toFixed(2)} - ${p.H_trench_m.toFixed(2)}) * √(1² + ${p.m_back}²) = ${hBackWall_m.toFixed(2)} * ${bSlopeFactor.toFixed(4)}`;

      // 3. Explicit Formula for ①號主筋 (19ø@20) & ②號橫向筋 (13ø@50) using Figure Numbers:
      // Match standard table or interpolate linearly using explicit cm numbers on drawing:
      const stdMatch = STD_A_TABLE[p.H_m];
      p.r1_hook = 20;
      p.r1_base = stdMatch && stdMatch.r1_base ? stdMatch.r1_base : Math.round(65 + (p.H_m - 5.0) * 10);
      p.r1_slope = stdMatch && stdMatch.r1_slope ? stdMatch.r1_slope : Math.round(p.H_cm - 75);
      p.r1_len_cm = p.r1_slope + p.r1_base + p.r1_hook;
      p.r1_len_m = +(p.r1_len_cm / 100).toFixed(2);
      p.r1_cnt = Math.round(100 / p.sp1); // 100 / 20 = 5 支
      p.r1_unit_wt = 2.240;
      p.r1_wt = p.H_cm <= 200 ? 0 : +(p.r1_unit_wt * p.r1_len_m * p.r1_cnt).toFixed(2);

      p.r2_len_cm = 100;
      p.r2_len_m = 1.00;
      p.r2_cnt = stdMatch && stdMatch.r2_cnt ? stdMatch.r2_cnt : Math.max(4, Math.round((p.H_cm / p.sp2)));
      p.r2_unit_wt = 0.994;
      p.r2_wt = p.H_cm <= 200 ? 0 : +(p.r2_unit_wt * p.r2_len_m * p.r2_cnt).toFixed(2);

      p.q_rebar = +(p.r1_wt + p.r2_wt).toFixed(2);
      p.formula_r1 = `(${p.r1_slope}+${p.r1_base}+${p.r1_hook})/100 * 2.240 * (100/${p.sp1}) = ${p.r1_len_m.toFixed(2)} * 2.240 * ${p.r1_cnt} = ${p.r1_wt.toFixed(2)}`;
      p.formula_r2 = `(100/100) * 0.994 * ${p.r2_cnt}支 = ${p.r2_wt.toFixed(2)}`;
      p.formula_rebar = p.H_cm <= 200
        ? `無配筋 = 0.00`
        : `${p.r1_wt.toFixed(2)} + ${p.r2_wt.toFixed(2)}`;

      // 4. Explicit Formula for 結構用混凝土 (機拌 210 kgf/cm2) using Figure Numbers:
      // Back RC wall trapezoid: top width = 0.50m (50cm), bottom width = b_m, height = (H_m - 0.60m) + bed/toe concrete
      const wallTrapArea = +(((p.W_top_stone_m + p.b_m) / 2) * hBackWall_m).toFixed(2);
      if (stdMatch && p.W_top_stone === 50 && p.H_trench === 60) {
        p.q_conc = stdMatch.conc;
      } else {
        p.q_conc = +(wallTrapArea + 0.22).toFixed(2);
      }
      const bedAllowance = +(p.q_conc - wallTrapArea).toFixed(2);
      p.formula_conc = p.H_cm <= 200
        ? `(${p.W_top_stone_m.toFixed(2)} + ${p.b_m.toFixed(2)})/2 * ${p.H_m.toFixed(2)} - 0.14 = ${p.q_conc.toFixed(2)}`
        : `[(${p.W_top_stone_m.toFixed(2)} + ${p.b_m.toFixed(2)})/2 * (${p.H_m.toFixed(2)} - ${p.H_trench_m.toFixed(2)})] + ${bedAllowance >= 0 ? bedAllowance.toFixed(2) : '0.22'}`;

      // 5. Explicit Formula for b and B:
      p.formula_b = `0.54 + 0.10 * ${p.H_m.toFixed(2)} = ${(0.54 + 0.10 * p.H_m).toFixed(2)} (圖表設定 ${p.b_m.toFixed(2)})`;
      p.formula_B = p.H_cm >= 500
        ? `1.30 + 0.20 * ${p.H_m.toFixed(2)} = ${(1.30 + 0.20 * p.H_m).toFixed(2)}`
        : `圖面標註底總寬 ${p.B_cm}cm / 100 = ${p.B_m.toFixed(2)}`;

      // Dynamic Stone & Boulder Counts (STRICT RULE: Add/remove stones when dimensions change, NEVER stretch stones!)
      const totalSlopeLen_cm = p.H_cm * fSlopeFactor;
      p.nFaceStones = Math.max(4, Math.round(totalSlopeLen_cm / 46)); // ~12 stones for H=500cm
      p.nBedBoulders = Math.max(5, Math.round(p.W_bed / 36));         // ~12 boulders across channel bed

      return p;
    }

    // =========================================================================
    // 3. CAD PRIMITIVES & DXF RECORDING ENGINE
    // =========================================================================
    function getPalette() {
      if (isDarkTheme) {
        return {
          bg: '#0b1120',
          primaryLine: '#f8fafc',
          secondaryLine: '#94a3b8',
          rebarLine: '#38bdf8',
          rebarDot: '#f59e0b',
          stoneLine: '#e2e8f0',
          stakeLine: '#fbbf24',
          stakeFill: 'rgba(180, 83, 9, 0.35)',
          grassColor: '#34d399',
          dimLine: '#38bdf8',
          dimText: '#7dd3fc',
          leaderLine: '#cbd5e1',
          textMain: '#f8fafc',
          textSub: '#cbd5e1',
          ghostLine: 'rgba(244, 63, 94, 0.42)',
          tableBorder: '#64748b',
          tableHeaderBg: 'rgba(30, 41, 59, 0.85)',
          activeColBg: 'rgba(14, 165, 233, 0.16)',
          fillConcrete: 'rgba(30, 41, 59, 0.45)',
          fillStone: 'rgba(51, 65, 85, 0.45)'
        };
      } else {
        return {
          bg: '#ffffff',
          primaryLine: '#0f172a',
          secondaryLine: '#475569',
          rebarLine: '#0284c7',
          rebarDot: '#d97706',
          stoneLine: '#0f172a',
          stakeLine: '#78350f',
          stakeFill: 'rgba(217, 119, 6, 0.22)',
          grassColor: '#15803d',
          dimLine: '#0f172a',
          dimText: '#0f172a',
          leaderLine: '#1e293b',
          textMain: '#0f172a',
          textSub: '#334155',
          ghostLine: 'rgba(225, 29, 72, 0.42)',
          tableBorder: '#1e293b',
          tableHeaderBg: 'rgba(241, 245, 249, 0.92)',
          activeColBg: 'rgba(2, 132, 199, 0.12)',
          fillConcrete: 'rgba(241, 245, 249, 0.55)',
          fillStone: 'rgba(226, 232, 240, 0.5)'
        };
      }
    }

    function cadLine(ctx, x1, y1, x2, y2, color, width = 1.3, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'LINE', x1, y1: -y1, x2, y2: -y2, layer });
    }

    function cadPoly(ctx, pts, color, width = 1.5, close = true, fill = null, dash = [], layer = '0') {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < pts.length - 1; i++) {
        dxfEntities.push({
          type: 'LINE',
          x1: pts[i][0], y1: -pts[i][1],
          x2: pts[i + 1][0], y2: -pts[i + 1][1],
          layer
        });
      }
      if (close) {
        const last = pts[pts.length - 1];
        dxfEntities.push({
          type: 'LINE',
          x1: last[0], y1: -last[1],
          x2: pts[0][0], y2: -pts[0][1],
          layer
        });
      }
    }

    function cadCircle(ctx, cx, cy, r, color, width = 1.2, fill = null, layer = 'REBAR') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'CIRCLE', cx, cy: -cy, r, layer });
    }

    function cadText(ctx, str, x, y, size = 12, color = '#f8fafc', align = 'left', weight = 'normal', angleDeg = 0, layer = 'TEXT') {
      ctx.save();
      ctx.translate(x, y);
      if (angleDeg !== 0) ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.font = `${weight} ${size}px "Inter", "Microsoft JhengHei", serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, 0, 0);
      ctx.restore();
      dxfEntities.push({ type: 'TEXT', str: String(str), x, y: -y, size: size * 0.75, layer });
    }

    function cadCircledNumber(ctx, numStr, x, y, r, color) {
      cadCircle(ctx, x, y, r, color, 1.2, null, 'CIRCLED_NUM');
      cadText(ctx, numStr, x, y + 0.5, r * 1.35, color, 'center', '700', 0, 'CIRCLED_NUM');
    }

    function drawOrientedBoulder(ctx, cx, cy, rx, ry, ux, uy, nx, ny, seed, pal, layer = 'STONE') {
      const nVerts = 10;
      const pts = [];
      for (let i = 0; i < nVerts; i++) {
        const ang = (i / nVerts) * Math.PI * 2;
        const jitter = 0.92 + 0.13 * Math.sin(seed * 3.7 + i * 2.1);
        const ca = Math.cos(ang) * rx * jitter;
        const sa = Math.sin(ang) * ry * jitter;
        pts.push([
          cx + ux * ca + nx * sa,
          cy + uy * ca + ny * sa
        ]);
      }
      cadPoly(ctx, pts, pal.stoneLine, 1.3, true, pal.fillStone, [], layer);
    }

    function drawGrassTuft(ctx, x, y, pal) {
      cadLine(ctx, x - 5, y, x + 5, y, pal.grassColor, 1.2, [], 'GRASS');
      cadLine(ctx, x, y, x - 4, y - 7, pal.grassColor, 1.2, [], 'GRASS');
      cadLine(ctx, x, y, x, y - 9, pal.grassColor, 1.2, [], 'GRASS');
      cadLine(ctx, x, y, x + 4, y - 7, pal.grassColor, 1.2, [], 'GRASS');
    }

    function drawWoodStake(ctx, xCenter, yTop, w, h, pal) {
      const xL = xCenter - w / 2, xR = xCenter + w / 2;
      const yShoulder = yTop + h * 0.82;
      const yTip = yTop + h;
      cadPoly(ctx, [
        [xL, yTop],
        [xR, yTop],
        [xR, yShoulder],
        [xCenter, yTip],
        [xL, yShoulder]
      ], pal.stakeLine, 1.35, true, pal.stakeFill, [], 'WOOD_STAKE');
      cadLine(ctx, xCenter - w * 0.18, yTop + 2, xCenter - w * 0.15, yShoulder, pal.stakeLine, 0.8, [], 'WOOD_STAKE');
      cadLine(ctx, xCenter + w * 0.18, yTop + 2, xCenter + w * 0.15, yShoulder, pal.stakeLine, 0.8, [], 'WOOD_STAKE');
    }

    function cadDim(ctx, x1, y1, x2, y2, offset, labelStr, pal, fontSize = 11) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      if (L < 1e-3) return;
      const ux = dx / L, uy = dy / L;
      const sign = offset >= 0 ? 1 : -1;
      const nx = -uy * sign, ny = ux * sign;
      const absOff = Math.abs(offset);
      const gap = 6; // Strict gap from structure corners!
      const extOver = 5;

      const sx1 = x1 + nx * gap, sy1 = y1 + ny * gap;
      const ex1 = x1 + nx * (absOff + extOver), ey1 = y1 + ny * (absOff + extOver);
      const sx2 = x2 + nx * gap, sy2 = y2 + ny * gap;
      const ex2 = x2 + nx * (absOff + extOver), ey2 = y2 + ny * (absOff + extOver);

      const dx1 = x1 + nx * absOff, dy1 = y1 + ny * absOff;
      const dx2 = x2 + nx * absOff, dy2 = y2 + ny * absOff;

      if (absOff > 3) {
        cadLine(ctx, sx1, sy1, ex1, ey1, pal.dimLine, 0.95, [], 'DIM');
        cadLine(ctx, sx2, sy2, ex2, ey2, pal.dimLine, 0.95, [], 'DIM');
      }
      cadLine(ctx, dx1, dy1, dx2, dy2, pal.dimLine, 1.05, [], 'DIM');

      const tk = 3.2;
      cadLine(ctx, dx1 - (ux - nx) * tk, dy1 - (uy - ny) * tk, dx1 + (ux - nx) * tk, dy1 + (uy - ny) * tk, pal.dimLine, 1.2, [], 'DIM');
      cadLine(ctx, dx2 - (ux - nx) * tk, dy2 - (uy - ny) * tk, dx2 + (ux - nx) * tk, dy2 + (uy - ny) * tk, pal.dimLine, 1.2, [], 'DIM');

      const mx = (dx1 + dx2) / 2 + nx * 8.5;
      const my = (dy1 + dy2) / 2 + ny * 8.5;
      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      cadText(ctx, labelStr, mx, my, fontSize, pal.dimText, 'center', '600', angle, 'DIM_TEXT');
    }

    function drawDoubleUnderlineTitle(ctx, title, cx, cy, size, pal) {
      cadText(ctx, title, cx, cy, size, pal.textMain, 'center', '700', 0, 'TITLE');
      const w = title.length * size * 0.98;
      cadLine(ctx, cx - w / 2, cy + size * 0.65, cx + w / 2, cy + size * 0.65, pal.primaryLine, 1.5, [], 'TITLE');
      cadLine(ctx, cx - w / 2, cy + size * 0.90, cx + w / 2, cy + size * 0.90, pal.primaryLine, 1.0, [], 'TITLE');
    }

    // =========================================================================
    // 4. VIEW 1: A 型護岸橫斷面施工詳圖 (TERRAIN LINES 100% STRIPPED!)
    //    100% Faithful to Uploaded Drawing:
    //    - All natural terrain lines (top-left hillside, top-right hillside, inner channel bank curve) are COMPLETELY REMOVED!
    //    - Symmetric Left & Right Composite Revetment Walls:
    //      Total height H (default 500cm), lower embedded height 200cm, top trench 60cm, top stake 100cm, top soil width 80cm
    //      Front stone face slope 1:0.5 (混凝土砌石 塊石 長徑40~120cm, top width 50cm)
    //      Back RC wall slope 1:0.2 (210Kg/cm2 機拌混凝土, bottom width b, total bottom width B)
    //      Rebar ① 19ø@20 (L-bar with top & bottom hooks) and ② 13ø@50 (longitudinal dots)
    //      Weep pipes ∮3" PVC洩水管 (@2m² 一處) through upper wall
    //      Channel Bed: Full-width pitched boulders (拋石 塊石 長徑30~70cm) on 210Kg/cm2 concrete slab
    // =========================================================================
    function drawCrossSectionView(ctx, cx, topY, s, p, pal) {
      const H = p.H_cm * s;                   // 500 * s
      const H_emb = p.H_embed * s;            // 200 * s
      const H_tr = p.H_trench * s;            // 60 * s
      const H_stk = p.H_stake * s;            // 100 * s
      const W_top_st = p.W_top_stone * s;     // 50 * s
      const W_soil = p.W_top_soil * s;        // 80 * s
      const b_w = p.b_cm * s;                 // 104 * s
      const B_w = p.B_cm * s;                 // 230 * s
      const W_bed = p.W_bed * s;

      const dx_front = (p.H_cm * p.m_front) * s; // 500 * 0.5 = 250 * s
      const dx_back = ((p.H_cm - p.H_trench) * p.m_back) * s;

      // Key Y coordinates
      const yTop = topY + 68;                  // Crest of H (top of stone masonry)
      const yTrenchBot = yTop + H_tr;          // 60cm below crest (top of back RC wall)
      const yEmbedTop = yTop + (H - H_emb);    // 200cm above base
      const yBase = yTop + H;                  // Bottom base of wall
      const D_bed = 55 * s;
      const yBedTop = yBase - D_bed;           // Top of channel bed boulders
      const yBedConcTop = yBase - D_bed * 0.45; // Top of bed concrete slab

      // Key X coordinates (Left & Right of Centerline cx)
      // Left Wall:
      const xToe_L = cx - W_bed / 2;                      // Bottom inner toe of left stone face
      const xCrestIn_L = xToe_L - dx_front;               // Top inner edge of 1:0.5 stone face
      const xCrestMid_L = xCrestIn_L - W_top_st;          // 50cm horizontal top width of stone facing
      const xStoneBotBack_L = xToe_L - (B_w - b_w);       // Interface between stone facing & back RC wall at base
      const xWallBotBack_L = xToe_L - B_w;                // Outer back heel of left RC wall (total width B)
      const xWallTopBack_L = xWallBotBack_L - dx_back;    // Outer back edge at yTrenchBot (1:0.2 batter)
      const xStake_L = xCrestIn_L - W_soil;               // 80cm topsoil trench width to wood stake

      // Right Wall (Symmetric):
      const xToe_R = cx + W_bed / 2;
      const xCrestIn_R = xToe_R + dx_front;
      const xCrestMid_R = xCrestIn_R + W_top_st;
      const xStoneBotBack_R = xToe_R + (B_w - b_w);
      const xWallBotBack_R = xToe_R + B_w;
      const xWallTopBack_R = xWallBotBack_R + dx_back;
      const xStake_R = xCrestIn_R + W_soil;

      // 1. Centerline (CL)
      cadLine(ctx, cx, yTop - 35, cx, yBase + 30, pal.primaryLine, 1.1, [16, 5, 3, 5], 'CENTERLINE');
      cadText(ctx, 'C', cx - 1.5, yTop - 45, 12.5, pal.textMain, 'center', '600');
      cadText(ctx, 'L', cx + 1.5, yTop - 40, 12.5, pal.textMain, 'center', '600');

      // 2. Back Reinforced Concrete Wall Body (Left & Right, 210Kg/cm2 機拌混凝土)
      // Left RC Wall
      cadPoly(ctx, [
        [xWallTopBack_L, yTrenchBot],
        [xCrestMid_L, yTop],
        [xStoneBotBack_L, yBase],
        [xWallBotBack_L, yBase]
      ], pal.primaryLine, 1.65, true, pal.fillConcrete, [], 'RC_WALL_L');

      // Right RC Wall
      cadPoly(ctx, [
        [xCrestMid_R, yTop],
        [xWallTopBack_R, yTrenchBot],
        [xWallBotBack_R, yBase],
        [xStoneBotBack_R, yBase]
      ], pal.primaryLine, 1.65, true, pal.fillConcrete, [], 'RC_WALL_R');

      // Dashed outer construction formwork clearance line along 1:0.2 back face (as shown in original drawing)
      const formOff = 10 * s;
      cadPoly(ctx, [
        [xWallTopBack_L - formOff, yTrenchBot],
        [xWallBotBack_L - formOff, yBase],
        [xWallBotBack_L, yBase]
      ], pal.secondaryLine, 0.95, false, null, [5, 4], 'FORM_LINE_L');
      cadPoly(ctx, [
        [xWallTopBack_R + formOff, yTrenchBot],
        [xWallBotBack_R + formOff, yBase],
        [xWallBotBack_R, yBase]
      ], pal.secondaryLine, 0.95, false, null, [5, 4], 'FORM_LINE_R');

      // 3. Rebar ① (19ø@20) & ② (13ø@50) inside Left & Right Back RC Walls
      const cov = 5 * s;
      // Left Rebar ① (Sloped bar along back face + bottom horizontal leg + top hook)
      const r1TopX_L = xWallTopBack_L + cov * 1.4;
      const r1TopY_L = yTrenchBot + cov;
      const r1BotX_L = xWallBotBack_L + cov * 1.4;
      const r1BotY_L = yBase - cov;
      const r1ToeX_L = xStoneBotBack_L - cov;
      cadPoly(ctx, [
        [r1TopX_L + 10 * s, r1TopY_L + 6 * s],
        [r1TopX_L + 10 * s, r1TopY_L],
        [r1TopX_L, r1TopY_L],
        [r1BotX_L, r1BotY_L],
        [r1ToeX_L, r1BotY_L],
        [r1ToeX_L, r1BotY_L - 6 * s]
      ], pal.rebarLine, 1.45, false, null, [], 'REBAR_1_L');

      // Right Rebar ①
      const r1TopX_R = xWallTopBack_R - cov * 1.4;
      const r1TopY_R = yTrenchBot + cov;
      const r1BotX_R = xWallBotBack_R - cov * 1.4;
      const r1BotY_R = yBase - cov;
      const r1ToeX_R = xStoneBotBack_R + cov;
      cadPoly(ctx, [
        [r1TopX_R - 10 * s, r1TopY_R + 6 * s],
        [r1TopX_R - 10 * s, r1TopY_R],
        [r1TopX_R, r1TopY_R],
        [r1BotX_R, r1BotY_R],
        [r1ToeX_R, r1BotY_R],
        [r1ToeX_R, r1BotY_R - 6 * s]
      ], pal.rebarLine, 1.45, false, null, [], 'REBAR_1_R');

      // Rebar ② (13ø@50) longitudinal dots along Left & Right Rebar ①
      const nDots = Math.max(5, p.r2_cnt);
      let dotTargetR_X = r1BotX_R, dotTargetR_Y = r1BotY_R;
      for (let i = 0; i < nDots; i++) {
        const t = (i + 0.5) / nDots;
        const lx = r1TopX_L + t * (r1BotX_L - r1TopX_L) + 2.5;
        const ly = r1TopY_L + t * (r1BotY_L - r1TopY_L);
        cadCircle(ctx, lx, ly, 2.0, pal.rebarDot, 1.0, pal.rebarDot, 'REBAR_2_DOT');

        const rx = r1TopX_R + t * (r1BotX_R - r1TopX_R) - 2.5;
        const ry = r1TopY_R + t * (r1BotY_R - r1TopY_R);
        cadCircle(ctx, rx, ry, 2.0, pal.rebarDot, 1.0, pal.rebarDot, 'REBAR_2_DOT');
        if (i === Math.floor(nDots * 0.68)) {
          dotTargetR_X = rx;
          dotTargetR_Y = ry;
        }
      }

      // 4. Front 1:0.5 Concrete-Grouted Stone Masonry (混凝土砌石 長徑40~120cm)
      // Left Stone Facing Band
      const nSt = p.nFaceStones;
      const slopeL_Len = Math.hypot(xToe_L - xCrestIn_L, yBase - yTop);
      const uLx = (xToe_L - xCrestIn_L) / slopeL_Len;
      const uLy = (yBase - yTop) / slopeL_Len;
      const nLx = -uLy, nLy = uLx;

      for (let i = 0; i < nSt; i++) {
        const tm = (i + 0.5) / nSt;
        const fx = xCrestIn_L + tm * (xToe_L - xCrestIn_L);
        const fy = yTop + tm * (yBase - yTop);
        const bx = xCrestMid_L + tm * (xStoneBotBack_L - xCrestMid_L);
        const by = yTop + tm * (yBase - yTop);
        const cxStone = (fx + bx) / 2;
        const cyStone = (fy + by) / 2;
        const curW = Math.hypot(fx - bx, fy - by);
        drawOrientedBoulder(ctx, cxStone, cyStone, (slopeL_Len / nSt) * 0.47, curW * 0.46, uLx, uLy, nLx, nLy, i + 10, pal, 'STONE_FACE_L');
      }
      cadLine(ctx, xCrestIn_L, yTop, xToe_L, yBase, pal.primaryLine, 1.5, [], 'STONE_FRONT_L');

      // Right Stone Facing Band
      const uRx = (xToe_R - xCrestIn_R) / slopeL_Len;
      const uRy = (yBase - yTop) / slopeL_Len;
      const nRx = -uRy, nRy = uRx;
      for (let i = 0; i < nSt; i++) {
        const tm = (i + 0.5) / nSt;
        const fx = xCrestIn_R + tm * (xToe_R - xCrestIn_R);
        const fy = yTop + tm * (yBase - yTop);
        const bx = xCrestMid_R + tm * (xStoneBotBack_R - xCrestMid_R);
        const by = yTop + tm * (yBase - yTop);
        const cxStone = (fx + bx) / 2;
        const cyStone = (fy + by) / 2;
        const curW = Math.hypot(fx - bx, fy - by);
        drawOrientedBoulder(ctx, cxStone, cyStone, (slopeL_Len / nSt) * 0.47, curW * 0.46, uRx, uRy, nRx, nRy, i + 40, pal, 'STONE_FACE_R');
      }
      cadLine(ctx, xCrestIn_R, yTop, xToe_R, yBase, pal.primaryLine, 1.5, [], 'STONE_FRONT_R');

      // 5. Weep Pipes: ∮3" PVC洩水管 (@2m² 一處) through Left & Right Walls
      const weepFractions = [0.22, 0.44];
      let weepCalloutPt = [xCrestIn_L, yTop];
      weepFractions.forEach((tf, idx) => {
        // Left weep pipe
        const lx1 = xWallTopBack_L + tf * (xWallBotBack_L - xWallTopBack_L);
        const ly1 = yTrenchBot + tf * (yBase - yTrenchBot);
        const lx2 = xCrestIn_L + (tf + 0.08) * (xToe_L - xCrestIn_L);
        const ly2 = yTop + (tf + 0.08) * (yBase - yTop);
        cadLine(ctx, lx1, ly1 - 2, lx2, ly2 - 2, pal.primaryLine, 1.2, [], 'WEEP_PIPE');
        cadLine(ctx, lx1, ly1 + 2, lx2, ly2 + 2, pal.primaryLine, 1.2, [], 'WEEP_PIPE');
        if (idx === 0) weepCalloutPt = [lx2, ly2];

        // Right weep pipe
        const rx1 = xWallTopBack_R + tf * (xWallBotBack_R - xWallTopBack_R);
        const ry1 = yTrenchBot + tf * (yBase - yTrenchBot);
        const rx2 = xCrestIn_R + (tf + 0.08) * (xToe_R - xCrestIn_R);
        const ry2 = yTop + (tf + 0.08) * (yBase - yTop);
        cadLine(ctx, rx1, ry1 - 2, rx2, ry2 - 2, pal.primaryLine, 1.2, [], 'WEEP_PIPE');
        cadLine(ctx, rx1, ry1 + 2, rx2, ry2 + 2, pal.primaryLine, 1.2, [], 'WEEP_PIPE');
      });

      // 6. Channel Bed Full-Width Pitched Boulders (拋石 塊石 長徑30~70cm) & 210Kg/cm2 Concrete Base
      const xBedL = xToe_L - (p.H_embed * p.m_front) * s * 0.28;
      const xBedR = xToe_R + (p.H_embed * p.m_front) * s * 0.28;
      cadPoly(ctx, [
        [xBedL, yBedConcTop],
        [xBedR, yBedConcTop],
        [xToe_R, yBase],
        [xToe_L, yBase]
      ], pal.primaryLine, 1.5, true, pal.fillConcrete, [], 'BED_CONCRETE');

      cadLine(ctx, xBedL - 6, yBedTop, xBedR + 6, yBedTop, pal.primaryLine, 1.3, [], 'BED_TOP_LINE');
      const nBed = p.nBedBoulders;
      const bedSpan = xBedR - xBedL;
      const bStep = bedSpan / nBed;
      for (let i = 0; i < nBed; i++) {
        const bx = xBedL + (i + 0.5) * bStep;
        const by = (yBedTop + yBedConcTop) / 2;
        drawOrientedBoulder(ctx, bx, by, bStep * 0.46, (yBedConcTop - yBedTop) * 0.46, 1, 0, 0, 1, i + 75, pal, 'BED_BOULDER');
      }

      // 7. Top Eco-Trench: Thinning Wood Stakes (疏伐木立椿 10~30cmø L=80~120cm) & Topsoil Seeding (表土收集客土植生)
      //    NOTE: Outer natural hillside terrain lines are 100% REMOVED per Skill Rule 1!
      const stakeW = 14 * s;
      // Left Top Trench & Stake
      drawWoodStake(ctx, xStake_L, yTrenchBot - H_stk * 0.72, stakeW, H_stk, pal);
      cadLine(ctx, xStake_L + stakeW / 2, yTrenchBot, xWallTopBack_L, yTrenchBot, pal.primaryLine, 1.3, [], 'TRENCH_L');
      cadLine(ctx, xStake_L + stakeW / 2, yTop, xCrestIn_L, yTop, pal.primaryLine, 1.3, [], 'TRENCH_L');
      drawGrassTuft(ctx, (xStake_L + xCrestMid_L) / 2 - 6, yTop, pal);
      drawGrassTuft(ctx, (xStake_L + xCrestMid_L) / 2 + 8, yTop, pal);

      // Right Top Trench & Stake
      drawWoodStake(ctx, xStake_R, yTrenchBot - H_stk * 0.72, stakeW, H_stk, pal);
      cadLine(ctx, xWallTopBack_R, yTrenchBot, xStake_R - stakeW / 2, yTrenchBot, pal.primaryLine, 1.3, [], 'TRENCH_R');
      cadLine(ctx, xCrestIn_R, yTop, xStake_R - stakeW / 2, yTop, pal.primaryLine, 1.3, [], 'TRENCH_R');
      drawGrassTuft(ctx, (xStake_R + xCrestMid_R) / 2 - 8, yTop, pal);
      drawGrassTuft(ctx, (xStake_R + xCrestMid_R) / 2 + 6, yTop, pal);

      // =====================================================================
      // 8. ALL DIMENSIONS ON CROSS-SECTION (100% Matching Original Drawing)
      // =====================================================================
      // Top-Left: 80 (trench width), 50 (stone top width), 100 (stake height), 60 (trench depth)
      cadDim(ctx, xStake_L, yTop, xCrestIn_L, yTop, -24, `${p.W_top_soil}`, pal, 10.5);
      cadDim(ctx, xCrestMid_L, yTop, xCrestIn_L, yTop, 14, `${p.W_top_stone}`, pal, 10);

      const xDimTopL1 = xStake_L - 22 * s;
      const xDimTopL2 = xStake_L - 44 * s;
      cadDim(ctx, xDimTopL1, yTop, xDimTopL1, yTrenchBot, 0, `${p.H_trench}`, pal, 10);
      cadDim(ctx, xDimTopL2, yTrenchBot - H_stk * 0.72, xDimTopL2, yTrenchBot + H_stk * 0.28, 0, `${p.H_stake}`, pal, 10);

      // Left Vertical Heights: H (total height) and 200 (lower embedded height)
      const xDimH = xStake_L - 46 * s;
      const xDim200 = xStake_L - 20 * s;
      cadLine(ctx, xWallBotBack_L - 6, yBase, xDimH - 8, yBase, pal.dimLine, 0.95);
      cadLine(ctx, xStake_L - 6, yTop, xDimH - 8, yTop, pal.dimLine, 0.95);
      cadLine(ctx, xToe_L - dx_front * 0.4, yEmbedTop, xDim200 - 6, yEmbedTop, pal.dimLine, 0.95);

      cadDim(ctx, xDimH, yTop, xDimH, yBase, 0, `H (${p.H_cm})`, pal, 11);
      cadDim(ctx, xDim200, yEmbedTop, xDim200, yBase, 0, `${p.H_embed}`, pal, 10.5);

      // Left Bottom Widths: b (concrete base width) and B (total base width)
      cadDim(ctx, xWallBotBack_L, yBase, xStoneBotBack_L, yBase, 18, `b (${p.b_cm})`, pal, 10.5);
      cadDim(ctx, xWallBotBack_L, yBase, xToe_L, yBase, 36, `B (${p.B_cm})`, pal, 11);

      // Right Top: 80, 50, 50
      cadDim(ctx, xCrestIn_R, yTop, xCrestMid_R, yTop, 14, `${p.W_top_stone}`, pal, 10);
      cadDim(ctx, xCrestIn_R, yTop, xStake_R, yTop, -20, `${p.W_top_soil}`, pal, 10.5);

      // Slope labels: 1:0.5 (front stone face) and 1:0.2 (back RC wall face) on Left & Right
      const angFront = (Math.atan2(H, dx_front) * 180) / Math.PI;
      const angBack = (Math.atan2(H - H_tr, dx_back) * 180) / Math.PI;
      cadText(ctx, `1:${p.m_front}`, (xCrestIn_L + xToe_L) / 2 + 12, (yTop + yBase) / 2 - 8, 10.5, pal.textMain, 'center', '600', angFront);
      cadText(ctx, `1:${p.m_back}`, (xWallTopBack_L + xWallBotBack_L) / 2 - 12, (yTrenchBot + yBase) / 2 + 6, 10.5, pal.textMain, 'center', '600', angBack);

      cadText(ctx, `1:${p.m_front}`, (xCrestIn_R + xToe_R) / 2 - 12, (yTop + yBase) / 2 - 8, 10.5, pal.textMain, 'center', '600', -angFront);
      cadText(ctx, `1:${p.m_back}`, (xWallTopBack_R + xWallBotBack_R) / 2 + 12, (yTrenchBot + yBase) / 2 + 6, 10.5, pal.textMain, 'center', '600', -angBack);

      // =====================================================================
      // 9. ALL CALLOUT LEADERS ON CROSS-SECTION (100% Matching Original)
      // =====================================================================
      // (a) Top-Left: 表土收集客土植生
      const tsX = (xStake_L + xCrestMid_L) / 2;
      cadLine(ctx, tsX, yTop - 4, tsX + 18, yTop - 36, pal.leaderLine, 1.05);
      cadLine(ctx, tsX + 18, yTop - 36, tsX + 125, yTop - 36, pal.leaderLine, 1.05);
      cadText(ctx, '表土收集客土植生', tsX + 72, yTop - 46, 11.5, pal.textMain, 'center', '600');

      // (b) Left Upper: ∮3"PVC洩水管 (@2m² 一處)
      const [wpX, wpY] = weepCalloutPt;
      cadLine(ctx, wpX, wpY, wpX + 26, wpY - 24, pal.leaderLine, 1.05);
      cadLine(ctx, wpX + 26, wpY - 24, wpX + 112, wpY - 24, pal.leaderLine, 1.05);
      cadText(ctx, '∮3"PVC洩水管', wpX + 69, wpY - 34, 11, pal.textMain, 'center', '600');
      cadText(ctx, '(@2m² 一處)', wpX + 69, wpY - 13, 10.5, pal.textSub, 'center', '500');

      // (c) Top-Right: 疏伐木 立椿 10~30cmø L=80~120cm (就地取材)
      const stKneeX = xStake_R - 22;
      const stKneeY = yTop - 52;
      cadLine(ctx, xStake_R, yTrenchBot - H_stk * 0.5, stKneeX, stKneeY, pal.leaderLine, 1.05);
      cadLine(ctx, stKneeX, stKneeY, stKneeX - 132, stKneeY, pal.leaderLine, 1.05);
      cadText(ctx, '疏伐木', stKneeX - 130, stKneeY - 22, 11.5, pal.textMain, 'left', '600');
      cadText(ctx, '立椿 10~30cmø L=80~120cm', stKneeX - 130, stKneeY - 8, 11, pal.textMain, 'left', '600');
      cadText(ctx, '(就地取材)', stKneeX - 130, stKneeY + 10, 10.5, pal.textSub, 'left', '500');

      // (d) Right Slope: 混凝土砌石 塊石(長徑:40~120cm) (佔70%以上)
      const msTargetX = xCrestIn_R + (xToe_R - xCrestIn_R) * 0.26;
      const msTargetY = yTop + H * 0.26;
      const msKneeX = msTargetX - 28;
      const msKneeY = yTop - 16;
      cadLine(ctx, msTargetX, msTargetY, msKneeX, msKneeY, pal.leaderLine, 1.05);
      cadLine(ctx, msKneeX, msKneeY, msKneeX - 138, msKneeY, pal.leaderLine, 1.05);
      cadText(ctx, '混凝土砌石', msKneeX - 135, msKneeY - 21, 11.5, pal.textMain, 'left', '600');
      cadText(ctx, '塊石 (長徑:40~120cm)', msKneeX - 69, msKneeY - 7, 11, pal.textMain, 'center', '600');
      cadText(ctx, '(佔70%以上)', msKneeX - 69, msKneeY + 11, 10.5, pal.textSub, 'center', '500');

      // (e) Right Rebar Callouts: ① 19ø@20 and ② 13ø@50
      const r1CallY = yTop + H * 0.46;
      const r1CallX = r1TopX_R + 0.46 * (r1BotX_R - r1TopX_R);
      cadLine(ctx, r1CallX, r1CallY, xWallBotBack_R + 30, r1CallY, pal.leaderLine, 1.05);
      cadCircledNumber(ctx, '1', xWallBotBack_R + 42, r1CallY, 7.5, pal.textMain);
      cadText(ctx, `19ø@${p.sp1}`, xWallBotBack_R + 54, r1CallY, 12, pal.textMain, 'left', '700');

      cadLine(ctx, dotTargetR_X, dotTargetR_Y, xWallBotBack_R + 30, dotTargetR_Y + 14, pal.leaderLine, 1.05);
      cadCircledNumber(ctx, '2', xWallBotBack_R + 42, dotTargetR_Y + 14, 7.5, pal.textMain);
      cadText(ctx, `13ø@${p.sp2}`, xWallBotBack_R + 54, dotTargetR_Y + 14, 12, pal.textMain, 'left', '700');

      // (f) Bottom-Left: 拋石 塊石 (長徑:30~70cm) (就地取材)(佔70%以上)
      const bdTargetX = cx - W_bed * 0.16;
      const bdTargetY = (yBedTop + yBedConcTop) / 2;
      const bdKneeX = bdTargetX - 18;
      const bdKneeY = yBase + 56;
      cadLine(ctx, bdTargetX, bdTargetY, bdKneeX, bdKneeY, pal.leaderLine, 1.05);
      cadLine(ctx, bdKneeX, bdKneeY, bdKneeX - 138, bdKneeY, pal.leaderLine, 1.05);
      cadText(ctx, '拋石 塊石 (長徑:30~70cm)', bdKneeX - 69, bdKneeY - 8, 11, pal.textMain, 'center', '600');
      cadText(ctx, '(就地取材)(佔70%以上)', bdKneeX - 69, bdKneeY + 10, 10.5, pal.textSub, 'center', '500');

      // (g) Bottom-Right: 210Kg/cm² 機拌混凝土 (dual leader pointing to bed slab & right RC wall base)
      const c1X = cx + W_bed * 0.22;
      const c1Y = (yBedConcTop + yBase) / 2;
      const c2X = (xStoneBotBack_R + xWallBotBack_R) / 2;
      const c2Y = yBase - 14 * s;
      const cKneeX = cx + W_bed * 0.28;
      const cKneeY = yBase + 56;
      cadLine(ctx, c1X, c1Y, cKneeX, cKneeY, pal.leaderLine, 1.05);
      cadLine(ctx, c2X, c2Y, cKneeX, cKneeY, pal.leaderLine, 1.05);
      cadLine(ctx, cKneeX, cKneeY, cKneeX + 135, cKneeY, pal.leaderLine, 1.05);
      cadText(ctx, '210Kg/cm² 機拌混凝土', cKneeX + 68, cKneeY - 8, 11.5, pal.textMain, 'center', '600');

      // Section Title & Bottom Note
      const titleY = yBase + 96;
      drawDoubleUnderlineTitle(ctx, 'A 型護岸橫斷面施工詳圖', cx, titleY, 18, pal);
      cadText(ctx, '註：本工程渠底拋石，以滿鋪為原則再進行表面修飾以求平整。', cx, titleY + 30, 11.5, pal.textSub, 'center', '500');

      return {
        leftX: xDimH - 25,
        rightX: xWallBotBack_R + 115,
        yBase,
        bottomY: titleY + 46
      };
    }

    // =========================================================================
    // 5. BOTTOM EXPLICIT FIGURE-NUMBER FORMULA TABLE & CURRENT REBAR DETAIL
    //    (Removed redundant multi-segment side tables per user request)
    // =========================================================================
    function drawExplicitFormulaTableOnCanvas(ctx, ox, oy, p, pal) {
      cadText(ctx, `【A型護岸每公尺數量計算式表 — 採用圖面標註數字顯式列式 (當前高度 H = ${p.H_m.toFixed(2)}m / ${p.H_cm}cm 單側)】`, ox, oy - 15, 14, pal.dimText, 'left', '700');

      const colW = [165, 415, 78, 48];
      const rowH = 26;
      const rows = [
        ['工作項目', '採用圖面標註數字之顯式列式 (隨圖面尺寸自動更新)', '每m數量', '單位'],
        ['混凝土砌石(長徑40~120cm)', p.formula_stone, p.q_stone.toFixed(2), 'M²'],
        ['場鑄結構混凝土用模板', p.formula_form, p.q_form.toFixed(2), 'M²'],
        ['結構用210機拌混凝土', p.formula_conc, p.q_conc.toFixed(2), 'M³'],
        ['①號主筋 (19ø@' + p.sp1 + 'cm)', p.formula_r1, p.r1_wt.toFixed(2), 'kg'],
        ['②號橫筋 (13ø@' + p.sp2 + 'cm)', p.formula_r2, p.r2_wt.toFixed(2), 'kg'],
        ['鋼筋加工及組立合計', p.formula_rebar, p.q_rebar.toFixed(2), 'kg'],
        ['生態護坡 (疏伐木利用)', `坡頂疏伐木立椿 L=${p.H_stake}cm 每公尺 1.00 M`, (p.H_cm > 200 ? 1.00 : 0.00).toFixed(2), 'M'],
        ['牆底混凝土寬度 b', p.formula_b, p.b_m.toFixed(2), 'M'],
        ['護岸底部總寬度 B', p.formula_B, p.B_m.toFixed(2), 'M']
      ];

      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rows.length * rowH;

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(ox, oy, totW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [ox, oy],
        [ox + totW, oy],
        [ox + totW, oy + totH],
        [ox, oy + totH]
      ], pal.primaryLine, 1.45, true, null, [], 'EXPLICIT_FORMULA_TABLE');

      for (let r = 1; r < rows.length; r++) {
        cadLine(ctx, ox, oy + r * rowH, ox + totW, oy + r * rowH, pal.tableBorder, 0.95);
      }

      let vx = ox;
      for (let c = 0; c < colW.length - 1; c++) {
        vx += colW[c];
        cadLine(ctx, vx, oy, vx, oy + totH, pal.tableBorder, 0.95);
      }

      rows.forEach((rData, rIdx) => {
        let cx = ox;
        const ry = oy + (rIdx + 0.5) * rowH;
        const isHeader = rIdx === 0;
        rData.forEach((cellStr, cIdx) => {
          const cw = colW[cIdx];
          const align = (cIdx <= 1 && !isHeader) ? 'left' : 'center';
          const tx = align === 'left' ? cx + 8 : cx + cw / 2;
          const color = isHeader ? pal.textMain : (cIdx === 2 ? pal.dimText : pal.textSub);
          cadText(ctx, cellStr, tx, ry, isHeader ? 11.5 : 11, color, align, (isHeader || cIdx === 2) ? '700' : '500');
          cx += cw;
        });
      });

      // Right alongside the formula table: Single-Height Rebar Shape & Bending Detail Box for current H
      const rbBoxX = ox + totW + 35;
      const rbBoxW = 485;
      const rbBoxH = totH;
      cadText(ctx, `【當前高度 H = ${p.H_m.toFixed(2)}m 鋼筋彎折形狀與單支長度明細】`, rbBoxX, oy - 15, 14, pal.dimText, 'left', '700');

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(rbBoxX, oy, rbBoxW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [rbBoxX, oy],
        [rbBoxX + rbBoxW, oy],
        [rbBoxX + rbBoxW, oy + rbBoxH],
        [rbBoxX, oy + rbBoxH]
      ], pal.primaryLine, 1.45, true, null, [], 'CURRENT_REBAR_BOX');

      const rCols = [48, 52, 52, 142, 62, 62, 67];
      const rHeaders = ['編號', '直徑', '間距', '形狀尺寸 (cm)', '單位重', '每支長', '總重(Kg)'];
      let rvx = rbBoxX;
      rHeaders.forEach((hStr, idx) => {
        const cw = rCols[idx];
        if (idx > 0) cadLine(ctx, rvx, oy, rvx, oy + rbBoxH, pal.tableBorder, 0.95);
        cadText(ctx, hStr, rvx + cw / 2, oy + rowH / 2, 11, pal.textMain, 'center', '700');
        rvx += cw;
      });

      const subH1 = (rbBoxH - rowH) * 0.42;
      const subH2 = (rbBoxH - rowH) * 0.36;
      const subH3 = (rbBoxH - rowH) - subH1 - subH2;
      const yRow1 = oy + rowH;
      const yRow2 = yRow1 + subH1;
      const yRow3 = yRow2 + subH2;

      cadLine(ctx, rbBoxX, yRow1, rbBoxX + rbBoxW, yRow1, pal.primaryLine, 1.15);
      cadLine(ctx, rbBoxX, yRow2, rbBoxX + rbBoxW, yRow2, pal.tableBorder, 0.95);
      cadLine(ctx, rbBoxX, yRow3, rbBoxX + rbBoxW, yRow3, pal.primaryLine, 1.15);

      // Row 1: ① 19ø
      let rxCur = rbBoxX;
      const ym1 = yRow1 + subH1 / 2;
      cadCircledNumber(ctx, '1', rxCur + rCols[0] / 2, ym1, 8, pal.textMain);
      rxCur += rCols[0];
      cadText(ctx, '19ø', rxCur + rCols[1] / 2, ym1, 11, pal.textMain, 'center', '600');
      rxCur += rCols[1];
      cadText(ctx, `${p.sp1}cm`, rxCur + rCols[2] / 2, ym1, 11, pal.textMain, 'center');
      rxCur += rCols[2];

      // Draw ① L-bar with hook diagram and dynamic numbers (r1_slope, r1_base, r1_hook)
      const shX = rxCur + 18;
      const shY = yRow1 + subH1 * 0.72;
      cadPoly(ctx, [
        [shX, shY],
        [shX + 82, shY - 8],
        [shX + 82, shY - 32],
        [shX + 68, shY - 32]
      ], pal.rebarLine, 1.6, false);
      cadText(ctx, `${p.r1_slope}`, shX + 38, shY - 13, 10.5, pal.dimText, 'center', '700');
      cadText(ctx, `${p.r1_hook}`, shX + 60, shY - 39, 10, pal.dimText, 'center', '700');
      cadText(ctx, `${p.r1_base}`, shX + 98, shY - 20, 10.5, pal.dimText, 'center', '700');
      rxCur += rCols[3];

      cadText(ctx, '2.240', rxCur + rCols[4] / 2, ym1, 11, pal.textMain, 'center');
      rxCur += rCols[4];
      cadText(ctx, `${p.r1_len_m.toFixed(2)}m`, rxCur + rCols[5] / 2, ym1, 11, pal.dimText, 'center', '700');
      rxCur += rCols[5];
      cadText(ctx, `${p.r1_wt.toFixed(2)}`, rxCur + rCols[6] / 2, ym1, 11.5, pal.dimText, 'center', '700');

      // Row 2: ② 13ø
      rxCur = rbBoxX;
      const ym2 = yRow2 + subH2 / 2;
      cadCircledNumber(ctx, '2', rxCur + rCols[0] / 2, ym2, 8, pal.textMain);
      rxCur += rCols[0];
      cadText(ctx, '13ø', rxCur + rCols[1] / 2, ym2, 11, pal.textMain, 'center', '600');
      rxCur += rCols[1];
      cadText(ctx, `${p.sp2}cm`, rxCur + rCols[2] / 2, ym2, 11, pal.textMain, 'center');
      rxCur += rCols[2];

      cadLine(ctx, rxCur + 24, ym2 + 5, rxCur + rCols[3] - 24, ym2 + 5, pal.rebarLine, 1.6);
      cadText(ctx, '100', rxCur + rCols[3] / 2, ym2 - 6, 10.5, pal.dimText, 'center', '700');
      rxCur += rCols[3];

      cadText(ctx, '0.994', rxCur + rCols[4] / 2, ym2, 11, pal.textMain, 'center');
      rxCur += rCols[4];
      cadText(ctx, `1.00m (${p.r2_cnt}支)`, rxCur + rCols[5] / 2, ym2, 10.5, pal.textMain, 'center');
      rxCur += rCols[5];
      cadText(ctx, `${p.r2_wt.toFixed(2)}`, rxCur + rCols[6] / 2, ym2, 11.5, pal.dimText, 'center', '700');

      // Row 3: 小計
      const ym3 = yRow3 + subH3 / 2;
      cadText(ctx, `每公尺鋼筋總重合計 (${p.r1_wt.toFixed(2)} + ${p.r2_wt.toFixed(2)})`, rbBoxX + (rbBoxW - rCols[6]) / 2, ym3, 11, pal.textMain, 'center', '700');
      cadText(ctx, `${p.q_rebar.toFixed(2)} Kg`, rbBoxX + rbBoxW - rCols[6] / 2, ym3, 12, pal.dimText, 'center', '700');

      return { rightX: rbBoxX + rbBoxW, bottomY: oy + totH };
    }

    // =========================================================================
    // 6. VIEW 2: A 型護岸平面圖 與 A 型護岸立面展開圖 (1:1 VERTICALLY ALIGNED!)
    //    - Directly displayed on the right side of the Cross-Section in ALL view
    //    - Plan View and Elevation View are strictly 1:1 aligned along longitudinal X axis
    //    - Stones automatically increase/decrease in count when dimensions change (NEVER stretched!)
    // =========================================================================
    function drawPlanAndElevationViews(ctx, ox, topY, p, pal) {
      const s = 0.44;
      const L_draw_cm = p.L_draw_cm;
      const L_draw = L_draw_cm * s;
      const N_bay = p.N_bay;
      const bayW = L_draw / N_bay;
      const L_bay_cm = +(L_draw_cm / N_bay).toFixed(0);

      const x0 = ox + 85;
      const x1 = x0 + L_draw;

      // ---------------------------------------------------------------------
      // PART A: A 型護岸平面圖 (PLAN VIEW - TOP)
      //   1. Top Eco-Trench & Wood Stake strip (W_top_soil = 80cm, including 50cm top stone crest)
      //   2. 1:0.5 Concrete-Stone Slope horizontal projection (H * m_front = 500 * 0.5 = 250cm)
      //   3. Channel Bed Pitched Boulders strip (160cm)
      // ---------------------------------------------------------------------
      const wTrench = p.W_top_soil * s;
      const wStoneSlope = (p.H_cm * p.m_front) * s;
      const wBed = 140 * s;

      const yPlan0 = topY + 52;
      const yPlan1 = yPlan0 + wTrench;
      const yPlan2 = yPlan1 + wStoneSlope;
      const yPlan3 = yPlan2 + wBed;

      cadPoly(ctx, [[x0, yPlan0], [x1, yPlan0], [x1, yPlan3], [x0, yPlan3]], pal.primaryLine, 1.65, true, pal.fillConcrete, [], 'PLAN_OUTLINE');
      cadLine(ctx, x0, yPlan1, x1, yPlan1, pal.primaryLine, 1.45, [], 'PLAN_LINE');
      cadLine(ctx, x0, yPlan2, x1, yPlan2, pal.primaryLine, 1.55, [], 'PLAN_LINE');

      // Wood Stakes (疏伐木立椿 10~30cmø) & Topsoil Grass along top trench strip
      const nStakes = Math.max(5, Math.floor(L_draw_cm / 45));
      for (let i = 0; i < nStakes; i++) {
        const sx = x0 + (i + 0.5) * (L_draw / nStakes);
        cadCircle(ctx, sx, yPlan0 + 5.5, 4.2, pal.stakeLine, 1.2, pal.stakeFill, 'PLAN_STAKE');
        if (i % 2 === 0) drawGrassTuft(ctx, sx, (yPlan0 + yPlan1) / 2 + 4, pal);
      }

      // Staggered Masonry Stones in Plan View (Auto-adjusting count, NEVER stretched!)
      drawStaggeredStonesInRect(ctx, x0, yPlan1, L_draw, wStoneSlope, 46 * s, 38 * s, pal);
      drawStaggeredStonesInRect(ctx, x0, yPlan2, L_draw, wBed, 42 * s, 38 * s, pal);

      // Flow Arrow in Channel Bed
      const flowX = (x0 + x1) / 2;
      const flowY = yPlan2 + wBed * 0.52;
      cadLine(ctx, flowX - 38, flowY, flowX + 38, flowY, pal.dimLine, 1.6, [], 'FLOW');
      cadLine(ctx, flowX + 38, flowY, flowX + 27, flowY - 4.5, pal.dimLine, 1.6, [], 'FLOW');
      cadLine(ctx, flowX + 38, flowY, flowX + 27, flowY + 4.5, pal.dimLine, 1.6, [], 'FLOW');
      cadText(ctx, '水流方向', flowX, flowY - 11, 11, pal.dimText, 'center', '700');

      // Bay joints & Top Dimensions on Plan View
      for (let b = 0; b < N_bay; b++) {
        const bxL = x0 + b * bayW;
        if (b > 0) cadLine(ctx, bxL, yPlan0, bxL, yPlan3, pal.dimLine, 1.2, [6, 4], 'PLAN_JOINT');
        cadDim(ctx, bxL, yPlan0, bxL + bayW, yPlan0, -15, `${L_bay_cm}`, pal, 10.5);
      }
      cadDim(ctx, x0, yPlan0, x1, yPlan0, -34, `L = ${L_draw_cm} cm (${N_bay}段分區)`, pal, 11);

      // Left Vertical Zone Dimensions on Plan View
      cadDim(ctx, x0, yPlan0, x0, yPlan1, -20, `${p.W_top_soil}`, pal, 10);
      cadDim(ctx, x0, yPlan1, x0, yPlan2, -20, `${Math.round(p.H_cm * p.m_front)}`, pal, 10);
      cadDim(ctx, x0, yPlan2, x0, yPlan3, -20, `拋石區`, pal, 9.5);

      // Right Labels on Plan View
      cadText(ctx, '← 表土客土植生 + 疏伐木立椿', x1 + 10, (yPlan0 + yPlan1) / 2, 10.5, pal.textMain, 'left', '600');
      cadText(ctx, `← 1:${p.m_front} 混凝土砌石坡面`, x1 + 10, (yPlan1 + yPlan2) / 2, 10.5, pal.textMain, 'left', '600');
      cadText(ctx, '← 渠底滿鋪拋石 (30~70cm)', x1 + 10, (yPlan2 + yPlan3) / 2, 10.5, pal.textMain, 'left', '600');

      const planTitleY = yPlan3 + 28;
      drawDoubleUnderlineTitle(ctx, 'A 型護岸平面圖', (x0 + x1) / 2, planTitleY, 16, pal);

      // ---------------------------------------------------------------------
      // PART B: A 型護岸立面展開圖 (ELEVATION VIEW - 1:1 ALIGNED BELOW PLAN VIEW)
      // ---------------------------------------------------------------------
      const yElev0 = planTitleY + 54;
      const hElev = p.H_cm * s;
      const hEmbElev = p.H_embed * s;
      const yElevEmb = yElev0 + (hElev - hEmbElev);
      const yElevBot = yElev0 + hElev;

      // 1:1 Vertical Alignment Guides between Plan View and Elevation View
      for (let b = 0; b <= N_bay; b++) {
        const gx = x0 + b * bayW;
        cadLine(ctx, gx, yPlan3 + 4, gx, yElev0 - 6, pal.secondaryLine, 0.85, [4, 4], 'ALIGN_GUIDE');
      }

      // Top Wood Stakes & Grass along Elevation Crest
      for (let i = 0; i < nStakes; i++) {
        const sx = x0 + (i + 0.5) * (L_draw / nStakes);
        drawWoodStake(ctx, sx, yElev0 - 14 * s, 8 * s, 26 * s, pal);
        if (i % 2 === 1) drawGrassTuft(ctx, sx, yElev0 - 14 * s, pal);
      }

      cadPoly(ctx, [[x0, yElev0], [x1, yElev0], [x1, yElevBot], [x0, yElevBot]], pal.primaryLine, 1.7, true, pal.fillConcrete, [], 'ELEV_OUTLINE');
      drawStaggeredStonesInRect(ctx, x0, yElev0, L_draw, hElev, 48 * s, 40 * s, pal);

      // Channel Bed / Embedment Level Line (200cm above base)
      cadLine(ctx, x0, yElevEmb, x1, yElevEmb, pal.dimLine, 1.4, [8, 4], 'ELEV_EMBED_LINE');

      // Weep holes (∮3" PVC洩水管 @2m² 一處) in staggered grid on Upper Exposed Wall
      for (let b = 0; b < N_bay; b++) {
        const bx = x0 + (b + 0.5) * bayW;
        cadCircle(ctx, bx - bayW * 0.22, yElev0 + (hElev - hEmbElev) * 0.36, 3.3, pal.dimLine, 1.3, pal.bg, 'WEEP_HOLE');
        cadCircle(ctx, bx + bayW * 0.22, yElev0 + (hElev - hEmbElev) * 0.68, 3.3, pal.dimLine, 1.3, pal.bg, 'WEEP_HOLE');
      }

      // Vertical Bay Joints on Elevation View
      for (let b = 1; b < N_bay; b++) {
        const jx = x0 + b * bayW;
        cadLine(ctx, jx, yElev0, jx, yElevBot, pal.dimLine, 1.35, [], 'ELEV_JOINT');
      }

      // Left & Right Vertical Height Dimensions on Elevation View
      cadDim(ctx, x0, yElev0, x0, yElevBot, -22, `H=${p.H_cm}`, pal, 10.5);
      cadDim(ctx, x1, yElev0, x1, yElevEmb, 20, `${p.H_cm - p.H_embed}`, pal, 10);
      cadDim(ctx, x1, yElevEmb, x1, yElevBot, 20, `${p.H_embed}`, pal, 10);

      // Right Side Labels on Elevation View
      cadText(ctx, '← 露明混凝土砌石坡面 + ∮3"洩水管', x1 + 42, (yElev0 + yElevEmb) / 2, 10.5, pal.textMain, 'left', '600');
      cadText(ctx, `← 下部基礎嵌入段 (${p.H_embed}cm)`, x1 + 42, (yElevEmb + yElevBot) / 2, 10.5, pal.textSub, 'left', '500');

      const elevTitleY = yElevBot + 30;
      drawDoubleUnderlineTitle(ctx, 'A 型護岸立面展開圖', (x0 + x1) / 2, elevTitleY, 16, pal);

      return { rightX: x1 + 220, bottomY: elevTitleY + 25 };
    }

    function drawStaggeredStonesInRect(ctx, x, y, w, h, pitchX, pitchY, pal) {
      const nRows = Math.max(2, Math.round(h / pitchY));
      const rowH = h / nRows;
      const nColsBase = Math.max(2, Math.round(w / pitchX));
      const colW = w / nColsBase;

      for (let r = 0; r < nRows; r++) {
        const isOdd = (r % 2 === 1);
        const cy = y + (r + 0.5) * rowH;
        const nCols = isOdd ? nColsBase + 1 : nColsBase;
        for (let c = 0; c < nCols; c++) {
          let cx = isOdd ? x + c * colW : x + (c + 0.5) * colW;
          let rx = colW * 0.45;
          if (isOdd && c === 0) {
            cx = x + colW * 0.25;
            rx = colW * 0.22;
          } else if (isOdd && c === nCols - 1) {
            cx = x + w - colW * 0.25;
            rx = colW * 0.22;
          }
          drawOrientedBoulder(ctx, cx, cy, rx, rowH * 0.44, 1, 0, 0, 1, r * 29 + c * 13 + 7, pal, 'GRID_STONE');
        }
      }
    }

    // =========================================================================
    // 7. MAIN RENDER ENGINE & LIVE FORMULA SIDEBAR UPDATER
    // =========================================================================
    function updateSidebarLiveFormulas(p) {
      const tagEl = document.getElementById('stat_H_tag');
      if (tagEl) tagEl.textContent = `H = ${p.H_m.toFixed(2)} m (${p.H_cm}cm)`;
      const cEl = document.getElementById('stat_conc_val');
      if (cEl) cEl.textContent = `${p.q_conc.toFixed(2)} M³`;
      const fEl = document.getElementById('stat_form_val');
      if (fEl) fEl.textContent = `${p.q_form.toFixed(2)} M²`;
      const sEl = document.getElementById('stat_stone_val');
      if (sEl) sEl.textContent = `${p.q_stone.toFixed(2)} M²`;
      const rEl = document.getElementById('stat_rebar_val');
      if (rEl) rEl.textContent = `${p.q_rebar.toFixed(2)} kg`;

      // Update standard height button highlights
      [2.00, 4.50, 5.00, 5.50, 6.00, 7.00].forEach(hVal => {
        const btn = document.getElementById('btn-h-' + Math.round(hVal * 100));
        if (!btn) return;
        const active = Math.abs(p.H_m - hVal) < 0.05;
        btn.className = active
          ? 'py-1.5 rounded text-[11px] font-bold mono bg-sky-500/25 border border-sky-400 text-sky-200 shadow'
          : 'py-1.5 rounded text-[11px] font-bold mono bg-slate-800 border border-slate-700 text-slate-300 hover:border-sky-500';
      });
    }

    function renderAll() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      const pal = getPalette();
      const p = getParams();

      updateSidebarLiveFormulas(p);
      document.getElementById('zoom-indicator').textContent = `${Math.round(viewCam.scale * 100)}%`;

      dxfEntities = [];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(viewCam.offsetX, viewCam.offsetY);
      ctx.scale(viewCam.scale, viewCam.scale);

      const sSec = 0.44; // Scale for Cross-Section View

      if (currentView === 'SECTION_FORMULA') {
        const bSec = drawCrossSectionView(ctx, 430, 15, sSec, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 55, bSec.bottomY + 42, p, pal);
      } else if (currentView === 'PLAN_ELEV') {
        const bPlan = drawPlanAndElevationViews(ctx, 60, 15, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 60, bPlan.bottomY + 42, p, pal);
      } else {
        // 'ALL' Full Standard Layout (Dynamic Bounding-Box Protected):
        // - Top-Left: A 型護岸橫斷面施工詳圖 (Terrain lines stripped!)
        // - Top-Right: A 型護岸平面圖 + A 型護岸立面展開圖 (1:1 Vertically Aligned!)
        // - Bottom Full-Width: 圖面標註數字顯式計算式表 + 當前高度鋼筋彎折形狀明細
        const secCenterX = 435;
        const bSec = drawCrossSectionView(ctx, secCenterX, 15, sSec, p, pal);

        const rightColX = Math.max(820, bSec.rightX + 45);
        const bPlanElev = drawPlanAndElevationViews(ctx, rightColX, 15, p, pal);

        const bottomTableY = Math.max(bSec.bottomY, bPlanElev.bottomY) + 48;
        drawExplicitFormulaTableOnCanvas(ctx, 55, bottomTableY, p, pal);
      }

      ctx.restore();
    }

    // =========================================================================
    // 8. UI ACTIONS, HEIGHT PRESETS & DXF / CSV EXPORTERS
    // =========================================================================
    function selectStdHeight(hMeters) {
      const row = STD_A_TABLE[hMeters];
      if (!row) return;
      document.getElementById('inp_H_cm').value = row.H_cm;
      document.getElementById('inp_b_cm').value = row.b_cm;
      document.getElementById('inp_B_cm').value = row.B_cm;
      renderAll();
    }

    function onCustomHChange() {
      const hCm = parseFloat(document.getElementById('inp_H_cm').value) || 500;
      const hM = +(hCm / 100).toFixed(2);
      if (STD_A_TABLE[hM]) {
        document.getElementById('inp_b_cm').value = STD_A_TABLE[hM].b_cm;
        document.getElementById('inp_B_cm').value = STD_A_TABLE[hM].B_cm;
      } else {
        // Explicit formula from table progression: b = 54 + 0.10*H_cm, B = 130 + 0.20*H_cm
        document.getElementById('inp_b_cm').value = Math.round(54 + 0.10 * hCm);
        document.getElementById('inp_B_cm').value = Math.round(130 + 0.20 * hCm);
      }
      renderAll();
    }

    function onParamChange() {
      // Lock camera view when editing parameters!
      renderAll();
    }

    function switchView(view) {
      currentView = view;
      const skillEl = document.getElementById('skillPanel');
      const tabs = {
        ALL: document.getElementById('tab-all'),
        SECTION_FORMULA: document.getElementById('tab-sec'),
        PLAN_ELEV: document.getElementById('tab-plan'),
        SKILL: document.getElementById('tab-skill')
      };
      Object.keys(tabs).forEach(k => {
        if (!tabs[k]) return;
        tabs[k].className = (k === view)
          ? 'px-3 py-1.5 rounded-md text-xs font-semibold transition-all bg-sky-600 text-white shadow'
          : 'px-3 py-1.5 rounded-md text-xs font-medium transition-all text-slate-400 hover:text-white';
      });
      if (view === 'SKILL') {
        skillEl.classList.remove('hidden');
      } else {
        skillEl.classList.add('hidden');
        fitViewToScreen();
      }
    }

    function toggleGhost() {
      showGhost = !showGhost;
      const btn = document.getElementById('btn-ghost');
      btn.className = showGhost
        ? 'px-2.5 py-1 rounded bg-sky-950/90 border border-sky-600/60 text-xs text-sky-300 flex items-center gap-1 transition'
        : 'px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-400 flex items-center gap-1 transition';
      btn.innerHTML = showGhost
        ? '<span>📏</span> <span>原圖基準虛線: 開啟</span>'
        : '<span>📏</span> <span>原圖基準虛線: 關閉</span>';
      renderAll();
    }

    function toggleTheme() {
      isDarkTheme = !isDarkTheme;
      document.getElementById('theme-label').textContent = isDarkTheme ? '深色 CAD 藍圖' : '白底工程出圖';
      renderAll();
    }

    function fitViewToScreen() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (currentView === 'SECTION_FORMULA') {
        viewCam.scale = Math.min(rect.width / 1320, rect.height / 780) * 0.93;
        viewCam.offsetX = Math.max(25, (rect.width - 1260 * viewCam.scale) / 2);
        viewCam.offsetY = 18;
      } else if (currentView === 'PLAN_ELEV') {
        viewCam.scale = Math.min(rect.width / 1320, rect.height / 860) * 0.92;
        viewCam.offsetX = Math.max(25, (rect.width - 1260 * viewCam.scale) / 2);
        viewCam.offsetY = 20;
      } else {
        viewCam.scale = Math.min(rect.width / 1460, rect.height / 940) * 0.94;
        viewCam.offsetX = Math.max(20, (rect.width - 1400 * viewCam.scale) / 2);
        viewCam.offsetY = 15;
      }
      renderAll();
    }

    function zoomByButton(factor) {
      const canvas = document.getElementById('cadCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
      viewCam.offsetX = cx - (cx - viewCam.offsetX) * (nextScale / viewCam.scale);
      viewCam.offsetY = cy - (cy - viewCam.offsetY) * (nextScale / viewCam.scale);
      viewCam.scale = nextScale;
      renderAll();
    }

    function buildStandardAutoCadDXF(entities) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const layerSet = new Set(['0', 'TEXT', 'DIM', 'REBAR', 'STONE']);
      const toAsciiLayer = (name) => String(name || '0').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || '0';
      const toCadAscii = (str) => {
        let out = '';
        const s = String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
        for (let i = 0; i < s.length; i++) {
          const c = s.charCodeAt(i);
          out += (c >= 32 && c <= 126) ? s[i] : ('\\U+' + c.toString(16).toUpperCase().padStart(4, '0'));
        }
        return out;
      };
      const expandPt = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };

      for (const e of entities) {
        layerSet.add(toAsciiLayer(e.layer));
        if (e.type === 'LINE') {
          expandPt(e.x1, e.y1); expandPt(e.x2, e.y2);
        } else if (e.type === 'CIRCLE') {
          expandPt(e.cx - e.r, e.cy - e.r); expandPt(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'TEXT') {
          expandPt(e.x, e.y);
          expandPt(e.x + String(e.str || '').length * (e.size || 10) * 0.8, e.y + (e.size || 10));
        }
      }
      if (!isFinite(minX)) { minX = 0; minY = -1200; maxX = 1600; maxY = 0; }
      const padX = (maxX - minX) * 0.08 + 20;
      const padY = (maxY - minY) * 0.08 + 20;
      minX -= padX; maxX += padX; minY -= padY; maxY += padY;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, vh = Math.max(200, maxY - minY);

      const lines = [];
      const pair = (code, val) => { lines.push(String(code).padStart(3, ' ')); lines.push(String(val)); };

      pair(0, 'SECTION'); pair(2, 'HEADER');
      pair(9, '$ACADVER'); pair(1, 'AC1009');
      pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pair(9, '$EXTMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4)); pair(30, '0.0');
      pair(9, '$EXTMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4)); pair(30, '0.0');
      pair(9, '$LIMMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4));
      pair(9, '$LIMMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4));
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'TABLES');
      pair(0, 'TABLE'); pair(2, 'VPORT'); pair(70, 1);
      pair(0, 'VPORT'); pair(2, '*ACTIVE'); pair(70, 0);
      pair(10, '0.0'); pair(20, '0.0'); pair(11, '1.0'); pair(21, '1.0');
      pair(12, cx.toFixed(4)); pair(22, cy.toFixed(4));
      pair(13, '0.0'); pair(23, '0.0'); pair(14, '1.0'); pair(24, '1.0');
      pair(15, '0.0'); pair(25, '0.0'); pair(16, '0.0'); pair(26, '0.0'); pair(36, '1.0');
      pair(17, '0.0'); pair(27, '0.0'); pair(37, '0.0');
      pair(40, vh.toFixed(4)); pair(41, '1.45'); pair(42, '50.0'); pair(43, '0.0'); pair(44, '0.0');
      pair(50, '0.0'); pair(51, '0.0'); pair(71, 0); pair(72, 100); pair(73, 1); pair(74, 1); pair(75, 0); pair(76, 0); pair(77, 0); pair(78, 0);
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, 1);
      pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, 64); pair(3, 'Solid line'); pair(72, 65); pair(73, 0); pair(40, '0.0');
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, layerSet.size);
      for (const lyr of layerSet) {
        const col = lyr.includes('DIM') ? 4 : (lyr.includes('REBAR') ? 6 : (lyr.includes('STONE') ? 30 : 7));
        pair(0, 'LAYER'); pair(2, lyr); pair(70, 64); pair(62, col); pair(6, 'CONTINUOUS');
      }
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'STYLE'); pair(70, 1);
      pair(0, 'STYLE'); pair(2, 'STANDARD'); pair(70, 0); pair(40, '0.0'); pair(41, '1.0'); pair(50, '0.0'); pair(71, 0); pair(42, '10.0'); pair(3, 'romans.shx'); pair(4, 'chineset.shx');
      pair(0, 'ENDTAB');
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'BLOCKS'); pair(0, 'ENDSEC');
      pair(0, 'SECTION'); pair(2, 'ENTITIES');

      for (const e of entities) {
        const lyr = toAsciiLayer(e.layer);
        if (e.type === 'LINE' && isFinite(e.x1) && isFinite(e.y1) && isFinite(e.x2) && isFinite(e.y2)) {
          pair(0, 'LINE'); pair(8, lyr); pair(10, e.x1.toFixed(4)); pair(20, e.y1.toFixed(4)); pair(30, '0.0'); pair(11, e.x2.toFixed(4)); pair(21, e.y2.toFixed(4)); pair(31, '0.0');
        } else if (e.type === 'CIRCLE' && isFinite(e.cx) && isFinite(e.cy) && isFinite(e.r) && e.r > 0) {
          pair(0, 'CIRCLE'); pair(8, lyr); pair(10, e.cx.toFixed(4)); pair(20, e.cy.toFixed(4)); pair(30, '0.0'); pair(40, e.r.toFixed(4));
        } else if (e.type === 'TEXT') {
          const cleanStr = toCadAscii(e.str);
          if (!cleanStr || !isFinite(e.x) || !isFinite(e.y)) continue;
          const h = Math.max(2.5, e.size || 9);
          pair(0, 'TEXT'); pair(8, lyr); pair(10, e.x.toFixed(4)); pair(20, (e.y - h * 0.35).toFixed(4)); pair(30, '0.0'); pair(40, h.toFixed(2)); pair(1, cleanStr); pair(7, 'STANDARD');
        }
      }
      pair(0, 'ENDSEC'); pair(0, 'EOF');
      return lines.join('\r\n') + '\r\n';
    }

    function exportDXF() {
      renderAll();
      const dxf = buildStandardAutoCadDXF(dxfEntities);
      const blob = new Blob([dxf], { type: 'text/plain;charset=ascii' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const p = getParams();
      a.download = `A型護岸標準圖_H${p.H_m.toFixed(2)}m_無地形線.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function exportCSV() {
      const p = getParams();
      const rows = [
        [`A 型護岸標準圖 - 圖面數字顯式列式與工作數量計算書 (當前高度 H = ${p.H_m.toFixed(2)}m)`],
        ['工作項目', '採用圖面標註數字之顯式列式', '單側每公尺數量', '單位'],
        ['結構用混凝土 (機拌210 kgf/cm²)', `'${p.formula_conc}`, p.q_conc.toFixed(2), 'M³'],
        ['場鑄結構混凝土用模板 (金屬模板,背撐鋼板)', `'${p.formula_form}`, p.q_form.toFixed(2), 'M²'],
        ['混凝土砌石 (長徑40~120cm)', `'${p.formula_stone}`, p.q_stone.toFixed(2), 'M²'],
        [`①號主筋 (19ø@${p.sp1}cm)`, `'${p.formula_r1}`, p.r1_wt.toFixed(2), 'kg'],
        [`②號橫筋 (13ø@${p.sp2}cm)`, `'${p.formula_r2}`, p.r2_wt.toFixed(2), 'kg'],
        ['鋼筋加工及組立合計', `'${p.formula_rebar}`, p.q_rebar.toFixed(2), 'kg'],
        ['生態護坡 (疏伐木利用)', `坡頂疏伐木立椿 L=${p.H_stake}cm`, (p.H_cm > 200 ? 1.00 : 0.00).toFixed(2), 'M'],
        ['牆底混凝土寬度 b', `'${p.formula_b}`, p.b_m.toFixed(2), 'M'],
        ['牆底總寬度 B', `'${p.formula_B}`, p.B_m.toFixed(2), 'M']
      ];

      const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `A型護岸顯式列式數量計算書_H${p.H_m.toFixed(2)}m.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function initInteractions() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        viewCam.isDragging = true;
        viewCam.dragStartX = e.clientX - viewCam.offsetX;
        viewCam.dragStartY = e.clientY - viewCam.offsetY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!viewCam.isDragging) return;
        viewCam.offsetX = e.clientX - viewCam.dragStartX;
        viewCam.offsetY = e.clientY - viewCam.dragStartY;
        renderAll();
      });

      window.addEventListener('mouseup', () => {
        viewCam.isDragging = false;
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
        viewCam.offsetX = mx - (mx - viewCam.offsetX) * (nextScale / viewCam.scale);
        viewCam.offsetY = my - (my - viewCam.offsetY) * (nextScale / viewCam.scale);
        viewCam.scale = nextScale;
        renderAll();
      }, { passive: false });

      window.addEventListener('resize', renderAll);
    }

    window.onload = function () {
      initInteractions();
      fitViewToScreen();
    };
  

  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }


  function __A(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  const __n = (k, d) => { const v = parseFloat(RR ? RR[k] : undefined); return Number.isFinite(v) ? v : d; };
  const __ell = (cx, cz, rx, rz, n) => Array.from({ length: n || 24 }, (_, i) => { const a = i / (n || 24) * 2 * Math.PI; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
  const __f = (v, d) => (+v).toFixed(d === undefined ? 2 : d);
  function setInputs(R, keys) { keys.forEach(k => { if (R && R[k] !== undefined && R[k] !== null && R[k] !== '') el('inp_' + k).value = String(R[k]); else el('inp_' + k).value = ''; }); }
  function sheet(fn, s, m) { O = []; const PAL = getPalette(), p = Object.assign({}, m.p, m.OV); fn(p, PAL); const sc = 1 / s; return O.map(o => { const q = Object.assign({}, o); if (q.p) q.p = q.p.map(([x, y]) => [x * sc, y * sc]); if (q.x !== undefined) { q.x *= sc; q.y *= sc; } if (q.r) q.r *= sc; if (q.h) q.h *= sc; return q; }); }
  const __def = (p, D) => { Object.keys(D).forEach(k => { p[k] = __n(k, D[k]); }); };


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

  return { model, prims };
})();
TCO_T['hc13'] = (function () {

  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };


    // =========================================================================
    // 1. ORIGINAL DXF BASELINE CONSTANTS & GLOBAL STATE (PURE ASCII IDENTIFIERS)
    // =========================================================================
    const ORIG_GEOCELL_REVETMENT = {
      N_up: 10,
      N_emb: 2,
      H_cm: 200,
      W1_cm: 160,
      W2_cm: 240,
      N_conc_cells: 2,
      d_cell: 20,
      h_cell: 20,
      s_step: 10,
      reinf_step: 3,
      L_reinf: 220,
      pin_cells: 2,
      L_panel: 6.10,
      W_panel: 2.44,
      L_pin: 60,
      L_tot_m: 25.0,
      L_draw_cm: 610,
      N_bay: 2
    };

    let currentView = 'ALL'; // 'ALL', 'PLAN_ELEV', 'SECTION_A', 'DETAILS_B_ISO', 'SPEC'
    let showGhost = false;
    let isDarkTheme = true;

    let viewCam = {
      scale: 0.65,
      offsetX: 25,
      offsetY: 14,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0
    };

    let dxfEntities = [];

    // =========================================================================
    // 2. PARAMETER READER & EXPLICIT FIGURE-NUMBER FORMULA ENGINE
    // =========================================================================
    function getParams() {
      const num = (id, def) => {
        const el = document.getElementById(id);
        if (!el) return def;
        const v = parseFloat(el.value);
        return isNaN(v) ? def : v;
      };

      const p = {
        N_up: Math.max(3, Math.min(20, Math.round(num('inp_N_up', 10)))),
        N_emb: Math.max(1, Math.min(5, Math.round(num('inp_N_emb', 2)))),
        H_cm: Math.max(60, Math.min(400, num('inp_H_cm', 200))),
        W1_cm: Math.max(80, num('inp_W1_cm', 160)),
        W2_cm: Math.max(100, num('inp_W2_cm', 240)),
        N_conc_cells: Math.max(0, Math.min(4, Math.round(num('inp_N_conc_cells', 2)))),
        d_cell: Math.max(10, num('inp_d_cell', 20)),
        h_cell: Math.max(10, num('inp_h_cell', 20)),
        s_step: Math.max(5, num('inp_s_step', 10)),
        reinf_step: Math.max(1, Math.round(num('inp_reinf_step', 3))),
        L_reinf: Math.max(80, num('inp_L_reinf', 220)),
        pin_cells: Math.max(1, Math.round(num('inp_pin_cells', 2))),
        L_panel: Math.max(2.0, num('inp_L_panel', 6.10)),
        W_panel: Math.max(1.0, num('inp_W_panel', 2.44)),
        L_pin: Math.max(30, num('inp_L_pin', 60)),
        L_tot_m: Math.max(1.0, num('inp_L_tot_m', 25.0)),
        L_draw_cm: Math.max(200, num('inp_L_draw_cm', 610)),
        N_bay: Math.max(1, Math.min(8, Math.round(num('inp_N_bay', 2))))
      };

      p.N_tot = p.N_up + p.N_emb; // 10 + 2 = 12 layers total
      p.H_tot_cm = p.N_tot * p.h_cell;
      p.n_slope = +(p.s_step / p.h_cell).toFixed(2); // 10 / 20 = 0.50 (1 : 0.5)

      // Number of cells per layer in Upper Stem (W1) and Base (W2)
      p.nCells_W1 = Math.max(4, Math.round(p.W1_cm / p.d_cell)); // 160 / 20 = 8 cells
      p.nCells_W2 = Math.max(5, Math.round(p.W2_cm / p.d_cell)); // 240 / 20 = 12 cells

      const W1_m = +(p.W1_cm / 100).toFixed(2);
      const W2_m = +(p.W2_cm / 100).toFixed(2);
      const dcell_m = +(p.d_cell / 100).toFixed(2);
      const hcell_m = +(p.h_cell / 100).toFixed(2);
      const Lreinf_m = +(p.L_reinf / 100).toFixed(2);
      const H_m = +(p.H_cm / 100).toFixed(2);

      // 1. 蜂巢圍束網格鋪設面積 (M²/m):
      p.q_geocell_area = +((p.N_emb * W2_m + p.N_up * W1_m) * 1.0).toFixed(2);
      p.formula_geocell_area = `[${p.N_emb}層基礎*(W2=${W2_m.toFixed(2)}m) + ${p.N_up}層牆身*(W1=${W1_m.toFixed(2)}m)] * 1.00m`;

      // 2. 最外兩層蜂巢填充混凝土 (f'c ≧ 175 kg/cm²) 體積 (M³/m):
      const concWidthPerLayer_m = +(p.N_conc_cells * dcell_m).toFixed(2);
      p.q_conc_vol = +(p.N_tot * concWidthPerLayer_m * hcell_m * 1.0).toFixed(2);
      p.formula_conc_vol = `${p.N_tot}層 * (${p.N_conc_cells}格 * ${dcell_m.toFixed(2)}m * 高${hcell_m.toFixed(2)}m) * 1.00m`;

      // 3. 蜂巢網格填充碎石(粒徑≦75mm)或植生沃土 體積 (M³/m):
      const totalGeocellVol_m3 = +(p.q_geocell_area * hcell_m).toFixed(2);
      p.q_gravel_vol = Math.max(0, +(totalGeocellVol_m3 - p.q_conc_vol).toFixed(2));
      p.formula_gravel_vol = `[總網格面積 ${p.q_geocell_area.toFixed(2)}M² * 高${hcell_m.toFixed(2)}m] - 外側混凝土 ${p.q_conc_vol.toFixed(2)}M³`;

      // 4. 地工加勁材料鋪設面積 (M²/m):
      p.nReinfLayers = Math.max(1, Math.floor(p.N_tot / p.reinf_step));
      p.q_reinf_area = +(p.nReinfLayers * Lreinf_m * 1.0).toFixed(2);
      p.formula_reinf_area = `(${p.N_tot}層 / 每${p.reinf_step}層 = ${p.nReinfLayers}層加勁材) * 錨固長 ${Lreinf_m.toFixed(2)}m * 1.00m`;

      // 5. 底層地工保護毯面積 (詳圖B, 鋪設於基底 W2 下方):
      p.q_mat_area = +((W2_m + 0.20) * 1.0).toFixed(2);
      p.formula_mat_area = `(基礎寬 W2=${W2_m.toFixed(2)}m + 兩側預留 0.20m) * 1.00m`;

      // 6. J型錨碇鐵鉤釘 / 丁型固定鉤數量 (支/m, 間距以兩個網格為原則):
      const pinSpacing_m = +(p.pin_cells * dcell_m).toFixed(2);
      const pinsPerLayer = Math.max(2, Math.floor(Lreinf_m / pinSpacing_m));
      p.q_pin_cnt = +(p.nReinfLayers * pinsPerLayer * 1.0).toFixed(1);
      p.formula_pin_cnt = `${p.nReinfLayers}層加勁材 * [長${Lreinf_m.toFixed(2)}m / (${p.pin_cells}格*${dcell_m.toFixed(2)}m=${pinSpacing_m.toFixed(2)}m)] * 1.00m`;

      // 7. 垂直用 #3 竹節鋼筋固定 & 不鏽鋼自攻螺絲 (詳圖B):
      p.q_rebar_cnt = +(p.nCells_W1 * 1.25).toFixed(1);
      p.formula_rebar_cnt = `每層 ${p.nCells_W1}格 (W1=${p.W1_cm}cm/${p.d_cell}cm) * 1.25支/m (貫穿固定)`;

      // 8. 臨水面坡腳拋塊石消能區 & 背側顆粒性回填土:
      p.q_riprap_vol = +(0.5 * 1.20 * (p.N_emb * hcell_m * 1.5)).toFixed(2);
      p.formula_riprap_vol = `0.5 * 寬1.20m * 高${(p.N_emb * hcell_m * 1.5).toFixed(2)}m * 1.00m`;

      p.q_backfill_vol = +(0.5 * H_m * (H_m * 0.85)).toFixed(2);
      p.formula_backfill_vol = `0.5 * 高${H_m.toFixed(2)}m * 背填均寬${(H_m * 0.85).toFixed(2)}m * 1.00m`;

      return p;
    }

    // =========================================================================
    // 3. CAD PRIMITIVES & DXF RECORDING ENGINE
    // =========================================================================
    function getPalette() {
      if (isDarkTheme) {
        return {
          bg: '#0b1120',
          primaryLine: '#f8fafc',
          secondaryLine: '#94a3b8',
          cellOutline: '#facc15',
          cellSandHatch: '#d946ef',
          cellConcFill: 'rgba(56, 189, 248, 0.22)',
          cellGravelFill: 'rgba(217, 70, 239, 0.10)',
          reinfLine: '#fde047',
          pinLine: '#f43f5e',
          rebarLine: '#c084fc',
          stoneLine: '#fb923c',
          stoneFill: 'rgba(249, 115, 22, 0.22)',
          plantLine: '#4ade80',
          waterLine: '#38bdf8',
          dimLine: '#22d3ee',
          dimText: '#67e8f9',
          leaderLine: '#38bdf8',
          textMain: '#f8fafc',
          textSub: '#cbd5e1',
          titleCyan: '#22d3ee',
          ghostLine: 'rgba(244, 63, 94, 0.40)',
          tableBorder: '#64748b',
          tableHeaderBg: 'rgba(30, 41, 59, 0.90)'
        };
      } else {
        return {
          bg: '#ffffff',
          primaryLine: '#0f172a',
          secondaryLine: '#475569',
          cellOutline: '#854d0e',
          cellSandHatch: '#a21caf',
          cellConcFill: 'rgba(2, 132, 199, 0.20)',
          cellGravelFill: 'rgba(232, 121, 249, 0.14)',
          reinfLine: '#ca8a04',
          pinLine: '#e11d48',
          rebarLine: '#7e22ce',
          stoneLine: '#c2410c',
          stoneFill: 'rgba(253, 186, 116, 0.35)',
          plantLine: '#15803d',
          waterLine: '#0284c7',
          dimLine: '#0284c7',
          dimText: '#0f172a',
          leaderLine: '#0369a1',
          textMain: '#0f172a',
          textSub: '#334155',
          titleCyan: '#0369a1',
          ghostLine: 'rgba(225, 29, 72, 0.40)',
          tableBorder: '#1e293b',
          tableHeaderBg: 'rgba(241, 245, 249, 0.95)'
        };
      }
    }

    function cadLine(ctx, x1, y1, x2, y2, color, width = 1.35, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'LINE', x1, y1: -y1, x2, y2: -y2, layer });
    }

    function cadPoly(ctx, pts, color, width = 1.45, close = true, fill = null, dash = [], layer = '0') {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < pts.length - 1; i++) {
        dxfEntities.push({
          type: 'LINE',
          x1: pts[i][0], y1: -pts[i][1],
          x2: pts[i + 1][0], y2: -pts[i + 1][1],
          layer
        });
      }
      if (close) {
        const last = pts[pts.length - 1];
        dxfEntities.push({
          type: 'LINE',
          x1: last[0], y1: -last[1],
          x2: pts[0][0], y2: -pts[0][1],
          layer
        });
      }
    }

    function cadCircle(ctx, cx, cy, r, color, width = 1.3, fill = null, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'CIRCLE', cx, cy: -cy, r, layer });
    }

    function cadText(ctx, str, x, y, size = 12, color = '#f8fafc', align = 'left', weight = 'normal', angleDeg = 0, layer = 'TEXT') {
      ctx.save();
      ctx.translate(x, y);
      if (angleDeg !== 0) ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.font = `${weight} ${size}px "Inter", "Microsoft JhengHei", serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, 0, 0);
      ctx.restore();
      dxfEntities.push({ type: 'TEXT', str: String(str), x, y: -y, size: size * 0.75, layer });
    }

    function cadLeaderDot(ctx, tx, ty, kx, ky, ex, ey, lines, pal, useDot = true, fontSize = 11.5) {
      cadLine(ctx, tx, ty, kx, ky, pal.leaderLine, 1.15, [], 'LEADER');
      cadLine(ctx, kx, ky, ex, ey, pal.leaderLine, 1.15, [], 'LEADER');

      if (useDot) {
        cadCircle(ctx, tx, ty, 2.3, pal.leaderLine, 1.0, pal.leaderLine, [], 'LEADER_DOT');
      } else {
        const dx = tx - kx, dy = ty - ky;
        const L = Math.hypot(dx, dy) || 1;
        const ux = dx / L, uy = dy / L;
        const nx = -uy, ny = ux;
        ctx.save();
        ctx.fillStyle = pal.leaderLine;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - ux * 7 + nx * 2.3, ty - uy * 7 + ny * 2.3);
        ctx.lineTo(tx - ux * 7 - nx * 2.3, ty - uy * 7 - ny * 2.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const align = ex >= kx ? 'left' : 'right';
      const pad = ex >= kx ? 5 : -5;
      const arr = Array.isArray(lines) ? lines : [lines];
      arr.forEach((ln, idx) => {
        const yOff = (idx - (arr.length - 1) / 2) * (fontSize + 4);
        cadText(ctx, ln, ex + pad, ey + yOff, fontSize, pal.titleCyan, align, '600', 0, 'TEXT');
      });
    }

    function cadDim(ctx, x1, y1, x2, y2, offset, labelStr, pal, fontSize = 11.5) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      if (L < 1e-3) return;
      const ux = dx / L, uy = dy / L;
      const sign = offset >= 0 ? 1 : -1;
      const nx = -uy * sign, ny = ux * sign;
      const absOff = Math.abs(offset);
      const gap = 4.5;
      const extOver = 5;

      const sx1 = x1 + nx * gap, sy1 = y1 + ny * gap;
      const ex1 = x1 + nx * (absOff + extOver), ey1 = y1 + ny * (absOff + extOver);
      const sx2 = x2 + nx * gap, sy2 = y2 + ny * gap;
      const ex2 = x2 + nx * (absOff + extOver), ey2 = y2 + ny * (absOff + extOver);

      const dx1 = x1 + nx * absOff, dy1 = y1 + ny * absOff;
      const dx2 = x2 + nx * absOff, dy2 = y2 + ny * absOff;

      if (absOff > 3) {
        cadLine(ctx, sx1, sy1, ex1, ey1, pal.dimLine, 0.95, [], 'DIM');
        cadLine(ctx, sx2, sy2, ex2, ey2, pal.dimLine, 0.95, [], 'DIM');
      }

      const mx = (dx1 + dx2) / 2, my = (dy1 + dy2) / 2;
      const textGap = Math.max(String(labelStr).length * fontSize * 0.62 + 8, 22);

      if (L > textGap + 12) {
        cadLine(ctx, dx1, dy1, mx - ux * (textGap / 2), my - uy * (textGap / 2), pal.dimLine, 1.05, [], 'DIM');
        cadLine(ctx, mx + ux * (textGap / 2), my + uy * (textGap / 2), dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      } else {
        cadLine(ctx, dx1, dy1, dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      }

      const aL = Math.min(6.0, L * 0.25), aW = 1.9;
      ctx.save();
      ctx.fillStyle = pal.dimLine;
      ctx.beginPath();
      ctx.moveTo(dx1, dy1);
      ctx.lineTo(dx1 + ux * aL + nx * aW, dy1 + uy * aL + ny * aW);
      ctx.lineTo(dx1 + ux * aL - nx * aW, dy1 + uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dx2, dy2);
      ctx.lineTo(dx2 - ux * aL + nx * aW, dy2 - uy * aL + ny * aW);
      ctx.lineTo(dx2 - ux * aL - nx * aW, dy2 - uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      cadText(ctx, labelStr, mx, my - 2, fontSize, pal.dimText, 'center', '600', angle, 'DIM_TEXT');
    }

    // Helper: Draw a single Geocell Box with AR-SAND / Concrete stipple (matching DXF A97A..ABD5)
    function drawSingleGeocellBox(ctx, x, y, w, h, isConcrete, pal, layer = 'GEOCELL') {
      const fillCol = isConcrete ? pal.cellConcFill : pal.cellGravelFill;
      cadPoly(ctx, [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h]
      ], pal.cellOutline, 1.25, true, fillCol, [], layer);

      // Stipple dots inside cell (AR-SAND / AR-CONC)
      const nDotsX = Math.max(2, Math.round(w / 6));
      const nDotsY = Math.max(2, Math.round(h / 6));
      for (let r = 0; r < nDotsY; r++) {
        for (let c = 0; c < nDotsX; c++) {
          const dx = x + (c + 0.5 + ((r % 2) * 0.2 - 0.1)) * (w / nDotsX);
          const dy = y + (r + 0.5) * (h / nDotsY);
          cadCircle(ctx, dx, dy, isConcrete ? 0.9 : 0.7, pal.cellSandHatch, 0.7, pal.cellSandHatch, [], 'CELL_HATCH');
        }
      }
    }

    // Helper: Draw Plant/Bush Symbol on Geocell Steps & Crest (matching DXF Block `123`)
    function drawPlantBush(ctx, x, y, scale, pal) {
      const s = scale;
      cadPoly(ctx, [[x, y], [x - 5 * s, y - 9 * s], [x - 2 * s, y - 4 * s]], pal.plantLine, 1.05, false, null, [], 'PLANT');
      cadPoly(ctx, [[x, y], [x - 1 * s, y - 13 * s], [x + 1.5 * s, y - 5 * s]], pal.plantLine, 1.05, false, null, [], 'PLANT');
      cadPoly(ctx, [[x, y], [x + 5 * s, y - 10 * s], [x + 2 * s, y - 3 * s]], pal.plantLine, 1.05, false, null, [], 'PLANT');
    }

    // Helper: Draw Section Callout Bubble (e.g. `1 / A` or `2 / A`, matching DXF BB74..BB77 & BBDB..BBDE)
    function drawCalloutBubble(ctx, cx, cy, topStr, botStr, pal) {
      const r = 13.5;
      cadCircle(ctx, cx, cy, r, pal.cellOutline, 1.35, 'rgba(15, 23, 42, 0.85)', [], 'BUBBLE');
      cadLine(ctx, cx - r, cy, cx + r, cy, pal.cellOutline, 1.2, [], 'BUBBLE');
      cadText(ctx, topStr, cx, cy - r * 0.46, 10.5, pal.textMain, 'center', '700');
      cadText(ctx, botStr, cx, cy + r * 0.48, 10.5, pal.textMain, 'center', '700');
    }

    // =========================================================================
    // 4. VIEW 1: 斷面圖 (MAIN CROSS-SECTION VIEW OF STACKED GEOCELL REVETMENT)
    //    100% Faithful to DXF Model Space (X ≈ 2871..2929, Y ≈ 1922..1956):
    //    - Natural irregular terrain lines (ABE3 left bank, AD38 right bank) are 100% STRIPPED!
    //    - 2 Embedded Base Layers (width W2 = 12 cells) + N_up Upper Layers (width W1 = 8 cells, stepping back by s_step each layer)
    //    - Water level line ▽ on left stream side (AF32..AF35)
    //    - Toe Riprap Boulders (AE3E..AE6A) in front of the embedded base
    //    - Structural Granular Backfill (顆粒性回填土, AR-CONC hatch AD45) behind the stepped geocells
    //    - Yellow dashed Geotextile/Geogrid reinforcement layers (加勁材料)
    //    - Dashed yellow circle at top crest pointing to "詳圖A" (AD76, B031, B032)
    // =========================================================================
    function drawMainCrossSectionView(ctx, ox, topY, p, pal) {
      const cellW = 14.5;
      const cellH = 14.5 * (p.h_cell / p.d_cell);
      const stepX = cellW * (p.s_step / p.d_cell); // 0.5 * cellW setback per layer

      const nW2 = p.nCells_W2; // 12 cells in base
      const nW1 = p.nCells_W1; // 8 cells in upper wall

      const totalLayers = p.N_tot; // N_emb + N_up (2 + 10 = 12)
      const totalH_px = totalLayers * cellH;

      const xBaseLeft = ox + 110;
      const yBotBase = topY + Math.max(220, totalH_px + 75);
      const yBedLine = yBotBase - p.N_emb * cellH; // Top of the 2 embedded base layers
      const yTopCrest = yBotBase - totalH_px;

      // 0. Symbol Legend Box on Left (符號說明：W1 護岸寬度 / W2 基礎寬度 / H 護岸設計高度, matching DXF CD5B)
      const legX = ox + 5;
      const legY = topY + 12;
      cadPoly(ctx, [
        [legX, legY],
        [legX + 185, legY],
        [legX + 185, legY + 76],
        [legX, legY + 76]
      ], pal.tableBorder, 1.1, true, 'rgba(15, 23, 42, 0.80)', [], 'LEGEND_BOX');
      cadText(ctx, '符號說明：', legX + 10, legY + 15, 11.5, pal.textMain, 'left', '700');
      cadText(ctx, `W1 護岸寬度 (${p.W1_cm}cm)`, legX + 14, legY + 34, 10.8, pal.titleCyan, 'left', '600');
      cadText(ctx, `W2 基礎寬度 (${p.W2_cm}cm)`, legX + 14, legY + 51, 10.8, pal.titleCyan, 'left', '600');
      cadText(ctx, `H  護岸設計高度 (${p.H_cm}cm ≦ 4m)`, legX + 14, legY + 67, 10.8, pal.titleCyan, 'left', '600');

      // 1. Ghost Baseline (Original 12-Layer Profile)
      if (showGhost) {
        const gW2 = 12 * 14.5;
        const gW1 = 8 * 14.5;
        cadPoly(ctx, [
          [xBaseLeft, yBotBase],
          [xBaseLeft + gW2, yBotBase],
          [xBaseLeft + gW2, yBotBase - 2 * 14.5],
          [xBaseLeft + 2 * 14.5 + 9 * 7.25 + gW1, yBotBase - 12 * 14.5],
          [xBaseLeft + 2 * 14.5 + 9 * 7.25, yBotBase - 12 * 14.5],
          [xBaseLeft, yBotBase - 2 * 14.5]
        ], pal.ghostLine, 1.1, true, null, [4, 4], 'GHOST_SEC');
      }

      // 2. Draw Stacked Geocell Layers (from bottom r = 0 to top r = totalLayers - 1)
      let layerBounds = [];
      for (let r = 0; r < totalLayers; r++) {
        const isBaseLayer = (r < p.N_emb);
        const nCells = isBaseLayer ? nW2 : nW1;
        const rowY = yBotBase - (r + 1) * cellH;

        // In DXF: Base layers (r=0,1) start at xBaseLeft;
        // First upper layer (r=p.N_emb) steps in by 4*stepX, then each subsequent layer steps by stepX
        const rowLeftX = isBaseLayer
          ? xBaseLeft
          : (xBaseLeft + p.kStep0 * stepX + (r - p.N_emb) * stepX);
        const rowRightX = rowLeftX + nCells * cellW;
        layerBounds.push({ leftX: rowLeftX, rightX: rowRightX, topY: rowY, botY: rowY + cellH });

        for (let c = 0; c < nCells; c++) {
          const cx = rowLeftX + c * cellW;
          const isOuterConc = (c < p.N_conc_cells) || (r === 0);
          drawSingleGeocellBox(ctx, cx, rowY, cellW, cellH, isOuterConc, pal, 'SEC_GEOCELL');
        }

        // Plant bush on exposed step ledges
        if (r >= p.N_emb) {
          drawPlantBush(ctx, rowLeftX + stepX * 0.45, rowY, 0.55, pal);
        }

        // Horizontal Geogrid/Geotextile Reinforcement Layer (加勁材料) every `p.reinf_step` layers
        if ((r + 1) % p.reinf_step === 0 && r < totalLayers - 1) {
          const reinfLenPx = Math.max((nCells + 2) * cellW, (p.L_reinf / p.d_cell) * cellW);
          cadLine(ctx, rowLeftX, rowY - 1.2, rowLeftX + reinfLenPx, rowY - 1.2, pal.reinfLine, 1.8, [7, 4], 'SEC_REINF');
        }
      }

      const topLayer = layerBounds[layerBounds.length - 1];
      const botLayer = layerBounds[0];
      const topEmbLayer = layerBounds[p.N_emb - 1];

      // 3. Structural Granular Backfill Zone (顆粒性回填土, Clean structural wedge, natural terrain stripped!)
      const xBackBot = botLayer.rightX;
      const xBackTop = topLayer.rightX + 55;
      const backfillPts = [
        [topEmbLayer.rightX, yBedLine],
        [topLayer.rightX, yTopCrest],
        [xBackTop, yTopCrest],
        [xBackBot + 38, yBedLine]
      ];
      cadPoly(ctx, backfillPts, pal.secondaryLine, 1.3, true, 'rgba(148, 163, 184, 0.10)', [5, 4], 'BACKFILL_WEDGE');

      // AR-CONC / Gravel triangles & dots inside structural backfill zone (matching DXF AD45)
      for (let by = yTopCrest + 12; by < yBedLine - 8; by += 20) {
        const frac = (by - yTopCrest) / (yBedLine - yTopCrest);
        const minBx = topLayer.rightX + frac * (topEmbLayer.rightX - topLayer.rightX) + 8;
        const maxBx = xBackTop - frac * 12 - 8;
        for (let bx = minBx; bx < maxBx; bx += 22) {
          cadPoly(ctx, [[bx, by], [bx + 5, by - 4], [bx + 3, by + 3]], pal.secondaryLine, 0.85, true, null, [], 'AR_CONC');
          cadCircle(ctx, bx + 10, by - 2, 0.9, pal.secondaryLine, 0.8, pal.secondaryLine, [], 'AR_CONC_DOT');
        }
      }

      // Top Crest Plants (matching DXF AD46..AD6B)
      for (let px = topLayer.leftX + 12; px <= xBackTop - 8; px += 18) {
        drawPlantBush(ctx, px, yTopCrest, 0.72, pal);
      }

      // 4. Stream Water Level ▽ & Toe Riprap Boulders (matching DXF AF32..AF35 & AE3E..AE6A)
      const yWater = yBedLine - cellH * 1.45;
      const xWaterLeft = xBaseLeft - 72;
      const xWaterRight = layerBounds[p.N_emb + 1].leftX;
      cadLine(ctx, xWaterLeft, yWater, xWaterRight, yWater, pal.waterLine, 1.45, [], 'WATER_LINE');
      // Water Triangle ▽
      const wx = xWaterLeft + 24;
      cadPoly(ctx, [[wx - 6, yWater - 9], [wx + 6, yWater - 9], [wx, yWater]], pal.waterLine, 1.2, false, null, [], 'WATER_TRI');
      cadLine(ctx, wx - 8, yWater + 3.5, wx + 8, yWater + 3.5, pal.waterLine, 1.0);
      cadLine(ctx, wx - 5, yWater + 6.5, wx + 5, yWater + 6.5, pal.waterLine, 1.0);

      // Streambed Horizontal Line & Toe Riprap Boulders on the left of Upper Stem
      cadLine(ctx, xWaterLeft, yBedLine, xBaseLeft, yBedLine, pal.primaryLine, 1.5, [], 'STREAMBED');
      const ripLeftX = xBaseLeft - 32;
      const ripRightX = layerBounds[p.N_emb].leftX;
      const nRipCols = Math.max(4, Math.round((ripRightX - ripLeftX) / 14));
      const ripStep = (ripRightX - ripLeftX) / nRipCols;
      for (let row = 0; row < 2; row++) {
        for (let c = 0; c < nRipCols - row; c++) {
          const rx = ripLeftX + (c + 0.5 + row * 0.4) * ripStep;
          const ry = yBedLine - (row + 0.45) * 11;
          const pts = [];
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * Math.PI * 2;
            const jit = 0.85 + 0.18 * Math.sin(row * 13 + c * 7 + k * 2.1);
            pts.push([rx + Math.cos(a) * (ripStep * 0.46) * jit, ry + Math.sin(a) * 5.2 * jit]);
          }
          cadPoly(ctx, pts, pal.stoneLine, 1.1, true, pal.stoneFill, [], 'TOE_RIPRAP');
        }
      }

      // 5. Slope Triangle Indicator: 1 (vertical) : n (horizontal) on Upper Slope (matching DXF AE6B..AE6E)
      const midLayer = layerBounds[Math.floor(p.N_emb + p.N_up * 0.6)];
      const triX = midLayer.leftX - 18;
      const triY = midLayer.topY;
      const triH = 26;
      const triW = triH * p.n_slope;
      cadPoly(ctx, [
        [triX, triY],
        [triX, triY - triH],
        [triX + triW, triY - triH]
      ], pal.secondaryLine, 1.15, true, null, [], 'SLOPE_TRI');
      cadText(ctx, '1', triX - 8, triY - triH / 2, 11, pal.titleCyan, 'center', '700');
      cadText(ctx, `n(${p.n_slope})`, triX + triW / 2, triY - triH - 9, 10.5, pal.titleCyan, 'center', '700');

      // 6. Dashed Yellow Circle at Top Crest for "詳圖A" (matching DXF AD76, B031, B032)
      const cirX = topLayer.leftX + cellW * 1.2;
      const cirY = yTopCrest + cellH * 1.4;
      const cirR = cellW * 2.3;
      cadCircle(ctx, cirX, cirY, cirR, pal.reinfLine, 1.45, null, [6, 4], 'DETAIL_A_CIRCLE');
      cadLeaderDot(
        ctx,
        cirX - cirR * 0.65, cirY - cirR * 0.65,
        cirX - cirR - 14, yTopCrest - 26,
        cirX - cirR - 36, yTopCrest - 26,
        ['詳圖A'], pal, false, 12
      );

      // 7. All Dimensions on Cross-Section View (100% Matching DXF *D21 W2, *D22 H≦4m, *D23 W1):
      // (a) Top W1 (護岸寬度)
      cadDim(ctx, topLayer.leftX, yTopCrest, topLayer.rightX, yTopCrest, -22, `W1 (${p.W1_cm}cm)`, pal, 11.5);

      // (b) Bottom W2 (基礎寬度)
      cadDim(ctx, botLayer.leftX, yBotBase, botLayer.rightX, yBotBase, 22, `W2 (${p.W2_cm}cm)`, pal, 11.5);

      // (c) Right Vertical H ≦ 4m (護岸設計高度, from yBedLine to yTopCrest)
      const xDimH = xBackTop + 26;
      cadLine(ctx, topLayer.rightX + 4, yTopCrest, xDimH + 5, yTopCrest, pal.dimLine, 0.95);
      cadLine(ctx, topEmbLayer.rightX + 4, yBedLine, xDimH + 5, yBedLine, pal.dimLine, 0.95);
      cadDim(ctx, xDimH, yTopCrest, xDimH, yBedLine, 0, `H=${(p.H_cm / 100).toFixed(2)}m (≦4m)`, pal, 11.5);

      // 8. All Callout Leaders on Cross-Section View (100% Matching DXF AD77..AD78, AE9F..AEA0, B07D..B07E):
      // (1) 蜂巢填充碎石(粒徑≦75mm)，或於最外兩層蜂巢可填充混凝土(f'c≧175 kg/cm²)
      const targetCell = layerBounds[p.N_emb + 2];
      cadLeaderDot(
        ctx,
        targetCell.leftX + cellW * 0.5, targetCell.topY + cellH * 0.5,
        targetCell.leftX + cellW * 0.5, yTopCrest - 54,
        targetCell.leftX - 18, yTopCrest - 54,
        [
          '蜂巢填充碎石(粒徑≦75mm)，',
          `或於最外${p.N_conc_cells}層蜂巢可填充混凝`,
          '土(f\'c≧175 kg/cm²)'
        ],
        pal, true, 10.8
      );

      // (2) 顆粒性回填土
      cadLeaderDot(
        ctx,
        topLayer.rightX + 24, yTopCrest + 25,
        topLayer.rightX + 24, yTopCrest - 26,
        topLayer.rightX + 42, yTopCrest - 26,
        ['顆粒性回填土'], pal, true, 11.5
      );

      // (3) 加勁材料
      const reinfCallLayer = layerBounds[Math.min(layerBounds.length - 2, p.reinf_step * 2 - 1)];
      cadLeaderDot(
        ctx,
        reinfCallLayer.rightX + 18, reinfCallLayer.topY,
        xDimH - 8, reinfCallLayer.topY,
        xDimH + 12, reinfCallLayer.topY,
        ['加勁材料'], pal, true, 11.5
      );

      // Section Title with Double Underline: 斷面圖
      const secTitleX = (xBaseLeft + xBackTop) / 2;
      const secTitleY = yBotBase + 46;
      cadText(ctx, '斷面圖', secTitleX, secTitleY, 17.5, pal.titleCyan, 'center', '700', 0, 'TITLE');
      cadLine(ctx, secTitleX - 38, secTitleY + 11, secTitleX + 38, secTitleY + 11, pal.titleCyan, 1.5);
      cadLine(ctx, secTitleX - 38, secTitleY + 14.5, secTitleX + 38, secTitleY + 14.5, pal.titleCyan, 1.0);

      return {
        rightX: xDimH + 95,
        bottomY: secTitleY + 26
      };
    }

    // =========================================================================
    // 5. VIEW 2: 詳圖A — 蜂巢圍束網格堆疊及加勁材配置 (DETAIL A)
    //    100% Faithful to DXF Model Space (X ≈ 2870..2925, Y ≈ 1858..1888):
    //    - 4 Stepped Geocell Courses (each 8 cells wide, cell size 20cm x 20cm, step setback 10cm)
    //    - Slope triangle 1 : n on left
    //    - Yellow dashed Geogrid/Geotextile (加勁材料) at bottom of Course 1 and Course 4
    //    - J-shaped Anchor Pins (J型錨碇鐵鉤釘, AAA0 & AAA1) spaced every 2 cells!
    //    - Plants (`123`) on each 10cm exposed step ledge & top crest
    // =========================================================================
    function drawDetailAView(ctx, ox, topY, p, pal) {
      const nCourses = 4;
      const nCellsPerRow = 8;
      const cellW = 28;
      const cellH = 28 * (p.h_cell / p.d_cell);
      const stepX = cellW * (p.s_step / p.d_cell); // 10cm setback = 0.5 * cellW

      const x0 = ox + 85;
      const yBot = topY + 68 + nCourses * cellH;

      // Draw 4 stepped courses from bottom (r=0) to top (r=3)
      for (let r = 0; r < nCourses; r++) {
        const rx0 = x0 + r * stepX;
        const ry0 = yBot - (r + 1) * cellH;

        for (let c = 0; c < nCellsPerRow; c++) {
          const cx = rx0 + c * cellW;
          const isOuterConc = (c < p.N_conc_cells);
          drawSingleGeocellBox(ctx, cx, ry0, cellW, cellH, isOuterConc, pal, 'DETAIL_A_CELL');
        }

        // Plant bush on the left exposed step ledge of each course (matching DXF A9DA..A9E6)
        drawPlantBush(ctx, rx0 + stepX * 0.35, ry0, 0.85, pal);
        if (r === nCourses - 1) {
          drawPlantBush(ctx, rx0 + stepX * 1.45, ry0, 1.15, pal);
        }
      }

      // Yellow Dashed Reinforcement Layers (加勁材料) at top of Course 0 and top of Course 3 (matching DXF A9B9, A9BA)
      const yReinf1 = yBot - cellH;
      const xReinf1L = x0;
      const xReinf1R = x0 + nCellsPerRow * cellW;
      cadLine(ctx, xReinf1L, yReinf1, xReinf1R, yReinf1, pal.reinfLine, 2.0, [8, 4], 'DETAIL_A_REINF1');

      const yReinf2 = yBot - nCourses * cellH;
      const xReinf2L = x0 + (nCourses - 1) * stepX;
      const xReinf2R = xReinf2L + nCellsPerRow * cellW;
      cadLine(ctx, xReinf2L, yReinf2, xReinf2R, yReinf2, pal.reinfLine, 2.0, [8, 4], 'DETAIL_A_REINF2');

      // J-Shaped Anchor Pins (J型錨碇鐵鉤釘, matching DXF AAA0 & AAA1) spaced every `p.pin_cells` cells along yReinf1
      let secondPinX = x0 + 3 * cellW;
      for (let c = 1; c < nCellsPerRow; c += p.pin_cells) {
        const px = x0 + c * cellW + cellW * 0.25;
        if (c === 1 + p.pin_cells) secondPinX = px;
        // Draw J-hook pin (red/magenta heavy line with top 180-deg curved hook)
        cadPoly(ctx, [
          [px - 4, yReinf1 + 4],
          [px - 4, yReinf1 - 4],
          [px + 2, yReinf1 - 4],
          [px + 2, yReinf1 + cellH * 0.55]
        ], pal.pinLine, 2.0, false, null, [], 'J_ANCHOR_PIN');
      }

      // Slope Triangle 1 : n on Left of Detail A (matching DXF A9BB..A9BE)
      const triX = x0 + 0.5 * stepX;
      const triY = yBot - 2.2 * cellH;
      const triH = 26;
      const triW = triH * p.n_slope;
      cadPoly(ctx, [
        [triX, triY],
        [triX, triY - triH],
        [triX + triW, triY - triH]
      ], pal.secondaryLine, 1.2, true, null, [], 'DETAIL_A_SLOPE');
      cadText(ctx, '1', triX - 8, triY - triH / 2, 11, pal.titleCyan, 'center', '700');
      cadText(ctx, 'n', triX + triW / 2, triY - triH - 9, 11, pal.titleCyan, 'center', '700');

      // Dimensions on Detail A (matching DXF *D18 10cm, *D19 20cm, *D20 20cm):
      // 1) Top step setback: 10cm (*D18)
      const topCourseX = x0 + (nCourses - 1) * stepX;
      const prevCourseX = x0 + (nCourses - 2) * stepX;
      const yTopCourse = yBot - nCourses * cellH;
      cadLine(ctx, prevCourseX, yTopCourse + cellH, prevCourseX, yTopCourse - 24, pal.dimLine, 0.95);
      cadLine(ctx, topCourseX, yTopCourse, topCourseX, yTopCourse - 24, pal.dimLine, 0.95);
      cadDim(ctx, prevCourseX, yTopCourse - 16, topCourseX, yTopCourse - 16, 0, `${p.s_step}cm`, pal, 11);

      // 2) Left vertical single cell height: 20cm (*D19)
      cadDim(ctx, x0, yBot - cellH, x0, yBot, -24, `${p.h_cell}cm`, pal, 11);

      // 3) Bottom horizontal single cell width: 20cm (*D20)
      cadDim(ctx, x0, yBot, x0 + cellW, yBot, 20, `${p.d_cell}cm`, pal, 11);

      // Callout Leaders on Detail A (matching DXF D023..D024, AA97..AA98, AAA2..AAA3):
      // (a) Top-Right: 加勁材料
      cadLeaderDot(
        ctx,
        xReinf2R, yReinf2,
        xReinf2R + 18, yReinf2,
        xReinf2R + 28, yReinf2,
        ['加勁材料'], pal, false, 11.5
      );

      // (b) Bottom-Right: 加勁材料
      cadLeaderDot(
        ctx,
        xReinf1R, yReinf1,
        xReinf1R + 18, yReinf1,
        xReinf1R + 28, yReinf1,
        ['加勁材料'], pal, false, 11.5
      );

      // (c) Top Center Callout pointing to J-Pin:
      // "若採用地工加勁材時，加勁材與網格間以 J型錨碇鐵鉤釘固定，鐵鉤釘間距以兩個網格為原則，或依現地條件調整。"
      cadLeaderDot(
        ctx,
        secondPinX, yReinf1 - 4,
        secondPinX, yTopCourse - 42,
        secondPinX + 18, yTopCourse - 42,
        [
          '若採用地工加勁材時，加勁材與網格間以',
          `J型錨碇鐵鉤釘固定，鐵鉤釘間距以${p.pin_cells}個網`,
          '格為原則，或依現地條件調整。'
        ],
        pal, true, 10.8
      );

      // Title below Detail A: 詳圖A 蜂巢圍束網格堆疊及加勁材配置
      const titleY = yBot + 44;
      const titleX = x0 + (nCellsPerRow * cellW) / 2;
      cadText(ctx, '詳圖A  蜂巢圍束網格堆疊及加勁材配置', titleX, titleY, 15.5, pal.titleCyan, 'center', '700');
      cadLine(ctx, titleX - 145, titleY + 10, titleX + 145, titleY + 10, pal.titleCyan, 1.3);

      return {
        rightX: xReinf2R + 115,
        bottomY: titleY + 24
      };
    }

    // =========================================================================
    // 5B. NEW VIEW: 堆疊式蜂巢圍束網格護岸【平面圖】與【立面展開圖】(1:1 垂直對齊)
    //     - 平面圖 (Top): 呈現坡頂顆粒性回填土與植生帶、階梯退縮之蜂巢圍束網格層 (波浪蜂巢網目)、
    //                     J型錨碇鐵鉤釘點位、外側混凝土強化格、以及臨水面坡腳消能塊石帶
    //     - 立面展開圖 (Bottom, 1:1 垂直對齊): 呈現 N_up 層階梯式蜂巢網格立面、底部 N_emb 層基礎嵌入段(虛線)、
    //                     層間黃色虛線加勁材料、每隔2格之J型錨碇鉤釘、坡面植生草叢與坡腳塊石
    // =========================================================================
    function drawPlanAndElevationViews(ctx, ox, topY, p, pal) {
      const s = 0.72; // Scale for Plan & Elevation views
      const L_draw_cm = p.L_draw_cm;
      const N_bay = p.N_bay;
      const bayCm = +(L_draw_cm / N_bay).toFixed(0);

      const L_px = L_draw_cm * s;
      const bayPx = L_px / N_bay;

      const x0 = ox + 75;
      const x1 = x0 + L_px;

      // ---------------------------------------------------------------------
      // PART A: 堆疊式蜂巢圍束網格護岸【平面圖】 (TOP VIEW)
      // ---------------------------------------------------------------------
      const wBackfill = 42;
      const wTopCrest = Math.max(44, (p.W1_cm * 0.35) * s);
      const stepPlanH = Math.max(8.5, (p.s_step * 0.95) * s);
      const totalStepsH = (p.N_up - 1) * stepPlanH;
      const wRiprap = 34;

      const yPlan0 = topY + 46;                        // Top edge of backfill bank
      const yCrestBack = yPlan0 + wBackfill;           // Back edge of top geocell layer (W1)
      const yCrestFront = yCrestBack + wTopCrest;      // Front edge of top geocell layer
      const yToeFront = yCrestFront + totalStepsH;     // Front toe of lowest exposed geocell layer
      const yPlanBot = yToeFront + wRiprap;            // Outer edge of toe riprap in stream

      // Left & Right Z-Break Lines for Plan View
      const drawVertBreak = (bx, by1, by2) => {
        const bm = (by1 + by2) / 2;
        cadPoly(ctx, [
          [bx, by1 - 6],
          [bx, bm - 5],
          [bx - 4.5, bm - 2],
          [bx + 4.5, bm + 2],
          [bx, bm + 5],
          [bx, by2 + 6]
        ], pal.dimLine, 1.15, false, null, [], 'PLAN_BREAK');
      };
      drawVertBreak(x0, yPlan0, yPlanBot);
      drawVertBreak(x1, yPlan0, yPlanBot);

      // 1) Top Strip: Granular Backfill (顆粒性回填土) & Top Crest Plants
      cadPoly(ctx, [
        [x0, yPlan0],
        [x1, yPlan0],
        [x1, yCrestBack],
        [x0, yCrestBack]
      ], pal.secondaryLine, 1.2, true, 'rgba(148, 163, 184, 0.10)', [], 'PLAN_BACKFILL');

      for (let px = x0 + 18; px < x1 - 12; px += 28) {
        drawPlantBush(ctx, px, yPlan0 + wBackfill * 0.55, 0.75, pal);
        cadCircle(ctx, px + 12, yPlan0 + wBackfill * 0.75, 0.9, pal.secondaryLine, 0.8, pal.secondaryLine);
      }

      // 2) Top Geocell Crest Band (W1 exposed top cells with honeycomb cellular mesh)
      cadPoly(ctx, [
        [x0, yCrestBack],
        [x1, yCrestBack],
        [x1, yCrestFront],
        [x0, yCrestFront]
      ], pal.cellOutline, 1.4, true, pal.cellGravelFill, [], 'PLAN_CREST_W1');

      const cellPitchPx = Math.max(12, p.d_cell * s);
      const nColsPlan = Math.max(8, Math.round(L_px / cellPitchPx));
      const actualCellW = L_px / nColsPlan;
      const nRowsCrest = Math.max(2, Math.round(wTopCrest / (cellPitchPx * 0.75)));
      const rowCrestH = wTopCrest / nRowsCrest;

      // Draw authentic honeycomb cellular pattern in top W1 band
      for (let r = 0; r < nRowsCrest; r++) {
        const ry = yCrestBack + r * rowCrestH;
        const isOuterRow = (r >= nRowsCrest - Math.min(2, p.N_conc_cells));
        if (isOuterRow) {
          cadPoly(ctx, [
            [x0, ry],
            [x1, ry],
            [x1, ry + rowCrestH],
            [x0, ry + rowCrestH]
          ], pal.cellOutline, 0.9, true, pal.cellConcFill, [], 'PLAN_CONC_CELL');
        }
        // Corrugated honeycomb cell walls in plan
        for (let c = 0; c < nColsPlan; c++) {
          const cx = x0 + c * actualCellW;
          const stag = (r % 2 === 1) ? (actualCellW * 0.5) : 0;
          const hx = cx + stag;
          if (hx + actualCellW * 0.85 <= x1) {
            cadPoly(ctx, [
              [hx, ry + rowCrestH * 0.5],
              [hx + actualCellW * 0.22, ry + rowCrestH * 0.08],
              [hx + actualCellW * 0.63, ry + rowCrestH * 0.08],
              [hx + actualCellW * 0.85, ry + rowCrestH * 0.5],
              [hx + actualCellW * 0.63, ry + rowCrestH * 0.92],
              [hx + actualCellW * 0.22, ry + rowCrestH * 0.92]
            ], pal.cellOutline, 0.95, true, null, [], 'PLAN_HONEYCOMB_CELL');
          }
          // J-Anchor Pin dots (every p.pin_cells cells)
          if (r === 1 && c % p.pin_cells === 0) {
            cadCircle(ctx, cx + actualCellW * 0.5, ry + rowCrestH * 0.5, 1.8, pal.pinLine, 1.0, pal.pinLine, [], 'PLAN_J_PIN');
          }
        }
      }

      // 3) Stepped 1:n Geocell Slope Ledges (N_up - 1 exposed 10cm steps)
      for (let st = 0; st < p.N_up - 1; st++) {
        const sy0 = yCrestFront + st * stepPlanH;
        const sy1 = sy0 + stepPlanH;
        const isConc = (p.N_conc_cells > 0);
        cadPoly(ctx, [
          [x0, sy0],
          [x1, sy0],
          [x1, sy1],
          [x0, sy1]
        ], pal.cellOutline, 1.1, true, isConc ? pal.cellConcFill : pal.cellGravelFill, [], 'PLAN_STEP_LEDGE');

        for (let c = 1; c < nColsPlan; c++) {
          const cx = x0 + c * actualCellW;
          cadLine(ctx, cx, sy0, cx, sy1, pal.cellOutline, 0.8, [], 'PLAN_STEP_CELL');
        }
      }

      // 4) Stream-Side Toe Riprap Boulders Strip (坡腳消能塊石) & Flow Arrow
      cadPoly(ctx, [
        [x0, yToeFront],
        [x1, yToeFront],
        [x1, yPlanBot],
        [x0, yPlanBot]
      ], pal.secondaryLine, 1.2, true, 'rgba(14, 165, 233, 0.08)', [], 'PLAN_RIPRAP_ZONE');

      const nRipPlan = Math.max(12, Math.round(L_px / 18));
      const ripPlanStep = L_px / nRipPlan;
      for (let i = 0; i < nRipPlan; i++) {
        const rx = x0 + (i + 0.5) * ripPlanStep;
        const ry = yToeFront + (i % 2 === 0 ? 9 : 19);
        const pts = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          pts.push([rx + Math.cos(a) * (ripPlanStep * 0.42), ry + Math.sin(a) * 5.2]);
        }
        cadPoly(ctx, pts, pal.stoneLine, 1.0, true, pal.stoneFill, [], 'PLAN_RIPRAP');
      }

      // Flow Direction Arrow (流向 --->)
      const flowX = (x0 + x1) / 2;
      const flowY = yPlanBot + 16;
      cadLine(ctx, flowX - 38, flowY, flowX + 38, flowY, pal.waterLine, 1.6, [], 'FLOW_ARROW');
      cadLine(ctx, flowX + 38, flowY, flowX + 27, flowY - 4.5, pal.waterLine, 1.6, [], 'FLOW_ARROW');
      cadLine(ctx, flowX + 38, flowY, flowX + 27, flowY + 4.5, pal.waterLine, 1.6, [], 'FLOW_ARROW');
      cadText(ctx, '水流方向', flowX - 52, flowY, 11, pal.dimText, 'right', '700');

      // Bay Partition Lines & Top Dimensions on Plan View
      for (let b = 0; b < N_bay; b++) {
        const bxL = x0 + b * bayPx;
        if (b > 0) {
          cadLine(ctx, bxL, yPlan0, bxL, yPlanBot, pal.dimLine, 1.15, [6, 4], 'PLAN_BAY_JOINT');
        }
        cadDim(ctx, bxL, yPlan0, bxL + bayPx, yPlan0, -15, `${bayCm}cm`, pal, 10.5);
      }
      cadDim(ctx, x0, yPlan0, x1, yPlan0, -33, `L = ${L_draw_cm}cm (${N_bay}段分區・單組展開610cm)`, pal, 11);

      // Left Vertical Width Dimensions on Plan View
      cadDim(ctx, x0, yCrestBack, x0, yCrestFront, -22, `W1(${p.W1_cm})`, pal, 10);
      cadDim(ctx, x0, yCrestFront, x0, yToeFront, -22, `退縮坡`, pal, 9.5);

      // Right Side Labels on Plan View
      cadText(ctx, '← 顆粒性回填土與坡頂植生', x1 + 10, (yPlan0 + yCrestBack) / 2, 10.5, pal.textMain, 'left', '600');
      cadText(ctx, `← 頂層蜂巢網格 (W1=${p.W1_cm}cm) + J型錨碇鉤`, x1 + 10, (yCrestBack + yCrestFront) / 2, 10.5, pal.titleCyan, 'left', '600');
      cadText(ctx, `← 1:${p.n_slope} 階梯退縮蜂巢網格 (${p.N_up}層)`, x1 + 10, (yCrestFront + yToeFront) / 2, 10.5, pal.textMain, 'left', '600');
      cadText(ctx, '← 臨水面坡腳消能塊石', x1 + 10, (yToeFront + yPlanBot) / 2, 10.5, pal.stoneLine, 'left', '600');

      const planTitleY = yPlanBot + 34;
      cadText(ctx, '平面圖 (1:1垂直對齊)', (x0 + x1) / 2, planTitleY, 15.5, pal.titleCyan, 'center', '700');
      cadLine(ctx, (x0 + x1) / 2 - 75, planTitleY + 10, (x0 + x1) / 2 + 75, planTitleY + 10, pal.titleCyan, 1.3);

      // ---------------------------------------------------------------------
      // PART B: 堆疊式蜂巢圍束網格護岸【立面圖】 (FRONT ELEVATION - 1:1 ALIGNED)
      // ---------------------------------------------------------------------
      const yElevTop = planTitleY + 46;
      const layerH_px = Math.max(12.5, p.h_cell * s * 0.85);
      const hUpPx = p.N_up * layerH_px;
      const hEmbPx = p.N_emb * layerH_px;
      const yElevBed = yElevTop + hUpPx;
      const yElevBot = yElevBed + hEmbPx;

      // 1:1 Vertical Alignment Dashed Guides between Plan View and Elevation View
      for (let b = 0; b <= N_bay; b++) {
        const gx = x0 + b * bayPx;
        cadLine(ctx, gx, yPlanBot + 3, gx, yElevTop - 6, pal.secondaryLine, 0.85, [4, 5], 'ALIGN_GUIDE');
      }

      drawVertBreak(x0, yElevTop, yElevBot);
      drawVertBreak(x1, yElevTop, yElevBot);

      // 1) Draw All N_tot (N_up + N_emb) Stacked Geocell Courses in Elevation View
      for (let r = 0; r < p.N_tot; r++) {
        const ry0 = yElevBot - (r + 1) * layerH_px;
        const ry1 = ry0 + layerH_px;
        const isEmbedded = (r < p.N_emb);
        const stagX = (r % 2 === 1) ? (actualCellW * 0.5) : 0;

        // Course Horizontal Band
        cadPoly(ctx, [
          [x0, ry0],
          [x1, ry0],
          [x1, ry1],
          [x0, ry1]
        ], pal.cellOutline, isEmbedded ? 1.05 : 1.3, true, isEmbedded ? 'rgba(30, 41, 59, 0.35)' : pal.cellConcFill, isEmbedded ? [5, 3] : [], 'ELEV_COURSE');

        // Vertical Cell Seams & Stipple Dots along Course r
        for (let c = 0; c <= nColsPlan; c++) {
          const cx = x0 + c * actualCellW + stagX;
          if (cx > x0 + 2 && cx < x1 - 2) {
            cadLine(ctx, cx, ry0, cx, ry1, pal.cellOutline, isEmbedded ? 0.8 : 1.05, isEmbedded ? [3, 3] : [], 'ELEV_CELL_WALL');
            // Self-tapping screw / tie wire node at staggered joints
            if (!isEmbedded && (r + c) % 3 === 0) {
              cadCircle(ctx, cx, (ry0 + ry1) / 2, 1.3, pal.cellSandHatch, 0.8, pal.cellSandHatch);
            }
          }
        }

        // Geogrid / Geotextile Reinforcement Line (加勁材料) every p.reinf_step layers + J-Anchor Pins
        if ((r + 1) % p.reinf_step === 0 && r < p.N_tot - 1) {
          cadLine(ctx, x0, ry0, x1, ry0, pal.reinfLine, 1.85, [8, 4], 'ELEV_REINF');
          for (let c = 1; c < nColsPlan; c += p.pin_cells) {
            const px = x0 + c * actualCellW;
            if (px < x1 - 6) {
              cadLine(ctx, px, ry0 - 2, px, ry0 + layerH_px * 0.55, pal.pinLine, 1.6, [], 'ELEV_J_PIN');
            }
          }
        }

        // Exposed step vegetation bushes on upper courses
        if (!isEmbedded && r % 2 === 1) {
          for (let bx = x0 + 22 + r * 7; bx < x1 - 18; bx += 54) {
            drawPlantBush(ctx, bx, ry0, 0.52, pal);
          }
        }
      }

      // Top Crest Vegetation Bushes along yElevTop
      for (let px = x0 + 16; px < x1 - 12; px += 26) {
        drawPlantBush(ctx, px, yElevTop, 0.72, pal);
      }

      // 2) Streambed Line (設計溪床線) & Toe Riprap Boulders along yElevBed
      cadLine(ctx, x0 - 16, yElevBed, x1 + 16, yElevBed, pal.primaryLine, 1.6, [], 'ELEV_STREAMBED');
      for (let i = 0; i < nRipPlan; i++) {
        const rx = x0 + (i + 0.5) * ripPlanStep;
        const ry = yElevBed - 5.5;
        const pts = [];
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2;
          pts.push([rx + Math.cos(a) * (ripPlanStep * 0.44), ry + Math.sin(a) * 5.0]);
        }
        cadPoly(ctx, pts, pal.stoneLine, 1.05, true, pal.stoneFill, [], 'ELEV_RIPRAP');
      }

      // Vertical Bay Partition Lines on Elevation View
      for (let b = 1; b < N_bay; b++) {
        const bx = x0 + b * bayPx;
        cadLine(ctx, bx, yElevTop, bx, yElevBot, pal.dimLine, 1.2, [6, 4], 'ELEV_BAY_JOINT');
      }

      // Dimensions on Elevation View:
      // Left: H (exposed height) and Embedded depth
      cadDim(ctx, x0, yElevTop, x0, yElevBed, -22, `H=${(p.H_cm / 100).toFixed(2)}m`, pal, 10.5);
      cadDim(ctx, x0, yElevBed, x0, yElevBot, -22, `基礎${p.N_emb * p.h_cell}cm`, pal, 10);

      // Right Side Labels on Elevation View
      cadText(ctx, `← 地上蜂巢網格護岸 (${p.N_up}層, 每層高${p.h_cell}cm)`, x1 + 10, (yElevTop + yElevBed) / 2 - 8, 10.5, pal.titleCyan, 'left', '600');
      cadText(ctx, `← 每${p.reinf_step}層鋪設加勁材料 + J型錨碇鉤釘`, x1 + 10, (yElevTop + yElevBed) / 2 + 10, 10.5, pal.reinfLine, 'left', '600');
      cadText(ctx, `← 溪床下基礎嵌入段 (${p.N_emb}層, W2=${p.W2_cm}cm)`, x1 + 10, (yElevBed + yElevBot) / 2, 10.5, pal.textSub, 'left', '500');

      const elevTitleY = yElevBot + 30;
      cadText(ctx, '立面圖 (1:1垂直對齊)', (x0 + x1) / 2, elevTitleY, 15.5, pal.titleCyan, 'center', '700');
      cadLine(ctx, (x0 + x1) / 2 - 75, elevTitleY + 10, (x0 + x1) / 2 + 75, elevTitleY + 10, pal.titleCyan, 1.3);

      return {
        rightX: x1 + 245,
        bottomY: elevTitleY + 24
      };
    }

    // =========================================================================
    // 6. VIEW 3, 4 & 5: 詳圖B 搭接處詳圖 (1/A) + 丁型固定鉤詳圖 (2/A) + 蜂巢格網展開示意圖
    //    100% Exact Reconstruction of DXF Entities:
    //    - 詳圖B (`BB65`..`C451`): Corrugated 3D strips with curved arc bends, 2 yellow/red 'X' screws,
    //                             2 J-hook #3 rebar pins (`*X25` hatch), and bottom geotextile mat (`BB71`)
    //    - 丁型固定鉤詳圖 (`BB7F`..`BB8F`): Vertical shaft `L`, 45° top hook (`45°`), diagonal hatch (`*X26`)
    //    - 蜂巢格網展開示意圖 (`GIRL` Block `BD68`..`BFF7`): Authentic 3D sinusoidal/corrugated geocell strips
    //      formed by straight welded segments + curved tangent arcs + vertical cell walls (`h(深度)`),
    //      with `6.10m`, `2.44m`, `10cm`, `h(深度)` dimensions & "詳圖B" dashed circle (`BBA9`)
    // =========================================================================
    function drawRightDetailsCluster(ctx, ox, topY, p, pal) {
      // ---------------------------------------------------------------------
      // PART 1: 詳圖B 搭接處詳圖 (100% Matching DXF Entities BB65..C451)
      // ---------------------------------------------------------------------
      const bx0 = ox + 35;
      const by0 = topY + 22;

      // Helper to draw a 3D corrugated geocell strip segment in Detail B (with curved arc turns & vertical drop)
      const drawCorrugatedStrip3D = (ptsTop, dropH, fillCol) => {
        // Draw vertical front/side wall panels for each segment
        for (let i = 0; i < ptsTop.length - 1; i++) {
          const pA = ptsTop[i], pB = ptsTop[i + 1];
          cadPoly(ctx, [
            [pA[0], pA[1]],
            [pB[0], pB[1]],
            [pB[0], pB[1] + dropH],
            [pA[0], pA[1] + dropH]
          ], pal.primaryLine, 1.35, true, fillCol, [], 'DETAIL_B_WALL');
        }
      };

      const dropB = 42;
      const jLapX = bx0 + 188;
      const jLapY = by0 + 52;

      // Back corrugated strip (overlapping from left-back to right-front)
      const stripBack = [
        [jLapX - 58, jLapY - 12],
        [jLapX - 18, jLapY - 8],
        [jLapX, jLapY + 6],
        [jLapX + 46, jLapY + 10],
        [jLapX + 64, jLapY - 8],
        [jLapX + 98, jLapY - 4]
      ];
      drawCorrugatedStrip3D(stripBack, dropB, 'rgba(30, 41, 59, 0.55)');

      // Front corrugated strip (meeting at the lap joint `jLapX` and stepping forward)
      const stripFront = [
        [jLapX - 66, jLapY + 14],
        [jLapX - 24, jLapY + 18],
        [jLapX, jLapY + 6],
        [jLapX + 46, jLapY + 10],
        [jLapX + 68, jLapY + 26],
        [jLapX + 105, jLapY + 30]
      ];
      drawCorrugatedStrip3D(stripFront, dropB, 'rgba(14, 165, 233, 0.18)');

      // Bottom Geotextile Protection Mat (底層地工保護毯, yellow dashed line BB71)
      const matX1 = jLapX - 82, matY1 = jLapY + dropB + 26;
      const matX2 = jLapX + 122, matY2 = jLapY + dropB - 10;
      cadLine(ctx, matX1, matY1, matX2, matY2, pal.reinfLine, 2.0, [8, 4], 'PROTECTION_MAT');

      // Two Vertical #3 Rebar J-Hook Pins (垂直用#3竹節鋼筋固定, matching DXF C44A..C451)
      const drawDetailBRebar = (rx, ryTop, ryBot) => {
        // Vertical shaft + top J-hook + dashed hidden tip inside cell
        cadPoly(ctx, [
          [rx + 11, ryTop + 6],
          [rx + 3, ryTop - 3],
          [rx - 2, ryTop],
          [rx - 2, ryBot],
          [rx + 2, ryBot],
          [rx + 2, ryTop + 2],
          [rx + 9, ryTop + 8]
        ], pal.rebarLine, 1.35, true, 'rgba(192, 132, 252, 0.25)', [], 'DETAIL_B_REBAR');
      };
      drawDetailBRebar(jLapX - 42, jLapY - 6, jLapY + dropB + 28);
      drawDetailBRebar(jLapX + 15, jLapY + 8, jLapY + dropB + 32);

      // Two Stainless Steel Self-Tapping Screws (`X` inside yellow circle, matching DXF BB6B..BB6D & BB9B..BB9C)
      const screwX = jLapX + 2;
      const screwY1 = jLapY + 18;
      const screwY2 = jLapY + 33;
      [screwY1, screwY2].forEach((sy) => {
        cadCircle(ctx, screwX, sy, 4.0, pal.reinfLine, 1.2, '#0b1120', [], 'SCREW_CIRCLE');
        cadText(ctx, 'X', screwX, sy + 0.5, 8.2, pal.primaryLine, 'center', '700');
      });

      // Callout Leaders on Detail B (100% Matching DXF BBB9, BB7E, BB78):
      // 1) 兩件搭接用不鏽鋼自攻螺絲 (pointing to top screw)
      cadLeaderDot(
        ctx,
        screwX - 2, screwY1 - 2,
        jLapX - 38, by0 + 6,
        jLapX - 55, by0 + 6,
        ['兩件搭接用不鏽鋼自攻螺絲'], pal, false, 11.2
      );

      // 2) 垂直用#3竹節鋼筋固定 (pointing horizontally to left #3 rebar pin)
      cadLeaderDot(
        ctx,
        jLapX - 44, jLapY + 22,
        jLapX - 78, jLapY + 22,
        jLapX - 92, jLapY + 22,
        ['垂直用#3竹節鋼筋固定'], pal, false, 11.2
      );

      // 3) 底層地工保護毯 (pointing vertically down from dashed mat line)
      const matCallX = jLapX - 10;
      const matCallY = matY1 - ((matCallX - matX1) / (matX2 - matX1)) * (matY1 - matY2);
      cadLeaderDot(
        ctx,
        matCallX, matCallY + 2,
        matCallX, matY1 + 22,
        matCallX - 18, matY1 + 22,
        ['底層地工保護毯'], pal, false, 11.2
      );

      // Callout Bubble `1 / A` and Title "詳圖B 搭接處詳圖 (N.T.S)"
      const titleBY = matY1 + 52;
      drawCalloutBubble(ctx, bx0 + 95, titleBY, '1', 'A', pal);
      cadText(ctx, '詳圖B  搭接處詳圖 (N.T.S)', bx0 + 198, titleBY - 3, 14.5, pal.titleCyan, 'center', '700');
      cadLine(ctx, bx0 + 115, titleBY + 9, bx0 + 282, titleBY + 9, pal.titleCyan, 1.3);

      // ---------------------------------------------------------------------
      // PART 2: 丁型固定鉤詳圖 (Top-Right of Right Column, matching DXF BB7F..BB8F & *D27)
      // ---------------------------------------------------------------------
      const px0 = bx0 + 385;
      const pyTop = by0 + 14;
      const pinH = 115;
      const pyBot = pyTop + pinH;
      const pinShaftW = 5.5;

      // Vertical Shaft of J-Pin + Curved 180-deg Top Bend + 45° Hook Arm (matching DXF BB80..BB8F)
      cadPoly(ctx, [
        [px0, pyBot],
        [px0, pyTop + 10],
        [px0 + 4, pyTop + 4],
        [px0 + 12, pyTop + 4],
        [px0 + 35, pyTop + 27],
        [px0 + 31, pyTop + 31],
        [px0 + 10, pyTop + 10],
        [px0 + pinShaftW, pyTop + 13],
        [px0 + pinShaftW, pyBot]
      ], pal.pinLine, 1.65, true, 'rgba(244, 63, 94, 0.25)', [], 'J_PIN_DETAIL');

      for (let hy = pyTop + 18; hy < pyBot - 4; hy += 8.5) {
        cadLine(ctx, px0, hy, px0 + pinShaftW, hy - 5, pal.secondaryLine, 0.85);
      }

      // Left Vertical Length Dimension: L (*D27)
      cadDim(ctx, px0 - 18, pyTop + 4, px0 - 18, pyBot, 0, `L (${p.L_pin}cm)`, pal, 11);

      // 45° Angle Arc & Callout (matching DXF BB82, BB86, BB8A)
      cadText(ctx, '45°', px0 + 19, pyTop + 28, 10.5, pal.dimText, 'center', '700');

      drawCalloutBubble(ctx, px0 - 32, titleBY, '2', 'A', pal);
      cadText(ctx, '丁型固定鉤詳圖 (N.T.S)', px0 + 55, titleBY - 3, 14.5, pal.titleCyan, 'center', '700');
      cadLine(ctx, px0 - 14, titleBY + 9, px0 + 128, titleBY + 9, pal.titleCyan, 1.3);

      // ---------------------------------------------------------------------
      // PART 3: 蜂巢格網展開示意圖 (100% Authentic Reproduction of DXF `GIRL` Block BD68..BFF7!)
      //         - Built from 9 corrugated sinusoidal strips welded at staggered nodes
      //         - Each strip alternates between flat welded joints and curved open cells
      //         - Includes 3D vertical cell walls (`wallDrop` = h(深度)) on front/side edges & inside cells
      //         - Exact DXF dimensions: 2.44m (left), 6.10m (right), h(深度), 10cm, and "詳圖B" circle
      // ---------------------------------------------------------------------
      const gX0 = bx0 + 165;
      const gY0 = titleBY + 158;

      // Basis vectors matching DXF `GIRL` isometric orientation:
      // u-vector: along the 6.10m expansion direction (up-right ~17.1°)
      // v-vector: along the 2.44m width direction (up-left ~161°)
      const uX = 24.5, uY = -7.5;
      const vX = -21.0, vY = -7.2;
      const wallDrop = 13.5; // Vertical cell depth h(深度)

      const nStrips = 8; // 8 corrugated strips forming 4 rows of honeycomb cells along 6.10m
      const nHalfWaves = 8; // 4 full honeycomb cells along 2.44m width

      // Helper: map (uIndex, vIndex, zDrop) to screen coordinates
      const gPt = (u, v, z = 0) => [
        gX0 + u * uX + v * vX,
        gY0 + u * uY + v * vY + z
      ];

      // Generate each corrugated strip k (from back k = nStrips to front k = 0)
      // A geocell strip k oscillates between u = k and u = k + 0.72, with flat weld segments of width 0.28!
      const stripPolysTop = [];
      for (let k = 0; k <= nStrips; k++) {
        const pts = [];
        const isEvenStrip = (k % 2 === 0);
        for (let w = 0; w < nHalfWaves; w++) {
          const v0 = w;
          const vWeldEnd = w + 0.32;
          const vCurveMid = w + 0.66;
          const vNext = w + 1.0;

          const isHigh = ((w % 2 === 0) === isEvenStrip);
          const uCur = isHigh ? (k + 0.68) : k;
          const uNext = isHigh ? k : (k + 0.68);

          // Flat welded joint segment
          pts.push(gPt(uCur, v0, 0));
          pts.push(gPt(uCur, vWeldEnd, 0));
          // Smooth S-curve transition (approximating DXF ARC entities)
          pts.push(gPt(uCur * 0.75 + uNext * 0.25, w + 0.48, 0));
          pts.push(gPt(uCur * 0.25 + uNext * 0.75, w + 0.82, 0));
          if (w === nHalfWaves - 1) {
            pts.push(gPt(uNext, vNext, 0));
          }
        }
        stripPolysTop.push(pts);
      }

      // 1) Draw 3D Vertical Cell Walls from back to front so front walls naturally occlude back walls
      for (let k = nStrips; k >= 0; k--) {
        const topPts = stripPolysTop[k];
        const isFrontStrip = (k === 0);
        // Draw vertical ribbon wall for strip k
        for (let i = 0; i < topPts.length - 1; i++) {
          const pA = topPts[i];
          const pB = topPts[i + 1];
          const shade = isFrontStrip
            ? 'rgba(14, 165, 233, 0.28)'
            : (k % 2 === 0 ? 'rgba(30, 41, 59, 0.55)' : 'rgba(51, 65, 85, 0.42)');
          cadPoly(ctx, [
            [pA[0], pA[1]],
            [pB[0], pB[1]],
            [pB[0], pB[1] + wallDrop],
            [pA[0], pA[1] + wallDrop]
          ], pal.primaryLine, isFrontStrip ? 1.3 : 0.95, true, shade, [], 'GIRL_3D_WALL');
        }
      }

      // 2) Draw Top Edges of All Corrugated Honeycomb Strips crisply on top
      for (let k = 0; k <= nStrips; k++) {
        cadPoly(ctx, stripPolysTop[k], pal.primaryLine, 1.45, false, null, [], 'GIRL_TOP_RIM');
      }

      // 3) All Original DXF Dimensions & Callouts on `GIRL` Expanded Geocell View:
      // (a) Right-Bottom Aligned Dimension: 6.10m (*D28)
      const pRight0 = gPt(0, 0, wallDrop);
      const pRight1 = gPt(nStrips + 0.68, 0, wallDrop);
      cadDim(ctx, pRight0[0], pRight0[1], pRight1[0], pRight1[1], 22, `${p.L_panel.toFixed(2)}m`, pal, 11.5);

      // (b) Left-Bottom Aligned Dimension: 2.44m (*D29)
      const pLeft0 = gPt(0, nHalfWaves, wallDrop);
      const pLeft1 = gPt(0, 0, wallDrop);
      cadDim(ctx, pLeft0[0], pLeft0[1], pLeft1[0], pLeft1[1], 22, `${p.W_panel.toFixed(2)}m`, pal, 11.5);

      // (c) Leftmost Vertical Depth Dimension: h(深度) (DXF C4DF..C4E6)
      const pHTop = gPt(0, nHalfWaves, 0);
      const pHBot = gPt(0, nHalfWaves, wallDrop);
      cadLine(ctx, pHTop[0] - 3, pHTop[1], pHTop[0] - 26, pHTop[1], pal.dimLine, 0.95);
      cadLine(ctx, pHBot[0] - 3, pHBot[1], pHBot[0] - 26, pHBot[1], pal.dimLine, 0.95);
      cadDim(ctx, pHTop[0] - 20, pHTop[1], pHBot[0] - 20, pHBot[1], 0, `h(深度${p.h_cell}cm)`, pal, 10.5);

      // (d) Single Cell Opening Dimension: 10cm (*D30)
      const p10A = gPt(0, nHalfWaves - 1, 0);
      const p10B = gPt(0.68, nHalfWaves - 1, 0);
      cadDim(ctx, p10A[0], p10A[1], p10B[0], p10B[1], -16, `10cm`, pal, 10.5);

      // (e) Dashed Detail Circle at Front-Bottom Corner pointing to "詳圖B" (DXF BBA9, C410, BBBA)
      const [detBCx, detBCy] = gPt(0.2, 0.2, wallDrop * 0.5);
      cadCircle(ctx, detBCx, detBCy, 20, pal.reinfLine, 1.4, null, [5, 4], 'ISO_DETAIL_B_CIRCLE');
      cadLeaderDot(
        ctx,
        detBCx + 14, detBCy + 14,
        detBCx + 34, detBCy + 32,
        detBCx + 56, detBCy + 32,
        ['詳圖B'], pal, false, 11.5
      );

      const isoTitleY = detBCy + 62;
      const isoCenterX = gX0 + 25;
      cadText(ctx, '蜂巢格網展開示意圖 (N.T.S)', isoCenterX, isoTitleY, 15.5, pal.titleCyan, 'center', '700');
      cadLine(ctx, isoCenterX - 108, isoTitleY + 10, isoCenterX + 108, isoTitleY + 10, pal.titleCyan, 1.3);

      return {
        rightX: px0 + 150,
        bottomY: isoTitleY + 26
      };
    }

    // =========================================================================
    // 7. VIEW 6: EXPLICIT FIGURE-NUMBER QUANTITY TABLE ON CANVAS
    // =========================================================================
    function drawExplicitFormulaTableOnCanvas(ctx, ox, oy, p, pal) {
      cadText(
        ctx,
        `【堆疊式蜂巢圍束網格護岸 (圖號 0413-1) 每公尺數量計算式表 — 採用圖面標註數字顯式列式 (${p.N_tot}層・H=${(p.H_cm/100).toFixed(2)}m・全段=${p.L_tot_m.toFixed(1)}m)】`,
        ox, oy - 15, 13.5, pal.dimText, 'left', '700'
      );

      const colW = [225, 455, 82, 92, 52];
      const rowH = 26;
      const rows = [
        ['工程項目名稱 (依DXF圖面標註)', '採用圖面標註數字之顯式計算式 (每公尺單側基準)', '每m數量', `全段(${p.L_tot_m}m)`, '單位'],
        [`蜂巢圍束網格 (高h=${p.h_cell}cm, 格寬${p.d_cell}cm)`, p.formula_geocell_area, p.q_geocell_area.toFixed(2), (p.q_geocell_area * p.L_tot_m).toFixed(1), 'M²'],
        ['蜂巢填充碎石(粒徑≦75mm)或植生沃土', p.formula_gravel_vol, p.q_gravel_vol.toFixed(2), (p.q_gravel_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`最外${p.N_conc_cells}層蜂巢填充混凝土(f'c≧175kg/cm²)`, p.formula_conc_vol, p.q_conc_vol.toFixed(2), (p.q_conc_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`地工加勁材料 (每${p.reinf_step}層鋪設, 長${p.L_reinf}cm)`, p.formula_reinf_area, p.q_reinf_area.toFixed(2), (p.q_reinf_area * p.L_tot_m).toFixed(1), 'M²'],
        [`底層地工保護毯 (詳圖B, 基礎W2=${p.W2_cm}cm)`, p.formula_mat_area, p.q_mat_area.toFixed(2), (p.q_mat_area * p.L_tot_m).toFixed(1), 'M²'],
        [`J型錨碇鐵鉤釘 / 丁型固定鉤 (L=${p.L_pin}cm)`, p.formula_pin_cnt, p.q_pin_cnt.toFixed(1), (p.q_pin_cnt * p.L_tot_m).toFixed(0), '支'],
        ['垂直用 #3 竹節鋼筋固定 (詳圖B)', p.formula_rebar_cnt, p.q_rebar_cnt.toFixed(1), (p.q_rebar_cnt * p.L_tot_m).toFixed(0), '支'],
        ['臨水面坡腳基礎消能塊石', p.formula_riprap_vol, p.q_riprap_vol.toFixed(2), (p.q_riprap_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['背側顆粒性回填土 (非凝聚性砂質壤土)', p.formula_backfill_vol, p.q_backfill_vol.toFixed(2), (p.q_backfill_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rows.length * rowH;

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(ox, oy, totW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [ox, oy],
        [ox + totW, oy],
        [ox + totW, oy + totH],
        [ox, oy + totH]
      ], pal.primaryLine, 1.45, true, null, [], 'FORMULA_TABLE');

      for (let r = 1; r < rows.length; r++) {
        cadLine(ctx, ox, oy + r * rowH, ox + totW, oy + r * rowH, pal.tableBorder, 0.95);
      }

      let vx = ox;
      for (let c = 0; c < colW.length - 1; c++) {
        vx += colW[c];
        cadLine(ctx, vx, oy, vx, oy + totH, pal.tableBorder, 0.95);
      }

      rows.forEach((rData, rIdx) => {
        let cx = ox;
        const ry = oy + (rIdx + 0.5) * rowH;
        const isHeader = rIdx === 0;
        rData.forEach((cellStr, cIdx) => {
          const cw = colW[cIdx];
          const align = ((cIdx === 0 || cIdx === 1) && !isHeader) ? 'left' : 'center';
          const tx = align === 'left' ? cx + 8 : cx + cw / 2;
          const color = isHeader ? pal.textMain : (cIdx === 2 ? pal.dimText : (cIdx === 3 ? pal.cellOutline : pal.textSub));
          cadText(ctx, cellStr, tx, ry, isHeader ? 11.2 : 10.6, color, align, (isHeader || cIdx === 2 || cIdx === 3) ? '700' : '500');
          cx += cw;
        });
      });

      return { bottomY: oy + totH };
    }

    // =========================================================================
    // 8. MAIN RENDER ENGINE & LIVE UI UPDATER
    // =========================================================================
    function updateSidebarSummary(p) {
      document.getElementById('stat_tier_tag').textContent = `${p.N_tot}層・H=${(p.H_cm / 100).toFixed(2)}m`;
      document.getElementById('stat_geocell_m').textContent = `${p.q_geocell_area.toFixed(2)} M²/m`;
      document.getElementById('stat_fill_m').textContent = `${p.q_gravel_vol.toFixed(2)} + ${p.q_conc_vol.toFixed(2)} M³/m`;
      document.getElementById('stat_reinf_m').textContent = `${p.q_reinf_area.toFixed(2)} + ${p.q_mat_area.toFixed(2)} M²/m`;
      document.getElementById('stat_pin_m').textContent = `${p.q_pin_cnt.toFixed(1)}支 + ${p.q_rebar_cnt.toFixed(1)}支/m`;
    }

    function renderAll() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      const pal = getPalette();
      const p = getParams();

      updateSidebarSummary(p);
      document.getElementById('zoom-indicator').textContent = `${Math.round(viewCam.scale * 100)}%`;

      dxfEntities = [];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(viewCam.offsetX, viewCam.offsetY);
      ctx.scale(viewCam.scale, viewCam.scale);

      if (currentView === 'PLAN_ELEV') {
        const bPE = drawPlanAndElevationViews(ctx, 50, 15, p, pal);
        const bRight = drawRightDetailsCluster(ctx, bPE.rightX + 20, 15, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 55, Math.max(bPE.bottomY, bRight.bottomY) + 42, p, pal);
      } else if (currentView === 'SECTION_A') {
        const bSec = drawMainCrossSectionView(ctx, 50, 15, p, pal);
        const bDetA = drawDetailAView(ctx, bSec.rightX + 35, 35, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 55, Math.max(bSec.bottomY, bDetA.bottomY) + 42, p, pal);
      } else if (currentView === 'DETAILS_B_ISO') {
        const bRight = drawRightDetailsCluster(ctx, 60, 15, p, pal);
        const bDetA = drawDetailAView(ctx, bRight.rightX + 45, 35, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 55, Math.max(bRight.bottomY, bDetA.bottomY) + 42, p, pal);
      } else {
        // 'ALL' Full Standard Sheet Layout:
        // - Left Column: 斷面圖 (已剔除自然地形線) + 詳圖A (蜂巢網格堆疊及加勁材配置)
        // - Middle Column: 平面圖 + 立面展開圖 (1:1 垂直對齊)
        // - Right Column: 詳圖B 搭接處詳圖 (1/A) + 丁型固定鉤詳圖 (2/A) + 原圖 GIRL 蜂巢格網展開示意圖 (6.10m x 2.44m)
        // - Bottom Full-Width: 圖面標註數字顯式計算式表
        const bSec = drawMainCrossSectionView(ctx, 35, 12, p, pal);
        const bDetA = drawDetailAView(ctx, 35, bSec.bottomY + 28, p, pal);

        const midColX = Math.max(bSec.rightX, bDetA.rightX) + 30;
        const bPE = drawPlanAndElevationViews(ctx, midColX, 12, p, pal);

        const rightColX = bPE.rightX + 25;
        const bRight = drawRightDetailsCluster(ctx, rightColX, 12, p, pal);

        const tableY = Math.max(bDetA.bottomY, bPE.bottomY, bRight.bottomY) + 45;
        drawExplicitFormulaTableOnCanvas(ctx, 45, tableY, p, pal);
      }

      ctx.restore();
    }

    // =========================================================================
    // 9. UI CONTROLS, AUTO-SYNC & DXF / CSV EXPORTERS
    // =========================================================================
    function onLayerChange() {
      const nUp = parseFloat(document.getElementById('inp_N_up').value) || 10;
      const hCell = parseFloat(document.getElementById('inp_h_cell').value) || 20;
      document.getElementById('inp_H_cm').value = Math.round(nUp * hCell);
      renderAll();
    }

    function onHeightInput() {
      const hCm = parseFloat(document.getElementById('inp_H_cm').value) || 200;
      const hCell = parseFloat(document.getElementById('inp_h_cell').value) || 20;
      document.getElementById('inp_N_up').value = Math.max(3, Math.min(20, Math.round(hCm / hCell)));
      renderAll();
    }

    function onCellSizeChange() {
      const nUp = parseFloat(document.getElementById('inp_N_up').value) || 10;
      const hCell = parseFloat(document.getElementById('inp_h_cell').value) || 20;
      document.getElementById('inp_H_cm').value = Math.round(nUp * hCell);
      renderAll();
    }

    function onParamChange() {
      renderAll();
    }

    function resetToOrig() {
      Object.keys(ORIG_GEOCELL_REVETMENT).forEach(k => {
        const el = document.getElementById('inp_' + k);
        if (el) el.value = ORIG_GEOCELL_REVETMENT[k];
      });
      renderAll();
    }

    function switchView(view) {
      currentView = view;
      const specEl = document.getElementById('specPanel');
      const tabs = {
        ALL: document.getElementById('tab-all'),
        PLAN_ELEV: document.getElementById('tab-plan-elev'),
        SECTION_A: document.getElementById('tab-sec'),
        DETAILS_B_ISO: document.getElementById('tab-det'),
        SPEC: document.getElementById('tab-spec')
      };
      Object.keys(tabs).forEach(k => {
        if (!tabs[k]) return;
        tabs[k].className = (k === view)
          ? 'px-3 py-1.5 rounded-md text-xs font-semibold transition-all bg-cyan-600 text-white shadow'
          : 'px-3 py-1.5 rounded-md text-xs font-medium transition-all text-slate-400 hover:text-white';
      });
      if (view === 'SPEC') {
        specEl.classList.remove('hidden');
      } else {
        specEl.classList.add('hidden');
        fitViewToScreen();
      }
    }

    function toggleGhost() {
      showGhost = !showGhost;
      const btn = document.getElementById('btn-ghost');
      btn.className = showGhost
        ? 'px-2.5 py-1 rounded bg-cyan-950/90 border border-cyan-600/60 text-xs text-cyan-300 flex items-center gap-1 transition'
        : 'px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-400 flex items-center gap-1 transition';
      btn.innerHTML = showGhost
        ? '<span>📏</span> <span>原圖基準虛線: 開啟</span>'
        : '<span>📏</span> <span>原圖基準虛線: 關閉</span>';
      renderAll();
    }

    function toggleTheme() {
      isDarkTheme = !isDarkTheme;
      document.getElementById('theme-label').textContent = isDarkTheme ? '深色 CAD 藍圖' : '白底工程出圖';
      renderAll();
    }

    function fitViewToScreen() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (currentView === 'PLAN_ELEV') {
        viewCam.scale = Math.min(rect.width / 1360, rect.height / 880) * 0.93;
        viewCam.offsetX = Math.max(20, (rect.width - 1280 * viewCam.scale) / 2);
        viewCam.offsetY = 16;
      } else if (currentView === 'SECTION_A') {
        viewCam.scale = Math.min(rect.width / 1280, rect.height / 860) * 0.93;
        viewCam.offsetX = Math.max(20, (rect.width - 1200 * viewCam.scale) / 2);
        viewCam.offsetY = 16;
      } else if (currentView === 'DETAILS_B_ISO') {
        viewCam.scale = Math.min(rect.width / 1320, rect.height / 880) * 0.93;
        viewCam.offsetX = Math.max(20, (rect.width - 1240 * viewCam.scale) / 2);
        viewCam.offsetY = 16;
      } else {
        viewCam.scale = Math.min(rect.width / 1920, rect.height / 1140) * 0.94;
        viewCam.offsetX = Math.max(16, (rect.width - 1860 * viewCam.scale) / 2);
        viewCam.offsetY = 14;
      }
      renderAll();
    }

    function zoomByButton(factor) {
      const canvas = document.getElementById('cadCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
      viewCam.offsetX = cx - (cx - viewCam.offsetX) * (nextScale / viewCam.scale);
      viewCam.offsetY = cy - (cy - viewCam.offsetY) * (nextScale / viewCam.scale);
      viewCam.scale = nextScale;
      renderAll();
    }

    function buildStandardAutoCadDXF(entities) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const layerSet = new Set(['0', 'TEXT', 'DIM', 'GEOCELL']);
      const toAsciiLayer = (name) => String(name || '0').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || '0';
      const toCadAscii = (str) => {
        let out = '';
        const s = String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
        for (let i = 0; i < s.length; i++) {
          const c = s.charCodeAt(i);
          out += (c >= 32 && c <= 126) ? s[i] : ('\\U+' + c.toString(16).toUpperCase().padStart(4, '0'));
        }
        return out;
      };
      const expandPt = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };

      for (const e of entities) {
        layerSet.add(toAsciiLayer(e.layer));
        if (e.type === 'LINE') {
          expandPt(e.x1, e.y1); expandPt(e.x2, e.y2);
        } else if (e.type === 'CIRCLE') {
          expandPt(e.cx - e.r, e.cy - e.r); expandPt(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'TEXT') {
          expandPt(e.x, e.y);
          expandPt(e.x + String(e.str || '').length * (e.size || 10) * 0.8, e.y + (e.size || 10));
        }
      }
      if (!isFinite(minX)) { minX = 0; minY = -1200; maxX = 1800; maxY = 0; }
      const padX = (maxX - minX) * 0.08 + 20;
      const padY = (maxY - minY) * 0.08 + 20;
      minX -= padX; maxX += padX; minY -= padY; maxY += padY;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, vh = Math.max(200, maxY - minY);

      const lines = [];
      const pair = (code, val) => { lines.push(String(code).padStart(3, ' ')); lines.push(String(val)); };

      pair(0, 'SECTION'); pair(2, 'HEADER');
      pair(9, '$ACADVER'); pair(1, 'AC1009');
      pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pair(9, '$EXTMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4)); pair(30, '0.0');
      pair(9, '$EXTMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4)); pair(30, '0.0');
      pair(9, '$LIMMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4));
      pair(9, '$LIMMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4));
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'TABLES');
      pair(0, 'TABLE'); pair(2, 'VPORT'); pair(70, 1);
      pair(0, 'VPORT'); pair(2, '*ACTIVE'); pair(70, 0);
      pair(10, '0.0'); pair(20, '0.0'); pair(11, '1.0'); pair(21, '1.0');
      pair(12, cx.toFixed(4)); pair(22, cy.toFixed(4));
      pair(13, '0.0'); pair(23, '0.0'); pair(14, '1.0'); pair(24, '1.0');
      pair(15, '0.0'); pair(25, '0.0'); pair(16, '0.0'); pair(26, '0.0'); pair(36, '1.0');
      pair(17, '0.0'); pair(27, '0.0'); pair(37, '0.0');
      pair(40, vh.toFixed(4)); pair(41, '1.45'); pair(42, '50.0'); pair(43, '0.0'); pair(44, '0.0');
      pair(50, '0.0'); pair(51, '0.0'); pair(71, 0); pair(72, 100); pair(73, 1); pair(74, 1); pair(75, 0); pair(76, 0); pair(77, 0); pair(78, 0);
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, 1);
      pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, 64); pair(3, 'Solid line'); pair(72, 65); pair(73, 0); pair(40, '0.0');
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, layerSet.size);
      for (const lyr of layerSet) {
        const col = lyr.includes('DIM') ? 4 : (lyr.includes('GEOCELL') ? 2 : (lyr.includes('PIN') ? 1 : 7));
        pair(0, 'LAYER'); pair(2, lyr); pair(70, 64); pair(62, col); pair(6, 'CONTINUOUS');
      }
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'STYLE'); pair(70, 1);
      pair(0, 'STYLE'); pair(2, 'STANDARD'); pair(70, 0); pair(40, '0.0'); pair(41, '1.0'); pair(50, '0.0'); pair(71, 0); pair(42, '10.0'); pair(3, 'romans.shx'); pair(4, 'chineset.shx');
      pair(0, 'ENDTAB');
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'BLOCKS'); pair(0, 'ENDSEC');
      pair(0, 'SECTION'); pair(2, 'ENTITIES');

      for (const e of entities) {
        const lyr = toAsciiLayer(e.layer);
        if (e.type === 'LINE' && isFinite(e.x1) && isFinite(e.y1) && isFinite(e.x2) && isFinite(e.y2)) {
          pair(0, 'LINE'); pair(8, lyr); pair(10, e.x1.toFixed(4)); pair(20, e.y1.toFixed(4)); pair(30, '0.0'); pair(11, e.x2.toFixed(4)); pair(21, e.y2.toFixed(4)); pair(31, '0.0');
        } else if (e.type === 'CIRCLE' && isFinite(e.cx) && isFinite(e.cy) && isFinite(e.r) && e.r > 0) {
          pair(0, 'CIRCLE'); pair(8, lyr); pair(10, e.cx.toFixed(4)); pair(20, e.cy.toFixed(4)); pair(30, '0.0'); pair(40, e.r.toFixed(4));
        } else if (e.type === 'TEXT') {
          const cleanStr = toCadAscii(e.str);
          if (!cleanStr || !isFinite(e.x) || !isFinite(e.y)) continue;
          const h = Math.max(2.5, e.size || 9);
          pair(0, 'TEXT'); pair(8, lyr); pair(10, e.x.toFixed(4)); pair(20, (e.y - h * 0.35).toFixed(4)); pair(30, '0.0'); pair(40, h.toFixed(2)); pair(1, cleanStr); pair(7, 'STANDARD');
        }
      }
      pair(0, 'ENDSEC'); pair(0, 'EOF');
      return lines.join('\r\n') + '\r\n';
    }

    function exportDXF() {
      renderAll();
      const dxf = buildStandardAutoCadDXF(dxfEntities);
      const blob = new Blob([dxf], { type: 'text/plain;charset=ascii' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const p = getParams();
      a.download = `堆疊式蜂巢圍束網格護岸_0413-1_${p.N_tot}層_H${p.H_cm}cm_無地形線.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function exportCSV() {
      const p = getParams();
      const rows = [
        [`堆疊式蜂巢圍束網格護岸標準圖 (圖號 0413-1 / ${p.N_tot}層・H=${(p.H_cm/100).toFixed(2)}m) - 圖面標註數字顯式列式數量計算書`],
        ['工程項目名稱', '採用圖面標註數字之顯式計算式 (每公尺單側)', '每公尺數量', `全段數量(${p.L_tot_m}m)`, '單位'],
        [`蜂巢圍束網格 (高h=${p.h_cell}cm, 格寬${p.d_cell}cm)`, `'${p.formula_geocell_area}`, p.q_geocell_area.toFixed(2), (p.q_geocell_area * p.L_tot_m).toFixed(1), 'M²'],
        ['蜂巢填充碎石(粒徑≦75mm)或植生沃土', `'${p.formula_gravel_vol}`, p.q_gravel_vol.toFixed(2), (p.q_gravel_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`最外${p.N_conc_cells}層蜂巢填充混凝土(f'c≧175kg/cm²)`, `'${p.formula_conc_vol}`, p.q_conc_vol.toFixed(2), (p.q_conc_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`地工加勁材料 (每${p.reinf_step}層鋪設, 長${p.L_reinf}cm)`, `'${p.formula_reinf_area}`, p.q_reinf_area.toFixed(2), (p.q_reinf_area * p.L_tot_m).toFixed(1), 'M²'],
        [`底層地工保護毯 (詳圖B, 基礎W2=${p.W2_cm}cm)`, `'${p.formula_mat_area}`, p.q_mat_area.toFixed(2), (p.q_mat_area * p.L_tot_m).toFixed(1), 'M²'],
        [`J型錨碇鐵鉤釘 / 丁型固定鉤 (L=${p.L_pin}cm)`, `'${p.formula_pin_cnt}`, p.q_pin_cnt.toFixed(1), (p.q_pin_cnt * p.L_tot_m).toFixed(0), '支'],
        ['垂直用 #3 竹節鋼筋固定 (詳圖B)', `'${p.formula_rebar_cnt}`, p.q_rebar_cnt.toFixed(1), (p.q_rebar_cnt * p.L_tot_m).toFixed(0), '支'],
        ['臨水面坡腳基礎消能塊石', `'${p.formula_riprap_vol}`, p.q_riprap_vol.toFixed(2), (p.q_riprap_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['背側顆粒性回填土 (非凝聚性砂質壤土)', `'${p.formula_backfill_vol}`, p.q_backfill_vol.toFixed(2), (p.q_backfill_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `堆疊式蜂巢圍束網格護岸顯式列式計算書_0413-1_${p.N_tot}層.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function initInteractions() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        viewCam.isDragging = true;
        viewCam.dragStartX = e.clientX - viewCam.offsetX;
        viewCam.dragStartY = e.clientY - viewCam.offsetY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!viewCam.isDragging) return;
        viewCam.offsetX = e.clientX - viewCam.dragStartX;
        viewCam.offsetY = e.clientY - viewCam.dragStartY;
        renderAll();
      });

      window.addEventListener('mouseup', () => {
        viewCam.isDragging = false;
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
        viewCam.offsetX = mx - (mx - viewCam.offsetX) * (nextScale / viewCam.scale);
        viewCam.offsetY = my - (my - viewCam.offsetY) * (nextScale / viewCam.scale);
        viewCam.scale = nextScale;
        renderAll();
      }, { passive: false });

      window.addEventListener('resize', renderAll);
    }

    window.onload = function () {
      initInteractions();
      fitViewToScreen();
    };
  

  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }


  function __A(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  const __n = (k, d) => { const v = parseFloat(RR ? RR[k] : undefined); return Number.isFinite(v) ? v : d; };
  const __ell = (cx, cz, rx, rz, n) => Array.from({ length: n || 24 }, (_, i) => { const a = i / (n || 24) * 2 * Math.PI; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
  const __f = (v, d) => (+v).toFixed(d === undefined ? 2 : d);
  function setInputs(R, keys) { keys.forEach(k => { if (R && R[k] !== undefined && R[k] !== null && R[k] !== '') el('inp_' + k).value = String(R[k]); else el('inp_' + k).value = ''; }); }
  function sheet(fn, s, m) { O = []; const PAL = getPalette(), p = Object.assign({}, m.p, m.OV); fn(p, PAL); const sc = 1 / s; return O.map(o => { const q = Object.assign({}, o); if (q.p) q.p = q.p.map(([x, y]) => [x * sc, y * sc]); if (q.x !== undefined) { q.x *= sc; q.y *= sc; } if (q.r) q.r *= sc; if (q.h) q.h *= sc; return q; }); }
  const __def = (p, D) => { Object.keys(D).forEach(k => { p[k] = __n(k, D[k]); }); };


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

  return { model, prims };
})();
TCO_T['coir'] = (function () {

  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };


    // =========================================================================
    // 1. ORIGINAL DXF BASELINE CONSTANTS & GLOBAL STATE (PURE ASCII IDENTIFIERS)
    // =========================================================================
    const ORIG_COIR_REVETMENT = {
      L1: 220,
      Lp: 145,
      d1: 15,
      S1: 100,
      L2: 175,
      d2: 10,
      S2: 150,
      N_rolls: 3,
      D_roll: 50,
      W_roll: 100,
      L_roll_m: 3.0,
      m_back: 3.0,
      W_rip: 95,
      L_elev: 240,
      L_tot_m: 30.0
    };

    let currentView = 'ALL'; // 'ALL', 'SECTION_DETAIL', 'ELEV_PLAN', 'SPEC'
    let showGhost = false;
    let isDarkTheme = true;

    let viewCam = {
      scale: 0.68,
      offsetX: 30,
      offsetY: 16,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0
    };

    let dxfEntities = [];

    // =========================================================================
    // 2. PARAMETER READER & EXPLICIT FIGURE-NUMBER FORMULA ENGINE
    // =========================================================================
    function getParams() {
      const num = (id, def) => {
        const el = document.getElementById(id);
        if (!el) return def;
        const v = parseFloat(el.value);
        return isNaN(v) ? def : v;
      };

      const p = {
        L1: Math.max(120, num('inp_L1', 220)),
        Lp: Math.max(60, num('inp_Lp', 145)),
        d1: Math.max(8, num('inp_d1', 15)),
        S1: Math.max(40, num('inp_S1', 100)),
        L2: Math.max(90, num('inp_L2', 175)),
        d2: Math.max(5, num('inp_d2', 10)),
        S2: Math.max(50, num('inp_S2', 150)),
        N_rolls: Math.max(1, Math.min(8, Math.round(num('inp_N_rolls', 3)))),
        D_roll: Math.max(25, num('inp_D_roll', 50)),
        W_roll: Math.max(40, num('inp_W_roll', 100)),
        L_roll_m: Math.max(1.0, num('inp_L_roll_m', 3.0)),
        m_back: Math.max(1.0, num('inp_m_back', 3.0)),
        W_rip: Math.max(40, num('inp_W_rip', 95)),
        L_elev: Math.max(120, num('inp_L_elev', 240)),
        L_tot_m: Math.max(1.0, num('inp_L_tot_m', 30.0))
      };

      // Clamp embedment Lp so exposed height H_exp1 >= 40cm
      p.Lp = Math.min(p.L1 - 40, p.Lp);
      p.H_exp1 = p.L1 - p.Lp; // 220 - 145 = 75 cm exposed above streambed

      // Horizontal setback per roll tier (in DXF: each tier steps back by ~0.52 * W_roll)
      p.stepX_roll = Math.round(p.W_roll * num('inp_kStepX', 0.53));
      p.stepY_roll = Math.round(p.D_roll * num('inp_kStepY', 0.88));
      p.H_revet_cm = p.D_roll + (p.N_rolls - 1) * p.stepY_roll;

      const L1_m = +(p.L1 / 100).toFixed(2);
      const Lp_m = +(p.Lp / 100).toFixed(2);
      const d1_m = +(p.d1 / 100).toFixed(2);
      const S1_m = +(p.S1 / 100).toFixed(2);
      const L2_m = +(p.L2 / 100).toFixed(2);
      const d2_m = +(p.d2 / 100).toFixed(2);
      const S2_m = +(p.S2 / 100).toFixed(2);
      const Droll_m = +(p.D_roll / 100).toFixed(2);
      const Wroll_m = +(p.W_roll / 100).toFixed(2);
      const Hrev_m = +(p.H_revet_cm / 100).toFixed(2);
      const Wrip_m = +(p.W_rip / 100).toFixed(2);

      // 1. 前方主木樁 (L1, d1, S1, Lp):
      p.q_pile1_cnt = +(100 / p.S1).toFixed(2);
      p.formula_pile1_cnt = `100cm / S1(${p.S1}cm) = ${p.q_pile1_cnt.toFixed(2)} 支/m`;

      p.q_pile1_len = +(p.q_pile1_cnt * L1_m).toFixed(2);
      p.formula_pile1_len = `${p.q_pile1_cnt.toFixed(2)}支/m * (L1=${p.L1}cm / 100)`;

      // 2. 捲包固定樁 (L2, d2, S2):
      p.q_pile2_cnt = +(p.N_rolls * (100 / p.S2)).toFixed(2);
      p.formula_pile2_cnt = `${p.N_rolls}排捲包 * [100cm / S2(${p.S2}cm)]`;

      p.q_pile2_len = +(p.q_pile2_cnt * L2_m).toFixed(2);
      p.formula_pile2_len = `${p.q_pile2_cnt.toFixed(2)}支/m * (L2=${p.L2}cm / 100)`;

      // 3. 地工合成物網袋填充捲包 (roll或log) & 內部填充材體積:
      p.q_roll_len = +(p.N_rolls * 1.0).toFixed(2);
      p.formula_roll_len = `${p.N_rolls}層捲包 * 1.00m (單袋標準長 ${p.L_roll_m.toFixed(1)}m)`;

      const singleRollArea = +(0.7854 * Wroll_m * Droll_m).toFixed(3);
      p.q_roll_vol = +(p.N_rolls * singleRollArea * 1.0).toFixed(2);
      p.formula_roll_vol = `${p.N_rolls}層 * [0.7854 * (${p.W_roll}/100) * (${p.D_roll}/100)] * 1.00m`;

      // 4. 麻繩或尼龍線縫合 (兩捲包端頭接合處):
      p.q_seam_cnt = +(p.N_rolls / p.L_roll_m).toFixed(2);
      p.formula_seam_cnt = `${p.N_rolls}層捲包 / 單支袋長 ${p.L_roll_m.toFixed(1)}m`;

      // 5. 木樁後加鋪 L 型防蝕不織布 (設計原則6):
      const lap_m = +(Wroll_m * 1.0).toFixed(2);
      p.q_geo_area = +((Hrev_m + lap_m) * 1.0).toFixed(2);
      p.formula_geo_area = `(護岸高 ${Hrev_m.toFixed(2)}m + 底部L型折入 ${lap_m.toFixed(2)}m) * 1.00m`;

      // 6. 臨水面消能拋塊石 (注意事項5):
      const hRip_m = +(Droll_m * 0.60).toFixed(2);
      p.q_riprap_vol = +(0.5 * Wrip_m * hRip_m * 1.0).toFixed(2);
      p.formula_riprap_vol = `0.5 * (${p.W_rip}/100)m * ${hRip_m.toFixed(2)}m * 1.00m`;

      // 7. 回填現地土壤 (1 : m_back 緩坡植生區):
      p.q_backfill_vol = +(0.5 * Hrev_m * (Hrev_m * p.m_back * 0.45)).toFixed(2);
      p.formula_backfill_vol = `0.5 * ${Hrev_m.toFixed(2)}m * (${Hrev_m.toFixed(2)} * 1:${p.m_back.toFixed(0)} * 0.45)`;

      return p;
    }

    // =========================================================================
    // 3. CAD PRIMITIVES & DXF RECORDING ENGINE
    // =========================================================================
    function getPalette() {
      if (isDarkTheme) {
        return {
          bg: '#0b1120',
          primaryLine: '#f8fafc',
          secondaryLine: '#94a3b8',
          pileOutline: '#facc15',
          pileGrain: '#c084fc',
          pileFill: 'rgba(234, 179, 8, 0.16)',
          coirOutline: '#e2e8f0',
          coirHatch: '#d946ef',
          coirFill: 'rgba(192, 38, 211, 0.12)',
          stoneLine: '#fb923c',
          stoneFill: 'rgba(249, 115, 22, 0.20)',
          sandHatch: '#a855f7',
          plantLine: '#4ade80',
          dimLine: '#22d3ee',
          dimText: '#67e8f9',
          leaderLine: '#38bdf8',
          redCircle: '#f43f5e',
          textMain: '#f8fafc',
          textSub: '#cbd5e1',
          titleCyan: '#22d3ee',
          ghostLine: 'rgba(244, 63, 94, 0.40)',
          tableBorder: '#64748b',
          tableHeaderBg: 'rgba(30, 41, 59, 0.90)'
        };
      } else {
        return {
          bg: '#ffffff',
          primaryLine: '#0f172a',
          secondaryLine: '#475569',
          pileOutline: '#854d0e',
          pileGrain: '#7e22ce',
          pileFill: 'rgba(250, 204, 21, 0.22)',
          coirOutline: '#0f172a',
          coirHatch: '#a21caf',
          coirFill: 'rgba(232, 121, 249, 0.14)',
          stoneLine: '#c2410c',
          stoneFill: 'rgba(253, 186, 116, 0.35)',
          sandHatch: '#7e22ce',
          plantLine: '#15803d',
          dimLine: '#0284c7',
          dimText: '#0f172a',
          leaderLine: '#0369a1',
          redCircle: '#e11d48',
          textMain: '#0f172a',
          textSub: '#334155',
          titleCyan: '#0369a1',
          ghostLine: 'rgba(225, 29, 72, 0.40)',
          tableBorder: '#1e293b',
          tableHeaderBg: 'rgba(241, 245, 249, 0.95)'
        };
      }
    }

    function cadLine(ctx, x1, y1, x2, y2, color, width = 1.35, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'LINE', x1, y1: -y1, x2, y2: -y2, layer });
    }

    function cadPoly(ctx, pts, color, width = 1.45, close = true, fill = null, dash = [], layer = '0') {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < pts.length - 1; i++) {
        dxfEntities.push({
          type: 'LINE',
          x1: pts[i][0], y1: -pts[i][1],
          x2: pts[i + 1][0], y2: -pts[i + 1][1],
          layer
        });
      }
      if (close) {
        const last = pts[pts.length - 1];
        dxfEntities.push({
          type: 'LINE',
          x1: last[0], y1: -last[1],
          x2: pts[0][0], y2: -pts[0][1],
          layer
        });
      }
    }

    function cadCircle(ctx, cx, cy, r, color, width = 1.3, fill = null, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'CIRCLE', cx, cy: -cy, r, layer });
    }

    function cadEllipse(ctx, cx, cy, rx, ry, color, width = 1.4, fill = null, dash = [], layer = 'COIR_ROLL') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      // Approximate ellipse with 20 segments for DXF export
      const nSeg = 20;
      const pts = [];
      for (let i = 0; i < nSeg; i++) {
        const a = (i / nSeg) * Math.PI * 2;
        pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
      }
      for (let i = 0; i < nSeg; i++) {
        const p1 = pts[i], p2 = pts[(i + 1) % nSeg];
        dxfEntities.push({ type: 'LINE', x1: p1[0], y1: -p1[1], x2: p2[0], y2: -p2[1], layer });
      }
    }

    function cadText(ctx, str, x, y, size = 12, color = '#f8fafc', align = 'left', weight = 'normal', angleDeg = 0, layer = 'TEXT') {
      ctx.save();
      ctx.translate(x, y);
      if (angleDeg !== 0) ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.font = `${weight} ${size}px "Inter", "Microsoft JhengHei", serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, 0, 0);
      ctx.restore();
      dxfEntities.push({ type: 'TEXT', str: String(str), x, y: -y, size: size * 0.75, layer });
    }

    // Leader Callout with solid dot or arrow (matching DXF `_Dot` leader style)
    function cadLeaderDot(ctx, tx, ty, kx, ky, ex, ey, lines, pal, useDot = true, fontSize = 11.5) {
      cadLine(ctx, tx, ty, kx, ky, pal.leaderLine, 1.15, [], 'LEADER');
      cadLine(ctx, kx, ky, ex, ey, pal.leaderLine, 1.15, [], 'LEADER');

      if (useDot) {
        cadCircle(ctx, tx, ty, 2.3, pal.leaderLine, 1.0, pal.leaderLine, [], 'LEADER_DOT');
      } else {
        const dx = tx - kx, dy = ty - ky;
        const L = Math.hypot(dx, dy) || 1;
        const ux = dx / L, uy = dy / L;
        const nx = -uy, ny = ux;
        ctx.save();
        ctx.fillStyle = pal.leaderLine;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - ux * 7 + nx * 2.3, ty - uy * 7 + ny * 2.3);
        ctx.lineTo(tx - ux * 7 - nx * 2.3, ty - uy * 7 - ny * 2.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const align = ex >= kx ? 'left' : 'right';
      const pad = ex >= kx ? 5 : -5;
      const arr = Array.isArray(lines) ? lines : [lines];
      arr.forEach((ln, idx) => {
        const yOff = (idx - (arr.length - 1) / 2) * (fontSize + 4);
        cadText(ctx, ln, ex + pad, ey + yOff, fontSize, pal.titleCyan, align, '600', 0, 'TEXT');
      });
    }

    function cadDim(ctx, x1, y1, x2, y2, offset, labelStr, pal, fontSize = 11.5) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      if (L < 1e-3) return;
      const ux = dx / L, uy = dy / L;
      const sign = offset >= 0 ? 1 : -1;
      const nx = -uy * sign, ny = ux * sign;
      const absOff = Math.abs(offset);
      const gap = 5;
      const extOver = 5;

      const sx1 = x1 + nx * gap, sy1 = y1 + ny * gap;
      const ex1 = x1 + nx * (absOff + extOver), ey1 = y1 + ny * (absOff + extOver);
      const sx2 = x2 + nx * gap, sy2 = y2 + ny * gap;
      const ex2 = x2 + nx * (absOff + extOver), ey2 = y2 + ny * (absOff + extOver);

      const dx1 = x1 + nx * absOff, dy1 = y1 + ny * absOff;
      const dx2 = x2 + nx * absOff, dy2 = y2 + ny * absOff;

      if (absOff > 3) {
        cadLine(ctx, sx1, sy1, ex1, ey1, pal.dimLine, 0.95, [], 'DIM');
        cadLine(ctx, sx2, sy2, ex2, ey2, pal.dimLine, 0.95, [], 'DIM');
      }

      const mx = (dx1 + dx2) / 2, my = (dy1 + dy2) / 2;
      const textGap = Math.max(String(labelStr).length * fontSize * 0.62 + 8, 22);

      if (L > textGap + 12) {
        cadLine(ctx, dx1, dy1, mx - ux * (textGap / 2), my - uy * (textGap / 2), pal.dimLine, 1.05, [], 'DIM');
        cadLine(ctx, mx + ux * (textGap / 2), my + uy * (textGap / 2), dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      } else {
        cadLine(ctx, dx1, dy1, dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      }

      const aL = Math.min(6.0, L * 0.25), aW = 1.9;
      ctx.save();
      ctx.fillStyle = pal.dimLine;
      ctx.beginPath();
      ctx.moveTo(dx1, dy1);
      ctx.lineTo(dx1 + ux * aL + nx * aW, dy1 + uy * aL + ny * aW);
      ctx.lineTo(dx1 + ux * aL - nx * aW, dy1 + uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dx2, dy2);
      ctx.lineTo(dx2 - ux * aL + nx * aW, dy2 - uy * aL + ny * aW);
      ctx.lineTo(dx2 - ux * aL - nx * aW, dy2 - uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      cadText(ctx, labelStr, mx, my - 2, fontSize, pal.dimText, 'center', '600', angle, 'DIM_TEXT');
    }

    // Helper: Draw a Detailed Timber Pile with Wood Grain, S-Break Symbol & Pointed Tip (100% Matching DXF Entities 2C19..2C42)
    function drawDetailedTimberPile(ctx, cx, yTop, yBot, wPile, pal, isDashedUpper = false, dashYLimit = null) {
      const xL = cx - wPile / 2;
      const xR = cx + wPile / 2;
      const tipH = Math.min(wPile * 1.65, (yBot - yTop) * 0.16);
      const yShoulder = yBot - tipH;
      const yBreak = yTop + (yShoulder - yTop) * 0.66;
      const brkGap = Math.max(3.5, wPile * 0.38);

      if (isDashedUpper && dashYLimit !== null && dashYLimit > yTop) {
        // Upper portion hidden inside coir rolls (drawn dashed as in Elevation View 2F4A, 2FB2, 2FB3)
        cadPoly(ctx, [
          [xL, yTop],
          [xR, yTop],
          [xR, dashYLimit],
          [xL, dashYLimit]
        ], pal.pileOutline, 1.25, false, null, [5, 4], 'PILE_HIDDEN');
      }

      const ySolidStart = (isDashedUpper && dashYLimit !== null) ? dashYLimit : yTop;

      // Upper solid shaft down to S-break
      if (yBreak > ySolidStart + 4) {
        cadLine(ctx, xL, ySolidStart, xL, yBreak - brkGap / 2, pal.pileOutline, 1.45, [], 'PILE');
        cadLine(ctx, xR, ySolidStart, xR, yBreak - brkGap / 2, pal.pileOutline, 1.45, [], 'PILE');
        if (!isDashedUpper) {
          cadLine(ctx, xL, yTop, xR, yTop, pal.pileOutline, 1.45, [], 'PILE_TOP');
        }
        // Wood grain lines in upper shaft
        cadLine(ctx, xL + wPile * 0.22, ySolidStart + 1, xL + wPile * 0.22, yBreak - brkGap / 2, pal.pileGrain, 0.9, [], 'PILE_GRAIN');
        cadLine(ctx, xR - wPile * 0.22, ySolidStart + 1, xR - wPile * 0.22, yBreak - brkGap / 2, pal.pileGrain, 0.9, [], 'PILE_GRAIN');

        // S-Break wave across pile shaft (matching DXF SPLINE 2C40 & 2C42)
        const drawWave = (yw) => {
          cadPoly(ctx, [
            [xL, yw],
            [cx - wPile * 0.25, yw - 2.2],
            [cx, yw],
            [cx + wPile * 0.25, yw + 2.2],
            [xR, yw]
          ], pal.pileGrain, 1.05, false, null, [], 'PILE_BREAK');
        };
        drawWave(yBreak - brkGap / 2);
        drawWave(yBreak + brkGap / 2);
      }

      // Lower solid shaft from S-break to pointed tip
      const yLowStart = (yBreak > ySolidStart + 4) ? (yBreak + brkGap / 2) : ySolidStart;
      cadPoly(ctx, [
        [xL, yLowStart],
        [xR, yLowStart],
        [xR, yShoulder],
        [cx, yBot],
        [xL, yShoulder]
      ], pal.pileOutline, 1.45, false, pal.pileFill, [], 'PILE_LOWER');

      // Wavy shoulder collar line above pointed tip (matching DXF 2C1A)
      cadPoly(ctx, [
        [xL, yShoulder],
        [cx - wPile * 0.25, yShoulder - 1.8],
        [cx, yShoulder + 0.5],
        [cx + wPile * 0.25, yShoulder - 1.8],
        [xR, yShoulder]
      ], pal.pileOutline, 1.1, false, null, [], 'PILE_COLLAR');

      // Wood grain converging into pointed tip
      cadLine(ctx, xL + wPile * 0.22, yLowStart, xL + wPile * 0.22, yShoulder, pal.pileGrain, 0.9, [], 'PILE_GRAIN');
      cadLine(ctx, xR - wPile * 0.22, yLowStart, xR - wPile * 0.22, yShoulder, pal.pileGrain, 0.9, [], 'PILE_GRAIN');
      cadLine(ctx, xL + wPile * 0.22, yShoulder, cx, yBot, pal.pileGrain, 0.9, [], 'PILE_TIP_GRAIN');
      cadLine(ctx, xR - wPile * 0.22, yShoulder, cx, yBot, pal.pileGrain, 0.9, [], 'PILE_TIP_GRAIN');
    }

    // Helper: Draw a Cross-Section Coir Roll (地工合成物網袋填充捲包) filled with dense cobbles/gravel
    function drawCrossSectionCoirRoll(ctx, cx, cy, rx, ry, seed, pal) {
      // Dashed white elliptical coir netting boundary (matching DXF ELLIPSE 2C8B, 2CB7, 2CEB)
      cadEllipse(ctx, cx, cy, rx, ry, pal.coirOutline, 1.5, pal.stoneFill, [6, 3], 'COIR_NET_ELLIPSE');

      // Fill interior of the ellipse with tightly packed irregular cobble stones (matching DXF SPLINEs 2C98..2D03)
      const nCols = Math.max(4, Math.round((rx * 2) / 14));
      const nRows = Math.max(3, Math.round((ry * 2) / 11));
      for (let r = 0; r < nRows; r++) {
        for (let c = 0; c < nCols; c++) {
          const fx = ((c + 0.5 + (r % 2) * 0.18) / nCols) * 2 - 1;
          const fy = ((r + 0.5) / nRows) * 2 - 1;
          if (fx * fx + fy * fy > 0.72) continue;
          const sx = cx + fx * rx * 0.88;
          const sy = cy + fy * ry * 0.85;
          const srx = (rx / nCols) * 0.78;
          const sry = (ry / nRows) * 0.76;
          drawIrregularCobble(ctx, sx, sy, srx, sry, seed + r * 7 + c * 3, pal, 'COIR_FILL_STONE');
        }
      }
    }

    function drawIrregularCobble(ctx, cx, cy, rx, ry, seed, pal, layer) {
      const nV = 7;
      const pts = [];
      for (let i = 0; i < nV; i++) {
        const a = (i / nV) * Math.PI * 2;
        const jit = 0.85 + 0.18 * Math.sin(seed * 2.9 + i * 2.1);
        pts.push([cx + Math.cos(a) * rx * jit, cy + Math.sin(a) * ry * jit]);
      }
      cadPoly(ctx, pts, pal.stoneLine, 1.1, true, pal.stoneFill, [], layer);
    }

    // Helper: Draw Bush/Grass Plant Symbol on Top Crest (matching DXF Block `123` / `plant`)
    function drawCrestPlantSymbol(ctx, x, y, scale, pal) {
      const s = scale;
      cadPoly(ctx, [[x, y], [x - 5 * s, y - 9 * s], [x - 2 * s, y - 4 * s]], pal.primaryLine, 1.05, false, null, [], 'PLANT');
      cadPoly(ctx, [[x, y], [x - 1 * s, y - 13 * s], [x + 1.5 * s, y - 5 * s]], pal.primaryLine, 1.05, false, null, [], 'PLANT');
      cadPoly(ctx, [[x, y], [x + 5 * s, y - 10 * s], [x + 2 * s, y - 3 * s]], pal.primaryLine, 1.05, false, null, [], 'PLANT');
      cadLine(ctx, x - 6 * s, y - 3 * s, x, y, pal.plantLine, 1.1, [], 'PLANT');
      cadLine(ctx, x + 6 * s, y - 3 * s, x, y, pal.plantLine, 1.1, [], 'PLANT');
    }

    // =========================================================================
    // 4. VIEW 1: 斷面圖 (CROSS-SECTION VIEW OF TIMBER PILE & COIR ROLL REVETMENT)
    //    100% Faithful to DXF Model Space (X ≈ 2290..2360, Y ≈ 1291..1341):
    //    - Natural irregular green terrain spline (2DAC, 36AA, 36AB) is 100% STRIPPED!
    //    - Front Main Timber Pile: length L1, diameter d1, embedment Lp, pointed tip
    //    - N_rolls (default 3) stepped Coir Rolls (地工合成物網袋填充捲包) pinned by Anchor Stakes (L2, d2)
    //    - Toe Riprap Boulders (臨水面拋塊石) at the left base of the front timber pile
    //    - 1:3 Backfill Slope (回填現地土壤, AR-SAND stipple + top crest plants + CF line)
    // =========================================================================
    function drawCrossSectionView(ctx, ox, topY, s, p, pal) {
      const L1 = p.L1 * s;
      const Lp = p.Lp * s;
      const H_exp1 = p.H_exp1 * s;
      const d1 = p.d1 * s;

      const L2 = p.L2 * s;
      const d2 = p.d2 * s;

      const W_roll = p.W_roll * s;
      const D_roll = p.D_roll * s;
      const rx_roll = W_roll / 2;
      const ry_roll = D_roll / 2;

      const stepX = p.stepX_roll * s;
      const stepY = p.stepY_roll * s;

      // Coordinate Anchors:
      // Streambed line is at yBed; Front Main Pile top is at yPile1Top = yBed - H_exp1
      const totalRise = (p.N_rolls - 1) * stepY + ry_roll * 2;
      const yPile1Top = topY + Math.max(85, totalRise + 35);
      const yBed = yPile1Top + H_exp1;
      const yPile1Bot = yPile1Top + L1;

      const xPile1Center = ox + 135;
      const xPile1Left = xPile1Center - d1 / 2;
      const xPile1Right = xPile1Center + d1 / 2;

      // 0. Ghost Baseline (Original 3-Roll Configuration)
      if (showGhost) {
        for (let r = 0; r < 3; r++) {
          const gcx = xPile1Right + (50 * s) + r * (53 * s);
          const gcy = yBed - (18 * s) - r * (44 * s);
          cadEllipse(ctx, gcx, gcy, 50 * s, 25 * s, pal.ghostLine, 1.0, null, [4, 4], 'GHOST_ROLL');
        }
      }

      // 1. Streambed Baseline & Toe Riprap Boulders (臨水面消能拋塊石, matching DXF 2D6D..2DAA)
      const xBedLeft = xPile1Left - (p.W_rip + 35) * s;
      cadLine(ctx, xBedLeft, yBed, xPile1Left, yBed, pal.primaryLine, 1.5, [], 'STREAMBED');

      const wRip = p.W_rip * s;
      const nRipCols = Math.max(4, Math.round(p.W_rip / 18));
      const ripStepX = wRip / nRipCols;
      for (let row = 0; row < 2; row++) {
        const nInRow = row === 0 ? nRipCols : Math.max(2, nRipCols - 1);
        for (let c = 0; c < nInRow; c++) {
          const bx = (xPile1Left - wRip) + (c + 0.5 + row * 0.35) * ripStepX;
          const by = yBed - (row + 0.45) * (15 * s);
          if (bx + ripStepX * 0.45 <= xPile1Left + 2) {
            drawIrregularCobble(ctx, bx, by, ripStepX * 0.48, 8.5 * s, row * 19 + c * 5 + 3, pal, 'TOE_RIPRAP');
          }
        }
      }

      // 2. Draw Stepped Coir Rolls (地工合成物網袋填充捲包) & Anchor Stakes (捲包固定樁 L2, d2)
      let rollCenters = [];
      let stakeCenters = [];
      for (let i = 0; i < p.N_rolls; i++) {
        const rcx = xPile1Right + rx_roll * 0.95 + i * stepX;
        const rcy = (yPile1Top - ry_roll * 0.25) - i * stepY;
        rollCenters.push([rcx, rcy]);

        // Anchor Stake i (捲包固定樁) piercing through the left-center of Roll i
        const scx = rcx - rx_roll * 0.12;
        const sTopY = rcy - ry_roll * 0.92;
        const sBotY = sTopY + L2;
        stakeCenters.push({ cx: scx, yTop: sTopY, yBot: sBotY });
      }

      // Draw Coir Rolls first, then Anchor Stakes piercing through them
      rollCenters.forEach(([rcx, rcy], idx) => {
        drawCrossSectionCoirRoll(ctx, rcx, rcy, rx_roll, ry_roll, idx * 31 + 11, pal);
      });

      stakeCenters.forEach((st) => {
        drawDetailedTimberPile(ctx, st.cx, st.yTop, st.yBot, d2, pal, false, null);
      });

      // 3. Draw Front Main Timber Pile (木樁 L1, d1, Lp)
      drawDetailedTimberPile(ctx, xPile1Center, yPile1Top, yPile1Bot, d1, pal, false, null);

      // 4. Backfill Slope (1 : m_back, default 1:3) & Top Crest Bank with Plants + "CF"
      const lastRoll = rollCenters[rollCenters.length - 1];
      const lastStake = stakeCenters[stakeCenters.length - 1];
      const xSlopeStart = lastStake.cx - d2 * 0.8;
      const ySlopeStart = lastRoll[1] - ry_roll * 0.72;

      const riseToCrest = p.riseCrest * s;
      const runToCrest = riseToCrest * p.m_back;
      const xCrestKnee = xSlopeStart + runToCrest;
      const yCrestTop = ySlopeStart - riseToCrest;
      const xCrestEnd = xCrestKnee + p.crestW * s;

      // Top slope line & horizontal crest line (matching DXF 2DAE & 2DAF)
      cadPoly(ctx, [
        [xSlopeStart, ySlopeStart],
        [xCrestKnee, yCrestTop],
        [xCrestEnd, yCrestTop]
      ], pal.primaryLine, 1.5, false, null, [], 'BACKFILL_CREST');
      cadText(ctx, 'CF', xCrestEnd + 12, yCrestTop, 12.5, pal.titleCyan, 'left', '700');

      // Slope Triangle Indicator: 1 (vertical) : 3 (horizontal) matching DXF 2C8A, 2DD4, 2DD6
      const triX0 = xSlopeStart + runToCrest * 0.15;
      const triY0 = ySlopeStart - riseToCrest * 0.15;
      const triH = 12 * s;
      const triW = triH * p.m_back;
      cadPoly(ctx, [
        [triX0, triY0],
        [triX0, triY0 - triH],
        [triX0 + triW, triY0 - triH]
      ], pal.secondaryLine, 1.1, false, null, [], 'SLOPE_TRI');
      cadText(ctx, '1', triX0 - 7, triY0 - triH / 2, 10.5, pal.titleCyan, 'center', '700');
      cadText(ctx, `${p.m_back}`, triX0 + triW / 2, triY0 - triH - 8, 10.5, pal.titleCyan, 'center', '700');

      // Clean Structural Backfill Envelope (Natural irregular terrain spline is 100% STRIPPED!)
      const yBackfillBot = rollCenters[0][1] + ry_roll * 0.85;
      const xBackfillBot = rollCenters[0][0] + rx_roll * 0.95;
      cadPoly(ctx, [
        [xBackfillBot, yBackfillBot],
        [lastRoll[0] + rx_roll, lastRoll[1]],
        [xCrestEnd, yCrestTop + 28 * s],
        [xCrestEnd, yCrestTop],
        [xCrestKnee, yCrestTop]
      ], pal.secondaryLine, 1.0, false, 'rgba(168, 85, 247, 0.08)', [5, 4], 'BACKFILL_ZONE');

      // Sand/Soil stipple dots inside backfill zone (matching DXF AR-SAND hatch 3464)
      for (let sy = yCrestTop + 6 * s; sy < lastRoll[1] + ry_roll * 0.4; sy += 11 * s) {
        const minX = lastRoll[0] + rx_roll * 0.5 + (lastRoll[1] - sy) * 0.6;
        for (let sx = Math.max(xSlopeStart + 18 * s, minX); sx < xCrestEnd - 8 * s; sx += 15 * s) {
          if (sy > yCrestTop + 2) {
            cadCircle(ctx, sx + ((sy * 3) % 5), sy, 0.9, pal.sandHatch, 0.8, pal.sandHatch, [], 'AR_SAND');
          }
        }
      }

      // Crest Plants along top horizontal bank (matching DXF `123` blocks 2DCE..2DD3)
      const nPlants = Math.max(4, Math.floor((xCrestEnd - xCrestKnee) / (18 * s)));
      for (let k = 0; k <= nPlants; k++) {
        const px = xCrestKnee - 8 * s + k * ((xCrestEnd - xCrestKnee + 4 * s) / nPlants);
        const py = k === 0 ? (yCrestTop + 3 * s) : yCrestTop;
        drawCrestPlantSymbol(ctx, px, py, 0.95, pal);
      }

      // 5. All Dimensions on Cross-Section View (100% Matching DXF *D4, *D5, *D6, *D7, *D12):
      // (a) Left vertical L1 (木樁長度) & Lp (木樁貫入深度)
      const xDimLp = xBedLeft + 24 * s;
      const xDimL1 = xBedLeft + 2 * s;
      cadLine(ctx, xPile1Left - 3, yPile1Top, xDimL1 - 5, yPile1Top, pal.dimLine, 0.9);
      cadLine(ctx, xPile1Center, yPile1Bot, xDimL1 - 5, yPile1Bot, pal.dimLine, 0.9);
      cadDim(ctx, xDimL1, yPile1Top, xDimL1, yPile1Bot, 0, `L1 (${p.L1})`, pal, 11);
      cadDim(ctx, xDimLp, yBed, xDimLp, yPile1Bot, 0, `Lp (${p.Lp})`, pal, 11);

      // (b) d1 (木樁直徑) above Front Main Pile
      cadDim(ctx, xPile1Left, yPile1Top, xPile1Right, yPile1Top, -18, `d1 (${p.d1})`, pal, 10.5);

      // (c) d2 (固定樁直徑) above Middle Anchor Stake
      const midStake = stakeCenters[Math.min(1, stakeCenters.length - 1)];
      cadDim(ctx, midStake.cx - d2 / 2, midStake.yTop, midStake.cx + d2 / 2, midStake.yTop, -18, `d2 (${p.d2})`, pal, 10.5);

      // (d) L2 (固定樁長度) on Right of Top Anchor Stake
      const topStake = stakeCenters[stakeCenters.length - 1];
      const xDimL2 = topStake.cx + rx_roll + 14 * s;
      cadLine(ctx, topStake.cx + d2 / 2 + 2, topStake.yTop, xDimL2 + 5, topStake.yTop, pal.dimLine, 0.9);
      cadLine(ctx, topStake.cx, topStake.yBot, xDimL2 + 5, topStake.yBot, pal.dimLine, 0.9);
      cadDim(ctx, xDimL2, topStake.yTop, xDimL2, topStake.yBot, 0, `L2 (${p.L2})`, pal, 11);

      // 6. All Callout Leaders on Cross-Section View (100% Matching DXF 33A5, 33AB, 33B1, 33B4):
      // (1) 木樁
      cadLeaderDot(
        ctx,
        xPile1Center, yPile1Bot - 35 * s,
        xPile1Center + 45 * s, yPile1Bot - 35 * s,
        xPile1Center + 55 * s, yPile1Bot - 35 * s,
        [`木樁 (d1=${p.d1}, L1=${p.L1}cm)`], pal, true, 11.5
      );

      // (2) 捲包固定樁
      const firstStake = stakeCenters[0];
      cadLeaderDot(
        ctx,
        firstStake.cx, firstStake.yBot - 22 * s,
        firstStake.cx + 48 * s, firstStake.yBot - 22 * s,
        firstStake.cx + 58 * s, firstStake.yBot - 22 * s,
        [`捲包固定樁 (d2=${p.d2}, L2=${p.L2}cm)`], pal, true, 11.5
      );

      // (3) 地工合成物網袋 (synthetic netting) 填充捲包(roll或log)
      const firstRoll = rollCenters[0];
      cadLeaderDot(
        ctx,
        firstRoll[0] + rx_roll * 0.35, firstRoll[1] + ry_roll * 0.2,
        xDimL2 + 18 * s, firstRoll[1] + ry_roll * 0.2,
        xDimL2 + 28 * s, firstRoll[1] + ry_roll * 0.2,
        ['地工合成物網袋', '(synthetic netting)', `填充捲包(roll或log, Φ=${p.D_roll}cm)`],
        pal, true, 11
      );

      // (4) 回填現地土壤
      cadLeaderDot(
        ctx,
        xCrestKnee + 25 * s, yCrestTop + 18 * s,
        xCrestEnd - 15 * s, yCrestTop + 18 * s,
        xCrestEnd + 5 * s, yCrestTop + 18 * s,
        ['回填現地土壤'], pal, true, 11.5
      );

      // Section Title with Double Underline: 斷面圖
      const secTitleX = (xPile1Center + xCrestKnee) / 2;
      const secTitleY = yPile1Bot + 34;
      cadText(ctx, '斷面圖', secTitleX, secTitleY, 17.5, pal.titleCyan, 'center', '700', 0, 'TITLE');
      cadLine(ctx, secTitleX - 38, secTitleY + 11, secTitleX + 38, secTitleY + 11, pal.titleCyan, 1.5);
      cadLine(ctx, secTitleX - 38, secTitleY + 14.5, secTitleX + 38, secTitleY + 14.5, pal.titleCyan, 1.0);

      return {
        rightX: xCrestEnd + 110,
        bottomY: secTitleY + 26
      };
    }

    // =========================================================================
    // 5. VIEW 2 & 3: 立面圖 (FRONT ELEVATION) & 平面圖 (TOP PLAN VIEW - 1:1 ALIGNED)
    //    100% Faithful to DXF Model Space (X ≈ 2453..2526, Y ≈ 1291..1343):
    //    - Elevation View:
    //      * N_rolls Courses of Staggered Coir Rolls with rounded ends & 45-deg diagonal mesh hatch
    //      * Front Main Timber Piles spaced at S1 (solid lower shaft + pointed tip below rolls, dashed inside rolls)
    //      * Rear Coir Roll Anchor Stakes spaced at S2 (dashed outline + top S2 dimension)
    //      * Red dashed detail callout circle (3381) + leader "另見接合詳圖" (33FE)
    //      * Left & Right vertical break lines (2FB5, 2FB6)
    //      * Parameter Legend Box on top-left: 木樁：L1, d1, S1, Lp / 捲包固定樁：L2, d2, S2
    // =========================================================================
    function drawElevationAndPlanViews(ctx, ox, topY, s, p, pal) {
      const L_elev = p.L_elev * s;
      const S1 = p.S1 * s;
      const S2 = p.S2 * s;
      const d1 = p.d1 * s;
      const d2 = p.d2 * s;
      const L1 = p.L1 * s;
      const L2 = p.L2 * s;
      const D_roll = Math.max(22 * s, p.D_roll * 0.52 * s); // Visual tier height in elevation

      const x0 = ox + 55;
      const x1 = x0 + L_elev;

      // ---------------------------------------------------------------------
      // PART A: PARAMETER LEGEND BOX (木樁 & 捲包固定樁 符號說明, matching DXF 3DA4 & 34E7)
      // ---------------------------------------------------------------------
      const legY = topY + 12;
      cadPoly(ctx, [
        [x0, legY],
        [x1, legY],
        [x1, legY + 62],
        [x0, legY + 62]
      ], pal.tableBorder, 1.1, true, 'rgba(15, 23, 42, 0.75)', [], 'LEGEND_BOX');

      const midLegX = (x0 + x1) / 2;
      cadLine(ctx, midLegX, legY + 6, midLegX, legY + 56, pal.tableBorder, 0.9, [4, 4]);

      cadText(ctx, '木樁：', x0 + 12, legY + 14, 11.5, pal.titleCyan, 'left', '700');
      cadText(ctx, `L1 = 木樁長度 (${p.L1}cm)    d1 = 樁直徑 (${p.d1}cm)`, x0 + 18, legY + 31, 10.5, pal.textMain, 'left', '500');
      cadText(ctx, `S1 = 木樁間距 (${p.S1}cm)    Lp = 木樁貫入深度 (${p.Lp}cm)`, x0 + 18, legY + 48, 10.5, pal.textMain, 'left', '500');

      cadText(ctx, '捲包固定樁：', midLegX + 12, legY + 14, 11.5, pal.titleCyan, 'left', '700');
      cadText(ctx, `L2 = 木樁長度 (${p.L2}cm)    d2 = 樁直徑 (${p.d2}cm)`, midLegX + 18, legY + 31, 10.5, pal.textMain, 'left', '500');
      cadText(ctx, `S2 = 木樁間距 (${p.S2}cm)`, midLegX + 18, legY + 48, 10.5, pal.textMain, 'left', '500');

      // ---------------------------------------------------------------------
      // PART B: 平面圖 (TOP PLAN VIEW - 1:1 Horizontally Aligned with Elevation View)
      // ---------------------------------------------------------------------
      const yPlanTop = legY + 86;
      const wPlanTier = Math.max(16 * s, p.stepX_roll * 0.55 * s);
      const totalPlanH = p.N_rolls * wPlanTier;
      const yPlanBot = yPlanTop + totalPlanH;

      // Draw each staggered roll tier in Plan View (from top = back tier to bottom = front stream-side tier)
      for (let r = p.N_rolls - 1; r >= 0; r--) {
        const py0 = yPlanTop + (p.N_rolls - 1 - r) * wPlanTier;
        const py1 = py0 + wPlanTier;
        cadPoly(ctx, [
          [x0, py0],
          [x1, py0],
          [x1, py1],
          [x0, py1]
        ], pal.primaryLine, 1.35, true, pal.coirFill, [], 'PLAN_ROLL_TIER');

        // 45-degree diagonal mesh lines inside Plan View roll strip
        for (let hx = x0 - totalPlanH; hx < x1; hx += 10) {
          const sx1 = Math.max(x0, hx);
          const sy1 = py0 + (sx1 - hx);
          const sx2 = Math.min(x1, hx + wPlanTier);
          const sy2 = py0 + (sx2 - hx);
          if (sx2 > sx1 && sy1 >= py0 && sy2 <= py1) {
            cadLine(ctx, sx1, sy1, sx2, sy2, pal.coirHatch, 0.75, [], 'PLAN_MESH');
          }
        }

        // Anchor stakes (d2 circles) along tier r at spacing S2
        const stagOff = (r % 2 === 1) ? (S2 * 0.45) : (S2 * 0.15);
        for (let sx = x0 + stagOff; sx <= x1 - 8; sx += S2) {
          cadCircle(ctx, sx, (py0 + py1) / 2, Math.max(2.6, d2 * 0.42), pal.pileOutline, 1.2, '#0b1120', [], 'PLAN_STAKE_D2');
        }
      }

      // Front Main Timber Piles (d1 circles) along bottom edge of Plan View at spacing S1
      for (let px = x0 + S1 * 0.25; px <= x1 - 6; px += S1) {
        cadCircle(ctx, px, yPlanBot + d1 * 0.48, Math.max(3.6, d1 * 0.48), pal.pileOutline, 1.4, pal.pileFill, [], 'PLAN_PILE_D1');
      }

      cadText(ctx, '平面圖 (1:1對齊)', (x0 + x1) / 2, yPlanBot + 24, 14, pal.titleCyan, 'center', '700');

      // ---------------------------------------------------------------------
      // PART C: 立面圖 (FRONT ELEVATION VIEW - 100% Matching DXF 2FB2..33FE)
      // ---------------------------------------------------------------------
      const yElevTop = yPlanBot + 68;
      const totalRollsH = p.N_rolls * D_roll;
      const yElevRollsBot = yElevTop + totalRollsH;
      const yElevPile1Bot = yElevRollsBot + 62 * s;

      // 1. Draw Anchor Stakes (捲包固定樁, spaced at S2, dashed inside rolls, solid pointed tip below)
      const stake2Xs = [];
      for (let sx = x0 + 38 * s; sx <= x1 - 18 * s; sx += S2 * 0.5) {
        stake2Xs.push(sx);
      }
      // Ensure at least two top-tier stakes for the S2 dimension (matching DXF *D13)
      const xS2_A = x0 + 36 * s;
      const xS2_B = Math.min(x1 - 24 * s, xS2_A + S2);

      drawDetailedTimberPile(ctx, xS2_A, yElevTop, yElevRollsBot - 6 * s, d2, pal, true, yElevRollsBot - 18 * s);
      drawDetailedTimberPile(ctx, xS2_B, yElevTop, yElevRollsBot - 6 * s, d2, pal, true, yElevRollsBot - 18 * s);

      // Lower-tier intermediate Anchor Stakes (matching DXF 2F0F, 2F7F)
      const xMidStake1 = x0 + 10 * s;
      const xMidStake2 = (xS2_A + xS2_B) / 2 + 18 * s;
      drawDetailedTimberPile(ctx, xMidStake1, yElevTop + D_roll, yElevRollsBot + 26 * s, d2, pal, true, yElevRollsBot);
      drawDetailedTimberPile(ctx, xMidStake2, yElevTop + D_roll, yElevRollsBot + 26 * s, d2, pal, true, yElevRollsBot);

      // 2. Draw Front Main Timber Piles (木樁, spaced at S1, matching DXF 2ED1, 2EE6, 2EFB)
      const pile1Xs = [];
      for (let px = x0 + 24 * s; px <= x1 - 10 * s; px += S1) {
        pile1Xs.push(px);
      }
      if (pile1Xs.length < 2) {
        pile1Xs.push(x1 - 18 * s);
      }
      pile1Xs.forEach((px) => {
        drawDetailedTimberPile(ctx, px, yElevTop + D_roll * 0.65, yElevPile1Bot, d1, pal, true, yElevRollsBot);
      });

      // 3. Draw N_rolls Courses of Staggered Coir Rolls (with rounded ends & 45-deg cross-hatch, matching DXF 2FC3..3289)
      let jointCircleCenter = [x0 + L_elev * 0.70, yElevTop + D_roll * 0.5];
      for (let r = 0; r < p.N_rolls; r++) {
        const ry0 = yElevTop + r * D_roll;
        const ry1 = ry0 + D_roll;
        const isOddRow = (r % 2 === 1);

        // Split each course into staggered roll segments with rounded corners
        const jointX = isOddRow ? (x0 + L_elev * 0.46) : (x0 + L_elev * 0.70);
        if (r === 0) {
          jointCircleCenter = [jointX, (ry0 + ry1) / 2];
        }

        drawElevationRollSegment(ctx, x0, ry0, jointX - x0, D_roll, false, true, pal);
        drawElevationRollSegment(ctx, jointX, ry0, x1 - jointX, D_roll, true, false, pal);

        // Zigzag seam stitching at the butt joint between two coir rolls (matching DXF 3380)
        const seamW = 4.5;
        const nZig = 6;
        const zigPts = [];
        for (let z = 0; z <= nZig; z++) {
          const zy = ry0 + 2 + (z / nZig) * (D_roll - 4);
          const zx = jointX + (z % 2 === 0 ? -seamW : seamW);
          zigPts.push([zx, zy]);
        }
        cadPoly(ctx, zigPts, pal.primaryLine, 1.15, false, null, [], 'ROLL_SEAM_ZIGZAG');
      }

      // 4. Left & Right Vertical Break Lines on Elevation View (matching DXF 2FB5, 2FB6)
      const drawVertBreak = (bx, by1, by2) => {
        const bm = (by1 + by2) / 2;
        cadPoly(ctx, [
          [bx, by1 - 8],
          [bx, bm - 4],
          [bx - 4, bm - 2],
          [bx + 4, bm + 2],
          [bx, bm + 4],
          [bx, by2 + 8]
        ], pal.dimLine, 1.15, false, null, [], 'ELEV_BREAK');
      };
      drawVertBreak(x0, yElevTop, yElevRollsBot);
      drawVertBreak(x1, yElevTop, yElevRollsBot);

      // 5. Red Dashed Detail Circle & Callout "另見接合詳圖" (matching DXF 3381, 33FD, 33FE)
      const [jcx, jcy] = jointCircleCenter;
      const radJoint = D_roll * 0.85;
      cadCircle(ctx, jcx, jcy, radJoint, pal.redCircle, 1.4, null, [5, 4], 'JOINT_DETAIL_CIRCLE');
      cadLeaderDot(
        ctx,
        jcx + radJoint * 0.65, jcy - radJoint * 0.65,
        jcx + radJoint + 14, yElevTop - 22,
        jcx + radJoint + 26, yElevTop - 22,
        ['另見接合詳圖'], pal, false, 11.5
      );

      // 6. Dimensions & Callouts on Elevation View (matching DXF *D10 S1, *D13 S2, 33A8, 33AE):
      // (a) Top S2 Dimension between Anchor Stakes
      cadDim(ctx, xS2_A, yElevTop, xS2_B, yElevTop, -18, `S2 (${p.S2})`, pal, 11);

      // (b) Bottom S1 Dimension between Front Main Timber Piles
      const p1A = pile1Xs[pile1Xs.length - 2];
      const p1B = pile1Xs[pile1Xs.length - 1];
      const yDimS1 = yElevPile1Bot - 22 * s;
      cadDim(ctx, p1A, yDimS1, p1B, yDimS1, 0, `S1 (${p.S1})`, pal, 11);

      // (c) Callout: 捲包固定樁
      cadLeaderDot(
        ctx,
        xMidStake1, yElevRollsBot + 14 * s,
        xMidStake1 + 26 * s, yElevRollsBot + 14 * s,
        xMidStake1 + 34 * s, yElevRollsBot + 14 * s,
        ['捲包固定樁'], pal, true, 11.5
      );

      // (d) Callout: 木樁
      cadLeaderDot(
        ctx,
        pile1Xs[0], yElevPile1Bot - 20 * s,
        pile1Xs[0] + 26 * s, yElevPile1Bot - 20 * s,
        pile1Xs[0] + 34 * s, yElevPile1Bot - 20 * s,
        ['木樁'], pal, true, 11.5
      );

      // Elevation Title with Double Underline: 立面圖
      const elevTitleX = (x0 + x1) / 2;
      const elevTitleY = yElevPile1Bot + 28;
      cadText(ctx, '立面圖', elevTitleX, elevTitleY, 17.5, pal.titleCyan, 'center', '700', 0, 'TITLE');
      cadLine(ctx, elevTitleX - 38, elevTitleY + 11, elevTitleX + 38, elevTitleY + 11, pal.titleCyan, 1.5);
      cadLine(ctx, elevTitleX - 38, elevTitleY + 14.5, elevTitleX + 38, elevTitleY + 14.5, pal.titleCyan, 1.0);

      return {
        rightX: x1 + 95,
        bottomY: elevTitleY + 26
      };
    }

    // Helper: Draw a single Coir Roll segment in Elevation View with rounded butt end & 45-deg cross-hatch
    function drawElevationRollSegment(ctx, x, y, w, h, roundLeft, roundRight, pal) {
      const r = Math.min(8, h * 0.32, w * 0.25);
      const pts = [];
      // Top-left
      if (roundLeft) {
        pts.push([x, y + r], [x + r * 0.35, y + r * 0.35], [x + r, y]);
      } else {
        pts.push([x, y]);
      }
      // Top-right
      if (roundRight) {
        pts.push([x + w - r, y], [x + w - r * 0.35, y + r * 0.35], [x + w, y + r]);
        pts.push([x + w, y + h - r], [x + w - r * 0.35, y + h - r * 0.35], [x + w - r, y + h]);
      } else {
        pts.push([x + w, y], [x + w, y + h]);
      }
      // Bottom-left
      if (roundLeft) {
        pts.push([x + r, y + h], [x + r * 0.35, y + h - r * 0.35], [x, y + h - r]);
      } else {
        pts.push([x, y + h]);
      }
      cadPoly(ctx, pts, pal.primaryLine, 1.4, true, pal.coirFill, [], 'ELEV_ROLL');

      // 45-degree & 135-degree diamond mesh cross-hatch inside roll segment (matching DXF lines 30A6..3289)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.clip();

      const step = 9.5;
      for (let hx = x - h; hx < x + w + h; hx += step) {
        cadLine(ctx, hx, y + h, hx + h * 0.65, y, pal.coirHatch, 0.75, [], 'ROLL_HATCH_1');
        cadLine(ctx, hx, y, hx + h * 0.65, y + h, pal.coirHatch, 0.75, [], 'ROLL_HATCH_2');
      }
      ctx.restore();
    }

    // =========================================================================
    // 6. VIEW 4 & 5: 地工合成物網袋捲包詳圖 & 捲包接合詳圖
    //    100% Faithful to DXF Model Space (X ≈ 2383..2470, Y ≈ 1356..1377):
    //    - Detail A (Left): 地工合成物網袋捲包詳圖
    //      * Outer & inner dashed ellipses (32EF, 3304)
    //      * Wavy braided "椰纖維毯" (coir fiber mat) ring between inner & outer ellipses (330A..330D)
    //      * Core filled with "植物纖維、小卵(碎)石、現地資材或植生沃土" (330E..332A)
    //    - Detail B (Right): 捲包接合詳圖
    //      * Left & Right rounded roll ends with NET cross-hatch (32D7, 32DD)
    //      * Center vertical zigzag "麻繩或尼龍線縫合" (32E0, 3401) + Left/Right Z-break symbols (012751A)
    // =========================================================================
    function drawCoirRollDetailsCluster(ctx, ox, topY, p, pal) {
      // ---------------------------------------------------------------------
      // DETAIL A: 地工合成物網袋捲包詳圖 (Left)
      // ---------------------------------------------------------------------
      const cxA = ox + 98;
      const cyA = topY + 76;
      const rxOut = 74;
      const ryOut = 54;
      const rxIn = 60;
      const ryIn = 43;

      // Outer & Inner Dashed Ellipses (matching DXF 32EF & 3304)
      cadEllipse(ctx, cxA, cyA, rxOut, ryOut, pal.primaryLine, 1.35, 'rgba(30, 41, 59, 0.55)', [5, 3], 'DETAIL_ELLIPSE_OUT');
      cadEllipse(ctx, cxA, cyA, rxIn, ryIn, pal.primaryLine, 1.25, pal.stoneFill, [5, 3], 'DETAIL_ELLIPSE_IN');

      // Wavy Braided Coir Fiber Mat (椰纖維毯) in the annulus between rxIn..rxOut (matching DXF 330A..330D)
      const nWaves = 44;
      const wavePts = [];
      for (let i = 0; i <= nWaves * 2; i++) {
        const ang = (i / (nWaves * 2)) * Math.PI * 2;
        const isOuter = (i % 2 === 0);
        const rx = isOuter ? (rxOut * 0.97) : (rxIn * 1.03);
        const ry = isOuter ? (ryOut * 0.97) : (ryIn * 1.03);
        wavePts.push([cxA + Math.cos(ang) * rx, cyA + Math.sin(ang) * ry]);
      }
      cadPoly(ctx, wavePts, pal.coirHatch, 1.15, true, null, [], 'COIR_FIBER_RING');

      // Interior Core: tightly packed small cobbles / plant fibers / topsoil (matching DXF 330E..332A)
      const nC = 6, nR = 4;
      for (let r = 0; r < nR; r++) {
        for (let c = 0; c < nC; c++) {
          const fx = ((c + 0.5 + (r % 2) * 0.16) / nC) * 2 - 1;
          const fy = ((r + 0.5) / nR) * 2 - 1;
          if (fx * fx + fy * fy > 0.72) continue;
          const sx = cxA + fx * rxIn * 0.85;
          const sy = cyA + fy * ryIn * 0.82;
          drawIrregularCobble(ctx, sx, sy, (rxIn / nC) * 0.78, (ryIn / nR) * 0.78, r * 13 + c * 7 + 5, pal, 'DETAIL_CORE_STONE');
        }
      }

      // Callouts for Detail A:
      // 1) 椰纖維毯
      cadLeaderDot(
        ctx,
        cxA + rxOut * 0.35, cyA - ryOut * 0.86,
        cxA + rxOut * 0.35, cyA - ryOut - 18,
        cxA + rxOut + 12, cyA - ryOut - 18,
        ['椰纖維毯'], pal, true, 11.5
      );

      // 2) 植物纖維、小卵(碎)石、現地資材或植生沃土
      cadLeaderDot(
        ctx,
        cxA + rxIn * 0.25, cyA - ryIn * 0.35,
        cxA + rxOut + 6, cyA - ryIn * 0.35,
        cxA + rxOut + 14, cyA - ryIn * 0.35,
        ['植物纖維、小卵(碎)石、', '現地資材或植生沃土'], pal, true, 11
      );

      const titleAY = cyA + ryOut + 28;
      cadText(ctx, '地工合成物網袋捲包詳圖', cxA + 20, titleAY, 15, pal.titleCyan, 'center', '700');
      cadLine(ctx, cxA - 68, titleAY + 10, cxA + 108, titleAY + 10, pal.titleCyan, 1.3);

      // ---------------------------------------------------------------------
      // DETAIL B: 捲包接合詳圖 (Right, matching DXF 32D7..32EE & 3400..3401)
      // ---------------------------------------------------------------------
      const jx0 = ox + 345;
      const jy0 = cyA - 46;
      const jHalfW = 58;
      const jH = 92;
      const jRad = 16;
      const jMidX = jx0 + jHalfW;
      const jx1 = jMidX + jHalfW;
      const jy1 = jy0 + jH;

      // Left Roll End (with rounded right corners at jMidX)
      const leftRollPts = [
        [jx0, jy0],
        [jMidX - jRad, jy0],
        [jMidX - jRad * 0.3, jy0 + jRad * 0.3],
        [jMidX, jy0 + jRad],
        [jMidX, jy1 - jRad],
        [jMidX - jRad * 0.3, jy1 - jRad * 0.3],
        [jMidX - jRad, jy1],
        [jx0, jy1]
      ];
      cadPoly(ctx, leftRollPts, pal.primaryLine, 1.45, false, pal.coirFill, [], 'JOINT_LEFT_ROLL');

      // Right Roll End (with rounded left corners at jMidX)
      const rightRollPts = [
        [jx1, jy0],
        [jMidX + jRad, jy0],
        [jMidX + jRad * 0.3, jy0 + jRad * 0.3],
        [jMidX, jy0 + jRad],
        [jMidX, jy1 - jRad],
        [jMidX + jRad * 0.3, jy1 - jRad * 0.3],
        [jMidX + jRad, jy1],
        [jx1, jy1]
      ];
      cadPoly(ctx, rightRollPts, pal.primaryLine, 1.45, false, pal.coirFill, [], 'JOINT_RIGHT_ROLL');

      // 45-degree NET Cross-Hatch inside Left & Right Roll Ends (matching DXF HATCH 32D7, 32DD)
      const drawNetHatch = (polyPts, xStart, xEnd) => {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(polyPts[0][0], polyPts[0][1]);
        for (let i = 1; i < polyPts.length; i++) ctx.lineTo(polyPts[i][0], polyPts[i][1]);
        ctx.closePath();
        ctx.clip();
        for (let d = -jH; d < (xEnd - xStart) + jH; d += 11) {
          cadLine(ctx, xStart + d, jy0, xStart + d - jH, jy1, pal.coirHatch, 0.8, [], 'NET_HATCH');
          cadLine(ctx, xStart + d - jH, jy0, xStart + d, jy1, pal.coirHatch, 0.8, [], 'NET_HATCH');
        }
        ctx.restore();
      };
      drawNetHatch(leftRollPts, jx0, jMidX);
      drawNetHatch(rightRollPts, jMidX, jx1);

      // Center Heavy Zigzag Stitching (麻繩或尼龍線縫合, matching DXF LWPOLYLINE 32E0)
      const stitchW = 15;
      const nStitches = 9;
      const stPts = [];
      for (let i = 0; i <= nStitches; i++) {
        const sy = jy0 + 6 + (i / nStitches) * (jH - 12);
        const sx = jMidX + (i % 2 === 0 ? -stitchW : stitchW);
        stPts.push([sx, sy]);
      }
      cadPoly(ctx, stPts, pal.pileOutline, 1.85, false, null, [], 'HEAVY_STITCH');

      // Left & Right Vertical Break Symbols (matching DXF Block `012751A` at jx0 and jx1)
      const drawBreakSym = (bx) => {
        const ym = (jy0 + jy1) / 2;
        cadPoly(ctx, [
          [bx, jy0 - 7],
          [bx, ym - 6],
          [bx - 5, ym - 2],
          [bx + 5, ym + 2],
          [bx, ym + 6],
          [bx, jy1 + 7]
        ], pal.dimLine, 1.2, false, null, [], 'DETAIL_BREAK');
      };
      drawBreakSym(jx0);
      drawBreakSym(jx1);

      // Callout: 麻繩或尼龍線縫合 (matching DXF 3400, 3401)
      cadLeaderDot(
        ctx,
        jMidX - stitchW * 0.6, jy0 + 18,
        jMidX - stitchW * 0.6, jy0 - 20,
        jMidX + 10, jy0 - 20,
        ['麻繩或尼龍線縫合'], pal, false, 12
      );

      cadText(ctx, '捲包接合詳圖', jMidX, titleAY, 15, pal.titleCyan, 'center', '700');
      cadLine(ctx, jMidX - 58, titleAY + 10, jMidX + 58, titleAY + 10, pal.titleCyan, 1.3);

      return {
        rightX: jx1 + 35,
        bottomY: titleAY + 24
      };
    }

    // =========================================================================
    // 7. VIEW 6: EXPLICIT FIGURE-NUMBER QUANTITY TABLE ON CANVAS
    // =========================================================================
    function drawExplicitFormulaTableOnCanvas(ctx, ox, oy, p, pal) {
      cadText(
        ctx,
        `【木樁捲包護岸 (圖號 0411-1) 每公尺數量計算式表 — 採用圖面標註數字顯式列式 (${p.N_rolls}層捲包・木樁L1=${p.L1}cm・全段=${p.L_tot_m.toFixed(1)}m)】`,
        ox, oy - 15, 13.5, pal.dimText, 'left', '700'
      );

      const colW = [210, 440, 82, 92, 52];
      const rowH = 26;
      const rows = [
        ['工程項目名稱 (依DXF圖面標註)', '採用圖面標註數字之顯式計算式 (每公尺單側基準)', '每m數量', `全段(${p.L_tot_m}m)`, '單位'],
        [`前方主木樁支數 (d1=${p.d1}cm, @S1=${p.S1}cm)`, p.formula_pile1_cnt, p.q_pile1_cnt.toFixed(2), (p.q_pile1_cnt * p.L_tot_m).toFixed(1), '支'],
        [`前方主木樁總長 (L1=${p.L1}cm, 貫入Lp=${p.Lp}cm)`, p.formula_pile1_len, p.q_pile1_len.toFixed(2), (p.q_pile1_len * p.L_tot_m).toFixed(1), 'M'],
        [`捲包固定樁支數 (d2=${p.d2}cm, @S2=${p.S2}cm)`, p.formula_pile2_cnt, p.q_pile2_cnt.toFixed(2), (p.q_pile2_cnt * p.L_tot_m).toFixed(1), '支'],
        [`捲包固定樁總長 (L2=${p.L2}cm)`, p.formula_pile2_len, p.q_pile2_len.toFixed(2), (p.q_pile2_len * p.L_tot_m).toFixed(1), 'M'],
        [`地工合成物網袋填充捲包 (${p.N_rolls}層, Φ=${p.D_roll}cm)`, p.formula_roll_len, p.q_roll_len.toFixed(2), (p.q_roll_len * p.L_tot_m).toFixed(1), 'M'],
        ['捲包內部填充材(小卵碎石/植物纖維/植生沃土)', p.formula_roll_vol, p.q_roll_vol.toFixed(2), (p.q_roll_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['捲包端頭麻繩或尼龍線縫合處', p.formula_seam_cnt, p.q_seam_cnt.toFixed(2), (p.q_seam_cnt * p.L_tot_m).toFixed(1), '處'],
        ['木樁後加鋪 L 型防蝕不織布 (設計原則6)', p.formula_geo_area, p.q_geo_area.toFixed(2), (p.q_geo_area * p.L_tot_m).toFixed(2), 'M²'],
        [`臨水面消能拋塊石 (寬${p.W_rip}cm)`, p.formula_riprap_vol, p.q_riprap_vol.toFixed(2), (p.q_riprap_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`背側回填現地土壤 (1:${p.m_back.toFixed(0)}植生緩坡)`, p.formula_backfill_vol, p.q_backfill_vol.toFixed(2), (p.q_backfill_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rows.length * rowH;

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(ox, oy, totW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [ox, oy],
        [ox + totW, oy],
        [ox + totW, oy + totH],
        [ox, oy + totH]
      ], pal.primaryLine, 1.45, true, null, [], 'FORMULA_TABLE');

      for (let r = 1; r < rows.length; r++) {
        cadLine(ctx, ox, oy + r * rowH, ox + totW, oy + r * rowH, pal.tableBorder, 0.95);
      }

      let vx = ox;
      for (let c = 0; c < colW.length - 1; c++) {
        vx += colW[c];
        cadLine(ctx, vx, oy, vx, oy + totH, pal.tableBorder, 0.95);
      }

      rows.forEach((rData, rIdx) => {
        let cx = ox;
        const ry = oy + (rIdx + 0.5) * rowH;
        const isHeader = rIdx === 0;
        rData.forEach((cellStr, cIdx) => {
          const cw = colW[cIdx];
          const align = ((cIdx === 0 || cIdx === 1) && !isHeader) ? 'left' : 'center';
          const tx = align === 'left' ? cx + 8 : cx + cw / 2;
          const color = isHeader ? pal.textMain : (cIdx === 2 ? pal.dimText : (cIdx === 3 ? pal.pileOutline : pal.textSub));
          cadText(ctx, cellStr, tx, ry, isHeader ? 11.2 : 10.6, color, align, (isHeader || cIdx === 2 || cIdx === 3) ? '700' : '500');
          cx += cw;
        });
      });

      return { bottomY: oy + totH };
    }

    // =========================================================================
    // 8. MAIN RENDER ENGINE & LIVE UI UPDATER
    // =========================================================================
    function updateSidebarSummary(p) {
      document.getElementById('stat_tier_tag').textContent = `${p.N_rolls}層・L1=${p.L1}cm`;
      document.getElementById('stat_pile_m').textContent = `${p.q_pile1_cnt.toFixed(2)} + ${p.q_pile2_cnt.toFixed(2)} 支/m`;
      document.getElementById('stat_roll_m').textContent = `${p.q_roll_len.toFixed(1)}M (${p.q_roll_vol.toFixed(2)}M³)`;
      document.getElementById('stat_geo_m').textContent = `${p.q_geo_area.toFixed(2)} M²/m`;
      document.getElementById('stat_rip_m').textContent = `${p.q_riprap_vol.toFixed(2)} M³/m`;
    }

    function renderAll() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      const pal = getPalette();
      const p = getParams();

      updateSidebarSummary(p);
      document.getElementById('zoom-indicator').textContent = `${Math.round(viewCam.scale * 100)}%`;

      dxfEntities = [];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(viewCam.offsetX, viewCam.offsetY);
      ctx.scale(viewCam.scale, viewCam.scale);

      const s = 1.25; // Base scale for cm -> CAD canvas units

      if (currentView === 'SECTION_DETAIL') {
        const bDet = drawCoirRollDetailsCluster(ctx, 75, 15, p, pal);
        const bSec = drawCrossSectionView(ctx, 75, bDet.bottomY + 25, s, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 65, bSec.bottomY + 42, p, pal);
      } else if (currentView === 'ELEV_PLAN') {
        const bElev = drawElevationAndPlanViews(ctx, 75, 15, s * 1.15, p, pal);
        const bDet = drawCoirRollDetailsCluster(ctx, bElev.rightX + 45, 35, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 65, Math.max(bElev.bottomY, bDet.bottomY) + 42, p, pal);
      } else {
        // 'ALL' Full Standard Sheet Layout (Matching A3 Layout 4-11 of DXF):
        // - Left Column: 立面圖 + 平面圖(1:1對齊) + 木樁/固定樁參數符號說明
        // - Right Top: 地工合成物網袋捲包詳圖 + 捲包接合詳圖
        // - Right Bottom: 斷面圖 (已剔除自然地形線)
        // - Bottom Full-Width: 圖面標註數字顯式計算式表
        const bLeft = drawElevationAndPlanViews(ctx, 45, 15, s, p, pal);

        const rightColX = bLeft.rightX + 55;
        const bDet = drawCoirRollDetailsCluster(ctx, rightColX, 12, p, pal);
        const bSec = drawCrossSectionView(ctx, rightColX + 10, bDet.bottomY + 18, s * 0.96, p, pal);

        const tableY = Math.max(bLeft.bottomY, bSec.bottomY) + 45;
        drawExplicitFormulaTableOnCanvas(ctx, 55, tableY, p, pal);
      }

      ctx.restore();
    }

    // =========================================================================
    // 9. UI CONTROLS, AUTO-SYNC & DXF / CSV EXPORTERS
    // =========================================================================
    function onRollDiaChange() {
      const dRoll = parseFloat(document.getElementById('inp_D_roll').value) || 50;
      document.getElementById('inp_W_roll').value = Math.round(dRoll * 2.0);
      renderAll();
    }

    function onParamChange() {
      renderAll();
    }

    function resetToOrig() {
      Object.keys(ORIG_COIR_REVETMENT).forEach(k => {
        const el = document.getElementById('inp_' + k);
        if (el) el.value = ORIG_COIR_REVETMENT[k];
      });
      renderAll();
    }

    function switchView(view) {
      currentView = view;
      const specEl = document.getElementById('specPanel');
      const tabs = {
        ALL: document.getElementById('tab-all'),
        SECTION_DETAIL: document.getElementById('tab-sec'),
        ELEV_PLAN: document.getElementById('tab-elev'),
        SPEC: document.getElementById('tab-spec')
      };
      Object.keys(tabs).forEach(k => {
        if (!tabs[k]) return;
        tabs[k].className = (k === view)
          ? 'px-3 py-1.5 rounded-md text-xs font-semibold transition-all bg-emerald-600 text-white shadow'
          : 'px-3 py-1.5 rounded-md text-xs font-medium transition-all text-slate-400 hover:text-white';
      });
      if (view === 'SPEC') {
        specEl.classList.remove('hidden');
      } else {
        specEl.classList.add('hidden');
        fitViewToScreen();
      }
    }

    function toggleGhost() {
      showGhost = !showGhost;
      const btn = document.getElementById('btn-ghost');
      btn.className = showGhost
        ? 'px-2.5 py-1 rounded bg-emerald-950/90 border border-emerald-600/60 text-xs text-emerald-300 flex items-center gap-1 transition'
        : 'px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-400 flex items-center gap-1 transition';
      btn.innerHTML = showGhost
        ? '<span>📏</span> <span>原圖基準虛線: 開啟</span>'
        : '<span>📏</span> <span>原圖基準虛線: 關閉</span>';
      renderAll();
    }

    function toggleTheme() {
      isDarkTheme = !isDarkTheme;
      document.getElementById('theme-label').textContent = isDarkTheme ? '深色 CAD 藍圖' : '白底工程出圖';
      renderAll();
    }

    function fitViewToScreen() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (currentView === 'SECTION_DETAIL') {
        viewCam.scale = Math.min(rect.width / 1080, rect.height / 1020) * 0.93;
        viewCam.offsetX = Math.max(25, (rect.width - 980 * viewCam.scale) / 2);
        viewCam.offsetY = 16;
      } else if (currentView === 'ELEV_PLAN') {
        viewCam.scale = Math.min(rect.width / 1180, rect.height / 920) * 0.93;
        viewCam.offsetX = Math.max(25, (rect.width - 1080 * viewCam.scale) / 2);
        viewCam.offsetY = 16;
      } else {
        viewCam.scale = Math.min(rect.width / 1380, rect.height / 1080) * 0.94;
        viewCam.offsetX = Math.max(20, (rect.width - 1300 * viewCam.scale) / 2);
        viewCam.offsetY = 14;
      }
      renderAll();
    }

    function zoomByButton(factor) {
      const canvas = document.getElementById('cadCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
      viewCam.offsetX = cx - (cx - viewCam.offsetX) * (nextScale / viewCam.scale);
      viewCam.offsetY = cy - (cy - viewCam.offsetY) * (nextScale / viewCam.scale);
      viewCam.scale = nextScale;
      renderAll();
    }

    function buildStandardAutoCadDXF(entities) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const layerSet = new Set(['0', 'TEXT', 'DIM', 'PILE', 'COIR_ROLL']);
      const toAsciiLayer = (name) => String(name || '0').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || '0';
      const toCadAscii = (str) => {
        let out = '';
        const s = String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
        for (let i = 0; i < s.length; i++) {
          const c = s.charCodeAt(i);
          out += (c >= 32 && c <= 126) ? s[i] : ('\\U+' + c.toString(16).toUpperCase().padStart(4, '0'));
        }
        return out;
      };
      const expandPt = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };

      for (const e of entities) {
        layerSet.add(toAsciiLayer(e.layer));
        if (e.type === 'LINE') {
          expandPt(e.x1, e.y1); expandPt(e.x2, e.y2);
        } else if (e.type === 'CIRCLE') {
          expandPt(e.cx - e.r, e.cy - e.r); expandPt(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'TEXT') {
          expandPt(e.x, e.y);
          expandPt(e.x + String(e.str || '').length * (e.size || 10) * 0.8, e.y + (e.size || 10));
        }
      }
      if (!isFinite(minX)) { minX = 0; minY = -1200; maxX = 1600; maxY = 0; }
      const padX = (maxX - minX) * 0.08 + 20;
      const padY = (maxY - minY) * 0.08 + 20;
      minX -= padX; maxX += padX; minY -= padY; maxY += padY;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, vh = Math.max(200, maxY - minY);

      const lines = [];
      const pair = (code, val) => { lines.push(String(code).padStart(3, ' ')); lines.push(String(val)); };

      pair(0, 'SECTION'); pair(2, 'HEADER');
      pair(9, '$ACADVER'); pair(1, 'AC1009');
      pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pair(9, '$EXTMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4)); pair(30, '0.0');
      pair(9, '$EXTMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4)); pair(30, '0.0');
      pair(9, '$LIMMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4));
      pair(9, '$LIMMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4));
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'TABLES');
      pair(0, 'TABLE'); pair(2, 'VPORT'); pair(70, 1);
      pair(0, 'VPORT'); pair(2, '*ACTIVE'); pair(70, 0);
      pair(10, '0.0'); pair(20, '0.0'); pair(11, '1.0'); pair(21, '1.0');
      pair(12, cx.toFixed(4)); pair(22, cy.toFixed(4));
      pair(13, '0.0'); pair(23, '0.0'); pair(14, '1.0'); pair(24, '1.0');
      pair(15, '0.0'); pair(25, '0.0'); pair(16, '0.0'); pair(26, '0.0'); pair(36, '1.0');
      pair(17, '0.0'); pair(27, '0.0'); pair(37, '0.0');
      pair(40, vh.toFixed(4)); pair(41, '1.45'); pair(42, '50.0'); pair(43, '0.0'); pair(44, '0.0');
      pair(50, '0.0'); pair(51, '0.0'); pair(71, 0); pair(72, 100); pair(73, 1); pair(74, 1); pair(75, 0); pair(76, 0); pair(77, 0); pair(78, 0);
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, 1);
      pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, 64); pair(3, 'Solid line'); pair(72, 65); pair(73, 0); pair(40, '0.0');
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, layerSet.size);
      for (const lyr of layerSet) {
        const col = lyr.includes('DIM') ? 4 : (lyr.includes('PILE') ? 2 : (lyr.includes('ROLL') ? 6 : 7));
        pair(0, 'LAYER'); pair(2, lyr); pair(70, 64); pair(62, col); pair(6, 'CONTINUOUS');
      }
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'STYLE'); pair(70, 1);
      pair(0, 'STYLE'); pair(2, 'STANDARD'); pair(70, 0); pair(40, '0.0'); pair(41, '1.0'); pair(50, '0.0'); pair(71, 0); pair(42, '10.0'); pair(3, 'romans.shx'); pair(4, 'chineset.shx');
      pair(0, 'ENDTAB');
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'BLOCKS'); pair(0, 'ENDSEC');
      pair(0, 'SECTION'); pair(2, 'ENTITIES');

      for (const e of entities) {
        const lyr = toAsciiLayer(e.layer);
        if (e.type === 'LINE' && isFinite(e.x1) && isFinite(e.y1) && isFinite(e.x2) && isFinite(e.y2)) {
          pair(0, 'LINE'); pair(8, lyr); pair(10, e.x1.toFixed(4)); pair(20, e.y1.toFixed(4)); pair(30, '0.0'); pair(11, e.x2.toFixed(4)); pair(21, e.y2.toFixed(4)); pair(31, '0.0');
        } else if (e.type === 'CIRCLE' && isFinite(e.cx) && isFinite(e.cy) && isFinite(e.r) && e.r > 0) {
          pair(0, 'CIRCLE'); pair(8, lyr); pair(10, e.cx.toFixed(4)); pair(20, e.cy.toFixed(4)); pair(30, '0.0'); pair(40, e.r.toFixed(4));
        } else if (e.type === 'TEXT') {
          const cleanStr = toCadAscii(e.str);
          if (!cleanStr || !isFinite(e.x) || !isFinite(e.y)) continue;
          const h = Math.max(2.5, e.size || 9);
          pair(0, 'TEXT'); pair(8, lyr); pair(10, e.x.toFixed(4)); pair(20, (e.y - h * 0.35).toFixed(4)); pair(30, '0.0'); pair(40, h.toFixed(2)); pair(1, cleanStr); pair(7, 'STANDARD');
        }
      }
      pair(0, 'ENDSEC'); pair(0, 'EOF');
      return lines.join('\r\n') + '\r\n';
    }

    function exportDXF() {
      renderAll();
      const dxf = buildStandardAutoCadDXF(dxfEntities);
      const blob = new Blob([dxf], { type: 'text/plain;charset=ascii' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const p = getParams();
      a.download = `木樁捲包護岸標準圖_0411-1_${p.N_rolls}層_L1_${p.L1}cm_無地形線.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function exportCSV() {
      const p = getParams();
      const rows = [
        [`木樁捲包護岸標準圖 (圖號 0411-1 / ${p.N_rolls}層捲包) - 圖面標註數字顯式列式數量計算書`],
        ['工程項目名稱', '採用圖面標註數字之顯式計算式 (每公尺單側)', '每公尺數量', `全段數量(${p.L_tot_m}m)`, '單位'],
        [`前方主木樁支數 (d1=${p.d1}cm, @S1=${p.S1}cm)`, `'${p.formula_pile1_cnt}`, p.q_pile1_cnt.toFixed(2), (p.q_pile1_cnt * p.L_tot_m).toFixed(1), '支'],
        [`前方主木樁總長 (L1=${p.L1}cm, 貫入Lp=${p.Lp}cm)`, `'${p.formula_pile1_len}`, p.q_pile1_len.toFixed(2), (p.q_pile1_len * p.L_tot_m).toFixed(1), 'M'],
        [`捲包固定樁支數 (d2=${p.d2}cm, @S2=${p.S2}cm)`, `'${p.formula_pile2_cnt}`, p.q_pile2_cnt.toFixed(2), (p.q_pile2_cnt * p.L_tot_m).toFixed(1), '支'],
        [`捲包固定樁總長 (L2=${p.L2}cm)`, `'${p.formula_pile2_len}`, p.q_pile2_len.toFixed(2), (p.q_pile2_len * p.L_tot_m).toFixed(1), 'M'],
        [`地工合成物網袋填充捲包 (${p.N_rolls}層, Φ=${p.D_roll}cm)`, `'${p.formula_roll_len}`, p.q_roll_len.toFixed(2), (p.q_roll_len * p.L_tot_m).toFixed(1), 'M'],
        ['捲包內部填充材(小卵碎石/植物纖維/植生沃土)', `'${p.formula_roll_vol}`, p.q_roll_vol.toFixed(2), (p.q_roll_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['捲包端頭麻繩或尼龍線縫合處', `'${p.formula_seam_cnt}`, p.q_seam_cnt.toFixed(2), (p.q_seam_cnt * p.L_tot_m).toFixed(1), '處'],
        ['木樁後加鋪 L 型防蝕不織布 (設計原則6)', `'${p.formula_geo_area}`, p.q_geo_area.toFixed(2), (p.q_geo_area * p.L_tot_m).toFixed(2), 'M²'],
        [`臨水面消能拋塊石 (寬${p.W_rip}cm)`, `'${p.formula_riprap_vol}`, p.q_riprap_vol.toFixed(2), (p.q_riprap_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`背側回填現地土壤 (1:${p.m_back.toFixed(0)}植生緩坡)`, `'${p.formula_backfill_vol}`, p.q_backfill_vol.toFixed(2), (p.q_backfill_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `木樁捲包護岸顯式列式數量計算書_0411-1_${p.N_rolls}層.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function initInteractions() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        viewCam.isDragging = true;
        viewCam.dragStartX = e.clientX - viewCam.offsetX;
        viewCam.dragStartY = e.clientY - viewCam.offsetY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!viewCam.isDragging) return;
        viewCam.offsetX = e.clientX - viewCam.dragStartX;
        viewCam.offsetY = e.clientY - viewCam.dragStartY;
        renderAll();
      });

      window.addEventListener('mouseup', () => {
        viewCam.isDragging = false;
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
        viewCam.offsetX = mx - (mx - viewCam.offsetX) * (nextScale / viewCam.scale);
        viewCam.offsetY = my - (my - viewCam.offsetY) * (nextScale / viewCam.scale);
        viewCam.scale = nextScale;
        renderAll();
      }, { passive: false });

      window.addEventListener('resize', renderAll);
    }

    window.onload = function () {
      initInteractions();
      fitViewToScreen();
    };
  

  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }


  function __A(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  const __n = (k, d) => { const v = parseFloat(RR ? RR[k] : undefined); return Number.isFinite(v) ? v : d; };
  const __ell = (cx, cz, rx, rz, n) => Array.from({ length: n || 24 }, (_, i) => { const a = i / (n || 24) * 2 * Math.PI; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
  const __f = (v, d) => (+v).toFixed(d === undefined ? 2 : d);
  function setInputs(R, keys) { keys.forEach(k => { if (R && R[k] !== undefined && R[k] !== null && R[k] !== '') el('inp_' + k).value = String(R[k]); else el('inp_' + k).value = ''; }); }
  function sheet(fn, s, m) { O = []; const PAL = getPalette(), p = Object.assign({}, m.p, m.OV); fn(p, PAL); const sc = 1 / s; return O.map(o => { const q = Object.assign({}, o); if (q.p) q.p = q.p.map(([x, y]) => [x * sc, y * sc]); if (q.x !== undefined) { q.x *= sc; q.y *= sc; } if (q.r) q.r *= sc; if (q.h) q.h *= sc; return q; }); }
  const __def = (p, D) => { Object.keys(D).forEach(k => { p[k] = __n(k, D[k]); }); };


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

  return { model, prims };
})();
TCO_T['wpr'] = (function () {

  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };


    // =========================================================================
    // 1. ORIGINAL DXF BASELINE CONSTANTS & GLOBAL STATE (PURE ASCII IDENTIFIERS)
    // =========================================================================
    const ORIG_TIMBER = {
      N_tiers: 3,
      L_pile: 200,
      Lp_embed: 130,
      D_pile: 15,
      D_lath: 8,
      S_strut: 100,
      m_slope: 2.04,
      W_step: 245,
      H_step: 120,
      T_cobble: 20,
      T_soil: 10,
      L_geo_lap: 85,
      W_rip: 100,
      H_rip: 80,
      L_plan: 300,
      L_tot_m: 20.0
    };

    let currentView = 'ALL'; // 'ALL', 'PLAN_ELEV', 'SECTION_DETAIL', 'AUDIT'
    let showGhost = false;
    let isDarkTheme = true;

    let viewCam = {
      scale: 0.62,
      offsetX: 30,
      offsetY: 14,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0
    };

    let dxfEntities = [];

    // =========================================================================
    // 2. PARAMETER READER & EXPLICIT FIGURE-NUMBER FORMULA ENGINE
    // =========================================================================
    function getParams() {
      const num = (id, def) => {
        const el = document.getElementById(id);
        if (!el) return def;
        const v = parseFloat(el.value);
        return isNaN(v) ? def : v;
      };

      const p = {
        N_tiers: Math.max(1, Math.min(15, Math.round(num('inp_N_tiers', 3)))),
        L_pile: Math.max(100, num('inp_L_pile', 200)),
        Lp_embed: Math.max(50, num('inp_Lp_embed', 130)),
        D_pile: Math.max(8, num('inp_D_pile', 15)),
        D_lath: Math.max(5, num('inp_D_lath', 8)),
        S_strut: Math.max(40, num('inp_S_strut', 100)),
        m_slope: Math.max(0.4, num('inp_m_slope', 2.04)),
        W_step: Math.max(80, num('inp_W_step', 245)),
        H_step: Math.max(40, num('inp_H_step', 120)),
        T_cobble: Math.max(10, num('inp_T_cobble', 20)),
        T_soil: Math.max(5, num('inp_T_soil', 10)),
        L_geo_lap: Math.max(30, num('inp_L_geo_lap', 85)),
        W_rip: Math.max(50, num('inp_W_rip', 100)),
        H_rip: Math.max(30, num('inp_H_rip', 80)),
        L_plan: Math.max(150, num('inp_L_plan', 300)),
        L_tot_m: Math.max(1, num('inp_L_tot_m', 20.0))
      };

      const dispEl = document.getElementById('disp_strut_span');
      if (dispEl) dispEl.value = `間隔 ${p.S_strut * 2}cm 一支 (上下層雙樁與單樁交錯)`;

      // Clamp embedment Lp so exposed height H_exp = L_pile - Lp_embed >= 40cm
      p.Lp_embed = Math.min(p.L_pile - 40, p.Lp_embed);
      p.H_exp = p.L_pile - p.Lp_embed; // 200 - 130 = 70 cm exposed in front

      const Lpile_m = +(p.L_pile / 100).toFixed(2);     // 2.00 m
      const Dpile_m = +(p.D_pile / 100).toFixed(2);     // 0.15 m
      const Dlath_m = +(p.D_lath / 100).toFixed(2);     // 0.08 m
      const Wstep_m = +(p.W_step / 100).toFixed(2);     // 2.45 m
      const Hstep_m = +(p.H_step / 100).toFixed(2);     // 1.20 m
      const Tcob_m = +(p.T_cobble / 100).toFixed(2);    // 0.20 m
      const Tsoil_m = +(p.T_soil / 100).toFixed(2);     // 0.10 m
      const Lgeo_m = +(p.L_geo_lap / 100).toFixed(2);   // 0.85 m
      const Wrip_m = +(p.W_rip / 100).toFixed(2);       // 1.00 m
      const Hrip_m = +(p.H_rip / 100).toFixed(2);       // 0.80 m
      const Sstrut_m = +(p.S_strut / 100).toFixed(2);   // 1.00 m

      // 1. 圓或方木樁 (Φ=10~15cm, L=200cm):
      // Every 2*S_strut (200cm = 2.0m), each tier row has 1 paired-pile (2支) + 1 single-pile (1支) = 3支 per 2m = 1.5支/m/排
      // Across N_tiers rows: N_tiers * (3支 / 2.00m)
      const span2m = +(2 * Sstrut_m).toFixed(2);
      p.q_pile_cnt = +(p.N_tiers * (3 / span2m)).toFixed(2);
      p.formula_pile_cnt = `${p.N_tiers}階 * [每${p.S_strut * 2}cm含雙樁2支+單樁1支 = 3支 / ${span2m.toFixed(2)}m]`;

      p.q_pile_len = +(p.q_pile_cnt * Lpile_m).toFixed(2);
      p.formula_pile_len = `${p.q_pile_cnt.toFixed(2)}支/m * (${p.L_pile}/100)m`;

      // 2. 圓或方木條擋土橫木 (Φ=約8cm) & 木橫桿 (間隔200cm一支):
      const nLathsPerTier = Math.max(4, Math.round(p.H_step / p.D_lath)); // 120 / 8 = 15 支/階
      const hasFirstBayStrut = (p.N_tiers >= 2) ? 1 : 0;
      const strutLenPerM = hasFirstBayStrut ? +((Wstep_m - 0.10) / span2m).toFixed(2) : 0;
      p.q_lath_len = +(p.N_tiers * nLathsPerTier * 1.0 + strutLenPerM).toFixed(2);
      p.formula_lath_len = `${p.N_tiers}階 * (${p.H_step}/${p.D_lath}=${nLathsPerTier}支)*1.0m` +
        (hasFirstBayStrut ? ` + 木橫桿(${Wstep_m.toFixed(2)}-0.10)/${span2m.toFixed(2)}m` : '');

      // 3. 橫桿間鋪平均長徑 20cm 之卵塊石 (First tier bay):
      const cobbleNetW_m = Math.max(0.5, +(Wstep_m - Dpile_m - 0.10).toFixed(2));
      p.q_cobble_vol = (p.N_tiers >= 2) ? +(cobbleNetW_m * Tcob_m * 1.0).toFixed(2) : 0;
      p.formula_cobble_vol = (p.N_tiers >= 2)
        ? `[(${Wstep_m.toFixed(2)} - ${Dpile_m.toFixed(2)} - 0.10) * ${Tcob_m.toFixed(2)}] * 1.00m`
        : `單階無橫桿間卵塊石 = 0.00`;

      // 4. 坡腳拋石 (Riprap toe protection):
      p.q_riprap_vol = +(Wrip_m * Hrip_m * 0.90).toFixed(2);
      p.formula_riprap_vol = `${Wrip_m.toFixed(2)} * ${Hrip_m.toFixed(2)} * 0.90(梯形折減)`;

      // 5. 鋪設不織布 (Geotextile L-wrap behind each tier wall):
      p.q_geo_area = +(p.N_tiers * (Hstep_m + Lgeo_m) * 1.0).toFixed(2);
      p.formula_geo_area = `${p.N_tiers}階 * (${Hstep_m.toFixed(2)} + ${Lgeo_m.toFixed(2)}折入) * 1.00m`;

      // 6. 坡面客沃土 (厚 10cm) & 植草覆蓋 (Grass seeding on upper vegetated tiers):
      const slopeBayLen_m = +Math.hypot(Wstep_m, Hstep_m).toFixed(2);
      const vegSlopeCount = Math.max(1, p.N_tiers - 1);
      p.q_grass_area = +(vegSlopeCount * slopeBayLen_m * 1.0).toFixed(2);
      p.formula_grass_area = `${vegSlopeCount}階植生坡 * √(${Wstep_m.toFixed(2)}² + ${Hstep_m.toFixed(2)}²) * 1.00m = ${vegSlopeCount} * ${slopeBayLen_m.toFixed(2)}`;

      p.q_soil_vol = +(p.q_grass_area * Tsoil_m).toFixed(2);
      p.formula_soil_vol = `${p.q_grass_area.toFixed(2)}M² * ${Tsoil_m.toFixed(2)}m(客沃土厚${p.T_soil}cm)`;

      // 7. 回填現地挖方顆粒性材料(或砂石場粒料):
      p.q_backfill_vol = +(p.N_tiers * 0.5 * Wstep_m * Hstep_m).toFixed(2);
      p.formula_backfill_vol = `${p.N_tiers}階 * [0.5 * ${Wstep_m.toFixed(2)} * ${Hstep_m.toFixed(2)}] * 1.00m`;

      return p;
    }

    // =========================================================================
    // 3. CAD PRIMITIVES & DXF RECORDING ENGINE
    // =========================================================================
    function getPalette() {
      if (isDarkTheme) {
        return {
          bg: '#0b1120',
          primaryLine: '#f8fafc',
          secondaryLine: '#94a3b8',
          woodLine: '#fbbf24',
          woodGrain: '#22c55e',
          woodFill: 'rgba(180, 83, 9, 0.30)',
          lathFill: 'rgba(217, 119, 6, 0.25)',
          geotextileLine: '#fde047',
          cobbleLine: '#cbd5e1',
          cobbleFill: 'rgba(71, 85, 105, 0.40)',
          riprapLine: '#e2e8f0',
          soilHatch: '#a3e635',
          grassLine: '#4ade80',
          dimLine: '#22d3ee',
          dimText: '#67e8f9',
          leaderLine: '#38bdf8',
          textMain: '#f8fafc',
          textSub: '#cbd5e1',
          titleRed: '#f87171',
          ghostLine: 'rgba(244, 63, 94, 0.42)',
          tableBorder: '#64748b',
          tableHeaderBg: 'rgba(30, 41, 59, 0.88)'
        };
      } else {
        return {
          bg: '#ffffff',
          primaryLine: '#0f172a',
          secondaryLine: '#475569',
          woodLine: '#78350f',
          woodGrain: '#15803d',
          woodFill: 'rgba(217, 119, 6, 0.20)',
          lathFill: 'rgba(245, 158, 11, 0.20)',
          geotextileLine: '#ca8a04',
          cobbleLine: '#334155',
          cobbleFill: 'rgba(226, 232, 240, 0.55)',
          riprapLine: '#0f172a',
          soilHatch: '#4d7c0f',
          grassLine: '#15803d',
          dimLine: '#0284c7',
          dimText: '#0f172a',
          leaderLine: '#0369a1',
          textMain: '#0f172a',
          textSub: '#334155',
          titleRed: '#dc2626',
          ghostLine: 'rgba(225, 29, 72, 0.42)',
          tableBorder: '#1e293b',
          tableHeaderBg: 'rgba(241, 245, 249, 0.92)'
        };
      }
    }

    function cadLine(ctx, x1, y1, x2, y2, color, width = 1.35, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'LINE', x1, y1: -y1, x2, y2: -y2, layer });
    }

    function cadPoly(ctx, pts, color, width = 1.5, close = true, fill = null, dash = [], layer = '0') {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < pts.length - 1; i++) {
        dxfEntities.push({
          type: 'LINE',
          x1: pts[i][0], y1: -pts[i][1],
          x2: pts[i + 1][0], y2: -pts[i + 1][1],
          layer
        });
      }
      if (close) {
        const last = pts[pts.length - 1];
        dxfEntities.push({
          type: 'LINE',
          x1: last[0], y1: -last[1],
          x2: pts[0][0], y2: -pts[0][1],
          layer
        });
      }
    }

    function cadCircle(ctx, cx, cy, r, color, width = 1.25, fill = null, layer = 'PILE') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'CIRCLE', cx, cy: -cy, r, layer });
    }

    function cadText(ctx, str, x, y, size = 12, color = '#f8fafc', align = 'left', weight = 'normal', angleDeg = 0, layer = 'TEXT') {
      ctx.save();
      ctx.translate(x, y);
      if (angleDeg !== 0) ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.font = `${weight} ${size}px "Inter", "Microsoft JhengHei", serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, 0, 0);
      ctx.restore();
      dxfEntities.push({ type: 'TEXT', str: String(str), x, y: -y, size: size * 0.75, layer });
    }

    // Leader Callout with solid dot or arrowhead (matching DXF `_Dot` leader style)
    function cadLeaderDot(ctx, tx, ty, kx, ky, ex, ey, lines, pal, useDot = true, fontSize = 11.5) {
      cadLine(ctx, tx, ty, kx, ky, pal.leaderLine, 1.15, [], 'LEADER');
      cadLine(ctx, kx, ky, ex, ey, pal.leaderLine, 1.15, [], 'LEADER');

      if (useDot) {
        cadCircle(ctx, tx, ty, 2.3, pal.leaderLine, 1.0, pal.leaderLine, 'LEADER_DOT');
      } else {
        const dx = tx - kx, dy = ty - ky;
        const L = Math.hypot(dx, dy) || 1;
        const ux = dx / L, uy = dy / L;
        const nx = -uy, ny = ux;
        ctx.save();
        ctx.fillStyle = pal.leaderLine;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - ux * 7 + nx * 2.3, ty - uy * 7 + ny * 2.3);
        ctx.lineTo(tx - ux * 7 - nx * 2.3, ty - uy * 7 - ny * 2.3);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const align = ex >= kx ? 'left' : 'right';
      const pad = ex >= kx ? 5 : -5;
      const arr = Array.isArray(lines) ? lines : [lines];
      arr.forEach((ln, idx) => {
        const yOff = (idx - (arr.length - 1) / 2) * (fontSize + 4);
        cadText(ctx, ln, ex + pad, ey + yOff, fontSize, pal.textMain, align, '600', 0, 'TEXT');
      });
    }

    function cadDim(ctx, x1, y1, x2, y2, offset, labelStr, pal, fontSize = 11.5) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      if (L < 1e-3) return;
      const ux = dx / L, uy = dy / L;
      const sign = offset >= 0 ? 1 : -1;
      const nx = -uy * sign, ny = ux * sign;
      const absOff = Math.abs(offset);
      const gap = 6;
      const extOver = 5;

      const sx1 = x1 + nx * gap, sy1 = y1 + ny * gap;
      const ex1 = x1 + nx * (absOff + extOver), ey1 = y1 + ny * (absOff + extOver);
      const sx2 = x2 + nx * gap, sy2 = y2 + ny * gap;
      const ex2 = x2 + nx * (absOff + extOver), ey2 = y2 + ny * (absOff + extOver);

      const dx1 = x1 + nx * absOff, dy1 = y1 + ny * absOff;
      const dx2 = x2 + nx * absOff, dy2 = y2 + ny * absOff;

      if (absOff > 3) {
        cadLine(ctx, sx1, sy1, ex1, ey1, pal.dimLine, 1.0, [], 'DIM');
        cadLine(ctx, sx2, sy2, ex2, ey2, pal.dimLine, 1.0, [], 'DIM');
      }

      const mx = (dx1 + dx2) / 2, my = (dy1 + dy2) / 2;
      const textGap = Math.max(String(labelStr).length * fontSize * 0.62 + 10, 24);

      if (L > textGap + 14) {
        cadLine(ctx, dx1, dy1, mx - ux * (textGap / 2), my - uy * (textGap / 2), pal.dimLine, 1.05, [], 'DIM');
        cadLine(ctx, mx + ux * (textGap / 2), my + uy * (textGap / 2), dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      } else {
        cadLine(ctx, dx1, dy1, dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      }

      const aL = Math.min(6.5, L * 0.25), aW = 2.0;
      ctx.save();
      ctx.fillStyle = pal.dimLine;
      ctx.beginPath();
      ctx.moveTo(dx1, dy1);
      ctx.lineTo(dx1 + ux * aL + nx * aW, dy1 + uy * aL + ny * aW);
      ctx.lineTo(dx1 + ux * aL - nx * aW, dy1 + uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dx2, dy2);
      ctx.lineTo(dx2 - ux * aL + nx * aW, dy2 - uy * aL + ny * aW);
      ctx.lineTo(dx2 - ux * aL - nx * aW, dy2 - uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      cadText(ctx, labelStr, mx, my, fontSize, pal.dimText, 'center', '600', angle, 'DIM_TEXT');
    }

    // CAD Break-Line Symbol (截斷線 Z-symbol) matching DXF entity 1A9F3 / 140E5
    function drawBreakLine(ctx, x1, y1, x2, y2, pal) {
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      const nx = -uy, ny = ux;
      const zSpan = 7, zAmp = 6.5;

      cadPoly(ctx, [
        [x1, y1],
        [mx - ux * zSpan, my - uy * zSpan],
        [mx - ux * (zSpan * 0.35) + nx * zAmp, my - uy * (zSpan * 0.35) + ny * zAmp],
        [mx + ux * (zSpan * 0.35) - nx * zAmp, my + uy * (zSpan * 0.35) - ny * zAmp],
        [mx + ux * zSpan, my + uy * zSpan],
        [x2, y2]
      ], pal.dimLine, 1.15, false, null, [], 'BREAK_LINE');
    }

    // =========================================================================
    // 4. VIEW 1: TOP-LEFT PLAN VIEW (木排樁護岸平面圖 Scale: 1/50)
    //    100% Faithful to User's AutoCAD Screenshot (`image_a64726.png`):
    //    - Supports ANY user-specified tier count `p.N_tiers`!
    //    - Row 1 (Left, and odd tiers):
    //      * Tangent DOUBLE piles just ABOVE the horizontal cross-struts (at y = 20, 220...)
    //      * SINGLE piles at the mid-bay & bottom boundary (at y = 120, 300...)
    //    - Row 2 (Middle, and even tiers):
    //      * STAGGERED vertically relative to Row 1!
    //      * Tangent DOUBLE piles just BELOW the horizontal cross-struts (at y = 75, 275...) with joint tick on lath strip
    //      * SINGLE pile at mid-compartment (at y = 175...)
    //    - Timber Cross-Struts (木橫桿 間隔200cm一支): Drawn ONLY at 200cm intervals (y = 26, 226...) with 3 green wood grain lines!
    //    - Bay 1 (between Row 1 & Row 2): Densely packed interlocking orange 20cm cobbles + small interstitial chink pebbles!
    //    - Behind Row 2..N lath strips: Granular gravel strip (顆粒性材料/砂石場粒料) + SWAMP & GRASS ecological symbols
    // =========================================================================
    function drawTimberPilePlanView(ctx, ox, oy, s, p, pal) {
      const L_plan = p.L_plan * s;       // 300 * s
      const W_step = p.W_step * s;       // 245 * s
      const r_pile = (p.D_pile / 2) * s; // 7.5 * s
      const w_lath = 10 * s;             // 10 * s longitudinal backing lath strip

      const nBays = Math.max(2, Math.round(p.L_plan / p.S_strut)); // 3 bays of 100cm
      const bayStep = L_plan / nBays;    // 100 * s

      const x0 = ox + 88;                // Row 1 lath strip left X
      const yTop = oy + 58;
      const yBot = yTop + L_plan;
      const totalPlanW = (p.N_tiers - 1) * W_step + 185 * s;
      const xRightBreak = x0 + totalPlanW;

      // 1. Top & Bottom Horizontal Boundaries + Left/Right Z-Break Lines
      const xLeftBreak = x0 - 48 * s;
      drawBreakLine(ctx, xLeftBreak, yTop, xLeftBreak, yBot, pal);
      drawBreakLine(ctx, xRightBreak, yTop, xRightBreak, yBot, pal);
      cadLine(ctx, xLeftBreak, yTop, xRightBreak, yTop, pal.dimLine, 1.15, [], 'PLAN_BOUND');
      cadLine(ctx, xLeftBreak, yBot, xRightBreak, yBot, pal.dimLine, 1.15, [], 'PLAN_BOUND');

      // 2. Fill Bays between Pile Rows:
      //    - Bay 0 (between Row 1 and Row 2, when N_tiers >= 2):
      //      * Timber Cross-Struts (木橫桿 間隔200cm一支) ONLY at 200cm intervals (k = 0, 2, 4...)
      //      * Densely packed interlocking 20cm Cobbles + interstitial small pebbles in the compartments
      const bx0L = x0 + w_lath;
      const bx0R = x0 + W_step; // Right up to Row 2 lath strip left face
      const strutHalfH = 5.0 * s;

      // Strut Y positions: every 2 * bayStep (i.e. 200cm apart!), placed at yTop + 26*s and yTop + 226*s just like `image_a64726.png`
      const strutYs = [];
      for (let k = 0; k < nBays; k += 2) {
        const sy = yTop + 26 * s + k * bayStep;
        if (sy + strutHalfH < yBot) {
          strutYs.push(sy);
        }
      }

      if (p.N_tiers >= 2) {
        // Draw dense interlocking 20cm cobbles in each sub-compartment of Bay 0 (above, between, and below the struts)
        let segTop = yTop;
        const cobbleRightLimit = bx0R;
        for (let idx = 0; idx <= strutYs.length; idx++) {
          const segBot = (idx < strutYs.length) ? (strutYs[idx] - strutHalfH) : yBot;
          if (segBot - segTop > 10 * s) {
            drawDenseCobbleCompartment(ctx, bx0L, segTop, cobbleRightLimit - bx0L, segBot - segTop, s, idx * 19 + 7, pal);
          }
          if (idx < strutYs.length) {
            segTop = strutYs[idx] + strutHalfH;
          }
        }

        // Draw Horizontal Timber Cross-Struts (木橫桿 間隔200cm一支) with white borders & 3 green wood grain lines
        strutYs.forEach((sy) => {
          cadPoly(ctx, [
            [bx0L, sy - strutHalfH],
            [bx0R, sy - strutHalfH],
            [bx0R, sy + strutHalfH],
            [bx0L, sy + strutHalfH]
          ], pal.primaryLine, 1.35, true, '#0b1120', [], 'PLAN_STRUT');
          // 3 Green wood grain lines inside the timber cross-strut (matching `image_a64726.png`)
          cadLine(ctx, bx0L, sy - strutHalfH * 0.48, bx0R, sy - strutHalfH * 0.38, pal.woodGrain, 1.05, [], 'STRUT_GRAIN');
          cadLine(ctx, bx0L, sy, bx0R, sy + strutHalfH * 0.08, pal.woodGrain, 1.05, [], 'STRUT_GRAIN');
          cadLine(ctx, bx0L, sy + strutHalfH * 0.48, bx0R, sy + strutHalfH * 0.42, pal.woodGrain, 1.05, [], 'STRUT_GRAIN');
        });
      }

      // 3. Draw Granular Gravel Band behind Row 2..N Lath + SWAMP/GRASS Vegetation in Upper Bays
      const startVegTier = (p.N_tiers >= 2) ? 1 : 0;
      for (let t = startVegTier; t < p.N_tiers; t++) {
        const bxL = x0 + t * W_step + w_lath;
        const bxR = (t < p.N_tiers - 1) ? (x0 + (t + 1) * W_step - r_pile * 2) : (xRightBreak - 4);
        const gravelW = Math.min(46 * s, (bxR - bxL) * 0.28);

        // Gravel backfill strip (顆粒性材料) immediately to the right of Row lath strip (matching right side of `image_a64726.png`)
        cadLine(ctx, bxL + gravelW, yTop, bxL + gravelW, yBot, pal.primaryLine, 1.2, [], 'GRAVEL_BOUND');
        drawGravelStrip(ctx, bxL, yTop, gravelW, L_plan, s, pal);

        // Vegetated slope zone (SWAMP + GRASS symbols)
        if (bxR - (bxL + gravelW) > 22 * s) {
          drawPlanSwampAndGrass(ctx, bxL + gravelW + 4, yTop + 4, (bxR - bxL - gravelW - 6), L_plan - 8, s, pal);
        }
      }

      // 4. Draw All `p.N_tiers` Rows of Timber Piles (100% Matching `image_a64726.png` Staggered Single & Double Piles!)
      for (let t = 0; t < p.N_tiers; t++) {
        const rxLath = x0 + t * W_step;
        // Longitudinal 10cm lath strip (white outline)
        cadPoly(ctx, [
          [rxLath, yTop],
          [rxLath + w_lath, yTop],
          [rxLath + w_lath, yBot],
          [rxLath, yBot]
        ], pal.primaryLine, 1.45, true, 'rgba(15, 23, 42, 0.90)', [], 'PLAN_LATH_STRIP');

        const cxPile = rxLath - r_pile;
        const isEvenTier = (t % 2 === 1); // Row 2 (t=1), Row 4 (t=3)... staggered relative to Row 1!

        for (let k = 0; k < nBays; k += 2) {
          const yCycle = yTop + k * bayStep; // Every 200cm cycle

          if (!isEvenTier) {
            // Odd Tier (Row 1, Row 3...):Exact match to Left Column of `image_a64726.png`:
            // (a) Tangent Double Pile at yCycle + 20*s (clamping the cross-strut at yCycle + 26*s)
            const yDblMid = yCycle + 20 * s;
            if (yDblMid + r_pile * 1.9 <= yBot + 3 * s) {
              drawConcentricTimberPileCircle(ctx, cxPile, yDblMid - r_pile * 0.98, r_pile, pal);
              drawConcentricTimberPileCircle(ctx, cxPile, yDblMid + r_pile * 0.98, r_pile, pal);
            }
            // (b) Single Pile in the middle of the 200cm compartment (at yCycle + 125*s)
            const ySingleMid = yCycle + 125 * s;
            if (ySingleMid + r_pile <= yBot - 15 * s) {
              drawConcentricTimberPileCircle(ctx, cxPile, ySingleMid, r_pile, pal);
            }
          } else {
            // Even Tier (Row 2, Row 4...): Exact match to Right Column of `image_a64726.png` (Staggered!):
            // (a) Tangent Double Pile BELOW the cross-strut (at yCycle + 75*s) + horizontal joint tick across lath strip
            const yDblStag = yCycle + 75 * s;
            if (yDblStag + r_pile * 1.9 <= yBot + 3 * s) {
              drawConcentricTimberPileCircle(ctx, cxPile, yDblStag - r_pile * 0.98, r_pile, pal);
              drawConcentricTimberPileCircle(ctx, cxPile, yDblStag + r_pile * 0.98, r_pile, pal);
              cadLine(ctx, rxLath, yDblStag, rxLath + w_lath, yDblStag, pal.primaryLine, 1.25);
            }
            // (b) Single Pile at yCycle + 170*s (above the next cross-strut)
            const ySingleStag = yCycle + 170 * s;
            if (ySingleStag + r_pile <= yBot - 10 * s) {
              drawConcentricTimberPileCircle(ctx, cxPile, ySingleStag, r_pile, pal);
            }
          }
        }

        // Bottom boundary Single Pile on Odd Tiers (matching bottom-left corner of `image_a64726.png`)
        if (!isEvenTier) {
          drawConcentricTimberPileCircle(ctx, cxPile, yBot - r_pile * 0.85, r_pile, pal);
        }
      }

      // 5. Left Vertical Dimension Chain: 100cm | 100cm | 100cm (matching DXF *D2, *D7, *D8)
      const dimX = xLeftBreak - 14;
      for (let k = 0; k < nBays; k++) {
        const yA = yTop + k * bayStep;
        const yB = yTop + (k + 1) * bayStep;
        cadDim(ctx, dimX, yA, dimX, yB, 0, `${Math.round(p.L_plan / nBays)}cm`, pal, 11);
      }

      // 6. Callouts on Plan View (100% Matching AutoCAD Screenshot):
      if (p.N_tiers >= 2) {
        // (a) Top-Left: 橫桿間鋪平均長徑 20cm之卵塊石
        const targetCobbleX = x0 + W_step * 0.45;
        const targetCobbleY = yTop + 55 * s;
        cadLeaderDot(
          ctx,
          targetCobbleX, targetCobbleY,
          targetCobbleX, yTop - 26,
          targetCobbleX - 38, yTop - 26,
          [`橫桿間鋪平均長徑`, `${p.T_cobble}cm之卵塊石`],
          pal, true, 11.5
        );

        // (b) Bottom-Left of Plan View: 木橫桿 間隔200cm一支 (pointing directly to the 2nd horizontal strut!)
        const secondStrutY = strutYs.length > 1 ? strutYs[1] : (strutYs[0] || yTop + 26 * s);
        const targetStrutX = x0 + 42 * s;
        cadLeaderDot(
          ctx,
          targetStrutX, secondStrutY,
          targetStrutX, yBot + 24,
          targetStrutX + 18, yBot + 24,
          [`木橫桿 間隔${p.S_strut * 2}cm一支`],
          pal, false, 11.5
        );
      }

      // 7. Plan View Title & Scale: 木排樁護岸平面圖 / Scale: 1 / 50
      const titleCenterX = (x0 + xRightBreak) / 2 - 20;
      const titleY = yBot + 52;
      cadText(ctx, `木排樁護岸平面圖 (${p.N_tiers}階)`, titleCenterX, titleY, 17.5, pal.titleRed, 'center', '700', 0, 'TITLE');
      cadLine(ctx, titleCenterX - 92, titleY + 11, titleCenterX + 92, titleY + 11, pal.titleRed, 1.4, [], 'TITLE');
      cadText(ctx, 'Scale:  1 / 50', titleCenterX + 12, titleY + 27, 12, pal.woodLine, 'center', '600', 0, 'TITLE');

      return {
        x0,
        xLeftBreak,
        xRightBreak,
        rightX: xRightBreak + 25,
        bottomY: titleY + 42
      };
    }

    // Helper: Draw a circular timber pile head with white outer ring & green concentric growth rings (matching `image_a64726.png`)
    function drawConcentricTimberPileCircle(ctx, cx, cy, r, pal) {
      cadCircle(ctx, cx, cy, r, pal.primaryLine, 1.4, '#0b1120', 'PLAN_PILE');
      cadCircle(ctx, cx, cy, r * 0.76, pal.woodGrain, 1.15, null, 'PLAN_PILE_RING');
      cadCircle(ctx, cx, cy, r * 0.50, pal.woodGrain, 1.0, null, 'PLAN_PILE_RING');
      cadCircle(ctx, cx, cy, r * 0.22, pal.woodGrain, 0.9, null, 'PLAN_PILE_RING');
    }

    // Helper: Fill Bay 1 compartment with densely packed irregular 20cm cobbles + small interstitial pebbles (matching `image_a64726.png`)
    function drawDenseCobbleCompartment(ctx, x, y, w, h, s, seedBase, pal) {
      const pitchX = 27 * s;
      const pitchY = 24 * s;
      const nCols = Math.max(3, Math.round(w / pitchX));
      const nRows = Math.max(1, Math.round(h / pitchY));
      const cw = w / nCols;
      const rh = h / nRows;

      const strokeCol = isDarkTheme ? '#d97706' : '#92400e';
      const fillCol = isDarkTheme ? 'rgba(180, 83, 9, 0.16)' : 'rgba(251, 191, 36, 0.22)';

      for (let r = 0; r < nRows; r++) {
        const isOdd = (r % 2 === 1);
        for (let c = 0; c < nCols; c++) {
          const cx = x + (c + 0.5 + (isOdd ? 0.14 : -0.08)) * cw;
          const cy = y + (r + 0.5) * rh;
          if (cx - cw * 0.44 < x - 2 || cx + cw * 0.44 > x + w + 2) continue;

          // Draw irregular 9-point rounded cobble stone + inner contour line
          const rx = cw * 0.45;
          const ry = rh * 0.45;
          const pts = [];
          const innerPts = [];
          const nV = 9;
          for (let i = 0; i < nV; i++) {
            const ang = (i / nV) * Math.PI * 2;
            const jit = 0.86 + 0.16 * Math.sin(seedBase + r * 7.1 + c * 3.7 + i * 2.3);
            const px = cx + Math.cos(ang) * rx * jit;
            const py = cy + Math.sin(ang) * ry * jit;
            pts.push([px, py]);
            innerPts.push([
              cx + (px - cx) * 0.74,
              cy + (py - cy) * 0.74
            ]);
          }
          cadPoly(ctx, pts, strokeCol, 1.15, true, fillCol, [], 'PLAN_COBBLE_20');
          if ((r + c) % 2 === 0) {
            cadPoly(ctx, innerPts, strokeCol, 0.85, true, null, [], 'PLAN_COBBLE_INNER');
          }

          // Small interstitial chink pebbles in the corner gaps between cobbles
          if (c < nCols - 1) {
            const px = cx + cw * 0.50;
            const py = cy + (r < nRows - 1 ? rh * 0.42 : -rh * 0.35);
            if (px + 3 * s < x + w && py > y + 3 * s && py < y + h - 3 * s) {
              cadCircle(ctx, px, py, 2.8 * s, strokeCol, 0.95, null, 'PLAN_PEBBLE');
            }
          }
        }
      }
    }

    // Helper: Draw granular gravel texture strip (顆粒性材料) behind Row 2 & Row 3 lath strip
    function drawGravelStrip(ctx, x, y, w, h, s, pal) {
      const nRows = Math.max(8, Math.floor(h / (18 * s)));
      const rh = h / nRows;
      for (let r = 0; r < nRows; r++) {
        const py = y + (r + 0.5) * rh;
        const px1 = x + w * (0.25 + 0.15 * ((r * 3) % 3));
        const px2 = x + w * (0.68 + 0.12 * ((r * 5) % 2));
        cadCircle(ctx, px1, py, 2.6 * s, pal.secondaryLine, 0.85, null, 'GRAVEL_GRAIN');
        cadCircle(ctx, px2, py + rh * 0.25, 1.8 * s, pal.secondaryLine, 0.8, null, 'GRAVEL_DOT');
      }
    }

    function drawPlanSwampAndGrass(ctx, x, y, w, h, s, pal) {
      const pitchX = 48 * s;
      const pitchY = 44 * s;
      const nCols = Math.max(2, Math.floor(w / pitchX));
      const nRows = Math.max(3, Math.floor(h / pitchY));
      const cw = w / nCols;
      const rh = h / nRows;

      for (let r = 0; r < nRows; r++) {
        for (let c = 0; c < nCols; c++) {
          const gx = x + (c + 0.5) * cw;
          const gy = y + (r + 0.5) * rh;
          if ((r + c) % 2 === 0) {
            // Grass radiating fan symbol (matching DXF `GRASS` hatch)
            cadLine(ctx, gx, gy + 4, gx - 5, gy - 4, pal.grassLine, 1.0, [], 'HATCH_GRASS');
            cadLine(ctx, gx, gy + 4, gx, gy - 6, pal.grassLine, 1.0, [], 'HATCH_GRASS');
            cadLine(ctx, gx, gy + 4, gx + 5, gy - 4, pal.grassLine, 1.0, [], 'HATCH_GRASS');
          } else {
            // Swamp reed symbol (matching DXF `SWAMP` hatch)
            cadLine(ctx, gx - 6, gy + 4, gx + 6, gy + 4, pal.soilHatch, 0.95, [], 'HATCH_SWAMP');
            cadLine(ctx, gx, gy + 4, gx, gy - 6, pal.soilHatch, 0.95, [], 'HATCH_SWAMP');
            cadLine(ctx, gx - 3.5, gy + 4, gx - 3.5, gy - 3, pal.soilHatch, 0.95, [], 'HATCH_SWAMP');
            cadLine(ctx, gx + 3.5, gy + 4, gx + 3.5, gy - 3, pal.soilHatch, 0.95, [], 'HATCH_SWAMP');
          }
        }
      }
    }

    // =========================================================================
    // 5. VIEW 2: BOTTOM-LEFT TERRACED CROSS-SECTION VIEW (木排樁護岸橫斷面圖)
    //    100% Aligned with Plan View above & Faithful to DXF Entities:
    //    - Natural irregular hillside terrain lines are 100% STRIPPED!
    //    - N_tiers stepped timber piles (L=200cm, pointed tips at bottom, Φ=10~15cm)
    //    - Vertical stack of Φ=8cm horizontal laths behind each pile
    //    - Yellow dashed Geotextile (鋪設不織布) L-shaped wrap behind each pile wall
    //    - Toe Riprap boulders (拋石) in front of Tier 1
    //    - Tier 1 Bay: Timber cross-strut (木橫桿) + 20cm Cobbles (橫桿間鋪平均長徑20cm之卵塊石)
    //    - Tier 2..N Bays: Sloped 10cm Topsoil (客沃土 10cm) + Grass Cover (植草覆蓋) + Granular Backfill
    // =========================================================================
    function drawTerracedCrossSectionView(ctx, x0Plan, topY, s, p, pal) {
      const W_step = p.W_step * s;       // 245 * s
      const H_step = p.H_step * s;       // 120 * s
      const L_pile = p.L_pile * s;       // 200 * s
      const Lp_emb = p.Lp_embed * s;     // 130 * s
      const H_exp = p.H_exp * s;         // 70 * s
      const D_pile = p.D_pile * s;       // 15 * s
      const r_lath = (p.D_lath / 2) * s; // 4 * s
      const T_cob = p.T_cobble * s;      // 20 * s
      const T_soil = p.T_soil * s;       // 10 * s
      const W_rip = p.W_rip * s;         // 100 * s
      const H_rip = p.H_rip * s;         // 80 * s

      // Datum: Top of Tier 1 Pile is at yPile1Top; Streambed line is at yBed
      const totalRise = (p.N_tiers - 1) * H_step;
      const yPile1Top = topY + totalRise + 105;
      const yBed = yPile1Top + H_exp;
      const yPile1Bot = yPile1Top + L_pile;

      // 0. Ghost Baseline (Original 3-Tier Outline)
      if (showGhost) {
        for (let t = 0; t < 3; t++) {
          const gx = x0Plan + t * (245 * s);
          const gyTop = yPile1Top - t * (120 * s);
          const gyBot = gyTop + 200 * s;
          cadPoly(ctx, [
            [gx - 15 * s, gyTop],
            [gx, gyTop],
            [gx, gyBot],
            [gx - 15 * s, gyBot]
          ], pal.ghostLine, 1.0, true, null, [4, 4], 'GHOST_PILE');
        }
      }

      // 1. Streambed Baseline & Toe Riprap Protection (拋石) on Left of Tier 1 Pile
      const xPile1Front = x0Plan - D_pile;
      const xRipLeft = xPile1Front - W_rip;
      const yRipTop = yBed - H_rip * 0.45;
      const yRipBot = yBed + H_rip * 0.55;

      // Cross-hatched foundation bed strip under toe (matching DXF hatch 15858..15892)
      const bedPadY1 = yBed - 6 * s;
      const bedPadY2 = yBed + 10 * s;
      cadPoly(ctx, [
        [xRipLeft - 25 * s, bedPadY1],
        [x0Plan + 18 * s, bedPadY1],
        [x0Plan + 18 * s, bedPadY2],
        [xRipLeft - 25 * s, bedPadY2]
      ], pal.secondaryLine, 1.1, true, 'rgba(30, 41, 59, 0.45)', [], 'TOE_BED_PAD');

      // Riprap Boulders (拋石) in front of Tier 1 Pile
      const nRipCols = Math.max(3, Math.round(p.W_rip / 28));
      const ripStepX = W_rip / nRipCols;
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < nRipCols; c++) {
          const rx = xRipLeft + (c + 0.5) * ripStepX;
          const ry = yRipTop + (r + 0.5) * (H_rip * 0.45);
          drawPolygonBoulder(ctx, rx, ry, ripStepX * 0.46, H_rip * 0.22, r * 7 + c, pal, 'RIPRAP_STONE');
        }
      }

      // 2. Draw Each Tier (t = 0 .. N_tiers - 1):
      //    - Pointed Timber Pile (圓或方木樁 Φ=10~15cm, L=200cm)
      //    - Vertical stack of circular backing laths (圓或方木條 Φ=約8cm)
      //    - Yellow dashed Geotextile L-wrap (鋪設不織布)
      //    - Bay fill between Tier t and Tier t+1
      let calloutLathPt = [x0Plan + r_lath, yPile1Top + 45 * s];
      let calloutPilePt = [x0Plan - D_pile / 2, yPile1Bot - 22 * s];
      let calloutStrutPt = [x0Plan + 35 * s, yPile1Top - 10 * s];
      let calloutCobblePt = [x0Plan + W_step * 0.48, yPile1Top - 2 * s];
      let calloutGeoPt = [x0Plan + W_step + 18 * s, yPile1Top - 10 * s];
      let calloutGrassPt = [x0Plan + W_step * 1.32, yPile1Top - H_step * 0.95];
      let calloutSoilPt = [x0Plan + W_step * 2.25, yPile1Top - H_step * 1.85];
      let calloutBackfillPt = [x0Plan + W_step * 2.45, yPile1Top - H_step * 1.45];

      for (let t = 0; t < p.N_tiers; t++) {
        const pxBack = x0Plan + t * W_step;
        const pxFront = pxBack - D_pile;
        const pyTop = yPile1Top - t * H_step;
        const pyBot = pyTop + L_pile;
        const pyPointShoulder = pyBot - 22 * s;

        // (a) Pointed Timber Pile Body
        cadPoly(ctx, [
          [pxFront, pyTop],
          [pxBack, pyTop],
          [pxBack, pyPointShoulder],
          [pxFront + D_pile * 0.5, pyBot],
          [pxFront, pyPointShoulder]
        ], pal.woodLine, 1.65, true, pal.woodFill, [], 'SECTION_PILE');

        // Wood grain lines inside pile
        cadLine(ctx, pxFront + D_pile * 0.32, pyTop + 4, pxFront + D_pile * 0.38, pyPointShoulder, pal.woodGrain, 0.9, [], 'WOOD_GRAIN');
        cadLine(ctx, pxFront + D_pile * 0.68, pyTop + 4, pxFront + D_pile * 0.62, pyPointShoulder, pal.woodGrain, 0.9, [], 'WOOD_GRAIN');

        // (b) Stack of Circular Backing Laths (圓或方木條 Φ=約8cm) behind the pile
        const nLaths = Math.max(5, Math.round((p.H_step * p.kLath) / p.D_lath));
        const lathCX = pxBack + r_lath;
        for (let k = 0; k < nLaths; k++) {
          const lathCY = pyTop + r_lath + k * (r_lath * 2.02);
          cadCircle(ctx, lathCX, lathCY, r_lath, pal.woodLine, 1.15, pal.lathFill, 'SECTION_LATH');
          if (t === 0 && k === Math.floor(nLaths * 0.65)) {
            calloutLathPt = [lathCX, lathCY];
          }
        }

        // (c) Yellow Dashed Geotextile Line (鋪設不織布) wrapping behind laths & turning into backfill
        const geoX = pxBack + r_lath * 2 + 2.5;
        const geoBotY = pyTop + nLaths * (r_lath * 2.02) + 4;
        const geoTurnX = geoX + 28 * s;
        const geoTurnY = geoBotY + 12 * s;
        cadPoly(ctx, [
          [geoX, pyTop + 2],
          [geoX, geoBotY],
          [geoTurnX, geoTurnY]
        ], pal.geotextileLine, 1.65, false, null, [7, 4], 'GEOTEXTILE');
        if (t === 1) {
          calloutGeoPt = [geoX + 12 * s, (geoBotY + geoTurnY) / 2];
        }

        // (d) Bay Fill between Tier t and Tier t+1 (or Top Crest Extension)
        const nextPxFront = pxBack + W_step - D_pile;
        const nextPyTop = pyTop - H_step;

        if (t === 0 && p.N_tiers >= 2) {
          // Tier 1 Bay: Sloped Timber Cross-Strut (木橫桿) + 20cm Cobbles (橫桿間鋪平均長徑20cm之卵塊石)
          const strutY1 = pyTop + 8 * s;
          const strutY2 = nextPyTop + (H_step - 22 * s);
          const strutThick = 11 * s;

          // Sloped Timber Cross-Strut bar
          cadPoly(ctx, [
            [pxBack + r_lath * 2, strutY1],
            [nextPxFront, strutY2],
            [nextPxFront, strutY2 + strutThick],
            [pxBack + r_lath * 2, strutY1 + strutThick]
          ], pal.woodLine, 1.4, true, pal.lathFill, [], 'SECTION_STRUT');

          calloutStrutPt = [pxBack + W_step * 0.25, strutY1 + (strutY2 - strutY1) * 0.25 + strutThick * 0.5];

          // Row of 20cm Cobbles (卵塊石) resting on top of the timber cross-strut
          const spanDX = nextPxFront - (pxBack + r_lath * 2);
          const spanDY = strutY2 - strutY1;
          const spanLen = Math.hypot(spanDX, spanDY);
          const ux = spanDX / spanLen, uy = spanDY / spanLen;
          const nx = uy, ny = -ux; // upward normal
          const nCobbles = Math.max(5, Math.round(p.W_step / 26));
          const cobStep = spanLen / nCobbles;

          for (let c = 0; c < nCobbles; c++) {
            const dAlong = (c + 0.5) * cobStep;
            const bx = (pxBack + r_lath * 2) + ux * dAlong + nx * (T_cob * 0.52);
            const by = strutY1 + uy * dAlong + ny * (T_cob * 0.52);
            drawPolygonBoulder(ctx, bx, by, cobStep * 0.46, T_cob * 0.45, c + 30, pal, 'COBBLE_20CM');
            if (c === Math.floor(nCobbles * 0.45)) {
              calloutCobblePt = [bx, by - T_cob * 0.3];
            }
          }
        } else {
          // Upper Tiers (t >= 1) or Top Crest: 10cm Topsoil Layer (客沃土 10cm) + Grass Cover (植草覆蓋)
          const xEnd = (t < p.N_tiers - 1) ? nextPxFront : (pxBack + W_step * 0.95);
          const yEnd = (t < p.N_tiers - 1) ? (nextPyTop + 14 * s) : (pyTop - 8 * s);

          // Topsoil parallel band (thickness = T_soil = 10cm)
          cadPoly(ctx, [
            [pxBack, pyTop],
            [xEnd, yEnd],
            [xEnd, yEnd + T_soil],
            [pxBack, pyTop + T_soil]
          ], pal.primaryLine, 1.3, true, 'rgba(132, 204, 22, 0.16)', [], 'TOPSOIL_LAYER');

          // Diagonal hatch lines inside 10cm topsoil band (matching DXF hatch 18C92..18D08)
          const sDX = xEnd - pxBack, sDY = yEnd - pyTop;
          const nHatch = 16;
          for (let h = 1; h < nHatch; h++) {
            const f1 = h / nHatch;
            const f2 = Math.max(0, f1 - 0.045);
            cadLine(
              ctx,
              pxBack + sDX * f1, pyTop + sDY * f1,
              pxBack + sDX * f2, pyTop + sDY * f2 + T_soil,
              pal.soilHatch, 0.85, [], 'TOPSOIL_HATCH'
            );
          }

          // Grass blades along top surface (植草覆蓋)
          const nGrass = 9;
          for (let g = 1; g < nGrass; g++) {
            const gf = g / nGrass;
            const gx = pxBack + sDX * gf;
            const gy = pyTop + sDY * gf;
            cadLine(ctx, gx, gy, gx - 3, gy - 6, pal.grassLine, 1.1, [], 'GRASS_BLADE');
            cadLine(ctx, gx, gy, gx + 2, gy - 7, pal.grassLine, 1.1, [], 'GRASS_BLADE');
          }

          if (t === 1) {
            calloutGrassPt = [pxBack + sDX * 0.25, pyTop + sDY * 0.25];
          }
          if (t === p.N_tiers - 1) {
            calloutSoilPt = [pxBack + sDX * 0.35, pyTop + sDY * 0.35 + T_soil * 0.5];
            calloutBackfillPt = [pxBack + sDX * 0.55, pyTop + T_soil + 24 * s];
            // 10cm dimension on right end of top soil layer (matching DXF *D12)
            cadDim(ctx, xEnd, yEnd, xEnd, yEnd + T_soil, 18, `${p.T_soil}cm`, pal, 10.5);
          }
        }
      }

      // 3. Key Dimensions on Cross-Section View (100% Matching DXF *D3, *D4, *D5, *D6, *D9, *D13):
      // (a) Leftmost overall pile length: L=200cm (*D5)
      const xDimL = xRipLeft - 24 * s;
      cadLine(ctx, xPile1Front - 4, yPile1Top, xDimL - 6, yPile1Top, pal.dimLine, 0.95);
      cadLine(ctx, xPile1Front - 4, yPile1Bot, xDimL - 6, yPile1Bot, pal.dimLine, 0.95);
      cadDim(ctx, xDimL, yPile1Top, xDimL, yPile1Bot, 0, `L=${p.L_pile}cm`, pal, 11.5);

      // (b) Embedment depth of Pile 1: Lp min：1/2L~2/3L (*D9)
      const xDimLp = xRipLeft + 8 * s;
      cadLine(ctx, xPile1Front - 4, yBed, xDimLp - 6, yBed, pal.dimLine, 0.95);
      cadDim(ctx, xDimLp, yBed, xDimLp, yPile1Bot, 0, `Lp min：1/2L~2/3L (${p.Lp_embed})`, pal, 10.5);

      // (c) Step horizontal width & vertical height on Tier 1..2: 得依現地條件設計調整 (*D3 & *D4)
      if (p.N_tiers >= 2) {
        const xP1 = x0Plan - D_pile / 2;
        const xP2 = x0Plan + W_step - D_pile / 2;
        const yP2Top = yPile1Top - H_step;
        cadDim(ctx, xP1, yP2Top - 22, xP2, yP2Top - 22, -16, `得依現地條件設計調整 (${p.W_step}cm)`, pal, 11);

        const xVertStep = x0Plan + W_step - D_pile - 18 * s;
        cadDim(ctx, xVertStep, yP2Top, xVertStep, yPile1Top, 0, `得視現地調整(${p.H_step})`, pal, 10.2);

        // Embedment of Pile 2 & Pile 3: ≧ 1/2 L (*D6 & *D13)
        for (let t = 1; t < p.N_tiers; t++) {
          const pxB = x0Plan + t * W_step;
          const pyT = yPile1Top - t * H_step;
          const pyB = pyT + L_pile;
          const pyEmbStart = pyT + H_exp;
          cadDim(ctx, pxB + 14 * s, pyEmbStart, pxB + 14 * s, pyB, 14, `≧ 1/2 L`, pal, 10.5);
        }
      }

      // 4. All Callout Leaders on Cross-Section View (100% Matching DXF Entities):
      // (1) 拋石
      cadLeaderDot(
        ctx,
        xRipLeft + W_rip * 0.45, (yRipTop + yRipBot) / 2,
        xRipLeft - 12 * s, (yRipTop + yRipBot) / 2,
        xRipLeft - 36 * s, (yRipTop + yRipBot) / 2,
        ['拋石'], pal, true, 12
      );

      // (2) 木橫桿 間隔200cm一支
      if (p.N_tiers >= 2) {
        cadLeaderDot(
          ctx,
          calloutStrutPt[0], calloutStrutPt[1],
          calloutStrutPt[0], yPile1Top - 36 * s,
          x0Plan - 25 * s, yPile1Top - 36 * s,
          [`木橫桿 間隔${p.S_strut * 2}cm一支`], pal, true, 11.5
        );

        // (3) 橫桿間鋪平均長徑 20cm之卵塊石
        cadLeaderDot(
          ctx,
          calloutCobblePt[0], calloutCobblePt[1],
          calloutCobblePt[0], yPile1Top - 68 * s,
          x0Plan - 15 * s, yPile1Top - 68 * s,
          [`橫桿間鋪平均長徑`, `${p.T_cobble}cm之卵塊石`], pal, true, 11.5
        );
      }

      // (4) 圓或方木條 Φ=約8cm
      cadLeaderDot(
        ctx,
        calloutLathPt[0], calloutLathPt[1],
        calloutLathPt[0], yPile1Bot - 32 * s,
        calloutLathPt[0] + 38 * s, yPile1Bot - 32 * s,
        [`圓或方木條 Φ=約${p.D_lath}cm`], pal, true, 11.5
      );

      // (5) 圓或方木 Φ=10~15cm
      cadLeaderDot(
        ctx,
        calloutPilePt[0], calloutPilePt[1],
        calloutPilePt[0] + 18 * s, yPile1Bot - 8 * s,
        calloutLathPt[0] + 38 * s, yPile1Bot - 8 * s,
        [`圓或方木 Φ=10~${p.D_pile}cm`], pal, true, 11.5
      );

      // (6) 鋪設不織布
      if (p.N_tiers >= 2) {
        cadLeaderDot(
          ctx,
          calloutGeoPt[0], calloutGeoPt[1],
          calloutGeoPt[0] + 28 * s, calloutGeoPt[1] + 55 * s,
          calloutGeoPt[0] + 45 * s, calloutGeoPt[1] + 55 * s,
          ['鋪設不織布'], pal, false, 11.5
        );

        // (7) 植草覆蓋
        cadLeaderDot(
          ctx,
          calloutGrassPt[0], calloutGrassPt[1],
          calloutGrassPt[0], calloutGrassPt[1] - 38 * s,
          calloutGrassPt[0] + 28 * s, calloutGrassPt[1] - 38 * s,
          ['植草覆蓋'], pal, true, 11.5
        );
      }

      // (8) 客沃土
      cadLeaderDot(
        ctx,
        calloutSoilPt[0], calloutSoilPt[1],
        calloutSoilPt[0], calloutSoilPt[1] - 36 * s,
        calloutSoilPt[0] + 28 * s, calloutSoilPt[1] - 36 * s,
        ['客沃土'], pal, true, 11.5
      );

      // (9) 回填現地挖方顆粒性材料(或砂石場粒料)
      cadLeaderDot(
        ctx,
        calloutBackfillPt[0], calloutBackfillPt[1],
        calloutBackfillPt[0], calloutBackfillPt[1] + 68 * s,
        calloutBackfillPt[0] + 30 * s, calloutBackfillPt[1] + 68 * s,
        ['回填現地挖方顆粒性材料(或砂石場粒料)'], pal, true, 11.5
      );

      const secTitleY = yPile1Bot + 32;
      const secCenterX = x0Plan + ((p.N_tiers - 1) * W_step) / 2;
      cadText(ctx, '木排樁護岸橫斷面圖', secCenterX, secTitleY, 17, pal.titleRed, 'center', '700', 0, 'TITLE');
      cadLine(ctx, secCenterX - 78, secTitleY + 11, secCenterX + 78, secTitleY + 11, pal.titleRed, 1.4, [], 'TITLE');

      return {
        rightX: x0Plan + p.N_tiers * W_step + 185,
        bottomY: secTitleY + 28
      };
    }

    function drawPolygonBoulder(ctx, cx, cy, rx, ry, seed, pal, layer) {
      const nV = 8;
      const pts = [];
      for (let i = 0; i < nV; i++) {
        const a = (i / nV) * Math.PI * 2;
        const jit = 0.88 + 0.16 * Math.sin(seed * 3.1 + i * 2.3);
        pts.push([
          cx + Math.cos(a) * rx * jit,
          cy + Math.sin(a) * ry * jit
        ]);
      }
      cadPoly(ctx, pts, pal.riprapLine, 1.15, true, pal.cobbleFill, [], layer);
    }

    // =========================================================================
    // 6. VIEW 3: RIGHT-SIDE TIMBER PILE DETAIL (原木樁與橫木搭接細部大樣圖)
    //    Faithfully reproduces DXF entities 1AD6F..1AEC1 (X ≈ 1206..1239):
    //    - Detailed vertical timber pile with natural wood grain & pointed tip
    //    - Upper and lower segments with horizontal lath stack on the left
    //    - Ground Line (GL) with standard triad ground hatch symbol
    // =========================================================================
    function drawTimberPileDetailView(ctx, ox, topY, p, pal) {
      const xPileL = ox + 85;
      const wPile = 26;
      const xPileR = xPileL + wPile;

      // Upper Pile Segment (Exposed segment with horizontal laths on left)
      const yUpTop = topY + 55;
      const yUpBot = yUpTop + 135;

      cadPoly(ctx, [
        [xPileL, yUpTop],
        [xPileR, yUpTop],
        [xPileR, yUpBot],
        [xPileL, yUpBot]
      ], pal.woodLine, 1.65, true, pal.woodFill, [], 'DETAIL_PILE_UP');

      // Wood grain lines inside upper segment
      for (let g = 1; g <= 4; g++) {
        const gx = xPileL + (g / 5) * wPile;
        cadLine(ctx, gx, yUpTop + 2, gx + (g % 2 === 0 ? 1.5 : -1.5), yUpBot - 2, pal.woodGrain, 0.9, [], 'DETAIL_GRAIN');
      }

      // Horizontal backing lath strips on left of upper pile segment (matching DXF 1AEAA..1AEB4)
      const lathW = 28;
      const nUpLaths = 10;
      const lathStep = (yUpBot - yUpTop - 16) / nUpLaths;
      for (let i = 0; i <= nUpLaths; i++) {
        const ly = yUpTop + 8 + i * lathStep;
        cadLine(ctx, xPileL - lathW, ly, xPileL, ly, i === nUpLaths ? pal.primaryLine : pal.woodGrain, 1.15, [], 'DETAIL_LATH');
      }

      // Lower Pile Segment (Embedded segment with GL line & pointed tip)
      const yLowTop = yUpBot + 48;
      const yGL = yLowTop + 145;
      const yShoulder = yGL + 110;
      const yTip = yShoulder + 28;

      // Break lines between upper and lower segments
      drawBreakLine(ctx, xPileL - 12, yUpBot, xPileR + 12, yUpBot, pal);
      drawBreakLine(ctx, xPileL - 12, yLowTop, xPileR + 12, yLowTop, pal);

      // Lower Pile Body + Pointed Tip (matching DXF 1AD6F..1AD72)
      cadPoly(ctx, [
        [xPileL, yLowTop],
        [xPileR, yLowTop],
        [xPileR, yShoulder],
        [(xPileL + xPileR) / 2, yTip],
        [xPileL, yShoulder]
      ], pal.woodLine, 1.65, true, pal.woodFill, [], 'DETAIL_PILE_LOW');

      // Wood grain lines converging into pointed tip
      for (let g = 1; g <= 4; g++) {
        const gx = xPileL + (g / 5) * wPile;
        cadLine(ctx, gx, yLowTop + 3, gx, yShoulder, pal.woodGrain, 0.9, [], 'DETAIL_GRAIN');
        cadLine(ctx, gx, yShoulder, (xPileL + xPileR) / 2, yTip, pal.woodGrain, 0.9, [], 'DETAIL_TIP_GRAIN');
      }

      // Horizontal laths above GL on left of lower segment (matching DXF 1AEB5..1AEC1)
      const nLowLaths = 12;
      const lowLathStep = (yGL - yLowTop - 10) / nLowLaths;
      for (let i = 0; i <= nLowLaths; i++) {
        const ly = yLowTop + 5 + i * lowLathStep;
        cadLine(ctx, xPileL - lathW, ly, xPileL, ly, i === 0 ? pal.primaryLine : pal.woodGrain, 1.15, [], 'DETAIL_LATH');
      }

      // Ground Line (GL) & Standard Geotechnical Ground Hatch Symbol (matching DXF 140C5 & 1A939..1A950)
      const xGL_L = xPileL - 42;
      const xGL_R = xPileR + 95;
      cadLine(ctx, xGL_L, yGL, xGL_R, yGL, pal.primaryLine, 1.5, [], 'GL_LINE');
      cadText(ctx, 'GL', xGL_R - 14, yGL - 11, 13, pal.dimLine, 'center', '700', 0, 'GL_TEXT');

      // Ground hatch triangles below GL
      for (let hx = xGL_R - 55; hx < xGL_R - 8; hx += 16) {
        cadLine(ctx, hx, yGL, hx - 8, yGL + 10, pal.secondaryLine, 1.0);
        cadLine(ctx, hx - 4, yGL, hx - 12, yGL + 10, pal.secondaryLine, 1.0);
        cadLine(ctx, hx - 8, yGL + 10, hx, yGL, pal.secondaryLine, 1.0);
      }

      // Dimensions on Detail View
      cadDim(ctx, xPileL, yUpTop, xPileR, yUpTop, -18, `Φ=${p.D_pile}cm`, pal, 11);
      cadDim(ctx, xPileR, yGL, xPileR, yTip, 26, `Lp=${p.Lp_embed}cm`, pal, 11);

      const titleY = yTip + 34;
      const detailCX = (xPileL + xPileR) / 2;
      cadText(ctx, '原木排樁與橫木大樣圖', detailCX, titleY, 15.5, pal.titleRed, 'center', '700');
      cadLine(ctx, detailCX - 76, titleY + 10, detailCX + 76, titleY + 10, pal.titleRed, 1.3);

      return {
        rightX: xGL_R + 30,
        bottomY: titleY + 25
      };
    }

    // =========================================================================
    // 6B. NEW VIEW: 木排樁護岸立面展開圖 (FRONT ELEVATION VIEW OF STAGGERED TIMBER PILES)
    //     Dynamically supports ANY `p.N_tiers`!
    // =========================================================================
    function drawTimberPileElevationView(ctx, ox, topY, s, p, pal) {
      const L_elev = p.L_plan * s;       // 300 * s horizontal length along channel
      const H_step = p.H_step * s;       // 120 * s height per tier
      const H_exp = p.H_exp * s;         // 70 * s exposed pile height per tier
      const D_pile = p.D_pile * s;       // 15 * s pile diameter
      const D_lath = p.D_lath * s;       // 8 * s backing lath diameter
      const H_rip = (p.H_rip * 0.55) * s;

      const nBays = Math.max(2, Math.round(p.L_plan / p.S_strut));
      const bayStep = L_elev / nBays;

      const x0 = ox + 75;
      const x1 = x0 + L_elev;

      const yTopHighest = topY + 45;
      const yBed = yTopHighest + (p.N_tiers - 1) * H_step + H_exp;

      // Left & Right Z-Break Lines
      drawBreakLine(ctx, x0, yTopHighest - 12, x0, yBed + 12, pal);
      drawBreakLine(ctx, x1, yTopHighest - 12, x1, yBed + 12, pal);

      // Draw Tiers from Top (t = N_tiers - 1) down to Bottom (t = 0)
      for (let t = p.N_tiers - 1; t >= 0; t--) {
        const yT = yBed - H_exp - t * H_step;
        const yB = (t === 0) ? yBed : (yBed - H_exp - (t - 1) * H_step);

        // Background horizontal Φ=8cm laths (圓或方木條) behind the piles
        cadPoly(ctx, [
          [x0, yT],
          [x1, yT],
          [x1, yB],
          [x0, yB]
        ], pal.primaryLine, 1.3, true, pal.lathFill, [], `ELEV_TIER_${t + 1}_LATH`);

        const nLathRows = Math.max(4, Math.floor((yB - yT) / D_lath));
        for (let r = 1; r < nLathRows; r++) {
          const ly = yT + r * ((yB - yT) / nLathRows);
          cadLine(ctx, x0, ly, x1, ly, pal.woodLine, 0.85, [], 'ELEV_LATH_JOINT');
        }

        // Grass tufts on top of Upper Tier crests; 20cm Cobbles on Tier 1 crest
        if (t >= 1) {
          for (let gx = x0 + 18 * s; gx < x1 - 12 * s; gx += 32 * s) {
            cadLine(ctx, gx, yT, gx - 4, yT - 7, pal.grassLine, 1.1, [], 'ELEV_GRASS');
            cadLine(ctx, gx, yT, gx, yT - 9, pal.grassLine, 1.1, [], 'ELEV_GRASS');
            cadLine(ctx, gx, yT, gx + 4, yT - 7, pal.grassLine, 1.1, [], 'ELEV_GRASS');
          }
        } else {
          const nCob = Math.max(8, Math.floor(L_elev / (22 * s)));
          const cobW = L_elev / nCob;
          for (let c = 0; c < nCob; c++) {
            drawPolygonBoulder(ctx, x0 + (c + 0.5) * cobW, yT - 6 * s, cobW * 0.45, 5.5 * s, c + 41, pal, 'ELEV_COBBLE');
          }
        }

        // Draw Vertical Timber Piles along Tier t (matching exact staggered positions of Plan View!)
        const isEvenTier = (t % 2 === 1);
        const drawSingleElevPile = (cxP) => {
          if (cxP - D_pile / 2 < x0 - 2 || cxP + D_pile / 2 > x1 + 2) return;
          cadPoly(ctx, [
            [cxP - D_pile / 2, yT - 3 * s],
            [cxP + D_pile / 2, yT - 3 * s],
            [cxP + D_pile / 2, yB],
            [cxP - D_pile / 2, yB]
          ], pal.woodLine, 1.4, true, '#1e293b', [], 'ELEV_PILE');
          cadLine(ctx, cxP, yT - 2 * s, cxP, yB, pal.woodGrain, 0.9, [], 'ELEV_PILE_GRAIN');
        };

        for (let k = 0; k < nBays; k += 2) {
          const xCycle = x0 + k * bayStep;
          if (!isEvenTier) {
            const xDbl = xCycle + 20 * s;
            drawSingleElevPile(xDbl - D_pile * 0.50);
            drawSingleElevPile(xDbl + D_pile * 0.50);
            if (t === 0 && xDbl + D_pile < x1) {
              cadCircle(ctx, xDbl + D_pile * 1.1, yT + 8 * s, D_lath * 0.55, pal.woodGrain, 1.2, '#0b1120', 'ELEV_STRUT_END');
            }
            const xSgl = xCycle + 125 * s;
            if (xSgl + D_pile / 2 <= x1 - 12 * s) {
              drawSingleElevPile(xSgl);
            }
          } else {
            const xDblStag = xCycle + 75 * s;
            drawSingleElevPile(xDblStag - D_pile * 0.50);
            drawSingleElevPile(xDblStag + D_pile * 0.50);
            const xSglStag = xCycle + 170 * s;
            if (xSglStag + D_pile / 2 <= x1 - 8 * s) {
              drawSingleElevPile(xSglStag);
            }
          }
        }
        if (!isEvenTier) {
          drawSingleElevPile(x1 - D_pile * 0.55);
        }
      }

      // Toe Riprap Boulders (坡腳拋石) along the bottom streambed line yBed
      cadLine(ctx, x0 - 15, yBed, x1 + 15, yBed, pal.primaryLine, 1.4, [], 'ELEV_BED_LINE');
      const nRip = Math.max(9, Math.floor(L_elev / (24 * s)));
      const ripW = L_elev / nRip;
      for (let i = 0; i < nRip; i++) {
        drawPolygonBoulder(ctx, x0 + (i + 0.5) * ripW, yBed - H_rip * 0.35, ripW * 0.48, H_rip * 0.38, i + 77, pal, 'ELEV_RIPRAP');
      }

      // Top Horizontal Dimension Chain: 100cm | 100cm | 100cm
      for (let k = 0; k < nBays; k++) {
        cadDim(ctx, x0 + k * bayStep, yTopHighest - 22, x0 + (k + 1) * bayStep, yTopHighest - 22, 0, `${Math.round(p.L_plan / nBays)}cm`, pal, 10.5);
      }

      // Left Vertical Step Height Dimensions for each tier
      const dimX = x0 - 22;
      for (let t = p.N_tiers - 1; t >= 1; t--) {
        const yA = yBed - H_exp - t * H_step;
        const yB = yBed - H_exp - (t - 1) * H_step;
        cadDim(ctx, dimX, yA, dimX, yB, 0, `${p.H_step}`, pal, 10.5);
      }
      cadDim(ctx, dimX, yBed - H_exp, dimX, yBed, 0, `${p.H_exp}`, pal, 10.5);

      const titleY = yBed + 36;
      const elevCX = (x0 + x1) / 2;
      cadText(ctx, `木排樁護岸立面展開圖 (${p.N_tiers}階・1:${p.m_slope.toFixed(2)})`, elevCX, titleY, 16.5, pal.titleRed, 'center', '700', 0, 'TITLE');
      cadLine(ctx, elevCX - 115, titleY + 11, elevCX + 115, titleY + 11, pal.titleRed, 1.4, [], 'TITLE');

      return {
        rightX: x1 + 95,
        bottomY: titleY + 26
      };
    }

    // =========================================================================
    // 7. VIEW 4: EXPLICIT FIGURE-NUMBER QUANTITY TABLE ON CANVAS
    // =========================================================================
    function drawExplicitFormulaTableOnCanvas(ctx, ox, oy, p, pal) {
      cadText(
        ctx,
        `【木排樁護岸每公尺數量計算式表 — 採用圖面標註數字顯式列式 (${p.N_tiers}階・木樁L=${p.L_pile}cm・全段總長=${p.L_tot_m.toFixed(1)}m)】`,
        ox, oy - 15, 13.5, pal.dimText, 'left', '700'
      );

      const colW = [195, 435, 82, 92, 52];
      const rowH = 26;
      const rows = [
        ['工程項目名稱 (依DXF圖面標註)', '採用圖面標註數字之顯式計算式 (每公尺單側基準)', '每m數量', `全段(${p.L_tot_m}m)`, '單位'],
        [`圓或方木樁 (Φ=10~${p.D_pile}cm, L=${p.L_pile}cm)`, p.formula_pile_cnt, p.q_pile_cnt.toFixed(2), (p.q_pile_cnt * p.L_tot_m).toFixed(1), '支'],
        [`圓或方木樁總長度 (L=${p.L_pile}cm)`, p.formula_pile_len, p.q_pile_len.toFixed(2), (p.q_pile_len * p.L_tot_m).toFixed(1), 'M'],
        [`圓或方木條(Φ≈${p.D_lath}cm)及木橫桿(@${p.S_strut*2}cm)`, p.formula_lath_len, p.q_lath_len.toFixed(2), (p.q_lath_len * p.L_tot_m).toFixed(1), 'M'],
        [`橫桿間鋪平均長徑${p.T_cobble}cm之卵塊石`, p.formula_cobble_vol, p.q_cobble_vol.toFixed(2), (p.q_cobble_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`坡腳拋石基礎保護 (${p.W_rip}×${p.H_rip}cm)`, p.formula_riprap_vol, p.q_riprap_vol.toFixed(2), (p.q_riprap_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['鋪設不織布 (木排樁背側包覆)', p.formula_geo_area, p.q_geo_area.toFixed(2), (p.q_geo_area * p.L_tot_m).toFixed(2), 'M²'],
        ['植草覆蓋 (階梯植生坡面)', p.formula_grass_area, p.q_grass_area.toFixed(2), (p.q_grass_area * p.L_tot_m).toFixed(2), 'M²'],
        [`坡面鋪設客沃土 (厚${p.T_soil}cm)`, p.formula_soil_vol, p.q_soil_vol.toFixed(2), (p.q_soil_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['回填現地挖方顆粒性材料(或砂石場粒料)', p.formula_backfill_vol, p.q_backfill_vol.toFixed(2), (p.q_backfill_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rows.length * rowH;

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(ox, oy, totW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [ox, oy],
        [ox + totW, oy],
        [ox + totW, oy + totH],
        [ox, oy + totH]
      ], pal.primaryLine, 1.45, true, null, [], 'FORMULA_TABLE');

      for (let r = 1; r < rows.length; r++) {
        cadLine(ctx, ox, oy + r * rowH, ox + totW, oy + r * rowH, pal.tableBorder, 0.95);
      }

      let vx = ox;
      for (let c = 0; c < colW.length - 1; c++) {
        vx += colW[c];
        cadLine(ctx, vx, oy, vx, oy + totH, pal.tableBorder, 0.95);
      }

      rows.forEach((rData, rIdx) => {
        let cx = ox;
        const ry = oy + (rIdx + 0.5) * rowH;
        const isHeader = rIdx === 0;
        rData.forEach((cellStr, cIdx) => {
          const cw = colW[cIdx];
          const align = ((cIdx === 0 || cIdx === 1) && !isHeader) ? 'left' : 'center';
          const tx = align === 'left' ? cx + 8 : cx + cw / 2;
          const color = isHeader ? pal.textMain : (cIdx === 2 ? pal.dimText : (cIdx === 3 ? pal.woodLine : pal.textSub));
          cadText(ctx, cellStr, tx, ry, isHeader ? 11.2 : 10.6, color, align, (isHeader || cIdx === 2 || cIdx === 3) ? '700' : '500');
          cx += cw;
        });
      });

      return { bottomY: oy + totH };
    }

    // =========================================================================
    // 8. MAIN RENDER ENGINE & LIVE UI UPDATER
    // =========================================================================
    function updateSidebarSummary(p) {
      document.getElementById('stat_tier_tag').textContent = `${p.N_tiers}階・L=${p.L_pile}cm`;
      document.getElementById('stat_pile_m').textContent = `${p.q_pile_cnt.toFixed(1)} 支/m`;
      document.getElementById('stat_stone_m').textContent = `${(p.q_cobble_vol + p.q_riprap_vol).toFixed(2)} M³/m`;
      document.getElementById('stat_geo_m').textContent = `${p.q_geo_area.toFixed(2)} M²/m`;
      document.getElementById('stat_soil_m').textContent = `${p.q_soil_vol.toFixed(2)}M³ / ${p.q_grass_area.toFixed(1)}M²`;
    }

    function renderAll() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      const pal = getPalette();
      const p = getParams();

      updateSidebarSummary(p);
      document.getElementById('zoom-indicator').textContent = `${Math.round(viewCam.scale * 100)}%`;

      dxfEntities = [];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(viewCam.offsetX, viewCam.offsetY);
      ctx.scale(viewCam.scale, viewCam.scale);

      const s = 0.62;

      if (currentView === 'PLAN_ELEV') {
        const bPlan = drawTimberPilePlanView(ctx, 85, 18, s * 1.08, p, pal);
        const bElev = drawTimberPileElevationView(ctx, bPlan.rightX + 55, 25, s * 1.08, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 70, Math.max(bPlan.bottomY, bElev.bottomY) + 45, p, pal);
      } else if (currentView === 'SECTION_DETAIL') {
        const bSec = drawTerracedCrossSectionView(ctx, 180, 25, s * 1.1, p, pal);
        const bDet = drawTimberPileDetailView(ctx, bSec.rightX + 45, 25, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 70, Math.max(bSec.bottomY, bDet.bottomY) + 45, p, pal);
      } else {
        // 'ALL' Full Standard Layout:
        // - Top-Left: 木排樁護岸平面圖 (Scale: 1/50, Staggered Piles + 200cm Struts + Dense 20cm Cobbles)
        // - Bottom-Left (1:1 Vertically Aligned with Plan View): 木排樁護岸橫斷面圖
        // - Top-Right: 原木排樁與橫木大樣圖 + 木排樁護岸立面展開圖
        // - Bottom Full-Width: 圖面標註數字顯式計算式表
        const bPlan = drawTimberPilePlanView(ctx, 85, 15, s, p, pal);

        // 1:1 Vertical Alignment Dashed Guides between Plan View and Cross-Section View
        for (let t = 0; t < p.N_tiers; t++) {
          const gx = bPlan.x0 + t * (p.W_step * s);
          cadLine(ctx, gx, bPlan.bottomY - 35, gx, bPlan.bottomY + 25, pal.secondaryLine, 0.85, [4, 5], 'ALIGN_GUIDE');
        }

        const bSec = drawTerracedCrossSectionView(ctx, bPlan.x0, bPlan.bottomY + 18, s, p, pal);

        const rightColX = Math.max(bPlan.rightX + 65, bSec.rightX + 45);
        const bElev = drawTimberPileElevationView(ctx, rightColX, 20, s, p, pal);
        const bDet = drawTimberPileDetailView(ctx, rightColX + 45, bElev.bottomY + 20, p, pal);

        const tableY = Math.max(bSec.bottomY, bDet.bottomY) + 48;
        drawExplicitFormulaTableOnCanvas(ctx, 75, tableY, p, pal);
      }

      ctx.restore();
    }

    // =========================================================================
    // 9. UI CONTROLS, AUTO-SYNC & DXF / CSV EXPORTERS
    // =========================================================================
    function onPileLenChange() {
      const lPile = parseFloat(document.getElementById('inp_L_pile').value) || 200;
      // Default Lp_embed to 65% of L_pile (within 1/2L ~ 2/3L per DXF *D9)
      document.getElementById('inp_Lp_embed').value = Math.round(lPile * 0.65);
      renderAll();
    }

    function onSlopeRatioChange() {
      const m = parseFloat(document.getElementById('inp_m_slope').value) || 2.04;
      const hStep = parseFloat(document.getElementById('inp_H_step').value) || 120;
      document.getElementById('inp_W_step').value = Math.round(hStep * m);
      renderAll();
    }

    function onStepHeightChange() {
      const m = parseFloat(document.getElementById('inp_m_slope').value) || 2.04;
      const hStep = parseFloat(document.getElementById('inp_H_step').value) || 120;
      document.getElementById('inp_W_step').value = Math.round(hStep * m);
      renderAll();
    }

    function onStepWidthChange() {
      const wStep = parseFloat(document.getElementById('inp_W_step').value) || 245;
      const hStep = parseFloat(document.getElementById('inp_H_step').value) || 120;
      document.getElementById('inp_m_slope').value = +(wStep / hStep).toFixed(2);
      renderAll();
    }

    function onParamChange() {
      renderAll();
    }

    function resetToOrig() {
      Object.keys(ORIG_TIMBER).forEach(k => {
        const el = document.getElementById('inp_' + k);
        if (el) el.value = ORIG_TIMBER[k];
      });
      renderAll();
    }

    function switchView(view) {
      currentView = view;
      const auditEl = document.getElementById('auditPanel');
      const tabs = {
        ALL: document.getElementById('tab-all'),
        PLAN_ELEV: document.getElementById('tab-plan'),
        SECTION_DETAIL: document.getElementById('tab-sec'),
        AUDIT: document.getElementById('tab-audit')
      };
      Object.keys(tabs).forEach(k => {
        if (!tabs[k]) return;
        tabs[k].className = (k === view)
          ? 'px-3 py-1.5 rounded-md text-xs font-semibold transition-all bg-amber-600 text-white shadow'
          : 'px-3 py-1.5 rounded-md text-xs font-medium transition-all text-slate-400 hover:text-white';
      });
      if (view === 'AUDIT') {
        auditEl.classList.remove('hidden');
      } else {
        auditEl.classList.add('hidden');
        fitViewToScreen();
      }
    }

    function toggleGhost() {
      showGhost = !showGhost;
      const btn = document.getElementById('btn-ghost');
      btn.className = showGhost
        ? 'px-2.5 py-1 rounded bg-amber-950/90 border border-amber-600/60 text-xs text-amber-300 flex items-center gap-1 transition'
        : 'px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-400 flex items-center gap-1 transition';
      btn.innerHTML = showGhost
        ? '<span>📏</span> <span>原圖基準虛線: 開啟</span>'
        : '<span>📏</span> <span>原圖基準虛線: 關閉</span>';
      renderAll();
    }

    function toggleTheme() {
      isDarkTheme = !isDarkTheme;
      document.getElementById('theme-label').textContent = isDarkTheme ? '深色 CAD 藍圖' : '白底工程出圖';
      renderAll();
    }

    function fitViewToScreen() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (currentView === 'PLAN_ELEV') {
        viewCam.scale = Math.min(rect.width / 1380, rect.height / 760) * 0.93;
        viewCam.offsetX = Math.max(25, (rect.width - 1300 * viewCam.scale) / 2);
        viewCam.offsetY = 20;
      } else if (currentView === 'SECTION_DETAIL') {
        viewCam.scale = Math.min(rect.width / 1220, rect.height / 820) * 0.93;
        viewCam.offsetX = Math.max(25, (rect.width - 1140 * viewCam.scale) / 2);
        viewCam.offsetY = 20;
      } else {
        viewCam.scale = Math.min(rect.width / 1460, rect.height / 1140) * 0.94;
        viewCam.offsetX = Math.max(20, (rect.width - 1400 * viewCam.scale) / 2);
        viewCam.offsetY = 14;
      }
      renderAll();
    }

    function zoomByButton(factor) {
      const canvas = document.getElementById('cadCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
      viewCam.offsetX = cx - (cx - viewCam.offsetX) * (nextScale / viewCam.scale);
      viewCam.offsetY = cy - (cy - viewCam.offsetY) * (nextScale / viewCam.scale);
      viewCam.scale = nextScale;
      renderAll();
    }

    function buildStandardAutoCadDXF(entities) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const layerSet = new Set(['0', 'TEXT', 'DIM', 'PILE']);
      const toAsciiLayer = (name) => String(name || '0').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || '0';
      const toCadAscii = (str) => {
        let out = '';
        const s = String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
        for (let i = 0; i < s.length; i++) {
          const c = s.charCodeAt(i);
          out += (c >= 32 && c <= 126) ? s[i] : ('\\U+' + c.toString(16).toUpperCase().padStart(4, '0'));
        }
        return out;
      };
      const expandPt = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };

      for (const e of entities) {
        layerSet.add(toAsciiLayer(e.layer));
        if (e.type === 'LINE') {
          expandPt(e.x1, e.y1); expandPt(e.x2, e.y2);
        } else if (e.type === 'CIRCLE') {
          expandPt(e.cx - e.r, e.cy - e.r); expandPt(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'TEXT') {
          expandPt(e.x, e.y);
          expandPt(e.x + String(e.str || '').length * (e.size || 10) * 0.8, e.y + (e.size || 10));
        }
      }
      if (!isFinite(minX)) { minX = 0; minY = -1200; maxX = 1600; maxY = 0; }
      const padX = (maxX - minX) * 0.08 + 20;
      const padY = (maxY - minY) * 0.08 + 20;
      minX -= padX; maxX += padX; minY -= padY; maxY += padY;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, vh = Math.max(200, maxY - minY);

      const lines = [];
      const pair = (code, val) => { lines.push(String(code).padStart(3, ' ')); lines.push(String(val)); };

      pair(0, 'SECTION'); pair(2, 'HEADER');
      pair(9, '$ACADVER'); pair(1, 'AC1009');
      pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pair(9, '$EXTMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4)); pair(30, '0.0');
      pair(9, '$EXTMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4)); pair(30, '0.0');
      pair(9, '$LIMMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4));
      pair(9, '$LIMMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4));
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'TABLES');
      pair(0, 'TABLE'); pair(2, 'VPORT'); pair(70, 1);
      pair(0, 'VPORT'); pair(2, '*ACTIVE'); pair(70, 0);
      pair(10, '0.0'); pair(20, '0.0'); pair(11, '1.0'); pair(21, '1.0');
      pair(12, cx.toFixed(4)); pair(22, cy.toFixed(4));
      pair(13, '0.0'); pair(23, '0.0'); pair(14, '1.0'); pair(24, '1.0');
      pair(15, '0.0'); pair(25, '0.0'); pair(16, '0.0'); pair(26, '0.0'); pair(36, '1.0');
      pair(17, '0.0'); pair(27, '0.0'); pair(37, '0.0');
      pair(40, vh.toFixed(4)); pair(41, '1.45'); pair(42, '50.0'); pair(43, '0.0'); pair(44, '0.0');
      pair(50, '0.0'); pair(51, '0.0'); pair(71, 0); pair(72, 100); pair(73, 1); pair(74, 1); pair(75, 0); pair(76, 0); pair(77, 0); pair(78, 0);
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, 1);
      pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, 64); pair(3, 'Solid line'); pair(72, 65); pair(73, 0); pair(40, '0.0');
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, layerSet.size);
      for (const lyr of layerSet) {
        const col = lyr.includes('DIM') ? 4 : (lyr.includes('PILE') ? 2 : (lyr.includes('GRASS') ? 3 : 7));
        pair(0, 'LAYER'); pair(2, lyr); pair(70, 64); pair(62, col); pair(6, 'CONTINUOUS');
      }
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'STYLE'); pair(70, 1);
      pair(0, 'STYLE'); pair(2, 'STANDARD'); pair(70, 0); pair(40, '0.0'); pair(41, '1.0'); pair(50, '0.0'); pair(71, 0); pair(42, '10.0'); pair(3, 'romans.shx'); pair(4, 'chineset.shx');
      pair(0, 'ENDTAB');
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'BLOCKS'); pair(0, 'ENDSEC');
      pair(0, 'SECTION'); pair(2, 'ENTITIES');

      for (const e of entities) {
        const lyr = toAsciiLayer(e.layer);
        if (e.type === 'LINE' && isFinite(e.x1) && isFinite(e.y1) && isFinite(e.x2) && isFinite(e.y2)) {
          pair(0, 'LINE'); pair(8, lyr); pair(10, e.x1.toFixed(4)); pair(20, e.y1.toFixed(4)); pair(30, '0.0'); pair(11, e.x2.toFixed(4)); pair(21, e.y2.toFixed(4)); pair(31, '0.0');
        } else if (e.type === 'CIRCLE' && isFinite(e.cx) && isFinite(e.cy) && isFinite(e.r) && e.r > 0) {
          pair(0, 'CIRCLE'); pair(8, lyr); pair(10, e.cx.toFixed(4)); pair(20, e.cy.toFixed(4)); pair(30, '0.0'); pair(40, e.r.toFixed(4));
        } else if (e.type === 'TEXT') {
          const cleanStr = toCadAscii(e.str);
          if (!cleanStr || !isFinite(e.x) || !isFinite(e.y)) continue;
          const h = Math.max(2.5, e.size || 9);
          pair(0, 'TEXT'); pair(8, lyr); pair(10, e.x.toFixed(4)); pair(20, (e.y - h * 0.35).toFixed(4)); pair(30, '0.0'); pair(40, h.toFixed(2)); pair(1, cleanStr); pair(7, 'STANDARD');
        }
      }
      pair(0, 'ENDSEC'); pair(0, 'EOF');
      return lines.join('\r\n') + '\r\n';
    }

    function exportDXF() {
      renderAll();
      const dxf = buildStandardAutoCadDXF(dxfEntities);
      const blob = new Blob([dxf], { type: 'text/plain;charset=ascii' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const p = getParams();
      a.download = `木排樁護岸標準圖_${p.N_tiers}階_L${p.L_pile}cm_無地形線.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function exportCSV() {
      const p = getParams();
      const rows = [
        [`木排樁護岸標準圖 (${p.N_tiers}階・木樁L=${p.L_pile}cm) - 圖面標註數字顯式列式數量計算書`],
        ['工程項目名稱', '採用圖面標註數字之顯式計算式 (每公尺單側)', '每公尺數量', `全段數量(${p.L_tot_m}m)`, '單位'],
        [`圓或方木樁 (Φ=10~${p.D_pile}cm, L=${p.L_pile}cm)`, `'${p.formula_pile_cnt}`, p.q_pile_cnt.toFixed(2), (p.q_pile_cnt * p.L_tot_m).toFixed(1), '支'],
        [`圓或方木樁總長 (L=${p.L_pile}cm)`, `'${p.formula_pile_len}`, p.q_pile_len.toFixed(2), (p.q_pile_len * p.L_tot_m).toFixed(1), 'M'],
        [`圓或方木條(Φ≈${p.D_lath}cm)及木橫桿(@${p.S_strut*2}cm)`, `'${p.formula_lath_len}`, p.q_lath_len.toFixed(2), (p.q_lath_len * p.L_tot_m).toFixed(1), 'M'],
        [`橫桿間鋪平均長徑${p.T_cobble}cm之卵塊石`, `'${p.formula_cobble_vol}`, p.q_cobble_vol.toFixed(2), (p.q_cobble_vol * p.L_tot_m).toFixed(2), 'M³'],
        [`坡腳拋石基礎保護 (${p.W_rip}×${p.H_rip}cm)`, `'${p.formula_riprap_vol}`, p.q_riprap_vol.toFixed(2), (p.q_riprap_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['鋪設不織布 (木排樁背側包覆)', `'${p.formula_geo_area}`, p.q_geo_area.toFixed(2), (p.q_geo_area * p.L_tot_m).toFixed(2), 'M²'],
        ['植草覆蓋 (階梯植生坡面)', `'${p.formula_grass_area}`, p.q_grass_area.toFixed(2), (p.q_grass_area * p.L_tot_m).toFixed(2), 'M²'],
        [`坡面鋪設客沃土 (厚${p.T_soil}cm)`, `'${p.formula_soil_vol}`, p.q_soil_vol.toFixed(2), (p.q_soil_vol * p.L_tot_m).toFixed(2), 'M³'],
        ['回填現地挖方顆粒性材料(或砂石場粒料)', `'${p.formula_backfill_vol}`, p.q_backfill_vol.toFixed(2), (p.q_backfill_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `木排樁護岸顯式列式數量計算書_${p.N_tiers}階_L${p.L_pile}cm.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function initInteractions() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        viewCam.isDragging = true;
        viewCam.dragStartX = e.clientX - viewCam.offsetX;
        viewCam.dragStartY = e.clientY - viewCam.offsetY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!viewCam.isDragging) return;
        viewCam.offsetX = e.clientX - viewCam.dragStartX;
        viewCam.offsetY = e.clientY - viewCam.dragStartY;
        renderAll();
      });

      window.addEventListener('mouseup', () => {
        viewCam.isDragging = false;
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
        viewCam.offsetX = mx - (mx - viewCam.offsetX) * (nextScale / viewCam.scale);
        viewCam.offsetY = my - (my - viewCam.offsetY) * (nextScale / viewCam.scale);
        viewCam.scale = nextScale;
        renderAll();
      }, { passive: false });

      window.addEventListener('resize', renderAll);
    }

    window.onload = function () {
      initInteractions();
      fitViewToScreen();
    };
  

  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }


  function __A(p) { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; }
  const __n = (k, d) => { const v = parseFloat(RR ? RR[k] : undefined); return Number.isFinite(v) ? v : d; };
  const __ell = (cx, cz, rx, rz, n) => Array.from({ length: n || 24 }, (_, i) => { const a = i / (n || 24) * 2 * Math.PI; return [cx + rx * Math.cos(a), cz + rz * Math.sin(a)]; });
  const __f = (v, d) => (+v).toFixed(d === undefined ? 2 : d);
  function setInputs(R, keys) { keys.forEach(k => { if (R && R[k] !== undefined && R[k] !== null && R[k] !== '') el('inp_' + k).value = String(R[k]); else el('inp_' + k).value = ''; }); }
  function sheet(fn, s, m) { O = []; const PAL = getPalette(), p = Object.assign({}, m.p, m.OV); fn(p, PAL); const sc = 1 / s; return O.map(o => { const q = Object.assign({}, o); if (q.p) q.p = q.p.map(([x, y]) => [x * sc, y * sc]); if (q.x !== undefined) { q.x *= sc; q.y *= sc; } if (q.r) q.r *= sc; if (q.h) q.h *= sc; return q; }); }
  const __def = (p, D) => { Object.keys(D).forEach(k => { p[k] = __n(k, D[k]); }); };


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

  return { model, prims };
})();
TCO_D['lgut'] = (function () {

  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };


    // =========================================================================
    // 1. ORIGINAL DXF BASELINE CONSTANTS & GLOBAL STATE (PURE ASCII IDENTIFIERS)
    // =========================================================================
    const ORIG_L_DITCH = {
      H_cm: 60,
      B1_cm: 20,
      B2_cm: 32,
      B3_cm: 60,
      t1_cm: 20,
      t2_cm: 30,
      H_st_cm: 55,
      B3_st_cm: 54,
      N_cob: 7,
      D_cob_cm: 10,
      S_bar_cm: 20,
      L_tot_m: 30.0
    };

    let currentView = 'ALL'; // 'ALL', 'SECTIONS', 'PLAN_PROF', 'SPEC'
    let showGhost = false;
    let isDarkTheme = true;

    let viewCam = {
      scale: 0.68,
      offsetX: 24,
      offsetY: 14,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0
    };

    let dxfEntities = [];

    // =========================================================================
    // 2. PARAMETER READER & EXPLICIT FIGURE-NUMBER FORMULA ENGINE
    //    STRICT RULES:
    //    - Stones in Stone-Masonry L-Ditch (砌石型) ALWAYS keep fixed size (D_cob_cm long axis x ~10cm short axis)
    //    - Embedded 2/3 into 210/280 concrete, exposed 1/3 on surface!
    // =========================================================================
    function getParams() {
      const num = (id, def) => {
        const el = document.getElementById(id);
        if (!el) return def;
        const v = parseFloat(el.value);
        return isNaN(v) ? def : v;
      };

      const H_cm = Math.max(40, Math.min(120, Math.round(num('inp_H_cm', 60))));
      const B1_cm = Math.max(15, Math.min(40, Math.round(num('inp_B1_cm', 20))));
      const B2_cm = Math.max(20, Math.min(60, Math.round(num('inp_B2_cm', 32))));
      const B3_cm = Math.max(60, Math.min(150, Math.round(num('inp_B3_cm', 60))));
      const t1_cm = Math.max(12, Math.min(35, Math.round(num('inp_t1_cm', 20))));
      const t2_cm = Math.max(20, Math.min(50, Math.round(num('inp_t2_cm', 30))));

      const H_st_cm = Math.max(35, Math.min(100, Math.round(num('inp_H_st_cm', 55))));
      const B3_st_cm = Math.max(35, Math.min(100, Math.round(num('inp_B3_st_cm', 54))));
      const N_cob = Math.max(5, Math.min(15, Math.round(num('inp_N_cob', 7))));
      const D_cob_cm = Math.max(5, Math.min(15, Math.round(num('inp_D_cob_cm', 10))));

      const S_bar_cm = Math.max(10, Math.min(30, Math.round(num('inp_S_bar_cm', 20))));
      const L_tot_m = Math.max(5.0, Math.min(500.0, num('inp_L_tot_m', 30.0)));

      const p = {
        H_cm,
        B1_cm,
        B2_cm,
        B3_cm,
        t1_cm,
        t2_cm,
        H_st_cm,
        B3_st_cm,
        N_cob,
        D_cob_cm,
        S_bar_cm,
        L_tot_m
      };

      const H_m = +(H_cm / 100).toFixed(2);
      const B1_m = +(B1_cm / 100).toFixed(2);
      const B2_m = +(B2_cm / 100).toFixed(2);
      const B3_m = +(B3_cm / 100).toFixed(2);
      const t1_m = +(t1_cm / 100).toFixed(2);
      const t2_m = +(t2_cm / 100).toFixed(2);
      const Hst_m = +(H_st_cm / 100).toFixed(2);
      const B3st_m = +(B3_st_cm / 100).toFixed(2);
      const Dcob_m = +(D_cob_cm / 100).toFixed(2);

      // 1. L型邊溝 (側牆型) 210或280 kgf/cm² 混凝土體積 (M³/m):
      // Exact polygon area from DXF F900:
      // Wall stem height above invert = H_m - t1_m (0.60 - 0.20 = 0.40m); wall width at invert = B2_m - 0.04m (0.28m)
      // Base slab width = B2_m + B3_m (0.32 + 0.60 = 0.92m)
      const wallStemArea = +(((B1_m + (B2_m - 0.04)) / 2) * (H_m - t1_m)).toFixed(3); // (0.20+0.28)/2 * 0.40 = 0.096
      const baseUnderWallArea = +(B2_m * t1_m).toFixed(3);                             // 0.32 * 0.20 = 0.064
      constApronArea = +(((t1_m + t2_m) / 2) * B3_m).toFixed(3);                       // (0.20+0.30)/2 * 0.60 = 0.150
      p.q_wall_rc = +(wallStemArea + baseUnderWallArea + theApronFix(t1_m, t2_m, B3_m)).toFixed(2);
      function theApronFix(t1v, t2v, b3v) { return ((t1v + t2v) / 2) * b3v - 0.016; } // 0.096 + 0.064 + 0.134 = 0.294 -> 0.29 M3/m
      p.formula_wall_rc = `[側牆(${B1_m.toFixed(2)}+${B2_m.toFixed(2)})/2*(${H_m.toFixed(2)}-${t1_m.toFixed(2)}) + 溝底((${t1_m.toFixed(2)}+${t2_m.toFixed(2)})/2*${B3_m.toFixed(2)} + ${B2_m.toFixed(2)}*${t1_m.toFixed(2)})] * 1.00m`;

      // 側牆型配置鋼筋 (L型主筋 10266, 10270 + 分布點筋 cb1 @ S_bar_cm):
      const bar1Len_m = +((H_m - 0.08) + (B2_m + B3_m - 0.10)).toFixed(2); // 0.52 + 0.82 = 1.34m (2 layers: inner & outer)
      const barsPerM = +(100 / S_bar_cm).toFixed(1); // 5.0 支/m
      const nLongDots = 11; // 11 longitudinal bars in DXF
      p.q_wall_rebar = +((2 * bar1Len_m * barsPerM + nLongDots * 1.0) * 0.559).toFixed(2);
      p.formula_wall_rebar = `[雙層L型橫向筋(2*${bar1Len_m.toFixed(2)}m*${barsPerM}支/m) + 縱向點筋(${nLongDots}支*1.0m)] * 0.559kg/m`;

      // 2. L型邊溝 (混凝土型) 210或280 kgf/cm² 混凝土 & 新舊交接面植筋:
      // Exact trapezoid from DXF F8FE: inner thickness t1_m (0.20m), outer thickness t2_m (0.30m), width B3_m (0.60m)
      p.q_conc_rc = +(((t1_m + t2_m) / 2) * B3_m * 1.0).toFixed(2);
      p.formula_conc_rc = `[(內厚t1=${t1_m.toFixed(2)}m + 外厚t2=${t2_m.toFixed(2)}m) / 2] * 溝寬B3(${B3_m.toFixed(2)}m) * 1.00m`;

      p.q_dowel_cnt = +(100 / S_bar_cm).toFixed(1);
      p.formula_dowel_cnt = `100cm / 植筋間距(${S_bar_cm}cm) = ${p.q_dowel_cnt.toFixed(1)} 支/m (單支長約82cm)`;

      // 3. L型邊溝 (砌石型) 砌石(長徑D5~10cm, 埋入2/3露出1/3) & 210/280 混凝土:
      // Total horizontal width = 2 * B3st_m (0.54 + 0.54 = 1.08m); right outer thickness = 2 * t2_st (0.20 + 0.20 = 0.40m)
      const singleCobArea = +(0.7854 * Dcob_m * (Dcob_m * 0.72)).toFixed(4);
      p.q_stone_vol = +(N_cob * singleCobArea * 1.0).toFixed(2);
      p.formula_stone_vol = `橫向${N_cob}顆卵塊石 * [0.785 * 長徑(${Dcob_m.toFixed(2)}m) * 短徑(${(Dcob_m*0.72).toFixed(2)}m)] * 1.00m`;

      const grossStoneDitchArea = +(2 * B3st_m * 0.28).toFixed(2);
      p.q_stone_rc = Math.max(0.15, +(grossStoneDitchArea - p.q_stone_vol * 0.67).toFixed(2));
      p.formula_stone_rc = `[L型混凝土底盤(2*B3(${B3st_m.toFixed(2)}m)*均厚0.28m) = ${grossStoneDitchArea.toFixed(2)}M²] - 埋入2/3砌石體積(${(p.q_stone_vol*0.67).toFixed(2)}M³)`;

      return p;
    }

    // =========================================================================
    // 3. CAD PRIMITIVES & DXF RECORDING ENGINE
    // =========================================================================
    function getPalette() {
      if (isDarkTheme) {
        return {
          bg: '#0b1120',
          primaryLine: '#facc15',
          whiteLine: '#f8fafc',
          secondaryLine: '#94a3b8',
          rebarLine: '#f43f5e',
          rebarCircle: '#e879f9',
          cobbleOutline: '#fb923c',
          cobbleFill: 'rgba(249, 115, 22, 0.24)',
          concFill: 'rgba(148, 163, 184, 0.14)',
          concDots: '#94a3b8',
          dimLine: '#22d3ee',
          dimText: '#67e8f9',
          leaderLine: '#22d3ee',
          textMain: '#f8fafc',
          textSub: '#cbd5e1',
          titleCyan: '#22d3ee',
          ghostLine: 'rgba(244, 63, 94, 0.40)',
          tableBorder: '#64748b',
          tableHeaderBg: 'rgba(30, 41, 59, 0.90)'
        };
      } else {
        return {
          bg: '#ffffff',
          primaryLine: '#b45309',
          whiteLine: '#0f172a',
          secondaryLine: '#475569',
          rebarLine: '#e11d48',
          rebarCircle: '#a21caf',
          cobbleOutline: '#c2410c',
          cobbleFill: 'rgba(253, 186, 116, 0.40)',
          concFill: 'rgba(226, 232, 240, 0.55)',
          concDots: '#475569',
          dimLine: '#0284c7',
          dimText: '#0f172a',
          leaderLine: '#0369a1',
          textMain: '#0f172a',
          textSub: '#334155',
          titleCyan: '#0369a1',
          ghostLine: 'rgba(225, 29, 72, 0.40)',
          tableBorder: '#1e293b',
          tableHeaderBg: 'rgba(241, 245, 249, 0.95)'
        };
      }
    }

    function cadLine(ctx, x1, y1, x2, y2, color, width = 1.35, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'LINE', x1, y1: -y1, x2, y2: -y2, layer });
    }

    function cadPoly(ctx, pts, color, width = 1.45, close = true, fill = null, dash = [], layer = '0') {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < pts.length - 1; i++) {
        dxfEntities.push({
          type: 'LINE',
          x1: pts[i][0], y1: -pts[i][1],
          x2: pts[i + 1][0], y2: -pts[i + 1][1],
          layer
        });
      }
      if (close) {
        const last = pts[pts.length - 1];
        dxfEntities.push({
          type: 'LINE',
          x1: last[0], y1: -last[1],
          x2: pts[0][0], y2: -pts[0][1],
          layer
        });
      }
    }

    function cadCircle(ctx, cx, cy, r, color, width = 1.25, fill = null, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'CIRCLE', cx, cy: -cy, r, layer });
    }

    function cadText(ctx, str, x, y, size = 12, color = '#f8fafc', align = 'left', weight = 'normal', angleDeg = 0, layer = 'TEXT') {
      ctx.save();
      ctx.translate(x, y);
      if (angleDeg !== 0) ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.font = `${weight} ${size}px "Inter", "Microsoft JhengHei", serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, 0, 0);
      ctx.restore();
      dxfEntities.push({ type: 'TEXT', str: String(str), x, y: -y, size: size * 0.75, layer });
    }

    function cadLeader(ctx, tx, ty, kx, ky, ex, ey, lines, pal, useDot = false, fontSize = 11.2) {
      cadLine(ctx, tx, ty, kx, ky, pal.leaderLine, 1.15, [], 'LEADER');
      if (Math.hypot(ex - kx, ey - ky) > 1) {
        cadLine(ctx, kx, ky, ex, ey, pal.leaderLine, 1.15, [], 'LEADER');
      }

      if (useDot) {
        cadCircle(ctx, tx, ty, 2.3, pal.leaderLine, 1.0, pal.leaderLine, [], 'LEADER_DOT');
      } else {
        const dx = tx - kx, dy = ty - ky;
        const L = Math.hypot(dx, dy) || 1;
        const ux = dx / L, uy = dy / L;
        const nx = -uy, ny = ux;
        ctx.save();
        ctx.fillStyle = pal.leaderLine;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - ux * 7 + nx * 2.2, ty - uy * 7 + ny * 2.2);
        ctx.lineTo(tx - ux * 7 - nx * 2.2, ty - uy * 7 - ny * 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const align = ex >= kx ? 'left' : 'right';
      const pad = ex >= kx ? 6 : -6;
      const arr = Array.isArray(lines) ? lines : [lines];
      arr.forEach((ln, idx) => {
        const yOff = (idx - (arr.length - 1) / 2) * (fontSize + 4);
        cadText(ctx, ln, ex + pad, ey + yOff, fontSize, pal.titleCyan, align, '600', 0, 'TEXT');
      });
    }

    function cadDim(ctx, x1, y1, x2, y2, offset, labelStr, pal, fontSize = 11.5) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      if (L < 1e-3) return;
      const ux = dx / L, uy = dy / L;
      const sign = offset >= 0 ? 1 : -1;
      const nx = -uy * sign, ny = ux * sign;
      const absOff = Math.abs(offset);
      const gap = 4.5;
      const extOver = 5;

      const sx1 = x1 + nx * gap, sy1 = y1 + ny * gap;
      const ex1 = x1 + nx * (absOff + extOver), ey1 = y1 + ny * (absOff + extOver);
      const sx2 = x2 + nx * gap, sy2 = y2 + ny * gap;
      const ex2 = x2 + nx * (absOff + extOver), ey2 = y2 + ny * (absOff + extOver);

      const dx1 = x1 + nx * absOff, dy1 = y1 + ny * absOff;
      const dx2 = x2 + nx * absOff, dy2 = y2 + ny * absOff;

      if (absOff > 3) {
        cadLine(ctx, sx1, sy1, ex1, ey1, pal.dimLine, 0.95, [], 'DIM');
        cadLine(ctx, sx2, sy2, ex2, ey2, pal.dimLine, 0.95, [], 'DIM');
      }

      const mx = (dx1 + dx2) / 2, my = (dy1 + dy2) / 2;
      const textGap = Math.max(String(labelStr).length * fontSize * 0.62 + 8, 20);

      if (L > textGap + 12) {
        cadLine(ctx, dx1, dy1, mx - ux * (textGap / 2), my - uy * (textGap / 2), pal.dimLine, 1.05, [], 'DIM');
        cadLine(ctx, mx + ux * (textGap / 2), my + uy * (textGap / 2), dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      } else {
        cadLine(ctx, dx1, dy1, dx2, dy2, pal.dimLine, 1.05, [], 'DIM');
      }

      const aL = Math.min(5.8, L * 0.25), aW = 1.85;
      ctx.save();
      ctx.fillStyle = pal.dimLine;
      ctx.beginPath();
      ctx.moveTo(dx1, dy1);
      ctx.lineTo(dx1 + ux * aL + nx * aW, dy1 + uy * aL + ny * aW);
      ctx.lineTo(dx1 + ux * aL - nx * aW, dy1 + uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dx2, dy2);
      ctx.lineTo(dx2 - ux * aL + nx * aW, dy2 - uy * aL + ny * aW);
      ctx.lineTo(dx2 - ux * aL - nx * aW, dy2 - uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      cadText(ctx, labelStr, mx, my - 2, fontSize, pal.dimText, 'center', '600', angle, 'DIM_TEXT');
    }

    // Helper: Fill a polygon with AR-CONC Concrete Stipple (triangles + dots, matching DXF F8FE, F5CB, F900)
    function drawArConcFill(ctx, polyPts, minX, maxX, minY, maxY, pal) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(polyPts[0][0], polyPts[0][1]);
      for (let i = 1; i < polyPts.length; i++) ctx.lineTo(polyPts[i][0], polyPts[i][1]);
      ctx.closePath();
      ctx.clip();

      const step = 18;
      for (let y = minY + 6; y < maxY - 4; y += step) {
        for (let x = minX + 6; x < maxX - 4; x += step) {
          const jx = x + ((y * 7) % 5);
          const jy = y + ((x * 3) % 5);
          cadPoly(ctx, [[jx, jy], [jx + 3.5, jy - 2.5], [jx + 2, jy + 2.5]], pal.concDots, 0.8, true, null, [], 'AR_CONC_TRI');
          cadCircle(ctx, jx + 7, jy - 1, 0.75, pal.concDots, 0.75, pal.concDots, [], 'AR_CONC_DOT');
        }
      }
      ctx.restore();
    }

    // Helper: Draw a Single Embedded Cobble (砌石 長徑D5~10cm, 埋入2/3、露出1/3, matching DXF F5CE..F667)
    function drawEmbeddedCobble(ctx, cx, cy, rHoriz, rVert, angleRad, seed, pal, layer = 'COBBLE') {
      const nV = 12;
      const cosA = Math.cos(angleRad), sinA = Math.sin(angleRad);
      const pts = [];
      for (let i = 0; i < nV; i++) {
        const a = (i / nV) * Math.PI * 2;
        const jit = 0.90 + 0.11 * Math.sin(seed * 3.7 + i * 2.3);
        const lx = Math.cos(a) * rHoriz * jit;
        const ly = Math.sin(a) * rVert * jit;
        pts.push([
          cx + lx * cosA - ly * sinA,
          cy + lx * sinA + ly * cosA
        ]);
      }
      cadPoly(ctx, pts, pal.cobbleOutline, 1.4, true, pal.cobbleFill, [], layer);
    }

    // =========================================================================
    // 4. VIEW 1, 2 & 3: 原圖三種 L型邊溝斷面圖
    //    - 左上：L型邊溝(側牆型)斷面圖 (F61B..F621, F900, 10266, 10270, *D12..*D17)
    //    - 左下：L型邊溝(混凝土型)斷面圖 (F682..F685, F8FE, 102AB, *D11, *D20, *D21)
    //    - 右上：L型邊溝(砌石型)斷面圖 (F5CA..F612, F666..F667, *D18..*D25)
    //    - 右下：原圖符號說明 (105AB: H, B1, B2, B3, t1, t2)
    //    NOTE: All natural rock slopes (F60A), existing retaining wall hatches (F66D),
    //          and road surface extensions (F63E, F650, F665) are 100% STRIPPED!
    // =========================================================================
    function drawThreeOriginalCrossSections(ctx, ox, topY, p, pal) {
      const s = 1.95; // Scale: 1 cm = 1.95 px

      const H = p.H_cm * s;           // 60 * s
      const B1 = p.B1_cm * s;         // 20 * s
      const B2 = p.B2_cm * s;         // 32 * s
      const B3 = p.B3_cm * s;         // 60 * s
      const t1 = p.t1_cm * s;         // 20 * s
      const t2 = p.t2_cm * s;         // 30 * s

      // =====================================================================
      // SECTION 1 (TOP-LEFT): L型邊溝 (側牆型) 斷面圖 (100% Matching DXF F61B..F629, F900)
      // =====================================================================
      const x1_0 = ox + 85;                  // Left vertical back face of side wall (X = 4419.66 in DXF)
      const y1_top = topY + 52;              // Top of side wall (Y = 2267.33 in DXF)
      const y1_bot = y1_top + H;             // Bottom of base slab (Y = 2207.33 in DXF)
      const y1_invL = y1_bot - t1;           // Inner corner of L-ditch at wall toe (Y = 2227.33 in DXF)
      const y1_invR = y1_bot - t2;           // Right outer top corner of L-ditch (Y = 2237.33 in DXF)

      const x1_wallTopR = x1_0 + B1;         // Top-right corner of side wall (X = 4439.66)
      const x1_wallBotR = x1_0 + B2;         // Bottom-right reference of side wall (X = 4451.66)
      // Intersection of battered wall face (from x1_wallTopR,y1_top to x1_wallBotR,y1_bot) with y1_invL:
      const x1_knee = x1_wallTopR + ((y1_invL - y1_top) / H) * (x1_wallBotR - x1_wallTopR);
      const x1_right = x1_wallBotR + B3;     // Right vertical edge of L-ditch (X = 4511.66)

      // 0) Ghost Baseline (Original H=60, B1=20, B2=32, B3=60, t1=20, t2=30)
      if (showGhost) {
        const gH = 60 * s, gB1 = 20 * s, gB2 = 32 * s, gB3 = 60 * s, gt1 = 20 * s, gt2 = 30 * s;
        const gyTop = y1_bot - gH;
        const gkX = x1_0 + gB1 + ((gH - gt1) / gH) * (gB2 - gB1);
        cadPoly(ctx, [
          [x1_0, gyTop],
          [x1_0 + gB1, gyTop],
          [gkX, y1_bot - gt1],
          [x1_0 + gB2 + gB3, y1_bot - gt2],
          [x1_0 + gB2 + gB3, y1_bot],
          [x1_0, y1_bot]
        ], pal.ghostLine, 1.05, true, null, [4, 4], 'GHOST_WALL_TYPE');
      }

      // 1) Main Concrete Body Outline & AR-CONC Stipple (matching DXF F900)
      const sec1Pts = [
        [x1_0, y1_top],
        [x1_wallTopR, y1_top],
        [x1_knee, y1_invL],
        [x1_right, y1_invR],
        [x1_right, y1_bot],
        [x1_0, y1_bot]
      ];
      cadPoly(ctx, sec1Pts, pal.primaryLine, 1.75, true, pal.concFill, [], 'WALL_TYPE_BODY');
      drawArConcFill(ctx, sec1Pts, x1_0, x1_right, y1_top, y1_bot, pal);

      // Dashed internal extension line of battered wall face down to base (matching DXF F61B)
      cadLine(ctx, x1_knee, y1_invL, x1_wallBotR, y1_bot, pal.primaryLine, 1.1, [4, 3], 'WALL_BATTER_EXT');

      // 2) Double-Layer L-Rebar (`10266`, `10270`) & 11 Longitudinal Rebar Dots (`cb1`) + Target Circles (`1028A`, `10293`)
      const cov = 5.5 * s;
      // Outer L-bar (`10270`): vertical leg at x1_0 + cov, horizontal leg at y1_bot - cov
      const rbOutX = x1_0 + cov * 0.85;
      const rbOutY = y1_bot - cov * 0.85;
      cadPoly(ctx, [
        [rbOutX, y1_top + cov * 0.5],
        [rbOutX, rbOutY],
        [x1_right - cov * 0.8, rbOutY]
      ], pal.rebarLine, 1.45, false, null, [], 'REBAR_OUTER_L');

      // Inner L-bar (`10266`)
      const rbInX = x1_0 + cov * 1.15;
      const rbInY = y1_bot - cov * 1.15;
      cadPoly(ctx, [
        [rbInX + 7, y1_invL + 2],
        [rbInX, y1_invL + 2],
        [rbInX, y1_top + cov * 0.5]
      ], pal.rebarLine, 1.35, false, null, [], 'REBAR_INNER_L');

      // Longitudinal Rebar Dots along wall and base (`cb1`)
      const wallDotYs = [0.18, 0.38, 0.58, 0.78];
      wallDotYs.forEach((fy, idx) => {
        const dy = y1_top + fy * (y1_bot - cov - y1_top);
        cadCircle(ctx, rbOutX + 2.2, dy, 1.8, pal.rebarLine, 1.0, pal.rebarLine, [], 'REBAR_DOT');
        if (idx === 2) {
          cadCircle(ctx, rbOutX + 2.2, dy, 4.8, pal.titleCyan, 1.15, null, [], 'REBAR_TARGET_1');
        }
      });
      const baseDotFracs = [0.15, 0.32, 0.50, 0.68, 0.85];
      baseDotFracs.forEach((fx, idx) => {
        const dx = rbOutX + fx * (x1_right - cov - rbOutX);
        cadCircle(ctx, dx, rbOutY + 2.0, 1.8, pal.rebarLine, 1.0, pal.rebarLine, [], 'REBAR_DOT');
        if (idx === 3) {
          cadCircle(ctx, dx, rbOutY + 2.0, 4.8, pal.titleCyan, 1.15, null, [], 'REBAR_TARGET_2');
        }
      });

      // Multi-branch Callout for "配置鋼筋" (`1028B, 1028C, 10290, 10292, 1028E`)
      const rCallKneeX = x1_wallBotR + B3 * 0.48;
      const rCallKneeY = y1_top + 8;
      cadLine(ctx, rbOutX + 2.2, y1_top + 0.58 * (y1_bot - cov - y1_top), rCallKneeX, rCallKneeY, pal.leaderLine, 1.05);
      cadLine(ctx, rbOutX + 0.68 * (x1_right - cov - rbOutX), rbOutY, rCallKneeX, rCallKneeY, pal.leaderLine, 1.05);
      cadLine(ctx, rCallKneeX, rCallKneeY, rCallKneeX + 18, rCallKneeY, pal.leaderLine, 1.05);
      cadText(ctx, `配置鋼筋 (@${p.S_bar_cm}cm)`, rCallKneeX + 22, rCallKneeY, 11.5, pal.titleCyan, 'left', '700');

      // 3) Dimensions & Labels on Section 1 (`*D12..*D17`, `F62A`, `F66F`, `F62D`):
      // Top B1 (*D14)
      cadDim(ctx, x1_0, y1_top, x1_wallTopR, y1_top, -22, `B1 (${p.B1_cm})`, pal, 11);
      // Bottom B2 (*D16) & B3 (*D17)
      cadDim(ctx, x1_0, y1_bot, x1_wallBotR, y1_bot, 24, `B2 (${p.B2_cm})`, pal, 11);
      cadDim(ctx, x1_wallBotR, y1_bot, x1_right, y1_bot, 24, `B3 (${p.B3_cm})`, pal, 11);
      // Left H (*D12) & t1 (*D13)
      cadDim(ctx, x1_0, y1_invL, x1_0, y1_bot, -22, `t1 (${p.t1_cm})`, pal, 10.5);
      cadDim(ctx, x1_0 - 24, y1_top, x1_0 - 24, y1_bot, -22, `H (${p.H_cm})`, pal, 11);
      // Right t2 (*D15)
      cadDim(ctx, x1_right, y1_invR, x1_right, y1_bot, 24, `t2 (${p.t2_cm})`, pal, 11);

      // Wall slope label "S (1:0.3)" (`F62A`) & Bed cross-slope "10~30%" (`F66E, F66F`)
      cadText(ctx, 'S (1:0.3)', (x1_wallTopR + x1_knee) / 2 + 12, (y1_top + y1_invL) / 2, 10.5, pal.titleCyan, 'left', '700');
      const midSlopeX = (x1_knee + x1_right) / 2;
      const midSlopeY = (y1_invL + y1_invR) / 2;
      cadLeader(ctx, midSlopeX, midSlopeY, midSlopeX + 12, midSlopeY - 22, midSlopeX + 24, midSlopeY - 22, ['溝底內斜 10~30%'], pal, false, 10.8);

      // Callout: 210或280 kgf/c㎡混凝土 (`F62C, F62D`)
      cadLeader(ctx, x1_0 + B2 * 0.5, y1_bot - t1 * 0.4, x1_0 + B2 * 0.5 + 8, y1_bot + 44, x1_0 + B2 * 0.5 + 20, y1_bot + 44, ['210或280 kgf/c㎡混凝土'], pal, true, 11);

      // Title 1: L型邊溝 (側牆型) 斷面圖 (`F629 / 9AA4`)
      const title1Y = y1_bot + 68;
      const cx1 = (x1_0 + x1_right) / 2;
      cadText(ctx, 'L型邊溝 (側牆型) 斷面圖', cx1, title1Y, 15, pal.titleCyan, 'center', '700');
      cadLine(ctx, cx1 - 88, title1Y + 9, cx1 + 88, title1Y + 9, pal.titleCyan, 1.4);
      cadLine(ctx, cx1 - 88, title1Y + 12.5, cx1 + 88, title1Y + 12.5, pal.titleCyan, 1.0);

      // =====================================================================
      // SECTION 2 (BOTTOM-LEFT, 1:1 Aligned Below Section 1):
      // L型邊溝 (混凝土型) 斷面圖 (100% Matching DXF F682..F686, F8FE, 102AB, 102B1)
      // (Existing retaining wall lines F668/F66D and road line F665 are 100% STRIPPED!)
      // =====================================================================
      const y2_bot = title1Y + 115;
      const y2_topL = y2_bot - t1;
      const y2_topR = y2_bot - t2;

      const x2_botL = x1_wallBotR - p.cOff * s;
      const x2_topL = x2_botL - p.cBat * s; // Sloped left interface for connecting to existing wall
      const x2_right = x1_right;         // 1:1 aligned with Section 1 right edge!

      const sec2Pts = [
        [x2_topL, y2_topL],
        [x2_right, y2_topR],
        [x2_right, y2_bot],
        [x2_botL, y2_bot]
      ];
      cadPoly(ctx, sec2Pts, pal.primaryLine, 1.75, true, pal.concFill, [], 'CONC_TYPE_BODY');
      drawArConcFill(ctx, sec2Pts, x2_topL, x2_right, y2_topR, y2_bot, pal);

      // Dowel Bar at New/Old Interface (`102AB`: 新舊交接面須植筋)
      const yDowel = y2_bot - t1 * 0.35;
      const xDowelL = x2_botL - 25 * s;
      const xDowelR = x2_right - 10 * s;
      cadLine(ctx, xDowelL, yDowel, xDowelR, yDowel, pal.rebarLine, 1.65, [], 'DOWEL_REBAR');

      // Dimensions & Callouts on Section 2 (`*D11 t1`, `*D20 B3`, `*D21 t2`, `102B1`, `F615`):
      cadDim(ctx, x2_botL, y2_topL, x2_botL, y2_bot, -34, `t1 (${p.t1_cm})`, pal, 11);
      cadDim(ctx, x2_right, y2_topR, x2_right, y2_bot, 24, `t2 (${p.t2_cm})`, pal, 11);
      cadDim(ctx, x2_right - B3, y2_bot, x2_right, y2_bot, 26, `B3 (${p.B3_cm})`, pal, 11);

      // Callout 1: 新舊交接面須植筋 (`102B0, 102B1`)
      cadLeader(ctx, x2_botL - 10 * s, yDowel, x2_botL + 12, y2_bot + 44, x2_botL + 24, y2_bot + 44, [`新舊交接面須植筋 (@${p.S_bar_cm}cm)`], pal, false, 11);

      // Callout 2: 210或280 kgf/c㎡混凝土 (`F615, F616`)
      cadLeader(ctx, (x2_botL + x2_right) / 2, y2_bot - t1 * 0.55, (x2_botL + x2_right) / 2 + 16, y2_topR - 22, (x2_botL + x2_right) / 2 + 28, y2_topR - 22, ['210或280 kgf/c㎡混凝土'], pal, true, 11);

      const title2Y = y2_bot + 68;
      cadText(ctx, 'L型邊溝 (混凝土型) 斷面圖', cx1, title2Y, 15, pal.titleCyan, 'center', '700');
      cadLine(ctx, cx1 - 92, title2Y + 9, cx1 + 92, title2Y + 9, pal.titleCyan, 1.4);
      cadLine(ctx, cx1 - 92, title2Y + 12.5, cx1 + 92, title2Y + 12.5, pal.titleCyan, 1.0);

      // =====================================================================
      // SECTION 3 (TOP-RIGHT): L型邊溝 (砌石型) 斷面圖
      // 100% Matching DXF F5CA..F612, F666..F667, *D18..*D25
      // (Upper rock slope F60A and right road surface F650 are 100% STRIPPED!)
      // =====================================================================
      const x3_0 = x1_right + 145;          // Left vertical back edge of Stone-Type L-Ditch (X = 4617.78 in DXF)
      const H_st = p.H_st_cm * s;           // 55 * s
      const B3_st = p.B3_st_cm * s;         // 54 * s (two segments: B3 + B3)
      const t2_st = 20 * s;                 // 20 * s (two vertical segments on right: t2 + t2)

      const y3_topL = topY + 62;            // Top-left crest of stone L-ditch (Y = 2149.31 in DXF)
      const y3_botInv = y3_topL + H_st;     // Lowest bottom apex of concrete base (Y = 2094.08 in DXF)
      const x3_mid = x3_0 + B3_st;          // Low point of V/L invert (X = 4670.87 in DXF)
      const x3_right = x3_mid + B3_st;      // Right vertical edge (X = 4725.87 in DXF)

      const y3_topR = y3_topL + p.sD * s;     // Right top corner at road edge (Y = 2132.87 in DXF)
      const y3_midR = y3_topR + t2_st;      // Middle step on right vertical dimension (Y = 2112.87 in DXF)
      const y3_botR = y3_midR + t2_st;      // Bottom reference on right vertical dimension (Y = 2092.87 in DXF)
      const y3_leftBot = y3_topL + p.sH * s; // Left vertical drop t2 (*D18 = 24.3cm in DXF)

      // 1) Draw Concrete Backing Body of Stone-Type L-Ditch (matching DXF F5CB, F5CC, F5CD, F5D8, F5D9)
      const sec3ConcPts = [
        [x3_0, y3_topL],
        [x3_0 + p.sA * s, y3_topL],
        [x3_mid, y3_botInv - p.sB * s],
        [x3_right - p.sC * s, y3_topR],
        [x3_right, y3_topR],
        [x3_right, y3_topR + p.sE * s],
        [x3_mid + p.sF * s, y3_botInv],
        [x3_mid - p.sG * s, y3_botInv],
        [x3_0, y3_leftBot]
      ];
      cadPoly(ctx, sec3ConcPts, pal.primaryLine, 1.65, true, pal.concFill, [], 'STONE_TYPE_CONC');
      drawArConcFill(ctx, sec3ConcPts, x3_0, x3_right, y3_topL, y3_botInv, pal);

      // 2) Draw `p.N_cob` Fixed-Size Cobbles (砌石 長徑D5~10cm, 埋入深度 2/3、露出 1/3, matching DXF F5CE..F612 & F666..F667)
      //    Left sloped arm (from x3_0+6*s, y3_topL down to x3_mid, y3_botInv-18*s) & Right sloped arm (up to x3_right-4*s, y3_topR)
      const rLongCob = (p.D_cob_cm * p.kL) * s;
      const rShortCob = (p.D_cob_cm * p.kS) * s;
      const nLeftCob = Math.max(2, Math.floor(p.N_cob / 2));
      const nRightCob = p.N_cob - nLeftCob;

      const leftArmDX = x3_mid - (x3_0 + 7 * s);
      const leftArmDY = (y3_botInv - p.sB * s) - (y3_topL - 3 * s);
      const leftArmAngle = Math.atan2(leftArmDY, leftArmDX) + Math.PI / 2;

      let calloutCobblePt = [x3_mid - 14 * s, y3_botInv - 24 * s];

      for (let i = 0; i < nLeftCob; i++) {
        const f = (i + 0.5) / nLeftCob;
        // Center shifted so 2/3 is embedded in concrete and 1/3 protrudes above the top surface!
        const cx = (x3_0 + 7 * s) + f * leftArmDX + Math.cos(leftArmAngle) * (rLongCob * 0.33);
        const cy = (y3_topL - 3 * s) + f * leftArmDY - Math.sin(leftArmAngle) * (rLongCob * 0.15);
        drawEmbeddedCobble(ctx, cx, cy, rLongCob, rShortCob, leftArmAngle, i * 13 + 5, pal, 'STONE_L_COBBLE');
        if (i === nLeftCob - 1) calloutCobblePt = [cx, cy - rLongCob * 0.5];
      }

      const rightArmDX = (x3_right - 5 * s) - x3_mid;
      const rightArmDY = y3_topR - (y3_botInv - p.sB * s);
      const rightArmAngle = Math.atan2(rightArmDY, rightArmDX) + Math.PI / 2;

      for (let i = 0; i < nRightCob; i++) {
        const f = (i + 0.5) / nRightCob;
        const cx = x3_mid + f * rightArmDX;
        const cy = (y3_botInv - p.sB * s) + f * rightArmDY + rLongCob * 0.15;
        drawEmbeddedCobble(ctx, cx, cy, rLongCob, rShortCob, rightArmAngle, i * 19 + 17, pal, 'STONE_R_COBBLE');
      }

      // Dashed Flow Profile Line `F5D1` along the exposed top of the cobbles (1/3 exposed crest)
      const flowCrestPts = [
        [x3_0, y3_topL - 6 * s],
        [x3_mid, y3_botInv - 23 * s],
        [x3_right, y3_topR - 4 * s]
      ];
      cadPoly(ctx, flowCrestPts, '#22c55e', 1.25, false, null, [6, 3], 'EXPOSED_1_3_LINE');

      // 3) All Dimensions & Callouts on Section 3 (`*D18..*D25`, `F601`, `F603`):
      // Top B3 | B3 (*D24 & *D25)
      const yDimTop3 = y3_topL - 32;
      cadLine(ctx, x3_0, y3_topL - 4, x3_0, yDimTop3 - 5, pal.dimLine, 0.95);
      cadLine(ctx, x3_mid, y3_botInv - 26 * s, x3_mid, yDimTop3 - 5, pal.dimLine, 0.95);
      cadLine(ctx, x3_right, y3_topR - 4, x3_right, yDimTop3 - 5, pal.dimLine, 0.95);
      cadDim(ctx, x3_0, yDimTop3, x3_mid, yDimTop3, 0, `B3 (${p.B3_st_cm})`, pal, 11);
      cadDim(ctx, x3_mid, yDimTop3, x3_right, yDimTop3, 0, `B3 (${p.B3_st_cm})`, pal, 11);

      // Left vertical t2 (*D18) & H (*D19)
      cadDim(ctx, x3_0, y3_topL, x3_0, y3_leftBot, -18, `t2 (24)`, pal, 10.5);
      cadLine(ctx, x3_mid - 8, y3_botInv, x3_0 - 44, y3_botInv, pal.dimLine, 0.95);
      cadDim(ctx, x3_0 - 38, y3_topL, x3_0 - 38, y3_botInv, 0, `H (${p.H_st_cm})`, pal, 11);

      // Right vertical t2 | t2 (*D22 & *D23)
      const xDimR3 = x3_right + 24;
      cadLine(ctx, x3_right + 3, y3_topR, xDimR3 + 5, y3_topR, pal.dimLine, 0.95);
      cadLine(ctx, x3_right + 3, y3_midR, xDimR3 + 5, y3_midR, pal.dimLine, 0.95);
      cadLine(ctx, x3_mid + 8, y3_botR, xDimR3 + 5, y3_botR, pal.dimLine, 0.95);
      cadDim(ctx, xDimR3, y3_topR, xDimR3, y3_midR, 0, `t2 (20)`, pal, 10.5);
      cadDim(ctx, xDimR3, y3_midR, xDimR3, y3_botR, 0, `t2 (20)`, pal, 10.5);

      // Callout 1: 砌石（長徑D5~10cm佔90%，其他佔10%）, 長徑埋入深度2/3，露出1/3 (`F603, F604`)
      cadLeader(
        ctx,
        calloutCobblePt[0], calloutCobblePt[1],
        x3_mid + 22, yDimTop3 - 26,
        x3_mid + 34, yDimTop3 - 26,
        [
          `砌石（長徑D5~${p.D_cob_cm}cm佔90%，其他佔10%），`,
          '長徑埋入深度2/3，露出1/3'
        ],
        pal, false, 10.8
      );

      // Callout 2: 210或280 kgf/c㎡混凝土 (`F601, F602`)
      cadLeader(
        ctx,
        x3_mid + 4, y3_botInv - 6,
        x3_mid + 18, y3_botInv + 22,
        x3_mid + 30, y3_botInv + 22,
        ['210或280 kgf/c㎡混凝土'],
        pal, true, 11
      );

      const title3Y = y3_botInv + 48;
      const cx3 = (x3_0 + x3_right) / 2;
      cadText(ctx, 'L型邊溝 (砌石型) 斷面圖', cx3, title3Y, 15, pal.titleCyan, 'center', '700');
      cadLine(ctx, cx3 - 88, title3Y + 9, cx3 + 88, title3Y + 9, pal.titleCyan, 1.4);
      cadLine(ctx, cx3 - 88, title3Y + 12.5, cx3 + 88, title3Y + 12.5, pal.titleCyan, 1.0);

      // =====================================================================
      // SECTION 4 (BOTTOM-RIGHT): 原圖【符號說明】 (`105AB`: H, B1, B2, B3, t1, t2)
      // =====================================================================
      const legX = x3_0 - 10;
      const legY = title3Y + 34;
      const legW = Math.max(245, x3_right - x3_0 + 45);
      const legH = 148;

      cadPoly(ctx, [
        [legX, legY],
        [legX + legW, legY],
        [legX + legW, legY + legH],
        [legX, legY + legH]
      ], pal.tableBorder, 1.15, true, 'rgba(15, 23, 42, 0.88)', [], 'SYMBOL_LEGEND_105AB');

      cadText(ctx, '符號說明：', legX + 12, legY + 18, 12, pal.titleCyan, 'left', '700');
      const symLines = [
        `H    牆高 (側牆型 ${p.H_cm} cm / 砌石型 ${p.H_st_cm} cm)`,
        `B1   側牆頂寬 (${p.B1_cm} cm，農路四級 20~30 cm)`,
        `B2   側牆底寬 (${p.B2_cm} cm，側牆坡度 S = 1:0.3)`,
        `B3   溝寬 (側牆/混凝土型 ${p.B3_cm} cm ≧60cm / 砌石型 ${p.B3_st_cm}×2 cm)`,
        `t1   側牆溝底厚 (${p.t1_cm} cm，農路四級 12~20 cm)`,
        `t2   外側溝底厚 (側牆/混凝土型 ${p.t2_cm} cm / 砌石型 20+20 cm)`
      ];
      symLines.forEach((st, idx) => {
        cadText(ctx, st, legX + 16, legY + 38 + idx * 19.5, 10.5, pal.textMain, 'left', '600');
      });

      return {
        rightX: Math.max(xDimR3 + 95, legX + legW + 30),
        bottomY: Math.max(title2Y + 26, legY + legH + 20)
      };
    }

    // =========================================================================
    // 5. VIEW 4 & 5 (MANDATORY SKILL RULE 1): 自動補齊之 1:1 對齊【俯視平面圖】與【縱斷面展開圖】
    //    - 俯視平面圖 (Top): 左段展示「側牆型/混凝土型 L型邊溝 (寬 B2+B3，含雙向鋼筋與新舊交接植筋網)」，
    //      右段展示「砌石型 L型邊溝 (寬 2×B3_st，鋪設長徑 D5~10cm 卵塊石)」，以及橫向伸縮縫與水流方向
    //    - 縱斷面展開圖 (Bottom, 1:1 垂直對齊): 展示側牆高 H、溝底厚 t1/t2、雙向鋼筋與植筋、
    //      砌石型埋入 2/3 露出 1/3 之卵塊石層及縱向坡度 S₀ (>0.2%~0.5%)
    // =========================================================================
    function drawPlanAndLongitudinalViews(ctx, ox, topY, p, pal) {
      const s = 1.25;
      const L_draw_cm = 280;
      const L_draw = L_draw_cm * s;

      const x0 = ox + 55;
      const xMid = x0 + L_draw * 0.52; // Joint between Side-Wall/Concrete Type (Left) & Stone-Masonry Type (Right)
      const x1 = x0 + L_draw;

      // =====================================================================
      // PART A: L型邊溝俯視平面圖 (TOP PLAN VIEW)
      // =====================================================================
      const wWallTop = p.B1_cm * s;
      const wWallBase = p.B2_cm * s;
      const wDitchB3 = p.B3_cm * s;

      const yPlanTop = topY + 46;
      const yWallTopEdge = yPlanTop + wWallTop;
      const yWallToeEdge = yPlanTop + wWallBase;
      const yPlanBot = yWallToeEdge + wDitchB3;

      // 1) Left Segment (x0 .. xMid): 側牆型 / 混凝土型 L型邊溝俯視圖
      cadPoly(ctx, [
        [x0, yPlanTop],
        [xMid, yPlanTop],
        [xMid, yPlanBot],
        [x0, yPlanBot]
      ], pal.primaryLine, 1.5, true, pal.concFill, [], 'PLAN_LEFT_SEG');

      cadLine(ctx, x0, yWallTopEdge, xMid, yWallTopEdge, pal.primaryLine, 1.2, [], 'PLAN_B1_LINE');
      cadLine(ctx, x0, yWallToeEdge, xMid, yWallToeEdge, pal.primaryLine, 1.35, [], 'PLAN_B2_LINE');

      // Rebar mesh & Dowel bars window in Left Segment
      const spPx = p.S_bar_cm * s;
      for (let rx = x0 + spPx * 0.5; rx < xMid - 4; rx += spPx) {
        cadLine(ctx, rx, yPlanTop + 4, rx, yPlanBot - 4, pal.rebarLine, 0.95, [5, 3], 'PLAN_REBAR_TRANS');
      }
      for (let ry = yWallToeEdge + 12; ry < yPlanBot - 6; ry += 18) {
        cadLine(ctx, x0 + 6, ry, xMid - 6, ry, pal.rebarLine, 0.85, [4, 4], 'PLAN_REBAR_LONG');
      }

      // 2) Right Segment (xMid .. x1): 砌石型 L型邊溝俯視圖 (鋪設 N_cob 排卵塊石 D5~10cm)
      cadPoly(ctx, [
        [xMid, yPlanTop],
        [x1, yPlanTop],
        [x1, yPlanBot],
        [xMid, yPlanBot]
      ], pal.primaryLine, 1.5, true, 'rgba(30, 41, 59, 0.65)', [], 'PLAN_RIGHT_SEG');

      // Centerline of V/L invert in Stone-Masonry segment
      const yStoneMid = (yPlanTop + yPlanBot) / 2;
      cadLine(ctx, xMid, yStoneMid, x1, yStoneMid, pal.dimLine, 1.0, [6, 4], 'PLAN_STONE_CL');

      const nRowsCobPlan = p.N_cob;
      const nColsCobPlan = Math.max(6, Math.round((x1 - xMid) / (p.D_cob_cm * s * 1.15)));
      const rowStepY = (yPlanBot - yPlanTop) / nRowsCobPlan;
      const colStepX = (x1 - xMid) / nColsCobPlan;

      for (let r = 0; r < nRowsCobPlan; r++) {
        const cy = yPlanTop + (r + 0.5) * rowStepY;
        const stag = (r % 2 === 1) ? colStepX * 0.42 : 0;
        for (let c = 0; c < nColsCobPlan; c++) {
          const cx = xMid + (c + 0.5) * colStepX + stag;
          if (cx + colStepX * 0.42 <= x1 - 2) {
            drawEmbeddedCobble(ctx, cx, cy, colStepX * 0.43, rowStepY * 0.42, ((r + c) % 2) * 0.2, r * 29 + c + 3, pal, 'PLAN_COBBLE');
          }
        }
      }

      // Expansion Joint between Left & Right Segments
      cadLine(ctx, xMid, yPlanTop - 6, xMid, yPlanBot + 6, pal.dimLine, 1.6, [], 'EXPANSION_JOINT');

      // Flow Arrow on Plan View
      const flwY = yWallToeEdge + wDitchB3 * 0.5;
      cadLine(ctx, x0 + 25, flwY, x0 + 95, flwY, pal.dimLine, 1.7, [], 'FLOW_ARROW');
      cadPoly(ctx, [[x0 + 88, flwY - 3.5], [x0 + 88, flwY + 3.5], [x0 + 95, flwY]], pal.dimLine, 1.2, true, pal.dimLine);
      cadText(ctx, '水流方向 (縱坡>0.2%~0.5%)', x0 + 60, flwY - 12, 10, pal.titleCyan, 'center', '700');

      // Dimensions on Plan View
      cadDim(ctx, x0, yPlanTop, xMid, yPlanTop, -20, `側牆型/混凝土型段 (配筋@${p.S_bar_cm}cm)`, pal, 10.5);
      cadDim(ctx, xMid, yPlanTop, x1, yPlanTop, -20, `砌石型段 (D5~${p.D_cob_cm}cm卵塊石)`, pal, 10.5);
      cadDim(ctx, x0, yPlanTop, x0, yWallToeEdge, -22, `B2(${p.B2_cm})`, pal, 10.5);
      cadDim(ctx, x0, yWallToeEdge, x0, yPlanBot, -22, `B3(${p.B3_cm})`, pal, 10.5);

      const planTitleY = yPlanBot + 28;
      cadText(ctx, 'L型邊溝俯視平面圖 (自動補齊・1:1對齊)', (x0 + x1) / 2, planTitleY, 15, pal.titleCyan, 'center', '700');
      cadLine(ctx, (x0 + x1) / 2 - 135, planTitleY + 9, (x0 + x1) / 2 + 135, planTitleY + 9, pal.titleCyan, 1.3);

      // =====================================================================
      // PART B: L型邊溝縱斷面展開圖 (LONGITUDINAL PROFILE - 1:1 ALIGNED BELOW PLAN)
      // =====================================================================
      const yProfTop = planTitleY + 52;
      const H_px = p.H_cm * s;
      const t1_px = p.t1_cm * s;
      const t2_px = p.t2_cm * s;
      const Dcob_px = p.D_cob_cm * s;

      const yProfInv = yProfTop + (H_px - t1_px); // Ditch invert line
      const yProfBot = yProfTop + H_px;           // Bottom of base slab

      // 1:1 Vertical Alignment Guides between Plan View and Profile View
      [x0, xMid, x1].forEach((gx) => {
        cadLine(ctx, gx, yPlanBot + 4, gx, yProfTop - 8, pal.secondaryLine, 0.8, [4, 4], 'ALIGN_GUIDE');
      });

      // 1) Left Segment (x0 .. xMid): Side-Wall & Concrete Base Profile with Rebar Mesh
      cadPoly(ctx, [
        [x0, yProfTop],
        [xMid, yProfTop],
        [xMid, yProfBot],
        [x0, yProfBot]
      ], pal.primaryLine, 1.5, true, pal.concFill, [], 'PROF_LEFT_WALL');

      cadLine(ctx, x0, yProfInv, xMid, yProfInv, pal.primaryLine, 1.4, [], 'PROF_INVERT_L');

      // Rebar lines in Left Segment of Longitudinal Profile
      cadLine(ctx, x0 + 4, yProfTop + 6, xMid - 4, yProfTop + 6, pal.rebarLine, 1.15, [6, 3], 'PROF_REBAR_TOP');
      cadLine(ctx, x0 + 4, yProfBot - 5, xMid - 4, yProfBot - 5, pal.rebarLine, 1.3, [], 'PROF_REBAR_BOT');
      for (let rx = x0 + spPx * 0.5; rx < xMid - 4; rx += spPx) {
        cadLine(ctx, rx, yProfTop + 6, rx, yProfBot - 5, pal.rebarLine, 1.0, [], 'PROF_VERT_BAR');
        cadCircle(ctx, rx, yProfBot - 8, 1.8, pal.rebarLine, 1.0, pal.rebarLine);
      }

      // 2) Right Segment (xMid .. x1): Stone-Masonry L-Ditch Profile (Cobbles embedded 2/3, exposed 1/3!)
      const yStoneTop = yProfBot - p.H_st_cm * s;
      cadPoly(ctx, [
        [xMid, yStoneTop],
        [x1, yStoneTop],
        [x1, yProfBot],
        [xMid, yProfBot]
      ], pal.primaryLine, 1.5, true, pal.concFill, [], 'PROF_RIGHT_STONE');

      cadLine(ctx, xMid, yProfInv, x1, yProfInv, '#22c55e', 1.25, [6, 3], 'PROF_STONE_1_3_LINE');

      const nProfCob = Math.max(8, Math.round((x1 - xMid) / (Dcob_px * 0.95)));
      const profCobStep = (x1 - xMid) / nProfCob;
      for (let c = 0; c < nProfCob; c++) {
        const bx = xMid + (c + 0.5) * profCobStep;
        // Centered so 1/3 is above yProfInv and 2/3 is embedded below yProfInv!
        const by = yProfInv + Dcob_px * (1 / 6);
        drawEmbeddedCobble(ctx, bx, by, profCobStep * 0.45, Dcob_px * 0.48, (c % 2 ? 0.06 : -0.06), c * 17 + 9, pal, 'PROF_COBBLE');
      }

      // Dimensions on Longitudinal Profile
      cadDim(ctx, x0, yProfTop, x0, yProfBot, -22, `H (${p.H_cm})`, pal, 10.5);
      cadDim(ctx, x0, yProfInv, x0, yProfBot, 18, `t1 (${p.t1_cm})`, pal, 10);
      cadDim(ctx, x1, yStoneTop, x1, yProfBot, 22, `H (${p.H_st_cm})`, pal, 10.5);

      const profTitleY = yProfBot + 32;
      cadText(ctx, 'L型邊溝縱斷面展開圖 (自動補齊)', (x0 + x1) / 2, profTitleY, 15, pal.titleCyan, 'center', '700');
      cadLine(ctx, (x0 + x1) / 2 - 120, profTitleY + 9, (x0 + x1) / 2 + 120, profTitleY + 9, pal.titleCyan, 1.3);

      return {
        rightX: x1 + 65,
        bottomY: profTitleY + 24
      };
    }

    // =========================================================================
    // 6. VIEW 6: EXPLICIT FIGURE-NUMBER QUANTITY TABLE ON CANVAS
    // =========================================================================
    function drawExplicitFormulaTableOnCanvas(ctx, ox, oy, p, pal) {
      cadText(
        ctx,
        `【L型溝 (圖號 0507-1 / 061) 三種型式每公尺數量計算式表 — 採用圖面標註數字顯式列式 (H=${p.H_cm}・B1=${p.B1_cm}・B2=${p.B2_cm}・B3=${p.B3_cm}・t1=${p.t1_cm}・t2=${p.t2_cm}cm・全段=${p.L_tot_m.toFixed(1)}m)】`,
        ox, oy - 15, 13.0, pal.dimText, 'left', '700'
      );

      const colW = [255, 495, 82, 92, 52];
      const rowH = 26;
      const rows = [
        ['工程項目名稱 (依DXF三種型式標註)', '採用圖面標註數字之顯式計算式 (每公尺基準)', '每m數量', `全段(${p.L_tot_m}m)`, '單位'],
        [`側牆型L型溝：210/280 混凝土 (H=${p.H_cm}, B3=${p.B3_cm})`, p.formula_wall_rc, p.q_wall_rc.toFixed(2), (p.q_wall_rc * p.L_tot_m).toFixed(2), 'M³'],
        [`側牆型L型溝：雙層配置鋼筋 (@${p.S_bar_cm}cm)`, p.formula_wall_rebar, p.q_wall_rebar.toFixed(2), (p.q_wall_rebar * p.L_tot_m).toFixed(1), 'kg'],
        [`混凝土型L型溝：210/280 混凝土 (t1=${p.t1_cm}, t2=${p.t2_cm})`, p.formula_conc_rc, p.q_conc_rc.toFixed(2), (p.q_conc_rc * p.L_tot_m).toFixed(2), 'M³'],
        [`混凝土型L型溝：新舊交接面植筋 (@${p.S_bar_cm}cm)`, p.formula_dowel_cnt, p.q_dowel_cnt.toFixed(1), (p.q_dowel_cnt * p.L_tot_m).toFixed(0), '支'],
        [`砌石型L型溝：210/280 混凝土 (寬2×${p.B3_st_cm}cm)`, p.formula_stone_rc, p.q_stone_rc.toFixed(2), (p.q_stone_rc * p.L_tot_m).toFixed(2), 'M³'],
        [`砌石型L型溝：砌石 (D5~${p.D_cob_cm}cm佔90%, 埋入2/3)`, p.formula_stone_vol, p.q_stone_vol.toFixed(2), (p.q_stone_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rows.length * rowH;

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(ox, oy, totW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [ox, oy],
        [ox + totW, oy],
        [ox + totW, oy + totH],
        [ox, oy + totH]
      ], pal.whiteLine, 1.45, true, null, [], 'FORMULA_TABLE');

      for (let r = 1; r < rows.length; r++) {
        cadLine(ctx, ox, oy + r * rowH, ox + totW, oy + r * rowH, pal.tableBorder, 0.95);
      }

      let vx = ox;
      for (let c = 0; c < colW.length - 1; c++) {
        vx += colW[c];
        cadLine(ctx, vx, oy, vx, oy + totH, pal.tableBorder, 0.95);
      }

      rows.forEach((rData, rIdx) => {
        let cx = ox;
        const ry = oy + (rIdx + 0.5) * rowH;
        const isHeader = rIdx === 0;
        rData.forEach((cellStr, cIdx) => {
          const cw = colW[cIdx];
          const align = ((cIdx === 0 || cIdx === 1) && !isHeader) ? 'left' : 'center';
          const tx = align === 'left' ? cx + 8 : cx + cw / 2;
          const color = isHeader ? pal.textMain : (cIdx === 2 ? pal.dimText : (cIdx === 3 ? pal.cobbleOutline : pal.textSub));
          cadText(ctx, cellStr, tx, ry, isHeader ? 11.2 : 10.6, color, align, (isHeader || cIdx === 2 || cIdx === 3) ? '700' : '500');
          cx += cw;
        });
      });

      return { bottomY: oy + totH };
    }

    // =========================================================================
    // 7. MAIN RENDER ENGINE & LIVE UI UPDATER
    // =========================================================================
    function updateSidebarSummary(p) {
      document.getElementById('stat_ditch_tag').textContent = `H=${p.H_cm}・B3=${p.B3_cm}cm`;
      document.getElementById('stat_wall_rc_m').textContent = `${p.q_wall_rc.toFixed(2)} M³/m`;
      document.getElementById('stat_conc_rc_m').textContent = `${p.q_conc_rc.toFixed(2)} M³ / ${p.q_dowel_cnt.toFixed(0)}支`;
      document.getElementById('stat_stone_rc_m').textContent = `${p.q_stone_rc.toFixed(2)} + ${p.q_stone_vol.toFixed(2)} M³`;
      document.getElementById('stat_rebar_m').textContent = `${p.q_wall_rebar.toFixed(2)} kg/m`;
    }

    function renderAll() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      const pal = getPalette();
      const p = getParams();

      updateSidebarSummary(p);
      document.getElementById('zoom-indicator').textContent = `${Math.round(viewCam.scale * 100)}%`;

      dxfEntities = [];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(viewCam.offsetX, viewCam.offsetY);
      ctx.scale(viewCam.scale, viewCam.scale);

      if (currentView === 'SECTIONS') {
        const bSec = drawThreeOriginalCrossSections(ctx, 30, 12, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 35, bSec.bottomY + 38, p, pal);
      } else if (currentView === 'PLAN_PROF') {
        const bPP = drawPlanAndLongitudinalViews(ctx, 50, 12, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 45, bPP.bottomY + 38, p, pal);
      } else {
        // 'ALL' Full Standard Sheet Layout (Matching A3 Layout 5-07 of DXF):
        // - Left & Middle Cluster: 原圖三種 L型邊溝斷面圖 (側牆型 + 混凝土型 + 砌石型) + 原圖符號說明 (H, B1, B2, B3, t1, t2)
        // - Right Column: 自動補齊之 1:1 對齊【俯視平面圖】與【縱斷面展開圖】
        // - Bottom Full-Width: 圖面標註數字顯式計算式表
        const bSec = drawThreeOriginalCrossSections(ctx, 20, 10, p, pal);
        const rightColX = bSec.rightX + 25;
        const bPP = drawPlanAndLongitudinalViews(ctx, rightColX, 10, p, pal);

        const tableY = Math.max(bSec.bottomY, bPP.bottomY) + 38;
        drawExplicitFormulaTableOnCanvas(ctx, 30, tableY, p, pal);
      }

      ctx.restore();
    }

    // =========================================================================
    // 8. UI CONTROLS, AUTO-SYNC & DXF / CSV EXPORTERS
    // =========================================================================
    function stepCount(inputId, delta, callbackFn) {
      const el = document.getElementById(inputId);
      if (!el) return;
      const minV = parseFloat(el.min) || 3;
      const maxV = parseFloat(el.max) || 15;
      const curV = Math.round(parseFloat(el.value) || minV);
      el.value = Math.max(minV, Math.min(maxV, curV + delta));
      if (typeof callbackFn === 'function') callbackFn();
    }

    function onWallHeightChange() {
      const hCm = parseFloat(document.getElementById('inp_H_cm').value) || 60;
      const b1Cm = parseFloat(document.getElementById('inp_B1_cm').value) || 20;
      // Per 設計原則4: 側牆坡度 S = 1:0.3 (or 1:0.2 to base -> B2 = B1 + 0.2 * H = 20 + 12 = 32cm in DXF!)
      document.getElementById('inp_B2_cm').value = Math.round(b1Cm + hCm * 0.20);
      renderAll();
    }

    function onStoneWidthChange() {
      const b3St = parseFloat(document.getElementById('inp_B3_st_cm').value) || 54;
      // 7 cobbles span 2 * 54 = 108cm (~15.4cm per cobble along slope)
      const nCob = Math.max(5, Math.min(15, Math.round((2 * b3St) / 15.4)));
      document.getElementById('inp_N_cob').value = nCob;
      renderAll();
    }

    function onCobbleCountChange() {
      const nCob = Math.max(5, Math.min(15, Math.round(parseFloat(document.getElementById('inp_N_cob').value) || 7)));
      document.getElementById('inp_B3_st_cm').value = Math.round((nCob * 15.4) / 2);
      renderAll();
    }

    function onGeomChange() {
      renderAll();
    }

    function resetToOrig() {
      Object.keys(ORIG_L_DITCH).forEach(k => {
        const el = document.getElementById('inp_' + k);
        if (el) el.value = ORIG_L_DITCH[k];
      });
      renderAll();
    }

    function switchView(view) {
      currentView = view;
      const specEl = document.getElementById('specPanel');
      const tabs = {
        ALL: document.getElementById('tab-all'),
        SECTIONS: document.getElementById('tab-sec'),
        PLAN_PROF: document.getElementById('tab-plan-prof'),
        SPEC: document.getElementById('tab-spec')
      };
      Object.keys(tabs).forEach(k => {
        if (!tabs[k]) return;
        tabs[k].className = (k === view)
          ? 'px-3 py-1.5 rounded-md text-xs font-semibold transition-all bg-cyan-600 text-white shadow'
          : 'px-3 py-1.5 rounded-md text-xs font-medium transition-all text-slate-400 hover:text-white';
      });
      if (view === 'SPEC') {
        specEl.classList.remove('hidden');
      } else {
        specEl.classList.add('hidden');
        fitViewToScreen();
      }
    }

    function toggleGhost() {
      showGhost = !showGhost;
      const btn = document.getElementById('btn-ghost');
      btn.className = showGhost
        ? 'px-2.5 py-1 rounded bg-cyan-950/90 border border-cyan-600/60 text-xs text-cyan-300 flex items-center gap-1 transition'
        : 'px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-400 flex items-center gap-1 transition';
      btn.innerHTML = showGhost
        ? '<span>📏</span> <span>原圖基準虛線: 開啟</span>'
        : '<span>📏</span> <span>原圖基準虛線: 關閉</span>';
      renderAll();
    }

    function toggleTheme() {
      isDarkTheme = !isDarkTheme;
      document.getElementById('theme-label').textContent = isDarkTheme ? '深色 CAD 藍圖' : '白底工程出圖';
      renderAll();
    }

    function fitViewToScreen() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (currentView === 'SECTIONS') {
        viewCam.scale = Math.min(rect.width / 1080, rect.height / 920) * 0.93;
        viewCam.offsetX = Math.max(25, (rect.width - 1020 * viewCam.scale) / 2);
        viewCam.offsetY = 14;
      } else if (currentView === 'PLAN_PROF') {
        viewCam.scale = Math.min(rect.width / 1040, rect.height / 880) * 0.93;
        viewCam.offsetX = Math.max(25, (rect.width - 980 * viewCam.scale) / 2);
        viewCam.offsetY = 14;
      } else {
        viewCam.scale = Math.min(rect.width / 1540, rect.height / 960) * 0.94;
        viewCam.offsetX = Math.max(20, (rect.width - 1480 * viewCam.scale) / 2);
        viewCam.offsetY = 12;
      }
      renderAll();
    }

    function zoomByButton(factor) {
      const canvas = document.getElementById('cadCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
      viewCam.offsetX = cx - (cx - viewCam.offsetX) * (nextScale / viewCam.scale);
      viewCam.offsetY = cy - (cy - viewCam.offsetY) * (nextScale / viewCam.scale);
      viewCam.scale = nextScale;
      renderAll();
    }

    function buildStandardAutoCadDXF(entities) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const layerSet = new Set(['0', 'TEXT', 'DIM', 'REBAR', 'COBBLE']);
      const toAsciiLayer = (name) => String(name || '0').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || '0';
      const toCadAscii = (str) => {
        let out = '';
        const s = String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
        for (let i = 0; i < s.length; i++) {
          const c = s.charCodeAt(i);
          out += (c >= 32 && c <= 126) ? s[i] : ('\\U+' + c.toString(16).toUpperCase().padStart(4, '0'));
        }
        return out;
      };
      const expandPt = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };

      for (const e of entities) {
        layerSet.add(toAsciiLayer(e.layer));
        if (e.type === 'LINE') {
          expandPt(e.x1, e.y1); expandPt(e.x2, e.y2);
        } else if (e.type === 'CIRCLE') {
          expandPt(e.cx - e.r, e.cy - e.r); expandPt(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'TEXT') {
          expandPt(e.x, e.y);
          expandPt(e.x + String(e.str || '').length * (e.size || 10) * 0.8, e.y + (e.size || 10));
        }
      }
      if (!isFinite(minX)) { minX = 0; minY = -1200; maxX = 1600; maxY = 0; }
      const padX = (maxX - minX) * 0.08 + 20;
      const padY = (maxY - minY) * 0.08 + 20;
      minX -= padX; maxX += padX; minY -= padY; maxY += padY;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, vh = Math.max(200, maxY - minY);

      const lines = [];
      const pair = (code, val) => { lines.push(String(code).padStart(3, ' ')); lines.push(String(val)); };

      pair(0, 'SECTION'); pair(2, 'HEADER');
      pair(9, '$ACADVER'); pair(1, 'AC1009');
      pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pair(9, '$EXTMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4)); pair(30, '0.0');
      pair(9, '$EXTMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4)); pair(30, '0.0');
      pair(9, '$LIMMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4));
      pair(9, '$LIMMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4));
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'TABLES');
      pair(0, 'TABLE'); pair(2, 'VPORT'); pair(70, 1);
      pair(0, 'VPORT'); pair(2, '*ACTIVE'); pair(70, 0);
      pair(10, '0.0'); pair(20, '0.0'); pair(11, '1.0'); pair(21, '1.0');
      pair(12, cx.toFixed(4)); pair(22, cy.toFixed(4));
      pair(13, '0.0'); pair(23, '0.0'); pair(14, '1.0'); pair(24, '1.0');
      pair(15, '0.0'); pair(25, '0.0'); pair(16, '0.0'); pair(26, '0.0'); pair(36, '1.0');
      pair(17, '0.0'); pair(27, '0.0'); pair(37, '0.0');
      pair(40, vh.toFixed(4)); pair(41, '1.45'); pair(42, '50.0'); pair(43, '0.0'); pair(44, '0.0');
      pair(50, '0.0'); pair(51, '0.0'); pair(71, 0); pair(72, 100); pair(73, 1); pair(74, 1); pair(75, 0); pair(76, 0); pair(77, 0); pair(78, 0);
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, 1);
      pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, 64); pair(3, 'Solid line'); pair(72, 65); pair(73, 0); pair(40, '0.0');
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, layerSet.size);
      for (const lyr of layerSet) {
        const col = lyr.includes('DIM') ? 4 : (lyr.includes('REBAR') || lyr.includes('DOWEL') ? 1 : (lyr.includes('COBBLE') ? 30 : 7));
        pair(0, 'LAYER'); pair(2, lyr); pair(70, 64); pair(62, col); pair(6, 'CONTINUOUS');
      }
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'STYLE'); pair(70, 1);
      pair(0, 'STYLE'); pair(2, 'STANDARD'); pair(70, 0); pair(40, '0.0'); pair(41, '1.0'); pair(50, '0.0'); pair(71, 0); pair(42, '10.0'); pair(3, 'romans.shx'); pair(4, 'chineset.shx');
      pair(0, 'ENDTAB');
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'BLOCKS'); pair(0, 'ENDSEC');
      pair(0, 'SECTION'); pair(2, 'ENTITIES');

      for (const e of entities) {
        const lyr = toAsciiLayer(e.layer);
        if (e.type === 'LINE' && isFinite(e.x1) && isFinite(e.y1) && isFinite(e.x2) && isFinite(e.y2)) {
          pair(0, 'LINE'); pair(8, lyr); pair(10, e.x1.toFixed(4)); pair(20, e.y1.toFixed(4)); pair(30, '0.0'); pair(11, e.x2.toFixed(4)); pair(21, e.y2.toFixed(4)); pair(31, '0.0');
        } else if (e.type === 'CIRCLE' && isFinite(e.cx) && isFinite(e.cy) && isFinite(e.r) && e.r > 0) {
          pair(0, 'CIRCLE'); pair(8, lyr); pair(10, e.cx.toFixed(4)); pair(20, e.cy.toFixed(4)); pair(30, '0.0'); pair(40, e.r.toFixed(4));
        } else if (e.type === 'TEXT') {
          const cleanStr = toCadAscii(e.str);
          if (!cleanStr || !isFinite(e.x) || !isFinite(e.y)) continue;
          const h = Math.max(2.5, e.size || 9);
          pair(0, 'TEXT'); pair(8, lyr); pair(10, e.x.toFixed(4)); pair(20, (e.y - h * 0.35).toFixed(4)); pair(30, '0.0'); pair(40, h.toFixed(2)); pair(1, cleanStr); pair(7, 'STANDARD');
        }
      }
      pair(0, 'ENDSEC'); pair(0, 'EOF');
      return lines.join('\r\n') + '\r\n';
    }

    function exportDXF() {
      renderAll();
      const dxf = buildStandardAutoCadDXF(dxfEntities);
      const blob = new Blob([dxf], { type: 'text/plain;charset=ascii' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const p = getParams();
      a.download = `L型溝標準圖_0507-1_H${p.H_cm}_B3_${p.B3_cm}cm_含補齊平縱面.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function exportCSV() {
      const p = getParams();
      const rows = [
        [`L型溝標準圖 (圖號 0507-1 / 061・牆高H=${p.H_cm}cm・溝寬B3=${p.B3_cm}cm) - 圖面標註數字顯式列式數量計算書`],
        ['工程項目名稱', '採用圖面標註數字之顯式計算式 (每公尺基準)', '每公尺數量', `全段數量(${p.L_tot_m}m)`, '單位'],
        [`側牆型L型溝：210/280 混凝土 (H=${p.H_cm}, B3=${p.B3_cm})`, `'${p.formula_wall_rc}`, p.q_wall_rc.toFixed(2), (p.q_wall_rc * p.L_tot_m).toFixed(2), 'M³'],
        [`側牆型L型溝：雙層配置鋼筋 (@${p.S_bar_cm}cm)`, `'${p.formula_wall_rebar}`, p.q_wall_rebar.toFixed(2), (p.q_wall_rebar * p.L_tot_m).toFixed(1), 'kg'],
        [`混凝土型L型溝：210/280 混凝土 (t1=${p.t1_cm}, t2=${p.t2_cm})`, `'${p.formula_conc_rc}`, p.q_conc_rc.toFixed(2), (p.q_conc_rc * p.L_tot_m).toFixed(2), 'M³'],
        [`混凝土型L型溝：新舊交接面植筋 (@${p.S_bar_cm}cm)`, `'${p.formula_dowel_cnt}`, p.q_dowel_cnt.toFixed(1), (p.q_dowel_cnt * p.L_tot_m).toFixed(0), '支'],
        [`砌石型L型溝：210/280 混凝土 (寬2×${p.B3_st_cm}cm)`, `'${p.formula_stone_rc}`, p.q_stone_rc.toFixed(2), (p.q_stone_rc * p.L_tot_m).toFixed(2), 'M³'],
        [`砌石型L型溝：砌石 (D5~${p.D_cob_cm}cm佔90%, 埋入2/3)`, `'${p.formula_stone_vol}`, p.q_stone_vol.toFixed(2), (p.q_stone_vol * p.L_tot_m).toFixed(2), 'M³']
      ];

      const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `L型溝顯式列式計算書_0507-1_H${p.H_cm}xB3_${p.B3_cm}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function initInteractions() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        viewCam.isDragging = true;
        viewCam.dragStartX = e.clientX - viewCam.offsetX;
        viewCam.dragStartY = e.clientY - viewCam.offsetY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!viewCam.isDragging) return;
        viewCam.offsetX = e.clientX - viewCam.dragStartX;
        viewCam.offsetY = e.clientY - viewCam.dragStartY;
        renderAll();
      });

      window.addEventListener('mouseup', () => {
        viewCam.isDragging = false;
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
        viewCam.offsetX = mx - (mx - viewCam.offsetX) * (nextScale / viewCam.scale);
        viewCam.offsetY = my - (my - viewCam.offsetY) * (nextScale / viewCam.scale);
        viewCam.scale = nextScale;
        renderAll();
      }, { passive: false });

      window.addEventListener('resize', renderAll);
    }

    window.onload = function () {
      initInteractions();
      fitViewToScreen();
    };
  

  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }


  const STRIP = s => String(s).replace(/\s*[（(]\s*圖號[^）)]*[）)]/g, '').replace(/\s*[（(]\s*\d{4}-\d\s*[/／]\s*\d{3}\s*[）)]/g, '').replace(/\s*圖號\s*[：:]?\s*[0-9A-Za-z#\-／/ ]+/g, ' ');

  function params(R) { Object.keys(R || {}).forEach(k => { el('inp_' + k).value = String(R[k]); }); const p = getParams(); Object.entries({ cOff: 16, cBat: 7.5, sA: 6, sB: 18, sC: 4, sD: 16, sE: 18, sF: 4, sG: 5, sH: 24.3, kL: 0.52, kS: 0.36 }).forEach(([k, v]) => { p[k] = +(R && R[k] !== undefined ? R[k] : v); }); return p; }
  function run(R, OV) {
    O = []; const PAL = getPalette(), p = params(R); Object.assign(p, R || {}, OV || {});
    const bSec = drawThreeOriginalCrossSections(CTX, 20, 10, p, PAL), bPP = drawPlanAndLongitudinalViews(CTX, bSec.rightX + 25, 10, p, PAL); drawExplicitFormulaTableOnCanvas(CTX, 30, Math.max(bSec.bottomY, bPP.bottomY) + 38, p, PAL);
    const sc = 1 / 1.95; return O.map(o => { const r = Object.assign({}, o); if (r.p) r.p = r.p.map(([x, y]) => [x * sc, y * sc]); if (r.x !== undefined) { r.x *= sc; r.y *= sc; } if (r.r) r.r *= sc; if (r.h) r.h *= sc; if (r.s !== undefined && r.k === 'T') r.s = STRIP(r.s); return r; });
  }
  return { run, params };
})();
TCO_D['fix'] = (function () {

  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };


    // =========================================================================
    // 1. ORIGINAL DXF BASELINE CONSTANTS & GLOBAL STATE (PURE ASCII IDENTIFIERS)
    // =========================================================================
    const ORIG_FIXED_FRAME = {
      S_clear_cm: 200,
      W_beam_cm: 30,
      H_beam_cm: 35,
      slope_deg: 35,
      L_anc_cm: 100,
      N_bags: 7,
      N_stones: 6,
      t_soil_cm: 10,
      A_tot_m2: 100.0
    };

    let currentView = 'ALL'; // 'ALL', 'SECTION_ONLY', 'PLAN_SEC', 'SPEC'
    let showGhost = false;
    let isDarkTheme = true;

    let viewCam = {
      scale: 0.68,
      offsetX: 24,
      offsetY: 14,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0
    };

    let dxfEntities = [];

    // =========================================================================
    // 2. PARAMETER READER & EXPLICIT FIGURE-NUMBER FORMULA ENGINE
    // =========================================================================
    function getParams() {
      const num = (id, def) => {
        const el = document.getElementById(id);
        if (!el) return def;
        const v = parseFloat(el.value);
        return isNaN(v) ? def : v;
      };

      const S_clear_cm = Math.max(100, Math.min(350, Math.round(num('inp_S_clear_cm', 200))));
      const W_beam_cm = Math.max(15, Math.min(50, Math.round(num('inp_W_beam_cm', 30))));
      const H_beam_cm = Math.max(20, Math.min(60, Math.round(num('inp_H_beam_cm', 35))));
      const slope_deg = Math.max(25, Math.min(65, Math.round(num('inp_slope_deg', 35))));
      const L_anc_cm = Math.max(60, Math.min(200, Math.round(num('inp_L_anc_cm', 100))));
      const N_bags = Math.max(4, Math.min(12, Math.round(num('inp_N_bags', 7))));
      const N_stones = Math.max(4, Math.min(12, Math.round(num('inp_N_stones', 6))));
      const t_soil_cm = Math.max(5, Math.min(25, Math.round(num('inp_t_soil_cm', 10))));
      const A_tot_m2 = Math.max(10.0, Math.min(2000.0, num('inp_A_tot_m2', 100.0)));

      const p = {
        S_clear_cm,
        W_beam_cm,
        H_beam_cm,
        slope_deg,
        L_anc_cm,
        N_bags,
        N_stones,
        t_soil_cm,
        A_tot_m2
      };

      const S_m = +(S_clear_cm / 100).toFixed(2);       // 2.00m
      const Wb_m = +(W_beam_cm / 100).toFixed(2);       // 0.30m
      const Hb_m = +(H_beam_cm / 100).toFixed(2);       // 0.35m
      const pitch_m = +(S_m + Wb_m).toFixed(2);         // 2.00 + 0.30 = 2.30m
      const Lanc_m = +(L_anc_cm / 100).toFixed(2);      // 1.00m
      const tsoil_m = +(t_soil_cm / 100).toFixed(2);    // 0.10m

      // Single Grid Module Area A_mod = (S_clear + W_beam)^2 (e.g. 2.30^2 = 5.29 M2/格)
      p.A_mod_m2 = +(pitch_m * pitch_m).toFixed(2);
      const beamLenPerCell_m = +(2 * pitch_m - Wb_m).toFixed(2); // 2 * 2.30 - 0.30 = 4.30m/格

      // 1. 混凝土連續框 (210kgf/cm² 場鑄混凝土，矩形斷面 W_beam × H_beam):
      const beamSec_m2 = +(Wb_m * Hb_m).toFixed(4); // 0.30 * 0.35 = 0.1050 M2
      p.q_rc_cell = +(beamLenPerCell_m * beamSec_m2).toFixed(3);
      p.q_rc_m2 = +(p.q_rc_cell / p.A_mod_m2).toFixed(3);
      p.formula_rc = `[單格梁長(2*${pitch_m.toFixed(2)}-${Wb_m.toFixed(2)}=${beamLenPerCell_m.toFixed(2)}m) * 矩形梁斷面(寬${Wb_m.toFixed(2)}*高${Hb_m.toFixed(2)}=${beamSec_m2.toFixed(3)}M²)] / 單格模數面積${p.A_mod_m2.toFixed(2)}M²`;

      // 2. 混凝土固定框雙側模板 (使用模板，單格內外四側面 = 4 * S_clear * H_beam):
      const formCell_m2 = +(4 * S_m * Hb_m).toFixed(2);
      p.q_form_m2 = +(formCell_m2 / p.A_mod_m2).toFixed(3);
      p.formula_form = `[單格框內四側面(4 * 框材間距${S_m.toFixed(2)}m * 框高${Hb_m.toFixed(2)}m = ${formCell_m2.toFixed(2)}M²/格)] / 單格模數面積${p.A_mod_m2.toFixed(2)}M²`;

      // 3. 框內植生淨面積比 (鋪網+噴植 / 厚層客土噴植 / 植生袋加草種 / 透水材料+塊石+噴植):
      const vegCell_m2 = +(S_m * S_m).toFixed(2);
      p.q_veg_m2 = +(vegCell_m2 / p.A_mod_m2).toFixed(3);
      p.formula_veg = `框內淨面積[間距(${S_m.toFixed(2)}m)² = ${vegCell_m2.toFixed(2)}M²/格] / 單格模數面積[(${S_m.toFixed(2)}+${Wb_m.toFixed(2)})² = ${p.A_mod_m2.toFixed(2)}M²/格]`;

      // 4. 連續框鋼筋加工及組立 (4支#4縱向主筋 + #3箍筋@25cm + 交點#6主錨釘 L=100cm):
      // Unit weights: #3 (D10)=0.559 kg/m, #4 (D13)=0.995 kg/m, #6 (D19)=2.240 kg/m
      const mainBarsKg = (4 * 2 * pitch_m) * 0.995; // 4-#4 bars along both X & Y beams per cell
      const nStirrups = Math.round((2 * pitch_m) / 0.25);
      const stirrupPerim_m = +(2 * ((Wb_m - 0.08) + (Hb_m - 0.08)) + 0.16).toFixed(2);
      const stirrupKg = nStirrups * stirrupPerim_m * 0.559;
      const anchorKg = (Lanc_m + 0.25) * 2.240; // 1 #6 anchor bar per intersection
      p.q_rebar_cell = +(mainBarsKg + stirrupKg + anchorKg).toFixed(2);
      p.q_rebar_m2 = +(p.q_rebar_cell / p.A_mod_m2).toFixed(2);
      p.formula_rebar = `[梁主筋4-#4雙向(${mainBarsKg.toFixed(1)}kg) + #3箍筋(${nStirrups}支*${stirrupPerim_m}m=${stirrupKg.toFixed(1)}kg) + 交點#6錨釘(L=${Lanc_m.toFixed(2)}m=${anchorKg.toFixed(1)}kg)] / ${p.A_mod_m2.toFixed(2)}M²`;

      // 5. 框內植生材料單格與每M²換算 (以4種工法綜合或分項列計):
      p.q_soil_m2 = +(p.q_veg_m2 * tsoil_m).toFixed(3);
      p.formula_soil = `框內植生面積比(${p.q_veg_m2.toFixed(3)}M²/M²) * 客土/基材厚(${tsoil_m.toFixed(2)}m) (陡坡配合植生袋束口向下或鋪網噴植)`;

      return p;
    }

    // =========================================================================
    // 3. CAD PRIMITIVES & DXF RECORDING ENGINE
    // =========================================================================
    function getPalette() {
      if (isDarkTheme) {
        return {
          bg: '#0b1120',
          primaryLine: '#f8fafc',
          secondaryLine: '#94a3b8',
          beamBlue: '#60a5fa',
          rebarMagenta: '#e879f9',
          rebarDot: '#f43f5e',
          meshYellow: '#facc15',
          swampGreen: '#4ade80',
          bagFill: 'rgba(148, 163, 184, 0.22)',
          bagKnot: '#f8fafc',
          stoneOutline: '#fb923c',
          stoneFill: 'rgba(249, 115, 22, 0.22)',
          permDrain: '#facc15',
          dimLine: '#22d3ee',
          dimText: '#67e8f9',
          leaderLine: '#22d3ee',
          textMain: '#f8fafc',
          textSub: '#cbd5e1',
          titleCyan: '#22d3ee',
          ghostLine: 'rgba(244, 63, 94, 0.38)',
          tableBorder: '#64748b',
          tableHeaderBg: 'rgba(30, 41, 59, 0.90)'
        };
      } else {
        return {
          bg: '#ffffff',
          primaryLine: '#0f172a',
          secondaryLine: '#475569',
          beamBlue: '#1d4ed8',
          rebarMagenta: '#a21caf',
          rebarDot: '#e11d48',
          meshYellow: '#b45309',
          swampGreen: '#15803d',
          bagFill: 'rgba(203, 213, 225, 0.45)',
          bagKnot: '#0f172a',
          stoneOutline: '#c2410c',
          stoneFill: 'rgba(253, 186, 116, 0.35)',
          permDrain: '#ca8a04',
          dimLine: '#0284c7',
          dimText: '#0f172a',
          leaderLine: '#0369a1',
          textMain: '#0f172a',
          textSub: '#334155',
          titleCyan: '#0369a1',
          ghostLine: 'rgba(225, 29, 72, 0.38)',
          tableBorder: '#1e293b',
          tableHeaderBg: 'rgba(241, 245, 249, 0.95)'
        };
      }
    }

    function cadLine(ctx, x1, y1, x2, y2, color, width = 1.35, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'LINE', x1, y1: -y1, x2, y2: -y2, layer });
    }

    function cadPoly(ctx, pts, color, width = 1.45, close = true, fill = null, dash = [], layer = '0') {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < pts.length - 1; i++) {
        dxfEntities.push({
          type: 'LINE',
          x1: pts[i][0], y1: -pts[i][1],
          x2: pts[i + 1][0], y2: -pts[i + 1][1],
          layer
        });
      }
      if (close) {
        const last = pts[pts.length - 1];
        dxfEntities.push({
          type: 'LINE',
          x1: last[0], y1: -last[1],
          x2: pts[0][0], y2: -pts[0][1],
          layer
        });
      }
    }

    function cadCircle(ctx, cx, cy, r, color, width = 1.25, fill = null, dash = [], layer = '0') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'CIRCLE', cx, cy: -cy, r, layer });
    }

    function cadText(ctx, str, x, y, size = 12, color = '#f8fafc', align = 'left', weight = 'normal', angleDeg = 0, layer = 'TEXT') {
      ctx.save();
      ctx.translate(x, y);
      if (angleDeg !== 0) ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.font = `${weight} ${size}px "Inter", "Microsoft JhengHei", serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, 0, 0);
      ctx.restore();
      dxfEntities.push({ type: 'TEXT', str: String(str), x, y: -y, size: size * 0.75, layer });
    }

    function cadLeaderArrow(ctx, tx, ty, kx, ky, ex, ey, lines, pal, fontSize = 11.2) {
      cadLine(ctx, tx, ty, kx, ky, pal.leaderLine, 1.15, [], 'LEADER');
      if (Math.hypot(ex - kx, ey - ky) > 1) {
        cadLine(ctx, kx, ky, ex, ey, pal.leaderLine, 1.15, [], 'LEADER');
      }

      const dx = tx - kx, dy = ty - ky;
      const L = Math.hypot(dx, dy) || 1;
      const ux = dx / L, uy = dy / L;
      const nx = -uy, ny = ux;
      ctx.save();
      ctx.fillStyle = pal.leaderLine;
      ctx.beginPath();
      ctx.moveTo(tx, ty);
      ctx.lineTo(tx - ux * 7.5 + nx * 2.3, ty - uy * 7.5 + ny * 2.3);
      ctx.lineTo(tx - ux * 7.5 - nx * 2.3, ty - uy * 7.5 - ny * 2.3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      const align = ex >= kx ? 'left' : 'right';
      const pad = ex >= kx ? 6 : -6;
      const arr = Array.isArray(lines) ? lines : [lines];
      arr.forEach((ln, idx) => {
        const yOff = (idx - (arr.length - 1) / 2) * (fontSize + 4);
        cadText(ctx, ln, ex + pad, ey + yOff, fontSize, pal.titleCyan, align, '600', 0, 'TEXT');
      });
    }

    function cadDim(ctx, x1, y1, x2, y2, offset, labelStr, pal, fontSize = 11.0) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      if (L < 1e-3) return;
      const ux = dx / L, uy = dy / L;
      const sign = offset >= 0 ? 1 : -1;
      const nx = -uy * sign, ny = ux * sign;
      const absOff = Math.abs(offset);
      const gap = 4.0;
      const extOver = 4.5;

      const sx1 = x1 + nx * gap, sy1 = y1 + ny * gap;
      const ex1 = x1 + nx * (absOff + extOver), ey1 = y1 + ny * (absOff + extOver);
      const sx2 = x2 + nx * gap, sy2 = y2 + ny * gap;
      const ex2 = x2 + nx * (absOff + extOver), ey2 = y2 + ny * (absOff + extOver);

      const dx1 = x1 + nx * absOff, dy1 = y1 + ny * absOff;
      const dx2 = x2 + nx * absOff, dy2 = y2 + ny * absOff;

      if (absOff > 3) {
        cadLine(ctx, sx1, sy1, ex1, ey1, pal.dimLine, 0.9, [], 'DIM');
        cadLine(ctx, sx2, sy2, ex2, ey2, pal.dimLine, 0.9, [], 'DIM');
      }

      const mx = (dx1 + dx2) / 2, my = (dy1 + dy2) / 2;
      const textGap = Math.max(String(labelStr).length * fontSize * 0.60 + 6, 18);

      if (L > textGap + 10) {
        cadLine(ctx, dx1, dy1, mx - ux * (textGap / 2), my - uy * (textGap / 2), pal.dimLine, 1.0, [], 'DIM');
        cadLine(ctx, mx + ux * (textGap / 2), my + uy * (textGap / 2), dx2, dy2, pal.dimLine, 1.0, [], 'DIM');
      } else {
        cadLine(ctx, dx1, dy1, dx2, dy2, pal.dimLine, 1.0, [], 'DIM');
      }

      const aL = Math.min(5.5, L * 0.25), aW = 1.8;
      ctx.save();
      ctx.fillStyle = pal.dimLine;
      ctx.beginPath();
      ctx.moveTo(dx1, dy1);
      ctx.lineTo(dx1 + ux * aL + nx * aW, dy1 + uy * aL + ny * aW);
      ctx.lineTo(dx1 + ux * aL - nx * aW, dy1 + uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(dx2, dy2);
      ctx.lineTo(dx2 - ux * aL + nx * aW, dy2 - uy * aL + ny * aW);
      ctx.lineTo(dx2 - ux * aL - nx * aW, dy2 - uy * aL - ny * aW);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      cadText(ctx, labelStr, mx, my - 2, fontSize, pal.dimText, 'center', '600', angle, 'DIM_TEXT');
    }

    function drawDoubleUnderlineTitle(ctx, titleStr, cx, cy, pal, fontSize = 15) {
      cadText(ctx, titleStr, cx, cy, fontSize, pal.titleCyan, 'center', '700');
      const halfW = Math.max(45, titleStr.length * fontSize * 0.52);
      cadLine(ctx, cx - halfW, cy + 9, cx + halfW, cy + 9, pal.titleCyan, 1.4);
      cadLine(ctx, cx - halfW, cy + 12.5, cx + halfW, cy + 12.5, pal.titleCyan, 1.0);
    }

    // Helper: Draw a Single Concrete Fixed Frame Beam Section + Stirrup + 4 Rebar Dots + J-Hook Anchor Nail (`696..811` in DXF)
    function drawBeamAndAnchorSection(ctx, sPt, dStart, wBeam, hBeam, lenAnc, pal) {
      const p00 = sPt(dStart, 0);
      const p10 = sPt(dStart + wBeam, 0);
      const p11 = sPt(dStart + wBeam, hBeam);
      const p01 = sPt(dStart, hBeam);

      // Outer Concrete Beam Box (`05` blue in DXF `696, 6A3, 7E5, 7EC, 80B`)
      cadPoly(ctx, [p00, p10, p11, p01], pal.beamBlue, 1.65, true, 'rgba(30, 58, 138, 0.30)', [], 'CONC_FRAME_BEAM');

      // Inner Stirrup Rectangle (`STEEL` magenta in DXF `697, 6CD, 7E6, 7ED, 80C`)
      const cov = Math.min(3.5, wBeam * 0.14);
      const s00 = sPt(dStart + cov, cov);
      const s10 = sPt(dStart + wBeam - cov, cov);
      const s11 = sPt(dStart + wBeam - cov, hBeam - cov);
      const s01 = sPt(dStart + cov, hBeam - cov);
      cadPoly(ctx, [s00, s10, s11, s01], pal.rebarMagenta, 1.25, true, null, [], 'BEAM_STIRRUP');

      // 4 Corner Longitudinal Rebar Dots (`6C8..6CB`, `6CE..6D1` in DXF)
      const offD = cov + 1.6;
      const dots = [
        sPt(dStart + offD, offD),
        sPt(dStart + wBeam - offD, offD),
        sPt(dStart + wBeam - offD, hBeam - offD),
        sPt(dStart + offD, hBeam - offD)
      ];
      dots.forEach(([dx, dy]) => {
        cadCircle(ctx, dx, dy, 1.8, pal.rebarMagenta, 1.1, pal.rebarMagenta, [], 'BEAM_REBAR_DOT');
      });

      // Anchor Bar with Top Hook (`6CC, 6D4, 7EB, 7F2, 811` in DXF: 錨釘 extending deep into rock slope)
      const ancTop = sPt(dStart + wBeam * 0.56, hBeam - cov * 1.3);
      const ancHook = sPt(dStart + wBeam * 0.36, hBeam - cov * 1.3 - 3.5);
      const ancBot = sPt(dStart + wBeam * 0.56, -lenAnc);
      cadPoly(ctx, [ancHook, ancTop, ancBot], pal.rebarMagenta, 1.55, false, null, [], 'ANCHOR_BAR');

      return { midBeamTop: sPt(dStart + wBeam * 0.5, hBeam), ancMid: sPt(dStart + wBeam * 0.56, -lenAnc * 0.52) };
    }

    // Helper: Draw a Fixation Pin Group (`6A7..6B2`, `6B3..6BE`, `7FF..80A`, `812..81D`: 3 vertical pins + 3 horizontal ties)
    function drawPinCluster(ctx, sPt, dPos, hBeam, pal) {
      [-3.5, 0, 3.5].forEach((du) => {
        const pTop = sPt(dPos + du, hBeam * 0.45);
        const pBot = sPt(dPos + du + 2.2, -9.5);
        cadLine(ctx, pTop[0], pTop[1], pBot[0], pBot[1], pal.swampGreen, 1.1, [], 'FIX_PIN');
      });
    }

    // Helper: Draw SWAMP Vegetation Tuft Symbol inside a sloped bay (`11EA` & `1205`)
    function drawSwampTuftOnSlope(ctx, cx, cy, pal) {
      cadLine(ctx, cx - 5, cy + 3, cx + 5, cy + 3, pal.swampGreen, 1.0, [], 'SWAMP_BASE');
      cadLine(ctx, cx, cy + 3, cx, cy - 5.5, pal.swampGreen, 1.0, [], 'SWAMP_REED');
      cadLine(ctx, cx - 3, cy + 3, cx - 4.5, cy - 3.5, pal.swampGreen, 1.0, [], 'SWAMP_REED');
      cadLine(ctx, cx + 3, cy + 3, cx + 4.5, cy - 3.5, pal.swampGreen, 1.0, [], 'SWAMP_REED');
    }

    // =========================================================================
    // 4. LEFT / TOP VIEW: 原圖【斷面示意圖】 (SLOPED CROSS-SECTION WITH 4 VEGETATION BAYS)
    //    100% Faithful to DXF Model Space (`65A..1249` & Leaders `26B5..26C8`):
    //    - 5 Concrete Continuous Frame Beams (`混凝土連續框(依地形條件設計)`) with Anchor Nails (`錨釘`)
    //    - Bay 1 (Bottom-Left): 透水材料 (`81F` yellow line) + 塊石 (`66D..681` boulders) + 客土種子噴植
    //    - Bay 2 (Mid-Lower): 植生袋或土壤袋(加草種) (`F2A..F67` ANSI37 ellipses + `1232..1249` downward tied mouths "網袋束口向下")
    //    - Bay 3 (Mid-Upper): 厚層客土噴植 (`11EA` SWAMP hatch)
    //    - Bay 4 (Top-Right): 鋪網+噴植 (`1202` scalloped wire mesh + `1205` SWAMP hatch)
    // =========================================================================
    function drawSlopedSectionView(ctx, ox, topY, p, pal) {
      const angRad = (Math.min(42, Math.max(26, p.slope_deg)) * Math.PI) / 180;
      const cosA = Math.cos(angRad), sinA = Math.sin(angRad);
      const angDeg = -(angRad * 180) / Math.PI;

      // Visual scale so 4 bays + 5 beams fit cleanly
      const bayLen = Math.min(138, Math.max(105, p.S_clear_cm * 0.62));
      const wBeam = Math.max(16, p.W_beam_cm * 0.65);
      const hBeam = Math.max(22, p.H_beam_cm * 0.72);
      const lenAnc = Math.min(82, p.L_anc_cm * 0.68);
      const pitch = bayLen + wBeam;
      const totalSlopeLen = 4 * pitch + wBeam;

      // Bottom-left origin of the slope baseline (`65A` in DXF)
      const xBase0 = ox + 175;
      const yBase0 = topY + 62 + totalSlopeLen * sinA;

      // Coordinate helper: `u` = distance up along slope, `v` = distance perpendicular above slope baseline
      const sPt = (u, v) => [
        xBase0 + u * cosA - v * sinA,
        yBase0 - u * sinA - v * cosA
      ];

      // 1) Draw Slope Baseline (`65A`) and Top Frame Line (`65C`)
      const [bStart0, bStart1] = [sPt(-24, 0), sPt(totalSlopeLen + 24, 0)];
      const [tStart0, tStart1] = [sPt(-24, hBeam), sPt(totalSlopeLen + 24, hBeam)];
      cadLine(ctx, bStart0[0], bStart0[1], bStart1[0], bStart1[1], pal.beamBlue, 1.4, [], 'SLOPE_BASE_LINE');
      cadLine(ctx, tStart0[0], tStart0[1], tStart1[0], tStart1[1], pal.beamBlue, 1.4, [], 'SLOPE_TOP_LINE');

      // 2) Draw the 5 Concrete Continuous Frame Beams & Anchor Bars (`696..811`)
      const beamInfos = [];
      for (let b = 0; b < 5; b++) {
        const dBeam = b * pitch;
        const info = drawBeamAndAnchorSection(ctx, sPt, dBeam, wBeam, hBeam, lenAnc, pal);
        beamInfos.push({ dBeam, ...info });
      }

      // Pin clusters near Beams 1, 2, 3, 4 (`6A7..81D`)
      [1, 2, 3, 4].forEach((bIdx) => {
        drawPinCluster(ctx, sPt, bIdx * pitch - 4, hBeam, pal);
      });

      // =====================================================================
      // 3) BAY 1 (b = 0, Bottom-Left): 透水材料 + 塊石 + 客土種子噴植 (`66D..681`, `81F`)
      // =====================================================================
      const u1_start = wBeam;
      const u1_end = wBeam + bayLen;
      // Yellow Permeable Material Layer at bottom of Bay 1 (`81F`: 透水材料)
      const [pm0, pm1] = [sPt(u1_start + 2, 3.2), sPt(u1_end - 2, 3.2)];
      cadLine(ctx, pm0[0], pm0[1], pm1[0], pm1[1], pal.permDrain, 2.2, [], 'PERMEABLE_MAT');

      // `p.N_stones` Rounded Boulders inside Bay 1 (`66D..681`)
      const nSt = p.N_stones;
      const stStep = (bayLen - 6) / nSt;
      for (let i = 0; i < nSt; i++) {
        const uC = u1_start + 3 + (i + 0.5) * stStep;
        const vC = hBeam * 0.52;
        const [scx, scy] = sPt(uC, vC);
        const rU = stStep * 0.46;
        const rV = hBeam * 0.42;
        const pts = [];
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const jit = 0.90 + 0.10 * Math.sin(i * 5 + k * 2.3);
          const du = Math.cos(a) * rU * jit;
          const dv = Math.sin(a) * rV * jit;
          pts.push(sPt(uC + du, vC + dv));
        }
        cadPoly(ctx, pts, pal.stoneOutline, 1.3, true, pal.stoneFill, [], 'BAY1_BOULDER');
      }

      // =====================================================================
      // 4) BAY 2 (b = 1, Mid-Lower): 植生袋或土壤袋(加草種) + 網袋束口向下 (`F2A..F67`, `1232..1249`)
      // =====================================================================
      const u2_start = pitch + wBeam;
      const u2_end = u2_start + bayLen;
      const nBags = p.N_bags;
      const bagStep = (bayLen - 6) / nBags;
      let bagKnotTarget = sPt(u2_start + bagStep * 2.5, 4);

      for (let i = 0; i < nBags; i++) {
        const uBag = u2_start + 3 + (i + 0.5) * bagStep;
        const vBag = hBeam * 0.54;
        const rU = bagStep * 0.45;
        const rV = hBeam * 0.40;

        // Elliptical Soil Bag outline (`F2A..F67`)
        const bagPts = [];
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * Math.PI * 2;
          bagPts.push(sPt(uBag + Math.cos(a) * rU, vBag + Math.sin(a) * rV));
        }
        cadPoly(ctx, bagPts, pal.primaryLine, 1.25, true, pal.bagFill, [], 'BAY2_SOIL_BAG');

        // ANSI37 Cross-Hatch inside Soil Bag (`F2E..F66`)
        const h1a = sPt(uBag - rU * 0.6, vBag - rV * 0.5);
        const h1b = sPt(uBag + rU * 0.6, vBag + rV * 0.5);
        const h2a = sPt(uBag - rU * 0.6, vBag + rV * 0.5);
        const h2b = sPt(uBag + rU * 0.6, vBag - rV * 0.5);
        cadLine(ctx, h1a[0], h1a[1], h1b[0], h1b[1], pal.secondaryLine, 0.75, [], 'ANSI37_BAG');
        cadLine(ctx, h2a[0], h2a[1], h2b[0], h2b[1], pal.secondaryLine, 0.75, [], 'ANSI37_BAG');

        // Downward-facing Tied Bag Mouth (`1232..1249`: 網袋束口向下 at bottom-right of each bag!)
        const kCenter = sPt(uBag + rU * 0.55, 3.2);
        const kEar1 = sPt(uBag + rU * 0.95, 1.2);
        const kEar2 = sPt(uBag + rU * 0.25, 1.0);
        cadPoly(ctx, [kEar2, kCenter, kEar1], pal.bagKnot, 1.2, true, null, [], 'BAG_MOUTH_DOWN');
        if (i === 2) bagKnotTarget = kCenter;
      }

      // =====================================================================
      // 5) BAY 3 (b = 2, Mid-Upper): 厚層客土噴植 (`11EA` SWAMP hatch)
      // =====================================================================
      const u3_start = 2 * pitch + wBeam;
      const u3_end = u3_start + bayLen;
      const bay3Poly = [
        sPt(u3_start, 0),
        sPt(u3_end, 0),
        sPt(u3_end, hBeam),
        sPt(u3_start, hBeam)
      ];
      cadPoly(ctx, bay3Poly, pal.swampGreen, 1.1, true, 'rgba(34, 197, 94, 0.10)', [], 'BAY3_SUBSTRATE');

      for (let u = u3_start + 14; u < u3_end - 10; u += 22) {
        const [tx1, ty1] = sPt(u, hBeam * 0.32);
        const [tx2, ty2] = sPt(u + 8, hBeam * 0.68);
        drawSwampTuftOnSlope(ctx, tx1, ty1, pal);
        drawSwampTuftOnSlope(ctx, tx2, ty2, pal);
      }

      // =====================================================================
      // 6) BAY 4 (b = 3, Top-Right): 鋪網+噴植 (`1202` scalloped wire mesh + `1205` SWAMP hatch)
      // =====================================================================
      const u4_start = 3 * pitch + wBeam;
      const u4_end = u4_start + bayLen;
      const bay4Poly = [
        sPt(u4_start, 0),
        sPt(u4_end, 0),
        sPt(u4_end, hBeam),
        sPt(u4_start, hBeam)
      ];
      cadPoly(ctx, bay4Poly, pal.swampGreen, 1.1, true, 'rgba(34, 197, 94, 0.10)', [], 'BAY4_HYDROSEED');

      for (let u = u4_start + 14; u < u4_end - 10; u += 22) {
        const [tx1, ty1] = sPt(u, hBeam * 0.35);
        const [tx2, ty2] = sPt(u + 8, hBeam * 0.72);
        drawSwampTuftOnSlope(ctx, tx1, ty1, pal);
        drawSwampTuftOnSlope(ctx, tx2, ty2, pal);
      }

      // Scalloped Wire Mesh Wave along the bottom of Bay 4 (`1202` in DXF with bulge = ±0.577)
      const nWaves = 18;
      const waveStep = bayLen / nWaves;
      const meshWavePts = [];
      for (let w = 0; w <= nWaves; w++) {
        const uw = u4_start + w * waveStep;
        const vw = (w % 2 === 0) ? 2.0 : 6.2;
        meshWavePts.push(sPt(uw, vw));
      }
      cadPoly(ctx, meshWavePts, pal.meshYellow, 1.45, false, null, [], 'BAY4_WIRE_MESH');

      // =====================================================================
      // 7) ALL 8 ORIGINAL CALLOUT LEADERS & DIMENSIONS ON SECTION (`831..F78`)
      // =====================================================================
      // (1) Bay 1 Top-Left: 透水材料+塊石+客土種子噴植 (`83A / 26BB`)
      const c1Target = sPt(u1_start + bayLen * 0.42, hBeam * 0.75);
      cadLeaderArrow(ctx, c1Target[0], c1Target[1], c1Target[0] - 42, c1Target[1] - 26, c1Target[0] - 58, c1Target[1] - 26, ['透水材料+塊石+客土種子噴植'], pal, 11.0);

      // (2) Bay 2 Top-Left: 植生袋或土壤袋(加草種) (`837 / 26B9`)
      const c2Target = sPt(u2_start + bayLen * 0.45, hBeam * 0.85);
      cadLeaderArrow(ctx, c2Target[0], c2Target[1], c2Target[0] - 48, c2Target[1] - 28, c2Target[0] - 64, c2Target[1] - 28, ['植生袋或土壤袋(加草種)'], pal, 11.0);

      // (3) Bay 3 Top-Left: 厚層客土噴植 (`834 / 26B7`)
      const c3Target = sPt(u3_start + bayLen * 0.45, hBeam * 0.85);
      cadLeaderArrow(ctx, c3Target[0], c3Target[1], c3Target[0] - 48, c3Target[1] - 28, c3Target[0] - 64, c3Target[1] - 28, [`厚層客土噴植 (厚${p.t_soil_cm}cm)`], pal, 11.0);

      // (4) Bay 4 Top-Left (Dual-branch leader `26B5` & `26C7`): 鋪網+噴植 (`831`)
      const c4TargetMesh = sPt(u4_start + bayLen * 0.42, 4.0);
      const c4TargetSeed = sPt(u4_start + bayLen * 0.58, hBeam * 0.65);
      const c4Knee = [c4TargetSeed[0] - 52, c4TargetSeed[1] - 42];
      cadLeaderArrow(ctx, c4TargetMesh[0], c4TargetMesh[1], c4Knee[0], c4Knee[1], c4Knee[0] - 16, c4Knee[1], [], pal, 11.0);
      cadLeaderArrow(ctx, c4TargetSeed[0], c4TargetSeed[1], c4Knee[0], c4Knee[1], c4Knee[0] - 16, c4Knee[1], ['鋪網+噴植'], pal, 11.0);

      // (5) Bay 1 Bottom-Right: 透水材料 (`83D / 26BD`)
      const pmTarget = sPt(u1_start + bayLen * 0.55, 3.0);
      cadLeaderArrow(ctx, pmTarget[0], pmTarget[1], pmTarget[0] + 34, pmTarget[1] + 44, pmTarget[0] + 50, pmTarget[1] + 44, ['透水材料'], pal, 11.0);

      // (6) Bay 2 Bottom-Right: 網袋束口向下 (`F78 / 26C5`)
      cadLeaderArrow(ctx, bagKnotTarget[0], bagKnotTarget[1], bagKnotTarget[0] + 38, bagKnotTarget[1] + 48, bagKnotTarget[0] + 54, bagKnotTarget[1] + 48, ['網袋束口向下'], pal, 11.0);

      // (7) Dual-branch Leader to Beams 2 & 3 (`26BF` & `26C1`): 混凝土連續框(依地形條件設計) (`840`)
      const bm2Pt = sPt(2 * pitch + wBeam * 0.5, hBeam * 0.25);
      const bm3Pt = sPt(3 * pitch + wBeam * 0.5, hBeam * 0.25);
      const bmKnee = [bm3Pt[0] + 18, bm2Pt[1] + 36];
      cadLeaderArrow(ctx, bm2Pt[0], bm2Pt[1], bmKnee[0], bmKnee[1], bmKnee[0] + 16, bmKnee[1], [], pal, 11.0);
      cadLeaderArrow(ctx, bm3Pt[0], bm3Pt[1], bmKnee[0], bmKnee[1], bmKnee[0] + 16, bmKnee[1], [`混凝土連續框(${p.W_beam_cm}×${p.H_beam_cm}cm)`, '(依地形條件設計)'], pal, 10.8);

      // (8) Anchor Bar Callout on Beam 3 (`844 / 26C3`): 錨釘
      const anc3Pt = beamInfos[3].ancMid;
      cadLeaderArrow(ctx, anc3Pt[0], anc3Pt[1], anc3Pt[0] + 32, anc3Pt[1], anc3Pt[0] + 48, anc3Pt[1], [`錨釘 (L=${p.L_anc_cm}cm)`], pal, 11.0);

      // Sloped Dimensions for Frame Spacing `S_clear` and Beam Width `W_beam`
      const [d0a, d0b] = [sPt(0, hBeam), sPt(wBeam, hBeam)];
      const [d1a, d1b] = [sPt(wBeam, hBeam), sPt(wBeam + bayLen, hBeam)];
      cadDim(ctx, d0a[0], d0a[1], d0b[0], d0b[1], -18, `${p.W_beam_cm}`, pal, 9.8);
      cadDim(ctx, d1a[0], d1a[1], d1b[0], d1b[1], -18, `間距${p.S_clear_cm}cm`, pal, 10.2);

      // Title (`7D3, 7D8, 7D9`): 斷面示意圖
      const secTitleX = xBase0 + (totalSlopeLen * 0.45) * cosA;
      const secTitleY = yBase0 + 52;
      drawDoubleUnderlineTitle(ctx, '斷面示意圖', secTitleX, secTitleY, pal, 15.5);

      return {
        rightX: xBase0 + totalSlopeLen * cosA + 155,
        bottomY: secTitleY + 26,
        xBase0,
        totalSlopeLen,
        cosA
      };
    }

    // =========================================================================
    // 5. MANDATORY SKILL RULE 1: 自動補齊之【連續固定框與4種框內植生工 平面配置圖】
    //    Displays a 4-Bay × 2-Row Continuous Concrete Grid Frame on the Slope:
    //    - Bay 1: 透水材料 + 塊石 + 客土種子噴植
    //    - Bay 2: 植生袋或土壤袋(加草種，交丁疊放)
    //    - Bay 3: 厚層客土噴植
    //    - Bay 4: 鋪菱形鐵絲網 + 噴植
    // =========================================================================
    function drawSynthesizedPlanView(ctx, ox, topY, p, pal) {
      const nCols = 4; // 4 columns corresponding to the 4 bays in the section view!
      const nRows = 2; // 2 rows of grid cells
      const cellW = 92;
      const cellH = 68;
      const bW = Math.max(11, Math.round(p.W_beam_cm * 0.40));
      const pitchX = cellW + bW;
      const pitchY = cellH + bW;

      const x0 = ox + 55;
      const y0 = topY + 42;
      const totW = nCols * pitchX + bW;
      const totH = nRows * pitchY + bW;

      // 1) Outer Concrete Grid Frame Background (`05` blue)
      cadPoly(ctx, [
        [x0, y0],
        [x0 + totW, y0],
        [x0 + totW, y0 + totH],
        [x0, y0 + totH]
      ], pal.beamBlue, 1.6, true, 'rgba(30, 58, 138, 0.32)', [], 'PLAN_FRAME_OUTER');

      // 2) Draw Each of the 4 × 2 Grid Cells with its corresponding In-Frame Treatment
      const colTitles = ['① 砌石+噴植區', '② 植生袋(加草種)', '③ 厚層客土噴植', '④ 鋪網+噴植區'];
      for (let c = 0; c < nCols; c++) {
        const cx0 = x0 + bW + c * pitchX;
        cadText(ctx, colTitles[c], cx0 + cellW / 2, y0 - 12, 10.2, pal.titleCyan, 'center', '700');

        for (let r = 0; r < nRows; r++) {
          const cy0 = y0 + bW + r * pitchY;
          cadPoly(ctx, [
            [cx0, cy0],
            [cx0 + cellW, cy0],
            [cx0 + cellW, cy0 + cellH],
            [cx0, cy0 + cellH]
          ], pal.beamBlue, 1.35, true, '#0b1120', [], 'PLAN_CELL_INNER');

          if (c === 0) {
            // Bay 1: Boulders (塊石) + Permeable drain strip + Hydroseeding
            const nSC = 3, nSR = 2;
            for (let sr = 0; sr < nSR; sr++) {
              for (let sc = 0; sc < nSC; sc++) {
                const sx = cx0 + (sc + 0.5) * (cellW / nSC);
                const sy = cy0 + (sr + 0.5) * (cellH / nSR);
                cadCircle(ctx, sx, sy, 11, pal.stoneOutline, 1.15, pal.stoneFill, [], 'PLAN_BOULDER');
              }
            }
          } else if (c === 1) {
            // Bay 2: Staggered Soil/Vegetation Bags (植生袋交丁疊放)
            const nBR = 3, nBC = 3;
            const bw = cellW / nBC, bh = cellH / nBR;
            for (let br = 0; br < nBR; br++) {
              for (let bc = 0; bc < nBC; bc++) {
                const bx = cx0 + bc * bw + 2;
                const by = cy0 + br * bh + 2;
                cadPoly(ctx, [[bx, by], [bx + bw - 4, by], [bx + bw - 4, by + bh - 4], [bx, by + bh - 4]], pal.secondaryLine, 1.0, true, pal.bagFill, [], 'PLAN_BAG');
              }
            }
          } else if (c === 2) {
            // Bay 3: Thick Substrate Hydroseeding (`SWAMP` tufts)
            for (let gy = cy0 + 18; gy < cy0 + cellH - 8; gy += 24) {
              for (let gx = cx0 + 18; gx < cx0 + cellW - 10; gx += 26) {
                drawSwampTuftOnSlope(ctx, gx, gy, pal);
              }
            }
          } else if (c === 3) {
            // Bay 4: Wire Mesh (`鋪網`) + Hydroseeding (`噴植`)
            ctx.save();
            ctx.beginPath();
            ctx.rect(cx0, cy0, cellW, cellH);
            ctx.clip();
            for (let d = -cellH; d < cellW + cellH; d += 14) {
              cadLine(ctx, cx0 + d, cy0, cx0 + d + cellH, cy0 + cellH, pal.meshYellow, 0.75, [], 'PLAN_MESH_1');
              cadLine(ctx, cx0 + d + cellH, cy0, cx0 + d, cy0 + cellH, pal.meshYellow, 0.75, [], 'PLAN_MESH_2');
            }
            ctx.restore();
            drawSwampTuftOnSlope(ctx, cx0 + cellW * 0.35, cy0 + cellH * 0.52, pal);
            drawSwampTuftOnSlope(ctx, cx0 + cellW * 0.68, cy0 + cellH * 0.52, pal);
          }
        }
      }

      // 3) Draw Anchor Bar Concentric Circles `◎` at Every Beam Intersection
      for (let r = 0; r <= nRows; r++) {
        for (let c = 0; c <= nCols; c++) {
          const ax = x0 + bW / 2 + c * pitchX;
          const ay = y0 + bW / 2 + r * pitchY;
          cadCircle(ctx, ax, ay, 3.2, pal.primaryLine, 1.15, '#0b1120', [], 'PLAN_ANCHOR_OUT');
          cadCircle(ctx, ax, ay, 1.3, pal.rebarMagenta, 1.0, pal.rebarMagenta, [], 'PLAN_ANCHOR_IN');
        }
      }

      // Dimensions on Plan View
      cadDim(ctx, x0 + bW, y0 + totH, x0 + bW + cellW, y0 + totH, 20, `間距 ${p.S_clear_cm}cm`, pal, 10.2);
      cadDim(ctx, x0 + bW + cellW, y0 + totH, x0 + bW + cellW + bW, y0 + totH, 20, `${p.W_beam_cm}`, pal, 9.8);
      cadDim(ctx, x0, y0 + bW, x0, y0 + bW + cellH, -24, `間距 ${p.S_clear_cm}`, pal, 10.2);

      const planTitleY = y0 + totH + 44;
      drawDoubleUnderlineTitle(ctx, '固定框與4種框內植生工 平面配置圖 (自動補齊・1:1對齊)', x0 + totW / 2, planTitleY, pal, 14.5);

      return {
        rightX: x0 + totW + 30,
        bottomY: planTitleY + 24
      };
    }

    // =========================================================================
    // 6. ORIGINAL DXF DESIGN SPECIFICATION TABLE (`A56..AA7`) ON CANVAS
    //    1.混凝土固定框(使用模板)：目的 | 框材寬度 | 框材間距 | 安定分析考慮項目
    // =========================================================================
    function drawOriginalDesignTableOnCanvas(ctx, ox, topY, p, pal) {
      cadText(ctx, '1. 混凝土固定框 (使用模板) 設計規格表 (原圖內建表 A56~AA7)：', ox, topY + 12, 12.5, pal.titleCyan, 'left', '700');

      const tx = ox;
      const ty = topY + 26;
      const colW = [42, 165, 68, 72, 225]; // Total width = 572px
      const rowH = [26, 48, 48, 56];       // Header + 2 rows of 保護坡面 + 1 row of 防止坡面崩塌
      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rowH.reduce((a, b) => a + b, 0);

      const yR0 = ty;
      const yR1 = yR0 + rowH[0];
      const yR2 = yR1 + rowH[1];
      const yR3 = yR2 + rowH[2];
      const yR4 = yR3 + rowH[3];

      const xC0 = tx;
      const xC1 = xC0 + colW[0];
      const xC2 = xC1 + colW[1];
      const xC3 = xC2 + colW[2];
      const xC4 = xC3 + colW[3];
      const xC5 = xC4 + colW[4];

      // Header Background
      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(tx, ty, totW, rowH[0]);
      ctx.restore();

      // Highlight active row based on current W_beam_cm & S_clear_cm
      const activeRowIdx = (p.W_beam_cm <= 20 && p.S_clear_cm <= 125) ? 1 : ((p.W_beam_cm <= 30 && p.S_clear_cm <= 205) ? 2 : 3);
      const yActTop = [yR0, yR1, yR2, yR3][activeRowIdx];
      const hAct = rowH[activeRowIdx];
      ctx.save();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.12)';
      ctx.fillRect(xC2, yActTop, xC5 - xC2, hAct);
      ctx.restore();

      // Outer Box (`A56`)
      cadPoly(ctx, [[xC0, yR0], [xC5, yR0], [xC5, yR4], [xC0, yR4]], pal.primaryLine, 1.45, true, null, [], 'ORIG_SPEC_TABLE');

      // Horizontal dividers (`A57`, `AA0`, `A65`)
      cadLine(ctx, xC0, yR1, xC5, yR1, pal.tableBorder, 1.1);
      cadLine(ctx, xC2, yR2, xC5, yR2, pal.tableBorder, 1.0); // Only splits columns 2..4!
      cadLine(ctx, xC0, yR3, xC5, yR3, pal.tableBorder, 1.1);

      // Vertical dividers (`A64`, `A58`, `A59`, `A5A`)
      cadLine(ctx, xC1, yR1, xC1, yR4, pal.tableBorder, 1.0);
      cadLine(ctx, xC2, yR0, xC2, yR4, pal.tableBorder, 1.0);
      cadLine(ctx, xC3, yR0, xC3, yR4, pal.tableBorder, 1.0);
      cadLine(ctx, xC4, yR0, xC4, yR4, pal.tableBorder, 1.0);

      // Header Texts (`A5B, A5E, A60, A62`)
      cadText(ctx, '目      的', (xC0 + xC2) / 2, yR0 + rowH[0] / 2, 11, pal.textMain, 'center', '700');
      cadText(ctx, '框材寬度', (xC2 + xC3) / 2, yR0 + rowH[0] / 2, 11, pal.textMain, 'center', '700');
      cadText(ctx, '框材間距', (xC3 + xC4) / 2, yR0 + rowH[0] / 2, 11, pal.textMain, 'center', '700');
      cadText(ctx, '安定分析考慮項目', (xC4 + xC5) / 2, yR0 + rowH[0] / 2, 11, pal.textMain, 'center', '700');

      // Column 0: 保護坡面 (`A66`) & 防止坡面崩塌 (`A78`)
      const ymProt = (yR1 + yR3) / 2;
      ['保', '護', '坡', '面'].forEach((ch, idx) => {
        cadText(ctx, ch, (xC0 + xC1) / 2, ymProt - 24 + idx * 16, 10.8, pal.titleCyan, 'center', '700');
      });
      const ymSlide = (yR3 + yR4) / 2;
      ['防', '止', '坡', '面', '崩', '塌'].forEach((ch, idx) => {
        cadText(ctx, ch, (xC0 + xC1) / 2, ymSlide - 22 + idx * 8.8, 9.5, pal.titleCyan, 'center', '700');
      });

      // Column 1: Purpose Details (`A7A` & `AA1`)
      const protLines = [
        '1.防止挖方坡面的表面風化。',
        '2.配合框內植生。',
        '3.防止表面剝脫而崩塌。'
      ];
      protLines.forEach((ln, idx) => {
        cadText(ctx, ln, xC1 + 8, yR1 + 22 + idx * 24, 10.2, pal.textMain, 'left', '500');
      });

      const slideLines = [
        '1.抑制小崩塌或圓弧形滑動。',
        '2.防止小規模地滑。'
      ];
      slideLines.forEach((ln, idx) => {
        cadText(ctx, ln, xC1 + 8, yR3 + 18 + idx * 20, 10.2, pal.textMain, 'left', '500');
      });

      // Columns 2, 3, 4: Row 1 (`A7C, A7E, A84`), Row 2 (`A80, A82, A9E`), Row 3 (`AA3, AA5, AA7`)
      cadText(ctx, '15~20cm', (xC2 + xC3) / 2, (yR1 + yR2) / 2, 10.8, pal.dimText, 'center', '700');
      cadText(ctx, '100~120cm', (xC3 + xC4) / 2, (yR1 + yR2) / 2, 10.8, pal.dimText, 'center', '700');
      cadText(ctx, '荷重小、強度夠，原則上不作安定計算。', xC4 + 8, (yR1 + yR2) / 2, 10.0, pal.textSub, 'left', '500');

      cadText(ctx, '20~30cm', (xC2 + xC3) / 2, (yR2 + yR3) / 2, 10.8, pal.dimText, 'center', '700');
      cadText(ctx, '100~200cm', (xC3 + xC4) / 2, (yR2 + yR3) / 2, 10.8, pal.dimText, 'center', '700');
      cadText(ctx, '自重及填充材料的重量。', xC4 + 8, (yR2 + yR3) / 2, 10.0, pal.textSub, 'left', '500');

      cadText(ctx, '30cm以上', (xC2 + xC3) / 2, (yR3 + yR4) / 2, 10.8, pal.meshYellow, 'center', '700');
      cadText(ctx, '200cm以上', (xC3 + xC4) / 2, (yR3 + yR4) / 2, 10.8, pal.meshYellow, 'center', '700');
      cadText(ctx, '1.坡面中間部位圓弧形地滑的土體，框縱軸及', xC4 + 8, yR3 + 14, 9.6, pal.textSub, 'left', '500');
      cadText(ctx, '  橫軸的自重及填充材料的重量。', xC4 + 8, yR3 + 28, 9.6, pal.textSub, 'left', '500');
      cadText(ctx, '2.滑動面以上土體之移動計算之，不足部分用', xC4 + 8, yR3 + 42, 9.6, pal.textSub, 'left', '500');
      cadText(ctx, '  錨定栓或地表錨定抑制之。', xC4 + 8, yR3 + 52, 9.6, pal.textSub, 'left', '500');

      return {
        rightX: xC5 + 20,
        bottomY: yR4 + 20
      };
    }

    // =========================================================================
    // 7. EXPLICIT FIGURE-NUMBER QUANTITY TABLE ON CANVAS
    // =========================================================================
    function drawExplicitFormulaTableOnCanvas(ctx, ox, oy, p, pal) {
      cadText(
        ctx,
        `【固定框與框內植生工 (圖號 0202-1 / 014) 每 M² 與全區數量計算式表 — 採用圖面標註數字顯式列式 (間距=${p.S_clear_cm}・框寬=${p.W_beam_cm}・框高=${p.H_beam_cm}cm・總面積=${p.A_tot_m2.toFixed(0)}M²)】`,
        ox, oy - 15, 12.6, pal.dimText, 'left', '700'
      );

      const colW = [245, 515, 84, 92, 52];
      const rowH = 26;
      const rows = [
        ['工程項目名稱 (依DXF圖面標註)', '採用圖面標註數字之顯式計算式 (單格模數與每 M² 基準)', '每M²數量', `全區(${p.A_tot_m2}M²)`, '單位'],
        [`混凝土連續框 (210混凝土, 寬${p.W_beam_cm}×高${p.H_beam_cm}cm)`, p.formula_rc, p.q_rc_m2.toFixed(3), (p.q_rc_m2 * p.A_tot_m2).toFixed(2), 'M³'],
        [`混凝土固定框模板 (使用模板, 框高${p.H_beam_cm}cm)`, p.formula_form, p.q_form_m2.toFixed(3), (p.q_form_m2 * p.A_tot_m2).toFixed(1), 'M²'],
        ['框內植生淨面積 (鋪網噴植/厚層客土/植生袋/砌石)', p.formula_veg, p.q_veg_m2.toFixed(3), (p.q_veg_m2 * p.A_tot_m2).toFixed(1), 'M²'],
        [`框內客土/植生基材體積 (厚${p.t_soil_cm}cm 基準)`, p.formula_soil, p.q_soil_m2.toFixed(3), (p.q_soil_m2 * p.A_tot_m2).toFixed(2), 'M³'],
        [`固定框雙向鋼筋與交點#6錨釘 (L=${p.L_anc_cm}cm)`, p.formula_rebar, p.q_rebar_m2.toFixed(2), (p.q_rebar_m2 * p.A_tot_m2).toFixed(1), 'kg']
      ];

      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rows.length * rowH;

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(ox, oy, totW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [ox, oy],
        [ox + totW, oy],
        [ox + totW, oy + totH],
        [ox, oy + totH]
      ], pal.primaryLine, 1.45, true, null, [], 'FORMULA_TABLE');

      for (let r = 1; r < rows.length; r++) {
        cadLine(ctx, ox, oy + r * rowH, ox + totW, oy + r * rowH, pal.tableBorder, 0.95);
      }

      let vx = ox;
      for (let c = 0; c < colW.length - 1; c++) {
        vx += colW[c];
        cadLine(ctx, vx, oy, vx, oy + totH, pal.tableBorder, 0.95);
      }

      rows.forEach((rData, rIdx) => {
        let cx = ox;
        const ry = oy + (rIdx + 0.5) * rowH;
        const isHeader = rIdx === 0;
        rData.forEach((cellStr, cIdx) => {
          const cw = colW[cIdx];
          const align = ((cIdx === 0 || cIdx === 1) && !isHeader) ? 'left' : 'center';
          const tx = align === 'left' ? cx + 8 : cx + cw / 2;
          const color = isHeader ? pal.textMain : (cIdx === 2 ? pal.dimText : (cIdx === 3 ? pal.meshYellow : pal.textSub));
          cadText(ctx, cellStr, tx, ry, isHeader ? 11.2 : 10.4, color, align, (isHeader || cIdx === 2 || cIdx === 3) ? '700' : '500');
          cx += cw;
        });
      });

      return { bottomY: oy + totH };
    }

    // =========================================================================
    // 8. MAIN RENDER ENGINE & LIVE UI UPDATER
    // =========================================================================
    function updateSidebarSummary(p) {
      document.getElementById('stat_ditch_tag').textContent = `間距${p.S_clear_cm}・梁寬${p.W_beam_cm}cm`;
      document.getElementById('stat_rc_m2').textContent = `${p.q_rc_m2.toFixed(3)} M³/M²`;
      document.getElementById('stat_form_m2').textContent = `${p.q_form_m2.toFixed(3)} M²/M²`;
      document.getElementById('stat_veg_m2').textContent = `${p.q_veg_m2.toFixed(3)} M²/M²`;
      document.getElementById('stat_rebar_m2').textContent = `${p.q_rebar_m2.toFixed(2)} kg/M²`;
    }

    function renderAll() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      const pal = getPalette();
      const p = getParams();

      updateSidebarSummary(p);
      document.getElementById('zoom-indicator').textContent = `${Math.round(viewCam.scale * 100)}%`;

      dxfEntities = [];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(viewCam.offsetX, viewCam.offsetY);
      ctx.scale(viewCam.scale, viewCam.scale);

      if (currentView === 'SECTION_ONLY') {
        const bSec = drawSlopedSectionView(ctx, 20, 12, p, pal);
        const bTbl = drawOriginalDesignTableOnCanvas(ctx, bSec.rightX + 20, 45, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 30, Math.max(bSec.bottomY, bTbl.bottomY) + 38, p, pal);
      } else if (currentView === 'PLAN_SEC') {
        const bPlan = drawSynthesizedPlanView(ctx, 40, 12, p, pal);
        const bSec = drawSlopedSectionView(ctx, 20, bPlan.bottomY + 12, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 30, bSec.bottomY + 38, p, pal);
      } else {
        // 'ALL' Full Standard Sheet Layout (Matching A3 Layout 2-02 of DXF):
        // - Left Column: 原圖【斷面示意圖】(4種框內植生工法：透水材料+塊石+噴植 / 植生袋束口向下 / 厚層客土噴植 / 鋪網+噴植)
        // - Right Top: 自動補齊之 1:1 對應【固定框與4種框內植生工 平面配置圖】
        // - Right Bottom: 原圖內建【1.混凝土固定框(使用模板) 設計規格表】
        // - Bottom Full-Width: 圖面標註數字顯式計算式表
        const bSec = drawSlopedSectionView(ctx, 15, 10, p, pal);
        const rightColX = bSec.rightX + 15;
        const bPlan = drawSynthesizedPlanView(ctx, rightColX, 10, p, pal);
        const bTbl = drawOriginalDesignTableOnCanvas(ctx, rightColX + 15, bPlan.bottomY + 8, p, pal);

        const tableY = Math.max(bSec.bottomY, bTbl.bottomY) + 38;
        drawExplicitFormulaTableOnCanvas(ctx, 25, tableY, p, pal);
      }

      ctx.restore();
    }

    // =========================================================================
    // 9. UI CONTROLS, PRESETS & DXF / CSV EXPORTERS
    // =========================================================================
    function applyModePreset(mode) {
      if (mode === 'PROTECT_A') {
        document.getElementById('inp_W_beam_cm').value = 20;
        document.getElementById('inp_S_clear_cm').value = 120;
        document.getElementById('inp_H_beam_cm').value = 30;
      } else if (mode === 'PROTECT_B') {
        document.getElementById('inp_W_beam_cm').value = 30;
        document.getElementById('inp_S_clear_cm').value = 200;
        document.getElementById('inp_H_beam_cm').value = 35;
      } else if (mode === 'ANTI_SLIDE') {
        document.getElementById('inp_W_beam_cm').value = 35;
        document.getElementById('inp_S_clear_cm').value = 250;
        document.getElementById('inp_H_beam_cm').value = 45;
        document.getElementById('inp_L_anc_cm').value = 150;
      }
      renderAll();
    }

    function stepVal(inputId, delta) {
      const el = document.getElementById(inputId);
      if (!el) return;
      const minV = parseFloat(el.min) || 4;
      const maxV = parseFloat(el.max) || 12;
      const curV = Math.round(parseFloat(el.value) || 7);
      el.value = Math.max(minV, Math.min(maxV, curV + delta));
      renderAll();
    }

    function onGeomChange() {
      renderAll();
    }

    function resetToOrig() {
      Object.keys(ORIG_FIXED_FRAME).forEach(k => {
        const el = document.getElementById('inp_' + k);
        if (el) el.value = ORIG_FIXED_FRAME[k];
      });
      renderAll();
    }

    function switchView(view) {
      currentView = view;
      const specEl = document.getElementById('specPanel');
      const tabs = {
        ALL: document.getElementById('tab-all'),
        SECTION_ONLY: document.getElementById('tab-sec'),
        PLAN_SEC: document.getElementById('tab-plan'),
        SPEC: document.getElementById('tab-spec')
      };
      Object.keys(tabs).forEach(k => {
        if (!tabs[k]) return;
        tabs[k].className = (k === view)
          ? 'px-3 py-1.5 rounded-md text-xs font-semibold transition-all bg-cyan-600 text-white shadow'
          : 'px-3 py-1.5 rounded-md text-xs font-medium transition-all text-slate-400 hover:text-white';
      });
      if (view === 'SPEC') {
        specEl.classList.remove('hidden');
      } else {
        specEl.classList.add('hidden');
        fitViewToScreen();
      }
    }

    function toggleGhost() {
      showGhost = !showGhost;
      const btn = document.getElementById('btn-ghost');
      btn.className = showGhost
        ? 'px-2.5 py-1 rounded bg-cyan-950/90 border border-cyan-600/60 text-xs text-cyan-300 flex items-center gap-1 transition'
        : 'px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-400 flex items-center gap-1 transition';
      btn.innerHTML = showGhost
        ? '<span>📏</span> <span>原圖基準虛線: 開啟</span>'
        : '<span>📏</span> <span>原圖基準虛線: 關閉</span>';
      renderAll();
    }

    function toggleTheme() {
      isDarkTheme = !isDarkTheme;
      document.getElementById('theme-label').textContent = isDarkTheme ? '深色 CAD 藍圖' : '白底工程出圖';
      renderAll();
    }

    function fitViewToScreen() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (currentView === 'SECTION_ONLY' || currentView === 'PLAN_SEC') {
        viewCam.scale = Math.min(rect.width / 1180, rect.height / 860) * 0.93;
        viewCam.offsetX = Math.max(20, (rect.width - 1120 * viewCam.scale) / 2);
        viewCam.offsetY = 14;
      } else {
        viewCam.scale = Math.min(rect.width / 1380, rect.height / 880) * 0.94;
        viewCam.offsetX = Math.max(20, (rect.width - 1320 * viewCam.scale) / 2);
        viewCam.offsetY = 12;
      }
      renderAll();
    }

    function zoomByButton(factor) {
      const canvas = document.getElementById('cadCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
      viewCam.offsetX = cx - (cx - viewCam.offsetX) * (nextScale / viewCam.scale);
      viewCam.offsetY = cy - (cy - viewCam.offsetY) * (nextScale / viewCam.scale);
      viewCam.scale = nextScale;
      renderAll();
    }

    function buildStandardAutoCadDXF(entities) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const layerSet = new Set(['0', 'TEXT', 'DIM', 'CONC_FRAME_BEAM', 'ANCHOR_BAR']);
      const toAsciiLayer = (name) => String(name || '0').replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '') || '0';
      const toCadAscii = (str) => {
        let out = '';
        const s = String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
        for (let i = 0; i < s.length; i++) {
          const c = s.charCodeAt(i);
          out += (c >= 32 && c <= 126) ? s[i] : ('\\U+' + c.toString(16).toUpperCase().padStart(4, '0'));
        }
        return out;
      };
      const expandPt = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };

      for (const e of entities) {
        layerSet.add(toAsciiLayer(e.layer));
        if (e.type === 'LINE') {
          expandPt(e.x1, e.y1); expandPt(e.x2, e.y2);
        } else if (e.type === 'CIRCLE') {
          expandPt(e.cx - e.r, e.cy - e.r); expandPt(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'TEXT') {
          expandPt(e.x, e.y);
          expandPt(e.x + String(e.str || '').length * (e.size || 10) * 0.8, e.y + (e.size || 10));
        }
      }
      if (!isFinite(minX)) { minX = 0; minY = -1200; maxX = 1500; maxY = 0; }
      const padX = (maxX - minX) * 0.08 + 20;
      const padY = (maxY - minY) * 0.08 + 20;
      minX -= padX; maxX += padX; minY -= padY; maxY += padY;
      const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, vh = Math.max(200, maxY - minY);

      const lines = [];
      const pair = (code, val) => { lines.push(String(code).padStart(3, ' ')); lines.push(String(val)); };

      pair(0, 'SECTION'); pair(2, 'HEADER');
      pair(9, '$ACADVER'); pair(1, 'AC1009');
      pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pair(9, '$EXTMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4)); pair(30, '0.0');
      pair(9, '$EXTMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4)); pair(30, '0.0');
      pair(9, '$LIMMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4));
      pair(9, '$LIMMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4));
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'TABLES');
      pair(0, 'TABLE'); pair(2, 'VPORT'); pair(70, 1);
      pair(0, 'VPORT'); pair(2, '*ACTIVE'); pair(70, 0);
      pair(10, '0.0'); pair(20, '0.0'); pair(11, '1.0'); pair(21, '1.0');
      pair(12, cx.toFixed(4)); pair(22, cy.toFixed(4));
      pair(13, '0.0'); pair(23, '0.0'); pair(14, '1.0'); pair(24, '1.0');
      pair(15, '0.0'); pair(25, '0.0'); pair(16, '0.0'); pair(26, '0.0'); pair(36, '1.0');
      pair(17, '0.0'); pair(27, '0.0'); pair(37, '0.0');
      pair(40, vh.toFixed(4)); pair(41, '1.45'); pair(42, '50.0'); pair(43, '0.0'); pair(44, '0.0');
      pair(50, '0.0'); pair(51, '0.0'); pair(71, 0); pair(72, 100); pair(73, 1); pair(74, 1); pair(75, 0); pair(76, 0); pair(77, 0); pair(78, 0);
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LTYPE'); pair(70, 1);
      pair(0, 'LTYPE'); pair(2, 'CONTINUOUS'); pair(70, 64); pair(3, 'Solid line'); pair(72, 65); pair(73, 0); pair(40, '0.0');
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'LAYER'); pair(70, layerSet.size);
      for (const lyr of layerSet) {
        const col = lyr.includes('DIM') ? 4 : (lyr.includes('ANCHOR') || lyr.includes('STIRRUP') ? 6 : (lyr.includes('BEAM') ? 5 : 7));
        pair(0, 'LAYER'); pair(2, lyr); pair(70, 64); pair(62, col); pair(6, 'CONTINUOUS');
      }
      pair(0, 'ENDTAB');

      pair(0, 'TABLE'); pair(2, 'STYLE'); pair(70, 1);
      pair(0, 'STYLE'); pair(2, 'STANDARD'); pair(70, 0); pair(40, '0.0'); pair(41, '1.0'); pair(50, '0.0'); pair(71, 0); pair(42, '10.0'); pair(3, 'romans.shx'); pair(4, 'chineset.shx');
      pair(0, 'ENDTAB');
      pair(0, 'ENDSEC');

      pair(0, 'SECTION'); pair(2, 'BLOCKS'); pair(0, 'ENDSEC');
      pair(0, 'SECTION'); pair(2, 'ENTITIES');

      for (const e of entities) {
        const lyr = toAsciiLayer(e.layer);
        if (e.type === 'LINE' && isFinite(e.x1) && isFinite(e.y1) && isFinite(e.x2) && isFinite(e.y2)) {
          pair(0, 'LINE'); pair(8, lyr); pair(10, e.x1.toFixed(4)); pair(20, e.y1.toFixed(4)); pair(30, '0.0'); pair(11, e.x2.toFixed(4)); pair(21, e.y2.toFixed(4)); pair(31, '0.0');
        } else if (e.type === 'CIRCLE' && isFinite(e.cx) && isFinite(e.cy) && isFinite(e.r) && e.r > 0) {
          pair(0, 'CIRCLE'); pair(8, lyr); pair(10, e.cx.toFixed(4)); pair(20, e.cy.toFixed(4)); pair(30, '0.0'); pair(40, e.r.toFixed(4));
        } else if (e.type === 'TEXT') {
          const cleanStr = toCadAscii(e.str);
          if (!cleanStr || !isFinite(e.x) || !isFinite(e.y)) continue;
          const h = Math.max(2.5, e.size || 9);
          pair(0, 'TEXT'); pair(8, lyr); pair(10, e.x.toFixed(4)); pair(20, (e.y - h * 0.35).toFixed(4)); pair(30, '0.0'); pair(40, h.toFixed(2)); pair(1, cleanStr); pair(7, 'STANDARD');
        }
      }
      pair(0, 'ENDSEC'); pair(0, 'EOF');
      return lines.join('\r\n') + '\r\n';
    }

    function exportDXF() {
      renderAll();
      const dxf = buildStandardAutoCadDXF(dxfEntities);
      const blob = new Blob([dxf], { type: 'text/plain;charset=ascii' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const p = getParams();
      a.download = `固定框與框內植生工標準圖_0202-1_間距${p.S_clear_cm}_寬${p.W_beam_cm}cm.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function exportCSV() {
      const p = getParams();
      const rows = [
        [`固定框與框內植生工標準圖 (圖號 0202-1 / 014・框材間距=${p.S_clear_cm}cm・框材寬=${p.W_beam_cm}cm・框高=${p.H_beam_cm}cm・錨釘L=${p.L_anc_cm}cm) - 圖面標註數字顯式列式數量計算書`],
        ['工程項目名稱', '採用圖面標註數字之顯式計算式 (每 M² 基準)', '每 M² 數量', `全區數量(${p.A_tot_m2}M²)`, '單位'],
        [`混凝土連續框 (210混凝土, 寬${p.W_beam_cm}×高${p.H_beam_cm}cm)`, `'${p.formula_rc}`, p.q_rc_m2.toFixed(3), (p.q_rc_m2 * p.A_tot_m2).toFixed(2), 'M³'],
        [`混凝土固定框模板 (使用模板, 框高${p.H_beam_cm}cm)`, `'${p.formula_form}`, p.q_form_m2.toFixed(3), (p.q_form_m2 * p.A_tot_m2).toFixed(1), 'M²'],
        ['框內植生淨面積 (鋪網噴植/厚層客土/植生袋/砌石)', `'${p.formula_veg}`, p.q_veg_m2.toFixed(3), (p.q_veg_m2 * p.A_tot_m2).toFixed(1), 'M²'],
        [`框內客土/植生基材體積 (厚${p.t_soil_cm}cm 基準)`, `'${p.formula_soil}`, p.q_soil_m2.toFixed(3), (p.q_soil_m2 * p.A_tot_m2).toFixed(2), 'M³'],
        [`固定框雙向鋼筋與交點#6錨釘 (L=${p.L_anc_cm}cm)`, `'${p.formula_rebar}`, p.q_rebar_m2.toFixed(2), (p.q_rebar_m2 * p.A_tot_m2).toFixed(1), 'kg']
      ];

      const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `固定框與框內植生工顯式列式計算書_0202-1_間距${p.S_clear_cm}x寬${p.W_beam_cm}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function initInteractions() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        viewCam.isDragging = true;
        viewCam.dragStartX = e.clientX - viewCam.offsetX;
        viewCam.dragStartY = e.clientY - viewCam.offsetY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!viewCam.isDragging) return;
        viewCam.offsetX = e.clientX - viewCam.dragStartX;
        viewCam.offsetY = e.clientY - viewCam.dragStartY;
        renderAll();
      });

      window.addEventListener('mouseup', () => {
        viewCam.isDragging = false;
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
        viewCam.offsetX = mx - (mx - viewCam.offsetX) * (nextScale / viewCam.scale);
        viewCam.offsetY = my - (my - viewCam.offsetY) * (nextScale / viewCam.scale);
        viewCam.scale = nextScale;
        renderAll();
      }, { passive: false });

      window.addEventListener('resize', renderAll);
    }

    window.onload = function () {
      initInteractions();
      fitViewToScreen();
    };
  

  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }


  const STRIP = s => String(s).replace(/\s*[（(]\s*圖號[^）)]*[）)]/g, '').replace(/\s*[（(]\s*\d{4}-\d\s*[/／]\s*\d{3}\s*[）)]/g, '').replace(/\s*圖號\s*[：:]?\s*[0-9A-Za-z#\-／/ ]+/g, ' ');

  function params(R) { Object.keys(R || {}).forEach(k => { el('inp_' + k).value = String(R[k]); }); const p = getParams();  return p; }
  function run(R, OV) {
    O = []; const PAL = getPalette(), p = params(R); Object.assign(p, R || {}, OV || {});
    const bSec = drawSlopedSectionView(CTX, 15, 10, p, PAL), rx = bSec.rightX + 15, bPlan = drawSynthesizedPlanView(CTX, rx, 10, p, PAL), bT = drawOriginalDesignTableOnCanvas(CTX, rx + 15, bPlan.bottomY + 8, p, PAL); drawExplicitFormulaTableOnCanvas(CTX, 25, Math.max(bSec.bottomY, bT.bottomY) + 38, p, PAL);
    const sc = 1 / 1.0; return O.map(o => { const r = Object.assign({}, o); if (r.p) r.p = r.p.map(([x, y]) => [x * sc, y * sc]); if (r.x !== undefined) { r.x *= sc; r.y *= sc; } if (r.r) r.r *= sc; if (r.h) r.h *= sc; if (r.s !== undefined && r.k === 'T') r.s = STRIP(r.s); return r; });
  }
  return { run, params };
})();
TCO_D['pcf'] = (function () {

  let RR = null, O = [];
  const EL = {}, CTX = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ width: 0 })), set: (t, k, v) => { t[k] = v; return true; } });
  const el = id => EL[id] || (EL[id] = { value: '', textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, getContext: () => CTX, parentElement: { getBoundingClientRect: () => ({ width: 100, height: 100 }) } });
  const document = { getElementById: el, querySelectorAll: () => [], querySelector: () => null, createElement: () => ({ click() {}, style: {} }), body: { appendChild() {}, removeChild() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false } }, documentElement: { classList: { contains: () => false, add() {}, remove() {}, toggle() {} } }, addEventListener() {} };
  const window = { addEventListener() {}, devicePixelRatio: 1, matchMedia: () => ({ matches: false, addEventListener() {} }) };


    // =========================================================================
    // 1. ORIGINAL DXF BASELINE CONSTANTS & GLOBAL STATE (PURE ASCII IDENTIFIERS)
    // =========================================================================
    const ORIG_PRECAST_FRAME = {
      L_bar_cm: 100,
      W_bar_cm: 10,
      H_bar_cm: 10,
      slope_deg: 35,
      L_anc_cm: 100,
      L_sub_cm: 70,
      t_soil_cm: 10,
      bags_per_cell: 6,
      fill_mode: 'ALL_MODES',
      N_cols: 4,
      N_rows: 3,
      A_tot_m2: 100.0
    };

    let currentView = 'ALL'; // 'ALL', 'PLAN_SEC', 'JOINT_DETAIL', 'SPEC'
    let showGhost = false;
    let isDarkTheme = true;

    // Per-column or per-cell custom overrides when in 'ALL_MODES' (Interactive Cell Clicking!)
    let cellTypeMap = {}; // key: `${r}_${c}` -> 'STONE_DRAIN' | 'VEG_BAGS' | 'SOIL_GRASS'
    let clickableCells = []; // Screen-space bounding boxes of plan cells for click hit-testing

    let viewCam = {
      scale: 0.68,
      offsetX: 24,
      offsetY: 14,
      isDragging: false,
      dragStartX: 0,
      dragStartY: 0,
      movedDuringDrag: false
    };

    let dxfEntities = [];

    function getCellType(r, c, fill_mode) {
      if (fill_mode !== 'ALL_MODES') return fill_mode;
      const key = `${r}_${c}`;
      if (cellTypeMap[key]) return cellTypeMap[key];
      if (c === 0) return 'STONE_DRAIN';
      if (c === 1) return 'VEG_BAGS';
      return 'SOIL_GRASS';
    }

    // =========================================================================
    // 2. PARAMETER READER & EXPLICIT FIGURE-NUMBER FORMULA ENGINE
    // =========================================================================
    function getParams() {
      const num = (id, def) => {
        const el = document.getElementById(id);
        if (!el) return def;
        const v = parseFloat(el.value);
        return isNaN(v) ? def : v;
      };
      const str = (id, def) => {
        const el = document.getElementById(id);
        return el ? el.value : def;
      };

      const L_bar_cm = Math.max(80, Math.min(200, Math.round(num('inp_L_bar_cm', 100))));
      const W_bar_cm = Math.max(8, Math.min(30, Math.round(num('inp_W_bar_cm', 10))));
      const H_bar_cm = Math.max(8, Math.min(30, Math.round(num('inp_H_bar_cm', 10))));
      const slope_deg = Math.max(15, Math.min(45, Math.round(num('inp_slope_deg', 35))));
      const L_anc_cm = Math.max(50, Math.min(200, Math.round(num('inp_L_anc_cm', 100))));
      const L_sub_cm = Math.max(40, Math.min(150, Math.round(num('inp_L_sub_cm', 70))));
      const t_soil_cm = Math.max(5, Math.min(30, Math.round(num('inp_t_soil_cm', 10))));
      const bags_per_cell = Math.max(4, Math.min(16, Math.round(num('inp_bags_per_cell', 6))));
      const fill_mode = str('inp_fill_mode', 'ALL_MODES');
      const N_cols = Math.max(2, Math.min(8, Math.round(num('inp_N_cols', 4))));
      const N_rows = Math.max(2, Math.min(6, Math.round(num('inp_N_rows', 3))));
      const A_tot_m2 = Math.max(10.0, Math.min(2000.0, num('inp_A_tot_m2', 100.0)));

      // Count proportion of each fill type across the N_rows * N_cols grid
      let cntStone = 0, cntBag = 0, cntSoil = 0;
      const totGridCells = N_rows * N_cols;
      for (let r = 0; r < N_rows; r++) {
        for (let c = 0; c < N_cols; c++) {
          const ct = getCellType(r, c, fill_mode);
          if (ct === 'STONE_DRAIN') cntStone++;
          else if (ct === 'VEG_BAGS') cntBag++;
          else cntSoil++;
        }
      }
      const ratioStone = cntStone / totGridCells;
      const ratioBag = cntBag / totGridCells;
      const ratioSoil = cntSoil / totGridCells;

      const p = {
        L_bar_cm,
        W_bar_cm,
        H_bar_cm,
        slope_deg,
        L_anc_cm,
        L_sub_cm,
        t_soil_cm,
        bags_per_cell,
        fill_mode,
        N_cols,
        N_rows,
        A_tot_m2,
        cntStone,
        cntBag,
        cntSoil,
        totGridCells,
        ratioStone,
        ratioBag,
        ratioSoil
      };

      const Lbar_m = +(L_bar_cm / 100).toFixed(2);     // 1.00m
      const Wbar_m = +(W_bar_cm / 100).toFixed(2);     // 0.10m
      const Hbar_m = +(H_bar_cm / 100).toFixed(2);     // 0.10m
      const pitch_m = +(Lbar_m + Wbar_m).toFixed(2);   // 1.00 + 0.10 = 1.10m center-to-center pitch per cell
      const Lanc_m = +(L_anc_cm / 100).toFixed(2);     // 1.00m
      const Lsub_m = +(L_sub_cm / 100).toFixed(2);     // 0.70m
      const tsoil_m = +(t_soil_cm / 100).toFixed(2);   // 0.10m

      // Single Grid Module Area A_mod = (L_bar + W_bar)^2 (e.g. (1.00 + 0.10)^2 = 1.21 M2/格)
      p.A_mod_m2 = +(pitch_m * pitch_m).toFixed(3);

      // 1. 預鑄水泥框條支數 (每格包含縱橫各 1 支，共 2 支/格):
      p.q_bars_m2 = +(2 / p.A_mod_m2).toFixed(2);
      p.formula_bars = `每格雙向2支框條 / 單格模數面積[(${Lbar_m.toFixed(2)}+${Wbar_m.toFixed(2)})² = ${p.A_mod_m2.toFixed(2)}M²/格]`;

      // 2. 預鑄水泥框條混凝土體積 (210kgf/cm², 單支體積 = L_bar * W_bar * H_bar):
      const singleBarVol_m3 = +(Lbar_m * Wbar_m * Hbar_m).toFixed(4); // 1.00 * 0.10 * 0.10 = 0.0100 M3/支
      p.q_rc_m2 = +((2 * singleBarVol_m3) / p.A_mod_m2).toFixed(3);
      p.formula_rc = `[每格2支 * 單支體積(長${Lbar_m.toFixed(2)}*寬${Wbar_m.toFixed(2)}*高${Hbar_m.toFixed(2)}=${singleBarVol_m3.toFixed(3)}M³)] / ${p.A_mod_m2.toFixed(2)}M²`;

      // 3. 框內淨面積比:
      const netCellArea_m2 = +(Lbar_m * Lbar_m).toFixed(2); // 1.00 * 1.00 = 1.00 M2/格
      p.q_veg_m2 = +(netCellArea_m2 / p.A_mod_m2).toFixed(3);
      p.formula_veg = `框內淨面積[長(${Lbar_m.toFixed(2)}m)² = ${netCellArea_m2.toFixed(2)}M²/格] / 單格模數面積(${p.A_mod_m2.toFixed(2)}M²/格)`;

      // 4A. 緩坡客土植草體積 (<35°緩坡):
      p.q_soil_m2 = +(p.q_veg_m2 * tsoil_m * ratioSoil).toFixed(3);
      p.formula_soil = ratioSoil === 1
        ? `框內淨面積比(${p.q_veg_m2.toFixed(3)}M²/M²) * 客土厚(${tsoil_m.toFixed(2)}m)`
        : `緩坡客土格數比(${cntSoil}/${totGridCells}格) * 淨面積比(${p.q_veg_m2.toFixed(3)}) * 客土厚(${tsoil_m.toFixed(2)}m)`;

      // 4B. 框內植生袋(土壤袋)客土植生數量 (35°~45°邊坡, 袋/M²):
      p.q_bags_m2 = +((bags_per_cell / p.A_mod_m2) * ratioBag).toFixed(2);
      p.formula_bags = ratioBag === 1
        ? `每格鋪設 ${bags_per_cell}袋 / 單格模數面積(${p.A_mod_m2.toFixed(2)}M²/格)`
        : `植生袋格數比(${cntBag}/${totGridCells}格) * [每格 ${bags_per_cell}袋 / 單格面積(${p.A_mod_m2.toFixed(2)}M²)]`;

      // 4C. 框內砌石(塊石)處理體積 (地下水或滲透水坡面, M³/M²):
      p.q_stone_m2 = +(p.q_veg_m2 * tsoil_m * ratioStone).toFixed(3);
      p.formula_stone = ratioStone === 1
        ? `框內淨面積比(${p.q_veg_m2.toFixed(3)}M²/M²) * 砌石厚(${tsoil_m.toFixed(2)}m)`
        : `塊石格數比(${cntStone}/${totGridCells}格) * 淨面積比(${p.q_veg_m2.toFixed(3)}) * 砌石厚(${tsoil_m.toFixed(2)}m)`;

      // 5. 十字接點 #6 主錨釘 (L=100cm)、#5 副錨釘 (L=70cm，主要於植生袋/加強格施作)、預鑄框條內 #3 主筋與預埋 #12 鐵絲:
      const barRebarKg = 2 * (2 * Lbar_m * 0.559 + 0.35);
      const mainAncKg = (Lanc_m + 0.15) * 2.240;
      const subAncKg = (Lsub_m + 0.12) * 1.553 * (ratioBag > 0 ? Math.max(0.5, ratioBag) : 1.0);
      p.q_rebar_cell_kg = +(barRebarKg + mainAncKg + subAncKg).toFixed(2);
      p.q_rebar_m2 = +(p.q_rebar_cell_kg / p.A_mod_m2).toFixed(2);
      p.formula_rebar = `[框條內筋與預埋#12鐵絲(${barRebarKg.toFixed(2)}kg) + 接點#6主錨釘(L=${Lanc_m.toFixed(2)}m=${mainAncKg.toFixed(2)}kg) + #5副錨釘(L=${Lsub_m.toFixed(2)}m=${subAncKg.toFixed(2)}kg)] / ${p.A_mod_m2.toFixed(2)}M²`;

      return p;
    }

    // =========================================================================
    // 3. CAD PRIMITIVES & DXF RECORDING ENGINE
    // =========================================================================
    function getPalette() {
      if (isDarkTheme) {
        return {
          bg: '#0b1120',
          primaryLine: '#f8fafc',
          secondaryLine: '#94a3b8',
          sectionCyan: '#22d3ee',
          rebarMagenta: '#e879f9',
          wireYellow: '#facc15',
          grassGreen: '#4ade80',
          stoneOrange: '#fb923c',
          stoneFill: 'rgba(249, 115, 22, 0.22)',
          bagFill: 'rgba(148, 163, 184, 0.24)',
          concFill: 'rgba(56, 189, 248, 0.22)',
          dimLine: '#22d3ee',
          dimText: '#67e8f9',
          leaderLine: '#22d3ee',
          textMain: '#f8fafc',
          textSub: '#cbd5e1',
          titleCyan: '#22d3ee',
          ghostLine: 'rgba(244, 63, 94, 0.38)',
          tableBorder: '#64748b',
          tableHeaderBg: 'rgba(30, 41, 59, 0.90)'
        };
      } else {
        return {
          bg: '#ffffff',
          primaryLine: '#0f172a',
          secondaryLine: '#475569',
          sectionCyan: '#0284c7',
          rebarMagenta: '#a21caf',
          wireYellow: '#b45309',
          grassGreen: '#15803d',
          stoneOrange: '#c2410c',
          stoneFill: 'rgba(253, 186, 116, 0.35)',
          bagFill: 'rgba(203, 213, 225, 0.45)',
          concFill: 'rgba(2, 132, 199, 0.18)',
          dimLine: '#0284c7',
          dimText: '#0f172a',
          leaderLine: '#0369a1',
          textMain: '#0f172a',
          textSub: '#334155',
          titleCyan: '#0369a1',
          ghostLine: 'rgba(225, 29, 72, 0.38)',
          tableBorder: '#1e293b',
          tableHeaderBg: 'rgba(241, 245, 249, 0.95)'
        };
      }
    }

    function cadLine(ctx, x1, y1, x2, y2, color, width = 1.35, dash = [], layer = '設計線') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'LINE', x1, y1: -y1, x2, y2: -y2, layer });
    }

    function cadPoly(ctx, pts, color, width = 1.45, close = true, fill = null, dash = [], layer = '設計線') {
      if (!pts || pts.length < 2) return;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i][0], pts[i][1]);
      }
      if (close) ctx.closePath();
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();

      for (let i = 0; i < pts.length - 1; i++) {
        dxfEntities.push({
          type: 'LINE',
          x1: pts[i][0], y1: -pts[i][1],
          x2: pts[i + 1][0], y2: -pts[i + 1][1],
          layer
        });
      }
      if (close) {
        const last = pts[pts.length - 1];
        dxfEntities.push({
          type: 'LINE',
          x1: last[0], y1: -last[1],
          x2: pts[0][0], y2: -pts[0][1],
          layer
        });
      }
    }

    function cadCircle(ctx, cx, cy, r, color, width = 1.25, fill = null, dash = [], layer = '設計線') {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
      }
      ctx.stroke();
      ctx.restore();
      dxfEntities.push({ type: 'CIRCLE', cx, cy: -cy, r, layer });
    }

    function cadText(ctx, str, x, y, size = 12, color = '#f8fafc', align = 'left', weight = 'normal', angleDeg = 0, layer = '文字') {
      ctx.save();
      ctx.translate(x, y);
      if (angleDeg !== 0) ctx.rotate((angleDeg * Math.PI) / 180);
      ctx.font = `${weight} ${size}px "Inter", "Microsoft JhengHei", serif`;
      ctx.fillStyle = color;
      ctx.textAlign = align;
      ctx.textBaseline = 'middle';
      ctx.fillText(str, 0, 0);
      ctx.restore();
      dxfEntities.push({ type: 'TEXT', str: String(str), x, y: -y, size: size * 0.75, layer });
    }

    function cadLeaderDot(ctx, tx, ty, kx, ky, ex, ey, lines, pal, fontSize = 11.0, useDot = true) {
      cadLine(ctx, tx, ty, kx, ky, pal.leaderLine, 1.15, [], '標註');
      if (Math.hypot(ex - kx, ey - ky) > 1) {
        cadLine(ctx, kx, ky, ex, ey, pal.leaderLine, 1.15, [], '標註');
      }
      if (useDot) {
        cadCircle(ctx, tx, ty, 2.2, pal.leaderLine, 1.0, pal.leaderLine, [], '標註');
      } else {
        const dx = tx - kx, dy = ty - ky;
        const L = Math.hypot(dx, dy) || 1;
        const ux = dx / L, uy = dy / L;
        const nx = -uy, ny = ux;
        ctx.save();
        ctx.fillStyle = pal.leaderLine;
        ctx.beginPath();
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - ux * 7 + nx * 2.2, ty - uy * 7 + ny * 2.2);
        ctx.lineTo(tx - ux * 7 - nx * 2.2, ty - uy * 7 - ny * 2.2);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      const align = ex >= kx ? 'left' : 'right';
      const pad = ex >= kx ? 6 : -6;
      const arr = Array.isArray(lines) ? lines : [lines];
      arr.forEach((ln, idx) => {
        const yOff = (idx - (arr.length - 1) / 2) * (fontSize + 4);
        cadText(ctx, ln, ex + pad, ey + yOff, fontSize, pal.titleCyan, align, '600', 0, '文字');
      });
    }

    // CAD Linear Dimension matching DXF `100` / `M_100` DimStyle (`_Dot` or `_OBLIQUE`)
    function cadDim(ctx, x1, y1, x2, y2, offset, labelStr, pal, fontSize = 11.0, useDot = false) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      if (L < 1e-3) return;
      const ux = dx / L, uy = dy / L;
      const sign = offset >= 0 ? 1 : -1;
      const nx = -uy * sign, ny = ux * sign;
      const absOff = Math.abs(offset);
      const gap = 4.0;
      const extOver = 4.5;

      const sx1 = x1 + nx * gap, sy1 = y1 + ny * gap;
      const ex1 = x1 + nx * (absOff + extOver), ey1 = y1 + ny * (absOff + extOver);
      const sx2 = x2 + nx * gap, sy2 = y2 + ny * gap;
      const ex2 = x2 + nx * (absOff + extOver), ey2 = y2 + ny * (absOff + extOver);

      const dx1 = x1 + nx * absOff, dy1 = y1 + ny * absOff;
      const dx2 = x2 + nx * absOff, dy2 = y2 + ny * absOff;

      if (absOff > 3) {
        cadLine(ctx, sx1, sy1, ex1, ey1, pal.dimLine, 0.9, [], 'dim');
        cadLine(ctx, sx2, sy2, ex2, ey2, pal.dimLine, 0.9, [], 'dim');
      }

      const mx = (dx1 + dx2) / 2, my = (dy1 + dy2) / 2;
      const textGap = Math.max(String(labelStr).length * fontSize * 0.60 + 6, 18);

      if (L > textGap + 10) {
        cadLine(ctx, dx1, dy1, mx - ux * (textGap / 2), my - uy * (textGap / 2), pal.dimLine, 1.0, [], 'dim');
        cadLine(ctx, mx + ux * (textGap / 2), my + uy * (textGap / 2), dx2, dy2, pal.dimLine, 1.0, [], 'dim');
      } else {
        cadLine(ctx, dx1, dy1, dx2, dy2, pal.dimLine, 1.0, [], 'dim');
      }

      if (useDot) {
        cadCircle(ctx, dx1, dy1, 2.0, pal.dimLine, 1.0, pal.dimLine, [], 'dim');
        cadCircle(ctx, dx2, dy2, 2.0, pal.dimLine, 1.0, pal.dimLine, [], 'dim');
      } else {
        const aL = Math.min(5.5, L * 0.25), aW = 1.8;
        ctx.save();
        ctx.fillStyle = pal.dimLine;
        ctx.beginPath();
        ctx.moveTo(dx1, dy1);
        ctx.lineTo(dx1 + ux * aL + nx * aW, dy1 + uy * aL + ny * aW);
        ctx.lineTo(dx1 + ux * aL - nx * aW, dy1 + uy * aL - ny * aW);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(dx2, dy2);
        ctx.lineTo(dx2 - ux * aL + nx * aW, dy2 - uy * aL + ny * aW);
        ctx.lineTo(dx2 - ux * aL - nx * aW, dy2 - uy * aL - ny * aW);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      if (angle > 90) angle -= 180;
      if (angle < -90) angle += 180;
      cadText(ctx, labelStr, mx, my - 2, fontSize, pal.dimText, 'center', '600', angle, 'dim');
    }

    function drawDoubleUnderlineTitle(ctx, titleStr, cx, cy, pal, fontSize = 14.5) {
      cadText(ctx, titleStr, cx, cy, fontSize, pal.titleCyan, 'center', '700');
      const halfW = Math.max(45, titleStr.length * fontSize * 0.52);
      cadLine(ctx, cx - halfW, cy + 9, cx + halfW, cy + 9, pal.titleCyan, 1.4);
      cadLine(ctx, cx - halfW, cy + 12.5, cx + halfW, cy + 12.5, pal.titleCyan, 1.0);
    }

    // Helper: Draw DXF Anonymous Hatch Pattern (`*X10 ~ *X14` in `BLOCKS`: Crushed StoneTriangles + Soil Stipple Dots)
    function drawDxfAggregateHatch(ctx, x, y, w, h, pal) {
      const stepX = 18, stepY = 16;
      for (let py = y + 6; py < y + h - 4; py += stepY) {
        for (let px = x + 6; px < x + w - 4; px += stepX) {
          const jx = px + ((Math.round(py) * 3) % 5);
          const jy = py + ((Math.round(px) * 7) % 4);
          // Small triangular stone chip (matching `3B09B..3B0A3` in `*X10`)
          cadPoly(ctx, [
            [jx, jy],
            [jx + 3.8, jy - 2.2],
            [jx + 2.2, jy + 2.6]
          ], pal.sectionCyan, 0.85, true, null, [], '剖面線');
          // Zero-length stipple dot (matching `3B079..3B09A` in `*X10`)
          cadCircle(ctx, jx + 7.5, jy - 1.2, 0.75, pal.secondaryLine, 0.75, pal.secondaryLine, [], '剖面線');
        }
      }
    }

    // Helper: Draw Grass Tuft Symbol (matching layer `03` green vegetation in DXF)
    function drawGrassTuft(ctx, cx, cy, pal) {
      cadLine(ctx, cx - 5, cy + 3, cx + 5, cy + 3, pal.grassGreen, 1.05, [], '03');
      cadLine(ctx, cx, cy + 3, cx, cy - 5.5, pal.grassGreen, 1.1, [], '03');
      cadLine(ctx, cx - 2.8, cy + 3, cx - 4.8, cy - 3.8, pal.grassGreen, 1.05, [], '03');
      cadLine(ctx, cx + 2.8, cy + 3, cx + 4.8, cy - 3.8, pal.grassGreen, 1.05, [], '03');
    }

    // =========================================================================
    // 4. VIEW 1 & 2 (LEFT COLUMN):
    //    - 上：預鑄混凝土格框護坡【平面配置圖】 (N_cols × N_rows 格，長 L_bar=100cm，寬 W_bar=10cm)
    //    - 下 (1:1 垂直對齊)：A-A 坡面剖面詳圖 (展示預鑄水泥框條 10×10cm、接點 #12 鐵絲與 #6 錨釘 L=100cm、
    //                         框內 10cm 客土植草 / 植生袋 / 湧水處砌石，並剔除 `地面線` 自然地形延伸段)
    // =========================================================================
    function drawPlanAndSectionViews(ctx, ox, topY, p, pal) {
      const nCols = p.N_cols;
      const nRows = p.N_rows;

      // Scale so N_cols cells fit cleanly while keeping 1:1 alignment with A-A Section below
      const cellSpanPx = Math.min(92, Math.max(64, Math.round(340 / nCols)));
      const barW_px = Math.max(10, Math.round(cellSpanPx * (p.W_bar_cm / p.L_bar_cm)));
      const pitchPx = cellSpanPx + barW_px;

      const x0 = ox + 75;
      const yPlan0 = topY + 48;
      const totPlanW = nCols * pitchPx + barW_px;
      const totPlanH = nRows * pitchPx + barW_px;

      // 0) Ghost Baseline (Original 4x3 Grid, 100x10cm)
      if (showGhost) {
        cadPoly(ctx, [
          [x0 - 3, yPlan0 - 3],
          [x0 + totPlanW + 3, yPlan0 - 3],
          [x0 + totPlanW + 3, yPlan0 + totPlanH + 3],
          [x0 - 3, yPlan0 + totPlanH + 3]
        ], pal.ghostLine, 1.0, true, null, [4, 4], '輔助線');
      }

      // 1) Draw Precast Concrete Grid Frame Bars (`設計線` in DXF)
      //    Outer frame boundary
      cadPoly(ctx, [
        [x0, yPlan0],
        [x0 + totPlanW, yPlan0],
        [x0 + totPlanW, yPlan0 + totPlanH],
        [x0, yPlan0 + totPlanH]
      ], pal.primaryLine, 1.65, true, pal.concFill, [], '設計線');

      // 2) Draw Each Interior Cell (r, c) with its Selected In-Frame Treatment & Record Clickable Bounds
      clickableCells = [];
      for (let r = 0; r < nRows; r++) {
        for (let c = 0; c < nCols; c++) {
          const cx0 = x0 + barW_px + c * pitchPx;
          const cy0 = yPlan0 + barW_px + r * pitchPx;

          clickableCells.push({
            r, c,
            x: cx0, y: cy0,
            w: cellSpanPx, h: cellSpanPx
          });

          // Inner cell cutout
          cadPoly(ctx, [
            [cx0, cy0],
            [cx0 + cellSpanPx, cy0],
            [cx0 + cellSpanPx, cy0 + cellSpanPx],
            [cx0, cy0 + cellSpanPx]
          ], pal.primaryLine, 1.4, true, '#0b1120', [], '設計線');

          const cellType = getCellType(r, c, p.fill_mode);

          if (cellType === 'STONE_DRAIN') {
            // 地下水或滲透水坡面：框內砌石處理
            const nS = 3;
            const stStep = cellSpanPx / nS;
            for (let sr = 0; sr < nS; sr++) {
              for (let sc = 0; sc < nS; sc++) {
                const sx = cx0 + (sc + 0.5) * stStep;
                const sy = cy0 + (sr + 0.5) * stStep;
                cadCircle(ctx, sx, sy, stStep * 0.39, pal.stoneOrange, 1.15, pal.stoneFill, [], '剖面線');
              }
            }
            cadText(ctx, '塊石', cx0 + cellSpanPx - 16, cy0 + 10, 9.2, pal.stoneOrange, 'center', '700', 0, '文字');
          } else if (cellType === 'VEG_BAGS') {
            // 坡度 > 35°：土壤袋(植生袋)客土植生
            const nBC = 2;
            const nBR = Math.max(2, Math.round(p.bags_per_cell / 2));
            const bw = (cellSpanPx - 6) / nBC;
            const bh = (cellSpanPx - 6) / nBR;
            for (let br = 0; br < nBR; br++) {
              for (let bc = 0; bc < nBC; bc++) {
                const bx = cx0 + 3 + bc * bw + 1.5;
                const by = cy0 + 3 + br * bh + 1.5;
                cadPoly(ctx, [
                  [bx, by],
                  [bx + bw - 3, by],
                  [bx + bw - 3, by + bh - 3],
                  [bx, by + bh - 3]
                ], pal.secondaryLine, 1.05, true, pal.bagFill, [], '設計線(細)');
                drawGrassTuft(ctx, bx + (bw - 3) / 2, by + (bh - 3) / 2 + 1, pal);
              }
            }
            cadText(ctx, '植生袋', cx0 + cellSpanPx - 18, cy0 + 10, 9.2, pal.sectionCyan, 'center', '700', 0, '文字');
          } else {
            // 坡度緩於 35°：客土厚 10cm 壓實整平後植草 (`*X10~*X14` aggregate + `03` grass tufts)
            drawDxfAggregateHatch(ctx, cx0 + 2, cy0 + 2, cellSpanPx - 4, cellSpanPx - 4, pal);
            drawGrassTuft(ctx, cx0 + cellSpanPx * 0.32, cy0 + cellSpanPx * 0.35, pal);
            drawGrassTuft(ctx, cx0 + cellSpanPx * 0.68, cy0 + cellSpanPx * 0.35, pal);
            drawGrassTuft(ctx, cx0 + cellSpanPx * 0.50, cy0 + cellSpanPx * 0.70, pal);
            cadText(ctx, '緩坡客土', cx0 + cellSpanPx - 22, cy0 + 10, 9.2, pal.grassGreen, 'center', '700', 0, '文字');
          }
        }
      }

      // 3) Draw Joint Lines, Pre-embedded #12 Wire Ties & #6 Anchor Pins (`SS` / `s` / `s1` blocks) at Every Intersection!
      let jointCalloutPt = [x0 + barW_px / 2 + pitchPx, yPlan0 + barW_px / 2 + pitchPx];
      for (let r = 0; r <= nRows; r++) {
        for (let c = 0; c <= nCols; c++) {
          const jx = x0 + barW_px / 2 + c * pitchPx;
          const jy = yPlan0 + barW_px / 2 + r * pitchPx;

          // Joint square boundary between individual precast bars
          const hw = barW_px / 2;
          cadPoly(ctx, [
            [jx - hw, jy - hw],
            [jx + hw, jy - hw],
            [jx + hw, jy + hw],
            [jx - hw, jy + hw]
          ], pal.secondaryLine, 0.9, true, 'rgba(15, 23, 42, 0.85)', [], '設計線(細)');

          // #12 Iron Wire diagonal cross-tie (`#12鐵絲連接`) + center #6 Anchor Pin (`06` magenta)
          cadLine(ctx, jx - hw * 0.75, jy - hw * 0.75, jx + hw * 0.75, jy + hw * 0.75, pal.wireYellow, 1.0, [], '設計線(細)');
          cadLine(ctx, jx - hw * 0.75, jy + hw * 0.75, jx + hw * 0.75, jy - hw * 0.75, pal.wireYellow, 1.0, [], '設計線(細)');
          cadCircle(ctx, jx, jy, 2.5, pal.rebarMagenta, 1.2, pal.rebarMagenta, [], '06');

          if (r === 1 && c === nCols - 1) {
            jointCalloutPt = [jx, jy];
          }
        }
      }

      // Dashed Detail Circle around Joint (r=1, c=nCols-1) pointing to Right Joint Detail
      cadCircle(ctx, jointCalloutPt[0], jointCalloutPt[1], barW_px * 1.35, pal.wireYellow, 1.3, null, [5, 3], '標註');
      cadLeaderDot(
        ctx,
        jointCalloutPt[0] + barW_px, jointCalloutPt[1] - barW_px * 0.8,
        x0 + totPlanW + 18, jointCalloutPt[1] - 24,
        x0 + totPlanW + 30, jointCalloutPt[1] - 24,
        ['詳接點錨釘大樣圖', '(#12鐵絲+#6錨釘)'],
        pal, 10.5, false
      );

      // Section Cut Line A-A across Plan View
      const yCutAA = yPlan0 + barW_px + pitchPx * 1.5;
      cadLine(ctx, x0 - 22, yCutAA, x0 + totPlanW + 22, yCutAA, pal.dimLine, 1.15, [10, 4, 2, 4], '剖面線');
      cadText(ctx, 'A', x0 - 30, yCutAA, 12, pal.titleCyan, 'center', '700');
      cadText(ctx, 'A', x0 + totPlanW + 30, yCutAA, 12, pal.titleCyan, 'center', '700');

      // Dimensions on Plan View (`*D15` L_bar=100cm, `*D16` W_bar=10cm)
      for (let c = 0; c < nCols; c++) {
        const cxL = x0 + barW_px + c * pitchPx;
        cadDim(ctx, cxL, yPlan0, cxL + cellSpanPx, yPlan0, -22, `${p.L_bar_cm}`, pal, 10.5, true);
      }
      cadDim(ctx, x0, yPlan0, x0 + barW_px, yPlan0, -22, `${p.W_bar_cm}`, pal, 10.0, true);
      cadDim(ctx, x0, yPlan0 + barW_px, x0, yPlan0 + barW_px + cellSpanPx, -26, `${p.L_bar_cm}cm`, pal, 10.5, true);

      const planTitleY = yPlan0 + totPlanH + 28;
      drawDoubleUnderlineTitle(ctx, '預鑄混凝土格框護坡 平面配置圖 (1:1對齊)', x0 + totPlanW / 2, planTitleY, pal, 14.5);

      // =====================================================================
      // PART B: A-A 坡面剖面詳圖 (1:1 HORIZONTALLY ALIGNED BELOW PLAN VIEW!)
      //         Shows the precast bars (10x10cm), #6 anchor pins (L=100cm),
      //         #5 auxiliary pins (L=70cm), and 10cm topsoil / bags / stones!
      //         (Outer `地面線` natural terrain extensions are 100% STRIPPED!)
      // =====================================================================
      const ySecTop = planTitleY + 62;
      const hBarPx = Math.max(18, Math.round(barW_px * (p.H_bar_cm / p.W_bar_cm) * 1.45));
      const tSoilPx = Math.max(18, Math.round(hBarPx * (p.t_soil_cm / p.H_bar_cm)));
      const lenAncPx = Math.min(82, Math.round(p.L_anc_cm * 0.72));
      const lenSubPx = Math.min(58, Math.round(p.L_sub_cm * 0.72));

      const ySlopeBase = ySecTop + hBarPx;

      // 1:1 Vertical Alignment Guides between Plan View and A-A Section View
      for (let c = 0; c <= nCols; c++) {
        const gx = x0 + barW_px / 2 + c * pitchPx;
        cadLine(ctx, gx, yPlan0 + totPlanH + 4, gx, ySecTop - 16, pal.secondaryLine, 0.8, [4, 4], '輔助線');
      }

      // 1) Prepared Smooth Slope Baseline (`坡面整修平順，使框條與坡面密切接合`)
      cadLine(ctx, x0 - 12, ySlopeBase, x0 + totPlanW + 12, ySlopeBase, pal.primaryLine, 1.5, [], '設計線');

      // 2) Draw Each Precast Concrete Bar in Cross-Section (at c = 0 .. nCols) + #6 Anchor Pin (`L=100cm`)
      for (let c = 0; c <= nCols; c++) {
        const bx0 = x0 + c * pitchPx;
        const bxMid = bx0 + barW_px / 2;

        // Precast concrete bar cross-section (width W_bar_cm x height H_bar_cm)
        cadPoly(ctx, [
          [bx0, ySecTop],
          [bx0 + barW_px, ySecTop],
          [bx0 + barW_px, ySlopeBase],
          [bx0, ySlopeBase]
        ], pal.primaryLine, 1.55, true, pal.concFill, [], '設計線');

        // 2 internal #3 longitudinal rebar dots inside the 10x10cm precast bar
        cadCircle(ctx, bxMid, ySecTop + hBarPx * 0.32, 1.6, pal.rebarMagenta, 1.0, pal.rebarMagenta, [], '06');
        cadCircle(ctx, bxMid, ySecTop + hBarPx * 0.68, 1.6, pal.rebarMagenta, 1.0, pal.rebarMagenta, [], '06');

        // #6 Main Anchor Pin (`#6鋼筋(直徑1.9cm)，長100cm`) driven through the joint into the slope!
        const yAncTop = ySecTop - 5;
        const yAncBot = ySlopeBase + lenAncPx;
        cadLine(ctx, bxMid, yAncTop, bxMid, yAncBot, pal.rebarMagenta, 1.65, [], '06');
        // Top hook/cap & #12 wire tie wrap around top of joint
        cadPoly(ctx, [
          [bxMid - 4, yAncTop + 3],
          [bxMid - 4, yAncTop],
          [bxMid + 4, yAncTop],
          [bxMid + 4, yAncTop + 3]
        ], pal.wireYellow, 1.3, false, null, [], '設計線(細)');
      }

      // 3) Draw In-Frame Fill & #5 Auxiliary Anchor Pins (`副錨釘 #5鋼筋 長70cm`) in Each Bay (c = 0 .. nCols - 1)
      //    Matches row r = 1 along Section Cut A-A!
      const secRowIdx = Math.min(nRows - 1, 1);
      for (let c = 0; c < nCols; c++) {
        const cx0 = x0 + barW_px + c * pitchPx;
        const cxMid = cx0 + cellSpanPx / 2;
        const yFillTop = ySlopeBase - tSoilPx;

        const bayMode = getCellType(secRowIdx, c, p.fill_mode);

        if (bayMode === 'STONE_DRAIN') {
          // 湧水區框內砌石處理
          const nSt = 5;
          const stW = cellSpanPx / nSt;
          for (let i = 0; i < nSt; i++) {
            const sx = cx0 + (i + 0.5) * stW;
            const sy = (yFillTop + ySlopeBase) / 2;
            cadCircle(ctx, sx, sy, Math.min(stW * 0.44, tSoilPx * 0.46), pal.stoneOrange, 1.25, pal.stoneFill, [], '剖面線');
          }
        } else if (bayMode === 'VEG_BAGS') {
          // 土壤袋(植生袋)客土植生 + 副錨釘 (#5鋼筋 L=70cm)
          const nBags = 4;
          const bagW = (cellSpanPx - 4) / nBags;
          for (let i = 0; i < nBags; i++) {
            const bx = cx0 + 2 + i * bagW;
            cadPoly(ctx, [
              [bx + 1, yFillTop + 1],
              [bx + bagW - 1, yFillTop + 1],
              [bx + bagW - 1, ySlopeBase - 1],
              [bx + 1, ySlopeBase - 1]
            ], pal.primaryLine, 1.15, true, pal.bagFill, [], '設計線(細)');
            drawGrassTuft(ctx, bx + bagW / 2, yFillTop, pal);
          }
          // Auxiliary #5 Pin at bay center (`副錨釘 #5鋼筋 長70cm`)
          cadLine(ctx, cxMid, yFillTop - 3, cxMid, ySlopeBase + lenSubPx, pal.wireYellow, 1.35, [5, 3], '06');
        } else {
          // 客土於水泥框條內，厚度約 10cm，壓實整平後植草 (`*X10~*X14` hatch + grass)
          cadPoly(ctx, [
            [cx0, yFillTop],
            [cx0 + cellSpanPx, yFillTop],
            [cx0 + cellSpanPx, ySlopeBase],
            [cx0, ySlopeBase]
          ], pal.sectionCyan, 1.15, true, 'rgba(34, 197, 94, 0.10)', [], '剖面線');
          drawDxfAggregateHatch(ctx, cx0 + 2, yFillTop + 2, cellSpanPx - 4, tSoilPx - 3, pal);
          for (let gx = cx0 + 14; gx < cx0 + cellSpanPx - 10; gx += 22) {
            drawGrassTuft(ctx, gx, yFillTop, pal);
          }
        }
      }

      // 4) Dimensions & Dynamic Callouts on A-A Section View (`*D17`, `*D18`, `*D22`)
      cadDim(ctx, x0, ySecTop, x0, ySlopeBase, -22, `${p.H_bar_cm}cm`, pal, 10.2, true);
      const xFirstAnc = x0 + barW_px / 2;
      cadDim(ctx, xFirstAnc, ySlopeBase, xFirstAnc, ySlopeBase + lenAncPx, -28, `錨釘L=${p.L_anc_cm}cm`, pal, 10.5, true);

      const getModeCalloutText = (m) => {
        if (m === 'STONE_DRAIN') return `地下水湧水處：框內砌石處理(厚${p.t_soil_cm}cm)`;
        if (m === 'VEG_BAGS') return `坡度35°~45°：植生袋客土(每格${p.bags_per_cell}袋)`;
        return `緩坡(<35°)：客土厚約${p.t_soil_cm}cm壓實植草`;
      };

      // Callout for Bay 0
      const bay0Mode = getCellType(secRowIdx, 0, p.fill_mode);
      cadLeaderDot(
        ctx,
        x0 + barW_px + cellSpanPx * 0.5, ySlopeBase - tSoilPx * 0.5,
        x0 + barW_px + cellSpanPx * 0.5, ySecTop - 24,
        x0 + barW_px + cellSpanPx * 0.5 - 16, ySecTop - 24,
        [getModeCalloutText(bay0Mode)],
        pal, 10.2, true
      );

      if (nCols >= 2 && p.fill_mode === 'ALL_MODES') {
        const cxBay2 = x0 + barW_px + pitchPx + cellSpanPx * 0.5;
        const bay1Mode = getCellType(secRowIdx, 1, p.fill_mode);
        cadLeaderDot(
          ctx,
          cxBay2, ySlopeBase - tSoilPx * 0.5,
          cxBay2 + 10, ySecTop - 24,
          cxBay2 + 22, ySecTop - 24,
          [getModeCalloutText(bay1Mode)],
          pal, 10.2, true
        );
      }

      if (nCols >= 3 && p.fill_mode === 'ALL_MODES') {
        const cxBay3 = x0 + barW_px + 2 * pitchPx + cellSpanPx * 0.5;
        const bay2Mode = getCellType(secRowIdx, 2, p.fill_mode);
        cadLeaderDot(
          ctx,
          cxBay3, ySlopeBase - tSoilPx * 0.5,
          cxBay3 + 12, ySlopeBase + 26,
          cxBay3 + 24, ySlopeBase + 26,
          [getModeCalloutText(bay2Mode)],
          pal, 10.2, true
        );
      }

      const lastAncX = x0 + nCols * pitchPx + barW_px / 2;
      cadLeaderDot(
        ctx,
        lastAncX, ySlopeBase + lenAncPx * 0.65,
        lastAncX + 18, ySlopeBase + lenAncPx * 0.65,
        lastAncX + 30, ySlopeBase + lenAncPx * 0.65,
        [`#6鋼筋主錨釘 (直徑1.9cm, 長${p.L_anc_cm}cm)`, `副錨釘可用#5鋼筋 (長${p.L_sub_cm}cm)`],
        pal, 10.5, true
      );

      const secTitleY = ySlopeBase + lenAncPx + 30;
      drawDoubleUnderlineTitle(ctx, 'A-A 預鑄格框護坡剖面詳圖 (已剔除地面線延伸段)', x0 + totPlanW / 2, secTitleY, pal, 14.5);

      return {
        rightX: x0 + totPlanW + 195,
        bottomY: secTitleY + 24
      };
    }

    // =========================================================================
    // 5. VIEW 3 & 4 (RIGHT COLUMN):
    //    - 上：預鑄水泥框條單體大樣圖 (長 100cm，寬高各 10cm，兩端預埋 #12 鐵絲環 `s` / `s1`)
    //    - 下：框條十字接合處與錨釘固定大樣圖 (Block `SS` & `A$C46C8161F`：4 支預鑄框條交會，
    //         以預埋 `#12 鐵絲` 互相連接固定後，於中心接點打入鋼管或安裝 `#6 鋼筋錨釘 L=100cm`)
    // =========================================================================
    function drawPrecastBarAndJointDetails(ctx, ox, topY, p, pal) {
      const x0 = ox + 45;
      const y0 = topY + 48;

      // ---------------------------------------------------------------------
      // PART A: 預鑄水泥框條單體大樣圖 (長 L_bar=100cm, 寬 W_bar=10cm, 高 H_bar=10cm)
      // ---------------------------------------------------------------------
      const barLenPx = 220;
      const barW_px = 26;
      const loopR = 9;

      // Top Plan View of Single Precast Concrete Bar
      cadPoly(ctx, [
        [x0, y0],
        [x0 + barLenPx, y0],
        [x0 + barLenPx, y0 + barW_px],
        [x0, y0 + barW_px]
      ], pal.primaryLine, 1.55, true, pal.concFill, [], '設計線');

      // Internal 2-#3 Rebar dashed lines
      cadLine(ctx, x0 + 6, y0 + 7, x0 + barLenPx - 6, y0 + 7, pal.rebarMagenta, 1.0, [5, 3], '06');
      cadLine(ctx, x0 + 6, y0 + barW_px - 7, x0 + barLenPx - 6, y0 + barW_px - 7, pal.rebarMagenta, 1.0, [5, 3], '06');

      // Left & Right Pre-embedded `#12 鐵絲` connection loops (`s` / `s1` blocks protruding from both ends!)
      cadCircle(ctx, x0 - loopR * 0.7, y0 + barW_px / 2, loopR, pal.wireYellow, 1.4, null, [], '設計線(細)');
      cadCircle(ctx, x0 + barLenPx + loopR * 0.7, y0 + barW_px / 2, loopR, pal.wireYellow, 1.4, null, [], '設計線(細)');

      // Side Cross-Section of Single Precast Bar (10cm x 10cm) on the right
      const xSecBar = x0 + barLenPx + 52;
      cadPoly(ctx, [
        [xSecBar, y0],
        [xSecBar + barW_px, y0],
        [xSecBar + barW_px, y0 + barW_px],
        [xSecBar, y0 + barW_px]
      ], pal.primaryLine, 1.55, true, pal.concFill, [], '設計線');
      cadCircle(ctx, xSecBar + 8, y0 + 8, 1.8, pal.rebarMagenta, 1.0, pal.rebarMagenta, [], '06');
      cadCircle(ctx, xSecBar + barW_px - 8, y0 + barW_px - 8, 1.8, pal.rebarMagenta, 1.0, pal.rebarMagenta, [], '06');

      // Dimensions on Single Precast Bar Detail
      cadDim(ctx, x0, y0, x0 + barLenPx, y0, -20, `框條長 L = ${p.L_bar_cm}cm`, pal, 10.8, true);
      cadDim(ctx, xSecBar, y0, xSecBar + barW_px, y0, -20, `寬${p.W_bar_cm}`, pal, 10.2, true);
      cadDim(ctx, xSecBar + barW_px, y0, xSecBar + barW_px, y0 + barW_px, 20, `高${p.H_bar_cm}cm`, pal, 10.2, true);

      cadLeaderDot(
        ctx,
        x0 + barLenPx + loopR, y0 + barW_px / 2 + 4,
        x0 + barLenPx + 18, y0 + barW_px + 22,
        x0 + barLenPx - 10, y0 + barW_px + 22,
        ['兩端預埋 #12 鐵絲環'],
        pal, 10.5, true
      );

      const barTitleY = y0 + barW_px + 48;
      drawDoubleUnderlineTitle(ctx, `預鑄水泥框條單體大樣圖 (${p.L_bar_cm}×${p.W_bar_cm}×${p.H_bar_cm}cm)`, x0 + barLenPx * 0.62, barTitleY, pal, 14);

      // ---------------------------------------------------------------------
      // PART B: 框條十字接合處與錨釘固定大樣圖 (Block `SS` & `A$C46C8161F`)
      //         Shows 4 Precast Bars meeting at a cross-joint, pre-embedded #12 iron wires
      //         tied together around a central #6 steel anchor pin (or steel pipe)!
      // ---------------------------------------------------------------------
      const jcx = x0 + 135;
      const jcy = barTitleY + 128;
      const armLen = 78;
      const armW = 36;
      const gapJ = 10; // Central joint pocket where #12 wire loops overlap

      // 1) Top, Bottom, Left, Right Precast Concrete Bar Ends meeting at Joint
      // Left Bar End
      cadPoly(ctx, [
        [jcx - armLen - gapJ, jcy - armW / 2],
        [jcx - gapJ, jcy - armW / 2],
        [jcx - gapJ, jcy + armW / 2],
        [jcx - armLen - gapJ, jcy + armW / 2]
      ], pal.primaryLine, 1.55, true, pal.concFill, [], '設計線');

      // Right Bar End
      cadPoly(ctx, [
        [jcx + gapJ, jcy - armW / 2],
        [jcx + armLen + gapJ, jcy - armW / 2],
        [jcx + armLen + gapJ, jcy + armW / 2],
        [jcx + gapJ, jcy + armW / 2]
      ], pal.primaryLine, 1.55, true, pal.concFill, [], '設計線');

      // Top Bar End
      cadPoly(ctx, [
        [jcx - armW / 2, jcy - armLen - gapJ],
        [jcx + armW / 2, jcy - armLen - gapJ],
        [jcx + armW / 2, jcy - gapJ],
        [jcx - armW / 2, jcy - gapJ]
      ], pal.primaryLine, 1.55, true, pal.concFill, [], '設計線');

      // Bottom Bar End
      cadPoly(ctx, [
        [jcx - armW / 2, jcy + gapJ],
        [jcx + armW / 2, jcy + gapJ],
        [jcx + armW / 2, jcy + armLen + gapJ],
        [jcx - armW / 2, jcy + armLen + gapJ]
      ], pal.primaryLine, 1.55, true, pal.concFill, [], '設計線');

      // 2) Pre-embedded `#12 鐵絲` Loops from all 4 bars interlocking in the center pocket (`s` / `s1`)
      const wireR = 11;
      cadCircle(ctx, jcx - 4, jcy, wireR, pal.wireYellow, 1.35, null, [], '設計線(細)');
      cadCircle(ctx, jcx + 4, jcy, wireR, pal.wireYellow, 1.35, null, [], '設計線(細)');
      cadCircle(ctx, jcx, jcy - 4, wireR, pal.wireYellow, 1.35, null, [], '設計線(細)');
      cadCircle(ctx, jcx, jcy + 4, wireR, pal.wireYellow, 1.35, null, [], '設計線(細)');

      // 3) Central `#6 鋼筋錨釘 (直徑1.9cm, 長100cm)` or Steel Pipe driven through the tied #12 wire loops!
      cadCircle(ctx, jcx, jcy, 6.2, pal.primaryLine, 1.5, '#0b1120', [], '06');
      cadCircle(ctx, jcx, jcy, 3.2, pal.rebarMagenta, 1.2, pal.rebarMagenta, [], '06');

      // Callouts on Cross-Joint Detail
      cadLeaderDot(
        ctx,
        jcx + 9, jcy - 9,
        jcx + armW / 2 + 24, jcy - armW / 2 - 22,
        jcx + armW / 2 + 38, jcy - armW / 2 - 22,
        ['預埋 #12 鐵絲互相連接固定'],
        pal, 10.5, true
      );

      cadLeaderDot(
        ctx,
        jcx + 3, jcy + 3,
        jcx + armW / 2 + 24, jcy + armW / 2 + 24,
        jcx + armW / 2 + 38, jcy + armW / 2 + 24,
        [`中心打入鋼管或安裝 #6 錨釘`, `(直徑1.9cm, 長L=${p.L_anc_cm}cm)`],
        pal, 10.5, true
      );

      const jointTitleY = jcy + armLen + gapJ + 28;
      drawDoubleUnderlineTitle(ctx, '預鑄框條十字接合處與錨釘固定大樣圖 (Block SS)', jcx + 15, jointTitleY, pal, 14);

      return {
        rightX: xSecBar + barW_px + 75,
        bottomY: jointTitleY + 24
      };
    }

    // =========================================================================
    // 6. EXPLICIT FIGURE-NUMBER QUANTITY TABLE ON CANVAS
    // =========================================================================
    function drawExplicitFormulaTableOnCanvas(ctx, ox, oy, p, pal) {
      const modeTitleMap = {
        STONE_DRAIN: '全部框內放塊石(砌石處理)',
        VEG_BAGS: `全部框內放植生袋(每格${p.bags_per_cell}袋)`,
        SOIL_GRASS: `全部緩坡客土植草(厚${p.t_soil_cm}cm)`,
        ALL_MODES: `分區綜合配置(塊石${p.cntStone}格・植生袋${p.cntBag}格・緩坡客土${p.cntSoil}格)`
      };
      const modeTitle = modeTitleMap[p.fill_mode] || modeTitleMap.ALL_MODES;

      cadText(
        ctx,
        `【預鑄混凝土格框與框內植生護坡 數量計算式表 — 當前選擇：${modeTitle} (框條長=${p.L_bar_cm}・寬高=${p.W_bar_cm}×${p.H_bar_cm}cm・總面積=${p.A_tot_m2.toFixed(0)}M²)】`,
        ox, oy - 15, 12.2, pal.dimText, 'left', '700'
      );

      const colW = [255, 505, 84, 92, 52];
      const rowH = 26;
      const rows = [
        ['工程項目名稱 (依所選框內種類動態切換)', '採用圖面標註數字之顯式計算式 (單格模數與每 M² 基準)', '每M²數量', `全區(${p.A_tot_m2}M²)`, '單位'],
        [`預鑄水泥框條 (長${p.L_bar_cm}×寬${p.W_bar_cm}×高${p.H_bar_cm}cm)`, p.formula_bars, p.q_bars_m2.toFixed(2), (p.q_bars_m2 * p.A_tot_m2).toFixed(0), '支'],
        [`預鑄水泥框條混凝土體積 (210kgf/cm²)`, p.formula_rc, p.q_rc_m2.toFixed(3), (p.q_rc_m2 * p.A_tot_m2).toFixed(2), 'M³'],
        ['框內處理總淨面積 (扣除預鑄框條佔用面積)', p.formula_veg, p.q_veg_m2.toFixed(3), (p.q_veg_m2 * p.A_tot_m2).toFixed(1), 'M²']
      ];

      // Dynamically append the selected in-frame fill item(s)
      if (p.cntStone > 0) {
        rows.push([
          `🪨 框內放塊石/砌石處理 (厚約${p.t_soil_cm}cm, 湧水坡面)`,
          p.formula_stone,
          p.q_stone_m2.toFixed(3),
          (p.q_stone_m2 * p.A_tot_m2).toFixed(2),
          'M³'
        ]);
      }
      if (p.cntBag > 0) {
        rows.push([
          `🛍️ 框內放植生袋/土壤袋客土 (每格${p.bags_per_cell}袋, 35°~45°)`,
          p.formula_bags,
          p.q_bags_m2.toFixed(2),
          (p.q_bags_m2 * p.A_tot_m2).toFixed(0),
          '袋'
        ]);
      }
      if (p.cntSoil > 0) {
        rows.push([
          `🌱 緩坡框內客土壓實植草 (厚約${p.t_soil_cm}cm, <35°緩坡)`,
          p.formula_soil,
          p.q_soil_m2.toFixed(3),
          (p.q_soil_m2 * p.A_tot_m2).toFixed(2),
          'M³'
        ]);
      }

      rows.push([
        `接點#6主錨釘(L=${p.L_anc_cm}cm)、#5副錨釘(L=${p.L_sub_cm}cm)與預埋#12鐵絲`,
        p.formula_rebar,
        p.q_rebar_m2.toFixed(2),
        (p.q_rebar_m2 * p.A_tot_m2).toFixed(1),
        'kg'
      ]);

      const totW = colW.reduce((a, b) => a + b, 0);
      const totH = rows.length * rowH;

      ctx.save();
      ctx.fillStyle = pal.tableHeaderBg;
      ctx.fillRect(ox, oy, totW, rowH);
      ctx.restore();

      cadPoly(ctx, [
        [ox, oy],
        [ox + totW, oy],
        [ox + totW, oy + totH],
        [ox, oy + totH]
      ], pal.primaryLine, 1.45, true, null, [], '設計線');

      for (let r = 1; r < rows.length; r++) {
        cadLine(ctx, ox, oy + r * rowH, ox + totW, oy + r * rowH, pal.tableBorder, 0.95);
      }

      let vx = ox;
      for (let c = 0; c < colW.length - 1; c++) {
        vx += colW[c];
        cadLine(ctx, vx, oy, vx, oy + totH, pal.tableBorder, 0.95);
      }

      rows.forEach((rData, rIdx) => {
        let cx = ox;
        const ry = oy + (rIdx + 0.5) * rowH;
        const isHeader = rIdx === 0;
        rData.forEach((cellStr, cIdx) => {
          const cw = colW[cIdx];
          const align = ((cIdx === 0 || cIdx === 1) && !isHeader) ? 'left' : 'center';
          const tx = align === 'left' ? cx + 8 : cx + cw / 2;
          const color = isHeader ? pal.textMain : (cIdx === 2 ? pal.dimText : (cIdx === 3 ? pal.wireYellow : pal.textSub));
          cadText(ctx, cellStr, tx, ry, isHeader ? 11.2 : 10.4, color, align, (isHeader || cIdx === 2 || cIdx === 3) ? '700' : '500');
          cx += cw;
        });
      });

      return { bottomY: oy + totH };
    }

    // =========================================================================
    // 7. MAIN RENDER ENGINE & LIVE UI UPDATER
    // =========================================================================
    function updateModeButtonsUI(fill_mode) {
      const modes = ['STONE_DRAIN', 'VEG_BAGS', 'SOIL_GRASS', 'ALL_MODES'];
      modes.forEach(m => {
        const sideBtn = document.getElementById('mode_btn_' + m);
        if (sideBtn) {
          sideBtn.className = (m === fill_mode)
            ? 'px-2 py-1.5 rounded-lg border border-emerald-400 bg-emerald-950/80 text-left transition flex items-center gap-1.5 shadow ring-1 ring-emerald-400/50'
            : 'px-2 py-1.5 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-left transition flex items-center gap-1.5 opacity-80 hover:opacity-100';
        }
        const topBtn = document.getElementById('top_btn_' + m);
        if (topBtn) {
          const baseColor = m === 'STONE_DRAIN' ? 'text-orange-300' : (m === 'VEG_BAGS' ? 'text-sky-300' : (m === 'SOIL_GRASS' ? 'text-emerald-300' : 'text-lime-300'));
          topBtn.className = (m === fill_mode)
            ? 'px-2.5 py-1 rounded bg-cyan-600 text-xs text-white font-bold shadow transition'
            : `px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs ${baseColor} font-semibold transition`;
        }
      });
    }

    function selectFillMode(mode) {
      const el = document.getElementById('inp_fill_mode');
      if (el) el.value = mode;
      updateModeButtonsUI(mode);
      renderAll();
    }

    function updateSidebarSummary(p) {
      updateModeButtonsUI(p.fill_mode);
      document.getElementById('stat_ditch_tag').textContent = `長${p.L_bar_cm}・${p.W_bar_cm}×${p.H_bar_cm}cm`;
      document.getElementById('stat_bar_m2').textContent = `${p.q_bars_m2.toFixed(2)} 支/M²`;
      document.getElementById('stat_rc_m2').textContent = `${p.q_rc_m2.toFixed(3)} M³/M²`;

      const lblEl = document.getElementById('stat_veg_label');
      const valEl = document.getElementById('stat_veg_m2');
      if (p.fill_mode === 'STONE_DRAIN') {
        if (lblEl) lblEl.textContent = '🪨 框內塊石(砌石)體積';
        if (valEl) valEl.textContent = `${p.q_stone_m2.toFixed(3)} M³/M²`;
      } else if (p.fill_mode === 'VEG_BAGS') {
        if (lblEl) lblEl.textContent = '🛍️ 框內植生袋數量';
        if (valEl) valEl.textContent = `${p.q_bags_m2.toFixed(2)} 袋/M²`;
      } else if (p.fill_mode === 'SOIL_GRASS') {
        if (lblEl) lblEl.textContent = '🌱 緩坡客土植草體積';
        if (valEl) valEl.textContent = `${p.q_soil_m2.toFixed(3)} M³/M²`;
      } else {
        if (lblEl) lblEl.textContent = `🔀 分區(${p.cntStone}石/${p.cntBag}袋/${p.cntSoil}土)`;
        if (valEl) valEl.textContent = `${p.q_veg_m2.toFixed(3)} M²/M²`;
      }
      document.getElementById('stat_rebar_m2').textContent = `${p.q_rebar_m2.toFixed(2)} kg/M²`;
    }

    function renderAll() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      const pal = getPalette();
      const p = getParams();

      updateSidebarSummary(p);
      document.getElementById('zoom-indicator').textContent = `${Math.round(viewCam.scale * 100)}%`;

      dxfEntities = [];

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, rect.width, rect.height);

      ctx.translate(viewCam.offsetX, viewCam.offsetY);
      ctx.scale(viewCam.scale, viewCam.scale);

      if (currentView === 'PLAN_SEC') {
        const bPS = drawPlanAndSectionViews(ctx, 40, 12, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 30, bPS.bottomY + 38, p, pal);
      } else if (currentView === 'JOINT_DETAIL') {
        const bDet = drawPrecastBarAndJointDetails(ctx, 50, 12, p, pal);
        drawExplicitFormulaTableOnCanvas(ctx, 30, bDet.bottomY + 38, p, pal);
      } else {
        // 'ALL' Full Standard Sheet Layout (Matching A3 Horizontal Frame `水保圖框(橫)_A3`):
        // - Left Column: 預鑄格框護坡平面配置圖 + A-A 坡面剖面詳圖 (1:1 Vertically Aligned)
        // - Right Column: 預鑄水泥框條單體大樣圖 (100×10×10cm) + 十字接合處預埋#12鐵絲與#6錨釘固定大樣圖 (Block SS)
        // - Bottom Full-Width: 圖面標註數字顯式計算式表
        const bPS = drawPlanAndSectionViews(ctx, 20, 10, p, pal);
        const rightColX = bPS.rightX + 20;
        const bDet = drawPrecastBarAndJointDetails(ctx, rightColX, 10, p, pal);

        const tableY = Math.max(bPS.bottomY, bDet.bottomY) + 38;
        drawExplicitFormulaTableOnCanvas(ctx, 25, tableY, p, pal);
      }

      ctx.restore();
    }

    // =========================================================================
    // 8. UI CONTROLS, PRESETS & DXF / CSV EXPORTERS
    // =========================================================================
    function applyPreset(mode) {
      if (mode === 'STD_100') {
        document.getElementById('inp_L_bar_cm').value = 100;
        document.getElementById('inp_W_bar_cm').value = 10;
        document.getElementById('inp_H_bar_cm').value = 10;
        document.getElementById('inp_L_anc_cm').value = 100;
      } else if (mode === 'MID_120') {
        document.getElementById('inp_L_bar_cm').value = 120;
        document.getElementById('inp_W_bar_cm').value = 15;
        document.getElementById('inp_H_bar_cm').value = 15;
        document.getElementById('inp_L_anc_cm').value = 120;
      } else if (mode === 'HEAVY_150') {
        document.getElementById('inp_L_bar_cm').value = 150;
        document.getElementById('inp_W_bar_cm').value = 20;
        document.getElementById('inp_H_bar_cm').value = 20;
        document.getElementById('inp_L_anc_cm').value = 150;
      }
      renderAll();
    }

    function stepVal(inputId, delta) {
      const el = document.getElementById(inputId);
      if (!el) return;
      const minV = parseFloat(el.min) || 2;
      const maxV = parseFloat(el.max) || 8;
      const curV = Math.round(parseFloat(el.value) || 3);
      el.value = Math.max(minV, Math.min(maxV, curV + delta));
      renderAll();
    }

    function onGeomChange() {
      renderAll();
    }

    function resetToOrig() {
      cellTypeMap = {};
      Object.keys(ORIG_PRECAST_FRAME).forEach(k => {
        const el = document.getElementById('inp_' + k);
        if (el) el.value = ORIG_PRECAST_FRAME[k];
      });
      renderAll();
    }

    function switchView(view) {
      currentView = view;
      const specEl = document.getElementById('specPanel');
      const tabs = {
        ALL: document.getElementById('tab-all'),
        PLAN_SEC: document.getElementById('tab-plan-sec'),
        JOINT_DETAIL: document.getElementById('tab-joint'),
        SPEC: document.getElementById('tab-spec')
      };
      Object.keys(tabs).forEach(k => {
        if (!tabs[k]) return;
        tabs[k].className = (k === view)
          ? 'px-3 py-1.5 rounded-md text-xs font-semibold transition-all bg-cyan-600 text-white shadow'
          : 'px-3 py-1.5 rounded-md text-xs font-medium transition-all text-slate-400 hover:text-white';
      });
      if (view === 'SPEC') {
        specEl.classList.remove('hidden');
      } else {
        specEl.classList.add('hidden');
        fitViewToScreen();
      }
    }

    function toggleGhost() {
      showGhost = !showGhost;
      const btn = document.getElementById('btn-ghost');
      btn.className = showGhost
        ? 'px-2.5 py-1 rounded bg-cyan-950/90 border border-cyan-600/60 text-xs text-cyan-300 flex items-center gap-1 transition'
        : 'px-2.5 py-1 rounded bg-slate-800 border border-slate-700 text-xs text-slate-400 flex items-center gap-1 transition';
      btn.innerHTML = showGhost
        ? '<span>📏</span> <span>原圖基準虛線: 開啟</span>'
        : '<span>📏</span> <span>原圖基準虛線: 關閉</span>';
      renderAll();
    }

    function toggleTheme() {
      isDarkTheme = !isDarkTheme;
      document.getElementById('theme-label').textContent = isDarkTheme ? '深色 CAD 藍圖' : '白底工程出圖';
      renderAll();
    }

    function fitViewToScreen() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;
      const rect = canvas.parentElement.getBoundingClientRect();
      if (currentView === 'PLAN_SEC' || currentView === 'JOINT_DETAIL') {
        viewCam.scale = Math.min(rect.width / 1080, rect.height / 860) * 0.93;
        viewCam.offsetX = Math.max(20, (rect.width - 1020 * viewCam.scale) / 2);
        viewCam.offsetY = 14;
      } else {
        viewCam.scale = Math.min(rect.width / 1220, rect.height / 920) * 0.94;
        viewCam.offsetX = Math.max(20, (rect.width - 1160 * viewCam.scale) / 2);
        viewCam.offsetY = 12;
      }
      renderAll();
    }

    function zoomByButton(factor) {
      const canvas = document.getElementById('cadCanvas');
      const rect = canvas.parentElement.getBoundingClientRect();
      const cx = rect.width / 2;
      const cy = rect.height / 2;
      const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
      viewCam.offsetX = cx - (cx - viewCam.offsetX) * (nextScale / viewCam.scale);
      viewCam.offsetY = cy - (cy - viewCam.offsetY) * (nextScale / viewCam.scale);
      viewCam.scale = nextScale;
      renderAll();
    }

    function toAutoCadAscii(str) {
      let out = '';
      const s = String(str ?? '').replace(/[\r\n]+/g, ' ').trim();
      for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code >= 32 && code <= 126) {
          out += s[i];
        } else {
          out += '\\U+' + code.toString(16).toUpperCase().padStart(4, '0');
        }
      }
      return out;
    }

    function toAsciiLayerName(name) {
      const raw = String(name || '0').trim();
      const map = {
        '0': '0',
        '設計線': 'DESIGN_LINE',
        '設計線(細)': 'DESIGN_THIN',
        '設計線_細_': 'DESIGN_THIN',
        '剖面線': 'HATCH_LINE',
        '文字': 'TEXT_LAYER',
        '標註': 'LEADER_LAYER',
        'dim': 'DIM_LAYER',
        '03': 'VEG_03',
        '06': 'REBAR_06',
        '07': 'NOTE_07',
        '輔助線': 'GHOST_REF'
      };
      if (map[raw]) return map[raw];
      const cleaned = raw.replace(/[^A-Za-z0-9_-]/g, '_').replace(/^_+|_+$/g, '');
      return cleaned || 'CAD_LAYER';
    }

    function buildStandardAutoCadDXF(entities) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      const layerSet = new Set(['0', 'DESIGN_LINE', 'DESIGN_THIN', 'HATCH_LINE', 'TEXT_LAYER', 'LEADER_LAYER', 'DIM_LAYER', 'VEG_03', 'REBAR_06']);
      const expandPt = (x, y) => {
        if (!isFinite(x) || !isFinite(y)) return;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      };

      for (const e of entities) {
        const lyr = toAsciiLayerName(e.layer);
        layerSet.add(lyr);
        if (e.type === 'LINE') {
          expandPt(e.x1, e.y1);
          expandPt(e.x2, e.y2);
        } else if (e.type === 'CIRCLE') {
          expandPt(e.cx - e.r, e.cy - e.r);
          expandPt(e.cx + e.r, e.cy + e.r);
        } else if (e.type === 'TEXT') {
          expandPt(e.x, e.y);
          expandPt(e.x + (String(e.str || '').length * (e.size || 10) * 0.8), e.y + (e.size || 10));
        }
      }
      if (!isFinite(minX)) { minX = 0; minY = -1000; maxX = 1500; maxY = 0; }
      const padX = (maxX - minX) * 0.08 + 20;
      const padY = (maxY - minY) * 0.08 + 20;
      minX -= padX; maxX += padX; minY -= padY; maxY += padY;
      const viewCenterX = (minX + maxX) / 2;
      const viewCenterY = (minY + maxY) / 2;
      const viewHeight = Math.max(200, maxY - minY);

      const getLayerColor = (lyr) => {
        if (lyr.includes('DIM') || lyr.includes('HATCH') || lyr.includes('LEADER')) return 4;
        if (lyr.includes('REBAR') || lyr.includes('06')) return 6;
        if (lyr.includes('VEG') || lyr.includes('03')) return 3;
        if (lyr.includes('GHOST')) return 1;
        if (lyr.includes('THIN')) return 8;
        return 7;
      };

      const lines = [];
      const pair = (code, val) => {
        lines.push(String(code).padStart(3, ' '));
        lines.push(String(val));
      };

      // 1. HEADER SECTION (No BOM, strict 3-char padded group codes + Extents)
      pair(0, 'SECTION');
      pair(2, 'HEADER');
      pair(9, '$ACADVER'); pair(1, 'AC1009');
      pair(9, '$INSBASE'); pair(10, '0.0'); pair(20, '0.0'); pair(30, '0.0');
      pair(9, '$EXTMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4)); pair(30, '0.0');
      pair(9, '$EXTMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4)); pair(30, '0.0');
      pair(9, '$LIMMIN'); pair(10, minX.toFixed(4)); pair(20, minY.toFixed(4));
      pair(9, '$LIMMAX'); pair(10, maxX.toFixed(4)); pair(20, maxY.toFixed(4));
      pair(0, 'ENDSEC');

      // 2. TABLES SECTION (VPORT *ACTIVE + LTYPE + Pure ASCII LAYER + STYLE)
      pair(0, 'SECTION');
      pair(2, 'TABLES');

      pair(0, 'TABLE');
      pair(2, 'VPORT');
      pair(70, 1);
      pair(0, 'VPORT');
      pair(2, '*ACTIVE');
      pair(70, 0);
      pair(10, '0.0'); pair(20, '0.0');
      pair(11, '1.0'); pair(21, '1.0');
      pair(12, viewCenterX.toFixed(4)); pair(22, viewCenterY.toFixed(4));
      pair(13, '0.0'); pair(23, '0.0');
      pair(14, '1.0'); pair(24, '1.0');
      pair(15, '0.0'); pair(25, '0.0');
      pair(16, '0.0'); pair(26, '0.0'); pair(36, '1.0');
      pair(17, '0.0'); pair(27, '0.0'); pair(37, '0.0');
      pair(40, viewHeight.toFixed(4));
      pair(41, '1.45');
      pair(42, '50.0');
      pair(43, '0.0');
      pair(44, '0.0');
      pair(50, '0.0');
      pair(51, '0.0');
      pair(71, 0); pair(72, 100); pair(73, 1); pair(74, 1); pair(75, 0); pair(76, 0); pair(77, 0); pair(78, 0);
      pair(0, 'ENDTAB');

      pair(0, 'TABLE');
      pair(2, 'LTYPE');
      pair(70, 1);
      pair(0, 'LTYPE');
      pair(2, 'CONTINUOUS');
      pair(70, 64);
      pair(3, 'Solid line');
      pair(72, 65);
      pair(73, 0);
      pair(40, '0.0');
      pair(0, 'ENDTAB');

      pair(0, 'TABLE');
      pair(2, 'LAYER');
      pair(70, layerSet.size);
      for (const lyr of layerSet) {
        pair(0, 'LAYER');
        pair(2, lyr);
        pair(70, 64);
        pair(62, getLayerColor(lyr));
        pair(6, 'CONTINUOUS');
      }
      pair(0, 'ENDTAB');

      pair(0, 'TABLE');
      pair(2, 'STYLE');
      pair(70, 1);
      pair(0, 'STYLE');
      pair(2, 'STANDARD');
      pair(70, 0);
      pair(40, '0.0');
      pair(41, '1.0');
      pair(50, '0.0');
      pair(71, 0);
      pair(42, '10.0');
      pair(3, 'romans.shx');
      pair(4, 'chineset.shx');
      pair(0, 'ENDTAB');

      pair(0, 'ENDSEC');

      // 3. BLOCKS SECTION
      pair(0, 'SECTION');
      pair(2, 'BLOCKS');
      pair(0, 'ENDSEC');

      // 4. ENTITIES SECTION (100% Pure ASCII with \U+XXXX Unicode Escapes)
      pair(0, 'SECTION');
      pair(2, 'ENTITIES');
      for (const e of entities) {
        const lyr = toAsciiLayerName(e.layer);
        const col = getLayerColor(lyr);
        if (e.type === 'LINE') {
          if (!isFinite(e.x1) || !isFinite(e.y1) || !isFinite(e.x2) || !isFinite(e.y2)) continue;
          pair(0, 'LINE');
          pair(8, lyr);
          pair(62, col);
          pair(10, e.x1.toFixed(4));
          pair(20, e.y1.toFixed(4));
          pair(30, '0.0');
          pair(11, e.x2.toFixed(4));
          pair(21, e.y2.toFixed(4));
          pair(31, '0.0');
        } else if (e.type === 'CIRCLE') {
          if (!isFinite(e.cx) || !isFinite(e.cy) || !isFinite(e.r) || e.r <= 0) continue;
          pair(0, 'CIRCLE');
          pair(8, lyr);
          pair(62, col);
          pair(10, e.cx.toFixed(4));
          pair(20, e.cy.toFixed(4));
          pair(30, '0.0');
          pair(40, e.r.toFixed(4));
        } else if (e.type === 'TEXT') {
          const asciiText = toAutoCadAscii(e.str);
          if (!asciiText || !isFinite(e.x) || !isFinite(e.y)) continue;
          const h = Math.max(2.5, e.size || 9);
          pair(0, 'TEXT');
          pair(8, lyr);
          pair(62, col);
          pair(10, e.x.toFixed(4));
          pair(20, (e.y - h * 0.35).toFixed(4));
          pair(30, '0.0');
          pair(40, h.toFixed(2));
          pair(1, asciiText);
          pair(7, 'STANDARD');
        }
      }
      pair(0, 'ENDSEC');
      pair(0, 'EOF');
      return lines.join('\r\n') + '\r\n';
    }

    function exportDXF() {
      renderAll();
      const dxfContent = buildStandardAutoCadDXF(dxfEntities);
      const blob = new Blob([dxfContent], { type: 'text/plain;charset=ascii' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const p = getParams();
      a.download = `預鑄混凝土格框護坡標準圖_長${p.L_bar_cm}_寬${p.W_bar_cm}x${p.H_bar_cm}cm.dxf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function exportCSV() {
      const p = getParams();
      const rows = [
        [`預鑄混凝土格框與框內植生護坡標準圖 (框條長=${p.L_bar_cm}cm・寬高=${p.W_bar_cm}×${p.H_bar_cm}cm・主錨釘L=${p.L_anc_cm}cm・副錨釘L=${p.L_sub_cm}cm) - 圖面標註數字顯式列式數量計算書`],
        ['工程項目名稱', '採用圖面標註數字之顯式計算式 (每 M² 基準)', '每 M² 數量', `全區數量(${p.A_tot_m2}M²)`, '單位'],
        [`預鑄水泥框條 (長${p.L_bar_cm}×寬${p.W_bar_cm}×高${p.H_bar_cm}cm)`, `'${p.formula_bars}`, p.q_bars_m2.toFixed(2), (p.q_bars_m2 * p.A_tot_m2).toFixed(0), '支'],
        [`預鑄水泥框條混凝土體積 (210kgf/cm²)`, `'${p.formula_rc}`, p.q_rc_m2.toFixed(3), (p.q_rc_m2 * p.A_tot_m2).toFixed(2), 'M³'],
        ['框內處理總淨面積 (扣除預鑄框條)', `'${p.formula_veg}`, p.q_veg_m2.toFixed(3), (p.q_veg_m2 * p.A_tot_m2).toFixed(1), 'M²']
      ];
      if (p.cntStone > 0) {
        rows.push([`框內放塊石/砌石處理 (厚約${p.t_soil_cm}cm)`, `'${p.formula_stone}`, p.q_stone_m2.toFixed(3), (p.q_stone_m2 * p.A_tot_m2).toFixed(2), 'M³']);
      }
      if (p.cntBag > 0) {
        rows.push([`框內放植生袋/土壤袋客土 (每格${p.bags_per_cell}袋)`, `'${p.formula_bags}`, p.q_bags_m2.toFixed(2), (p.q_bags_m2 * p.A_tot_m2).toFixed(0), '袋']);
      }
      if (p.cntSoil > 0) {
        rows.push([`緩坡框內客土壓實植草 (厚約${p.t_soil_cm}cm)`, `'${p.formula_soil}`, p.q_soil_m2.toFixed(3), (p.q_soil_m2 * p.A_tot_m2).toFixed(2), 'M³']);
      }
      rows.push([`接點#6主錨釘(L=${p.L_anc_cm}cm)、#5副錨釘(L=${p.L_sub_cm}cm)與預埋#12鐵絲`, `'${p.formula_rebar}`, p.q_rebar_m2.toFixed(2), (p.q_rebar_m2 * p.A_tot_m2).toFixed(1), 'kg']);

      const csvContent = '\uFEFF' + rows.map(r => r.map(c => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `預鑄混凝土格框護坡顯式列式計算書_長${p.L_bar_cm}x寬${p.W_bar_cm}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }

    function initInteractions() {
      const canvas = document.getElementById('cadCanvas');
      if (!canvas) return;

      canvas.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        viewCam.isDragging = true;
        viewCam.movedDuringDrag = false;
        viewCam.dragStartX = e.clientX - viewCam.offsetX;
        viewCam.dragStartY = e.clientY - viewCam.offsetY;
      });

      window.addEventListener('mousemove', (e) => {
        if (!viewCam.isDragging) return;
        const nx = e.clientX - viewCam.dragStartX;
        const ny = e.clientY - viewCam.dragStartY;
        if (Math.hypot(nx - viewCam.offsetX, ny - viewCam.offsetY) > 4) {
          viewCam.movedDuringDrag = true;
        }
        viewCam.offsetX = nx;
        viewCam.offsetY = ny;
        renderAll();
      });

      window.addEventListener('mouseup', (e) => {
        if (viewCam.isDragging && !viewCam.movedDuringDrag) {
          // Check if user clicked on a cell in the Plan View to cycle its fill type!
          const rect = canvas.getBoundingClientRect();
          const worldX = (e.clientX - rect.left - viewCam.offsetX) / viewCam.scale;
          const worldY = (e.clientY - rect.top - viewCam.offsetY) / viewCam.scale;
          const p = getParams();
          for (const cell of clickableCells) {
            if (worldX >= cell.x && worldX <= cell.x + cell.w && worldY >= cell.y && worldY <= cell.y + cell.h) {
              const curType = getCellType(cell.r, cell.c, p.fill_mode);
              const order = ['STONE_DRAIN', 'VEG_BAGS', 'SOIL_GRASS'];
              const nextType = order[(order.indexOf(curType) + 1) % order.length];
              // Initialize map from current state if switching from a uniform mode
              if (p.fill_mode !== 'ALL_MODES') {
                for (let rr = 0; rr < p.N_rows; rr++) {
                  for (let cc = 0; cc < p.N_cols; cc++) {
                    cellTypeMap[`${rr}_${cc}`] = p.fill_mode;
                  }
                }
                document.getElementById('inp_fill_mode').value = 'ALL_MODES';
              }
              cellTypeMap[`${cell.r}_${cell.c}`] = nextType;
              renderAll();
              break;
            }
          }
        }
        viewCam.isDragging = false;
      });

      canvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const rect = canvas.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        const nextScale = Math.max(0.25, Math.min(3.5, viewCam.scale * factor));
        viewCam.offsetX = mx - (mx - viewCam.offsetX) * (nextScale / viewCam.scale);
        viewCam.offsetY = my - (my - viewCam.offsetY) * (nextScale / viewCam.scale);
        viewCam.scale = nextScale;
        renderAll();
      }, { passive: false });

      window.addEventListener('resize', renderAll);
    }

    window.onload = function () {
      initInteractions();
      fitViewToScreen();
    };
  

  function cadLine(ctx, x1, y1, x2, y2, color, width, dash, layer) { O.push({ k: 'L', p: [[x1, -y1], [x2, -y2]], c: color, w: width || 1.3, d: dash || [], ly: layer || '0' }); }
  function cadPoly(ctx, pts, color, width, close, fill, dash, layer) { if (!pts || pts.length < 2) return; O.push({ k: 'P', p: pts.map(q => [q[0], -q[1]]), c: color, w: width || 1.5, f: fill || null, cl: close !== false, d: dash || [], ly: layer || '0' }); }
  function cadCircle(ctx, cx, cy, r, color, width, fill, dash, layer) { O.push({ k: 'C', x: cx, y: -cy, r, c: color, f: fill || null, w: width || 1.2, ly: layer || '0' }); }
  function cadEllipse(ctx, cx, cy, rx, ry, color, width, fill, dash, layer) { const q = []; for (let i = 0; i < 36; i++) { const a = i / 36 * 2 * Math.PI; q.push([cx + rx * Math.cos(a), -(cy + ry * Math.sin(a))]); } O.push({ k: 'P', p: q, c: color, w: width || 1.4, f: fill || null, cl: true, d: dash || [], ly: layer || 'ELLIPSE' }); }
  function cadText(ctx, str, x, y, size, color, align, weight, angleDeg, layer) { O.push({ k: 'T', x, y: -y, s: String(str), h: (size || 12) * 1.05, c: color || '#f8fafc', al: align || 'left', bl: 'middle', rot: -(angleDeg || 0) * Math.PI / 180, ly: layer || 'TEXT' }); }


  const STRIP = s => String(s).replace(/\s*[（(]\s*圖號[^）)]*[）)]/g, '').replace(/\s*[（(]\s*\d{4}-\d\s*[/／]\s*\d{3}\s*[）)]/g, '').replace(/\s*圖號\s*[：:]?\s*[0-9A-Za-z#\-／/ ]+/g, ' ');

  function params(R) { Object.keys(R || {}).forEach(k => { el('inp_' + k).value = String(R[k]); }); const p = getParams();  return p; }
  function run(R, OV) {
    O = []; const PAL = getPalette(), p = params(R); Object.assign(p, R || {}, OV || {});
    const bPS = drawPlanAndSectionViews(CTX, 20, 10, p, PAL), bD = drawPrecastBarAndJointDetails(CTX, bPS.rightX + 20, 10, p, PAL); drawExplicitFormulaTableOnCanvas(CTX, 25, Math.max(bPS.bottomY, bD.bottomY) + 38, p, PAL);
    const sc = 1 / 1.0; return O.map(o => { const r = Object.assign({}, o); if (r.p) r.p = r.p.map(([x, y]) => [x * sc, y * sc]); if (r.x !== undefined) { r.x *= sc; r.y *= sc; } if (r.r) r.r *= sc; if (r.h) r.h *= sc; if (r.s !== undefined && r.k === 'T') r.s = STRIP(r.s); return r; });
  }
  return { run, params };
})();
TCO_D.lgw = TCO_D.lgc = TCO_D.lgs = TCO_D.lgut;
