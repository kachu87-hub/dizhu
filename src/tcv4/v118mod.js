/* ============================================================================
   v11.8（116 號：比對一般設計圖說的出圖改良）
   P1 每座數量表改格線表（項目｜計算式｜＝｜數量｜單位），放在各工項詳圖同張；出圖包最後改為「工程數量總表」格線表
   P3 出圖包文字避讓：文字互疊時往旁邊移、拉引線（只在出圖包，全圖 DXF 不變）
   P4 橫斷面護岸材料引線＋斷面填樣（出圖包）
   P5 橫斷面挖填改標斷面積 m²（體積在數量總表）、中心線標設計高 EL
   P6 全區平面配置圖畫出各張平面詳圖範圍框與張名（索引）
   P7 文字張（施工規範、生態友善措施等空白範本）＋匯入自己的 DXF 當一張
   P8 縱斷面樁號欄加註 BP／BC／MC／EC 等點名
   P10 位置圖加註工程位置座標 TWD97
   ============================================================================ */
const V118 = { avoid: true, gap: -0.06 };

/* ---------- 共用：斷行 ---------- */
function v118Wrap(s, h, w) {
  const out = []; String(s ?? '').split('\n').forEach(line => { let cur = '';
    for (const ch of line) { if (stTextW(cur + ch, h) > w && cur) { out.push(cur); cur = ch === ' ' ? '' : ch; } else cur += ch; }
    out.push(cur); });
  return out.length ? out : [''];
}
const V118_INT = ['處', '支', '塊', '片', '座', '株', '個', '組', '孔', '根', '條', '只', '式'];
function v118Num(v, u) { const n = +v; if (!Number.isFinite(n)) return String(v ?? ''); return V118_INT.includes(u) ? String(Math.round(n)) : n.toFixed(2); }
function v118Strip(t) { return String(t ?? '').replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); }

/* ---------- P1：標準圖圖元格線數量表（圖元單位 m，與 stStdPrims 同格式） ----------
   rows：[{it, fx, v, u}]；回傳表格底下的 y */
function v118QtyTable(P, x, y, TH, rows, opt) {
  opt = opt || {}; const ly = opt.ly || 'STD_QTY', cT = opt.c || '#e2e8f0', cH = opt.ch || '#ffd08a', a = 7;
  const h = TH * 0.72, hf = TH * 0.62, pad = TH * 0.35, lh = TH * 1.05;
  const W = [opt.w0 || 5.4, opt.w1 || 15.0, TH * 2.2, opt.w3 || 3.4, opt.w4 || 1.9], X = [x]; W.forEach(w => X.push(X[X.length - 1] + w));
  const L = (p) => P.push({ t: 'l', p, c: cT, a, ly, d: 0, w: 1, cl: false });
  const T = (tx, ty, hh, s, al, c) => P.push({ t: 't', x: tx, y: ty, h: hh, s: String(s), c: c || cT, a, ly, al: al || 'l', va: 't', rot: 0 });
  const body = rows.filter(r => r && Number.isFinite(+r.v)).map(r => {
    const it = v118Wrap(v118Strip(r.it), h, W[0] - pad * 2), fx = v118Wrap(v118Strip(r.fx) || '—', hf, W[1] - pad * 2), n = Math.max(it.length, fx.length);
    return { it, fx, v: v118Num(r.v, r.u), u: r.u || '', hh: n * lh + pad * 1.4 };
  });
  if (!body.length) return y;
  const top = y, hH = lh + pad * 1.4; let yy = y;
  // 表頭
  ['項　目', '計　算　式', '＝', '數　量', '單位'].forEach((t, k) => T((X[k] + X[k + 1]) / 2, yy - pad * 0.7, h, t, 'c', cH));
  P[P.length - 1].al = 'c'; yy -= hH; L([[x, yy], [X[5], yy]]);
  body.forEach(r => {
    r.it.forEach((s, i) => T(X[0] + pad, yy - pad * 0.7 - i * lh, h, s));
    r.fx.forEach((s, i) => T(X[1] + pad, yy - pad * 0.7 - i * lh, hf, s));
    T((X[2] + X[3]) / 2, yy - pad * 0.7, h, '＝', 'c');
    T(X[4] - pad, yy - pad * 0.7, h, r.v, 'r');
    T((X[4] + X[5]) / 2, yy - pad * 0.7, h, r.u, 'c');
    yy -= r.hh; L([[x, yy], [X[5], yy]]);
  });
  L([[x, top], [X[5], top]]); X.forEach(xx => L([[xx, top], [xx, yy]]));
  return yy - TH * 0.8;
}

/* ---------- P1：出圖包最後的「工程數量總表」（格線表，依工程總表 ttBuild） ---------- */
function v118TotRows() {
  const out = []; if (typeof ttBuild !== 'function') return out; let B; try { B = ttBuild(); } catch (e) { console.error('v118 ttBuild', e); return out; }
  const src = m => (m.src || []).map(s => `${s.n} ${v118Num(s.v, m.u)}`).join('；');
  out.push({ sec: '一、各類型工項數量' });
  B.types.forEach(T => [...T.items.values()].forEach(m => out.push({ c: [T.cat, v118Strip(m.it), m.u, v118Num(m.v, m.u), src(m)] })));
  if (B.M && B.M.length) { out.push({ sec: '二、材料總表' }); B.M.forEach(m => out.push({ c: ['材料', v118Strip(m.it), m.u, v118Num(m.v, m.u), src(m)] })); }
  if (B.E && B.E.length) { out.push({ sec: '三、土方（橫斷面平均斷面法；各斷面面積見橫斷面圖）' }); B.E.forEach(m => out.push({ c: ['土方', v118Strip(m.it), 'm³', v118Num(m.v, 'm³'), src(m)] }));
    out.push({ c: ['土方', '開挖合計', 'm³', v118Num(B.ex, 'm³'), ''] }, { c: ['土方', '回填（填方）合計', 'm³', v118Num(B.bf, 'm³'), ''] }, { c: ['土方', '餘土（開挖−回填）', 'm³', v118Num(B.ex - B.bf, 'm³'), ''] }); }
  return out;
}
function v118TotSheets() {
  const R = v118TotRows(); if (R.filter(r => r.c).length === 0) return [];
  const S = 100, k = S / 1000, F = { x0: 0, y0: 0, w: 420 * k, h: 297 * k, S }, U = PKG_U;
  const cw = [54, 96, 16, 30, 0], x0 = U.x0 + 6; cw[4] = (U.x1 - 6) - x0 - cw.slice(0, 4).reduce((a, b) => a + b, 0);
  const th = 2.6, lh = 3.8, pad = 1.2, hd = ['類　型', '工　項', '單位', '數　量', '出處（各工項分計）'];
  const prep = R.map(r => r.sec ? { sec: r.sec, h: 8 } : (() => { const L = r.c.map((s, j) => j === 3 ? [s] : lyWrap(String(s), j === 4 ? th * 0.85 : th, (cw[j] - 2 * pad) * 0.9)); const n = Math.max(...L.map(q => q.length)); return { L, h: n * lh + pad * 1.6 }; })());
  const pages = []; let cur = null, y = 0; const yTop = U.y1 - 16, yBot = U.y0 + 6;
  prep.forEach(r => { if (!cur || y - r.h < yBot) { cur = []; pages.push(cur); y = yTop - 8; } cur.push(r); y -= r.h; });
  return pages.map((pg, pi) => {
    const D = makeDXFWriter(), pm = lyPM(D, F), ly = 'QTY_TABLE', W = cw.reduce((a, b) => a + b, 0), X = [x0]; cw.forEach(w => X.push(X[X.length - 1] + w));
    pm.T(210, U.y1 - 6, 6, '工程數量總表' + (pages.length > 1 ? `（${pi + 1}/${pages.length}）` : ''), { align: 'c', valign: 'm' }, ly);
    let yy = yTop; const head = () => { pm.L(x0, yy, x0 + W, yy, ly); hd.forEach((t, j) => pm.T((X[j] + X[j + 1]) / 2, yy - 4, th, t, { align: 'c', valign: 'm' }, ly)); yy -= 8; pm.L(x0, yy, x0 + W, yy, ly); };
    head(); let yRow0 = yTop;
    pg.forEach(r => {
      if (r.sec) { pm.T(x0 + pad, yy - 4, th * 1.1, r.sec, { valign: 'm' }, ly); yy -= r.h; pm.L(x0, yy, x0 + W, yy, ly); return; }
      r.L.forEach((L, j) => L.forEach((s, i) => { const yt = yy - pad - i * lh - th * 0.5; if (j === 3) pm.T(X[j + 1] - pad, yt, th, s, { align: 'r', valign: 'm' }, ly); else if (j === 2) pm.T((X[j] + X[j + 1]) / 2, yt, th, s, { align: 'c', valign: 'm' }, ly); else pm.T(X[j] + pad, yt, j === 4 ? th * 0.85 : th, s, { valign: 'm' }, ly); }));
      // 直線只畫在資料列
      X.forEach((xx, j) => { if (j > 0 && j < X.length - 1) pm.L(xx, yy, xx, yy - r.h, ly); });
      yy -= r.h; pm.L(x0, yy, x0 + W, yy, ly);
    });
    pm.L(x0, yRow0, x0, yy, ly); pm.L(x0 + W, yRow0, x0 + W, yy, ly);
    pm.L(X[1], yRow0, X[1], yRow0 - 8, ly); pm.L(X[2], yRow0, X[2], yRow0 - 8, ly); pm.L(X[3], yRow0, X[3], yRow0 - 8, ly); pm.L(X[4], yRow0, X[4], yRow0 - 8, ly);
    if (pi === pages.length - 1) pm.T(x0, yy - 5, 2.4, '註：數量依本系統圖面幾何計算；各結構物計算式見各工項詳圖之數量表；以「支、塊、片」計者取整數。', { valign: 't' }, ly);
    return { kind: 'qty', title: '工程數量總表' + (pages.length > 1 ? `(${pi + 1}/${pages.length})` : ''), D, F, scale: 'N.T.S.', unit: '', warn: '' };
  });
}

/* ---------- P3：出圖包文字避讓（包裝 makeDXFWriter.text） ---------- */
const V118_FIX = /^(PKG_|STD_|PROF_TABLE|PROF_AXIS|SEC_GRID|QTY_|V118_|PKG)/;
function v118Box(x, y, h, s, o) {   // 回傳 4 角（世界座標）
  let w = 0; for (const ch of String(s)) w += /[⺀-￿]/.test(ch) ? h : h * 0.72;
  const xa = o.align === 'c' ? -w / 2 : (o.align === 'r' ? -w : 0), ya = o.valign === 'm' ? -h / 2 : (o.valign === 't' ? -h : 0), g = V118.gap * h;
  const r = (o.rot || 0) * Math.PI / 180, c = Math.cos(r), sn = Math.sin(r);
  const C = [[xa + g, ya + g], [xa + w - g, ya + g], [xa + w - g, ya + h - g], [xa + g, ya + h - g]].map(([u, v]) => [x + u * c - v * sn, y + u * sn + v * c]);
  return { C, w, x0: Math.min(...C.map(p => p[0])), x1: Math.max(...C.map(p => p[0])), y0: Math.min(...C.map(p => p[1])), y1: Math.max(...C.map(p => p[1])) };
}
function v118Hit(A, B) {   // 兩個凸四邊形 SAT
  if (A.x1 <= B.x0 || B.x1 <= A.x0 || A.y1 <= B.y0 || B.y1 <= A.y0) return false;
  for (const Q of [A.C, B.C]) for (let i = 0; i < 2; i++) { const p = Q[i], q = Q[i + 1], nx = -(q[1] - p[1]), ny = q[0] - p[0];
    const pa = A.C.map(v => v[0] * nx + v[1] * ny), pb = B.C.map(v => v[0] * nx + v[1] * ny);
    if (Math.max(...pa) <= Math.min(...pb) || Math.max(...pb) <= Math.min(...pa)) return false; }
  return true;
}
{ const _mk = makeDXFWriter; makeDXFWriter = function () {
  const D = _mk.apply(this, arguments); if (!D || typeof D.text !== 'function') return D;
  const t0 = D.text, l0 = D.line, BX = [];
  const hit = b => { for (const q of BX) if (v118Hit(b, q)) return true; return false; };
  const add = b => BX.push(b);
  D.text = function (x, y, h, str, layer, color, o) {
    o = o || {}; if (!window.DXF_PKG || !V118.avoid || !(h > 0) || !Number.isFinite(x) || !Number.isFinite(y) || !String(str ?? '').length) return t0.apply(this, arguments);
    let b = v118Box(x, y, h, str, o);
    if (V118_FIX.test(String(layer)) || !hit(b)) { add(b); return t0.apply(this, arguments); }
    const r = (o.rot || 0) * Math.PI / 180, ux = Math.cos(r), uy = Math.sin(r), vx = -uy, vy = ux, C = [];
    if (o.rot) { for (let n = 1; n <= 6; n++) C.push([vx * n * h * 1.25, vy * n * h * 1.25], [-vx * n * h * 1.25, -vy * n * h * 1.25]); for (let n = 1; n <= 3; n++) C.push([-ux * n * (b.w + h * 0.6), -uy * n * (b.w + h * 0.6)], [ux * n * (b.w + h * 0.6), uy * n * (b.w + h * 0.6)]); }
    else for (let n = 1; n <= 6; n++) C.push([0, n * h * 1.35], [0, -n * h * 1.35]);
    for (const [dx, dy] of C) { const nb = v118Box(x + dx, y + dy, h, str, o); if (!hit(nb)) {
      add(nb); t0.call(this, x + dx, y + dy, h, str, layer, color, o);
      if (Math.hypot(dx, dy) > h * 1.2) {   // 引線：原錨點 → 新字框最近角
        const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2; let best = nb.C[0], bd = Infinity; nb.C.forEach(p => { const d = Math.hypot(p[0] - cx, p[1] - cy); if (d < bd) { bd = d; best = p; } });
        l0.call(this, cx, cy, 0, best[0], best[1], 0, layer, color); }
      return; } }
    add(b); return t0.apply(this, arguments);
  };
  return D;
}; }

/* ---------- P4：出圖包橫斷面護岸填樣（混凝土 45°、砌石交叉、礫石水平、PC 密斜線） ---------- */
const V118_HP = { REV_WALL: [[45, 1.6]], REV_STONE: [[45, 2.2], [135, 2.2]], REV_GRAVEL: [[0, 1.8]], REV_PC: [[45, 0.9]] };
{ const _rc = rvDxfCross; rvDxfCross = function (D, sec, sx, sy, TH) {
  const r = _rc.apply(this, arguments); if (!window.DXF_PKG) return r;
  try { const k = TH / 2.75; ['L', 'R'].forEach(sd => { const g = rvGeomSec(sec, sd); if (!g || !rvVis(g.R.rv) || (g.R.T && (g.R.T.orig || g.R.T.layered))) return; const sg = g.sg;
    g.G.polys.forEach(pg => { const M = RV_MAT[pg.m] || RV_MAT.conc, hp = V118_HP[M.ly]; if (!hp || pg.pts.length < 3) return; const pts = pg.pts.map(p => [sx(sg * p[0]), sy(p[1])]);
      hp.forEach(([ang, sp]) => v112HatchSeg(pts, ang, sp * k).forEach(([p, q]) => D.line(p[0], p[1], 0, q[0], q[1], 0, 'REV_HATCH', 8))); }); }); } catch (e) { console.error('v118 hatch', e); }
  return r;
}; }
function v118MatLab(g) {   // 護岸主材料文字（引線第二行）
  try { const T = g.R.T, it = (T.items || []).find(i => i.k === T.prim) || (T.items || [])[0]; return it ? v118Strip(it.it).replace(/\s*\(([^)]*)\)/, ' $1') : ''; } catch (e) { return ''; }
}

/* ---------- P7：文字張範本＋匯入 DXF ---------- */
PKG_DEF.xs = [];
const V118_TPL = {
  spec: ['施工規範', '一、一般規定\n1. \n2. \n\n二、施工前準備\n1. \n\n三、施工中注意事項\n1. \n\n四、品質管理\n1. \n\n五、其他\n1. '],
  eco: ['生態友善措施', '【迴避】\n(1) \n\n【縮小】\n(1) \n\n【減輕】\n(1) \n\n【補償】\n(1) '],
  safe: ['職業安全衛生注意事項', '一、施工安全設施\n1. \n\n二、交通維持\n1. \n\n三、緊急應變\n1. '],
  blank: ['說明', '']
};
function v118NoteSheet(x) {
  const S = 100, k = S / 1000, F = { x0: 0, y0: 0, w: 420 * k, h: 297 * k, S }, D = makeDXFWriter(), pm = lyPM(D, F), U = PKG_U, ly = 'PKG_NOTE';
  pm.T(210, U.y1 - 6, 6, x.title || '說明', { align: 'c', valign: 'm' }, ly);
  const colW = (U.x1 - U.x0 - 24) / 2, th = 3.0, lh = 5.0, L = lyWrap(x.text || '', th, colW), per = Math.floor((U.y1 - 18 - U.y0 - 6) / lh);
  L.slice(0, per * 2).forEach((s, i) => { const col = i < per ? 0 : 1; pm.T(U.x0 + 8 + col * (colW + 8), U.y1 - 18 - (i % per) * lh, th, s, { valign: 't' }, ly); });
  const warn = L.length > per * 2 ? `※ 文字超過一張，後面 ${L.length - per * 2} 行未出（請拆成兩張）` : '';
  return { kind: 'note', title: x.title || '說明', D, F, scale: 'N.T.S.', unit: '', warn };
}
function v118DxfPrims(txt) {   // 匯入 DXF：只取 LINE／LWPOLYLINE／POLYLINE／TEXT／MTEXT／CIRCLE／ARC（模型空間），不取圖塊
  const L = String(txt).replace(/\r/g, '').split('\n'), P = []; let i = 0, inEnt = false;
  for (; i + 1 < L.length; i += 2) { if (L[i].trim() === '2' && L[i + 1].trim() === 'ENTITIES') { inEnt = true; i += 2; break; } }
  if (!inEnt) return P;
  let cur = null; const flush = () => { if (!cur) return; const g = cur.g, n = c => +((g[c] || [])[0]);
    if (cur.t === 'LINE') P.push({ t: 'l', p: [[n('10'), n('20')], [n('11'), n('21')]] });
    else if (cur.t === 'LWPOLYLINE') { const xs = g['10'] || [], ys = g['20'] || []; P.push({ t: 'l', p: xs.map((x, j) => [+x, +ys[j]]), cl: (+(g['70'] || [0])[0] & 1) === 1 }); }
    else if (cur.t === 'VERTEX' && cur.pl) cur.pl.p.push([n('10'), n('20')]);
    else if (cur.t === 'TEXT' || cur.t === 'MTEXT') { const s = (g['1'] || []).concat(g['3'] || []).join('').replace(/\\P/g, ' ').replace(/\\[A-Za-z][^;]*;/g, '').replace(/[{}]/g, '').replace(/\\U\+([0-9A-Fa-f]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
      P.push({ t: 't', x: n('10'), y: n('20'), h: n('40') || 2.5, s, rot: +((g['50'] || [0])[0]) || 0 }); }
    else if (cur.t === 'CIRCLE' || cur.t === 'ARC') { const cx = n('10'), cy = n('20'), r = n('40'), a0 = cur.t === 'ARC' ? n('50') : 0, a1 = cur.t === 'ARC' ? n('51') : 360; let s = a1 - a0; if (s <= 0) s += 360; const m = Math.max(8, Math.round(s / 10)), p = [];
      for (let j = 0; j <= m; j++) { const a = (a0 + s * j / m) * Math.PI / 180; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } P.push({ t: 'l', p }); }
    cur = null; };
  let pl = null;
  for (; i + 1 < L.length; i += 2) { const c = L[i].trim(), v = L[i + 1];
    if (c === '0') { flush(); const t = v.trim(); if (t === 'ENDSEC') break;
      if (t === 'POLYLINE') { pl = { t: 'l', p: [] }; P.push(pl); cur = { t, g: {} }; continue; }
      if (t === 'SEQEND') { pl = null; cur = null; continue; }
      cur = { t, g: {}, pl: t === 'VERTEX' ? pl : null }; continue; }
    if (cur) (cur.g[c] = cur.g[c] || []).push(v); }
  flush();
  return P.filter(o => o.t === 't' ? Number.isFinite(o.x) && Number.isFinite(o.y) && o.s : o.p.length > 1 && o.p.every(q => Number.isFinite(q[0]) && Number.isFinite(q[1])));
}
function v118DxfSheet(x) {
  const P = x.prims || []; if (!P.length) return null; const D = makeDXFWriter();
  P.forEach(o => { if (o.t === 'l') D.poly(o.p, 'PKG_IMPORT', 7, 0, !!o.cl); else D.text(o.x, o.y, o.h, o.s, 'PKG_IMPORT', 7, { rot: o.rot || 0 }); });
  const X = pkgParse(D.build()), bb = pkgBB(X.ents); if (!bb) return null; const f = pkgFitScale(bb, 0);
  return { kind: 'note', title: x.title || '匯入圖', X, ents: X.ents, F: pkgFrameAt(bb, f.S), scale: x.scale || 'N.T.S.', unit: '', warn: f.over ? '※ 內容超出圖框' : '' };
}
function v118XsSheets() {
  return ((state.pkg && state.pkg.xs) || []).filter(x => x && x.on !== false).map(x => { try { return x.type === 'dxf' ? v118DxfSheet(x) : v118NoteSheet(x); } catch (e) { console.error('v118 xs', e); return null; } }).filter(Boolean);
}
function v118XsUI() {
  const box = document.getElementById('v118Xs'); if (!box) return; const X = state.pkg.xs = state.pkg.xs || [], e = s => String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  box.innerHTML = `<div class="pkg-note">放在圖目錄之後、位置圖之前，依下列順序各一張。文字張可直接改字；匯入 DXF 只取線、文字、圓弧（不含圖塊），縮放到 A3 圖框內。</div>
    ${X.map((x, i) => `<div style="border:1px solid var(--border-dim,#334155);border-radius:6px;padding:6px;margin:5px 0;">
      <div style="display:flex;gap:6px;align-items:center;"><input type="checkbox" data-v118on="${i}"${x.on !== false ? ' checked' : ''} title="出這一張">
        <input class="input-num" style="flex:1" data-v118t="${i}" value="${e(x.title)}" placeholder="圖名">
        <span style="font-size:11px;color:var(--text-muted)">${x.type === 'dxf' ? `DXF（${(x.prims || []).length} 個圖元）` : '文字張'}</span>
        <button class="btn" data-v118up="${i}" title="上移">▲</button><button class="btn" data-v118del="${i}" title="刪除">✕</button></div>
      ${x.type === 'dxf' ? '' : `<textarea rows="6" data-v118x="${i}" style="width:100%;margin-top:4px;">${e(x.text)}</textarea>`}</div>`).join('')}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">${Object.entries(V118_TPL).map(([k, v]) => `<button class="btn" data-v118add="${k}">＋${v[0]}</button>`).join('')}
      <button class="btn" data-v118imp="1">📂 匯入 DXF 當一張</button><input type="file" id="v118File" accept=".dxf" style="display:none"></div>`;
  box.querySelectorAll('[data-v118t]').forEach(el => el.oninput = () => { X[+el.dataset.v118t].title = el.value; });
  box.querySelectorAll('[data-v118x]').forEach(el => el.oninput = () => { X[+el.dataset.v118x].text = el.value; });
  box.querySelectorAll('[data-v118on]').forEach(el => el.onchange = () => { X[+el.dataset.v118on].on = el.checked; });
  box.querySelectorAll('[data-v118del]').forEach(el => el.onclick = () => { X.splice(+el.dataset.v118del, 1); v118XsUI(); });
  box.querySelectorAll('[data-v118up]').forEach(el => el.onclick = () => { const i = +el.dataset.v118up; if (i > 0) { const t = X[i]; X[i] = X[i - 1]; X[i - 1] = t; v118XsUI(); } });
  box.querySelectorAll('[data-v118add]').forEach(el => el.onclick = () => { const t = V118_TPL[el.dataset.v118add]; X.push({ type: 'text', title: t[0], text: t[1], on: true }); v118XsUI(); });
  const fi = box.querySelector('#v118File'); box.querySelector('[data-v118imp]').onclick = () => fi.click();
  fi.onchange = () => { const f = fi.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const P = v118DxfPrims(rd.result);
    if (!P.length) { updateStatus('⚠ 這個 DXF 讀不到線或文字（只取模型空間的線、文字、圓弧，不含圖塊）。'); return; }
    X.push({ type: 'dxf', title: f.name.replace(/\.dxf$/i, ''), prims: P, on: true }); v118XsUI(); updateStatus(`📂 已匯入「${f.name}」${P.length} 個圖元，出圖包會多一張。`); }; rd.readAsText(f); };
}
{ const _dl = pkgDlg; pkgDlg = function (on) { const r = _dl.apply(this, arguments);
  try { const el = document.getElementById('pkgDlg'); if (el && !document.getElementById('v118Xs')) { const bd = el.querySelector('.pkg-bd'), d = document.createElement('details'); d.className = 'pkg-det'; d.innerHTML = '<summary>文字張／匯入圖（施工規範、生態友善措施…）</summary><div id="v118Xs"></div>'; if (bd) bd.appendChild(d); v118XsUI(); } } catch (e) { console.error('v118 xs ui', e); }
  return r; }; }

/* ---------- 出圖包組合：P1 總表、P6 索引框、P7 文字張、P10 位置座標 ---------- */
{ const _sh = pkgSheets; pkgSheets = function (P) {
  const out = _sh.apply(this, arguments);
  try {
    // P1：結構物數量表（文字）→ 工程數量總表（格線表）
    if (P.parts && P.parts.qty) { const i0 = out.findIndex(s => s.kind === 'qty'); const keep = out.filter(s => s.kind !== 'qty'); const T = v118TotSheets(); if (T.length || i0 >= 0) { out.length = 0; keep.forEach(s => out.push(s)); T.forEach(s => out.push(s)); } }
    // P6：全區平面畫出各張平面詳圖範圍框與張名
    const pl = out.find(s => s.kind === 'plan'), det = out.filter(s => s.kind === 'detail' && s._rect);
    if (pl && det.length) { const ex0 = pl.extra, F = pl.F, k = F.S / 1000, mm = (x, y) => [(x - F.x0) / k, (y - F.y0) / k];
      pl.extra = (FD, FF) => { if (ex0) ex0(FD, FF); const pm = lyPM(FD, FF);
        det.forEach(d => { const r = d._rect, a = mm(r.x0, r.y0), b = mm(r.x1, r.y1); const ca = [Math.max(PKG_PAPER.ix0, a[0]), Math.max(PKG_PAPER.iy0, a[1])], cb = [Math.min(PKG_PAPER.ix1, b[0]), Math.min(PKG_PAPER.iy1, b[1])]; if (cb[0] <= ca[0] || cb[1] <= ca[1]) return;
          pm.P([[ca[0], ca[1]], [cb[0], ca[1]], [cb[0], cb[1]], [ca[0], cb[1]]], 'PKG_INDEXBOX', true, 'DASHED');
          const t = d.title.replace(/^平面詳圖/, '平面詳圖'), th = Math.min(5, Math.max(2.5, (cb[1] - ca[1]) / 8)); pm.T(ca[0] + 1.5, cb[1] - 1.5, th, t, { valign: 't' }, 'PKG_INDEXBOX'); }); }; }
    // P10：位置圖加註工程位置座標（TWD97，中心線中點）
    const lc = out.find(s => s.kind === 'loc'); if (lc) { const A = lyAllAlign(); const p = A.length && A[0].pts.length ? A[0].pts[Math.floor(A[0].pts.length / 2)] : null;
      if (p) { const ex1 = lc.extra; lc.extra = (FD, FF) => { if (ex1) ex1(FD, FF); const pm = lyPM(FD, FF); pm.T(PKG_U.x0 + 1, PKG_U.y0 + 5, 3.0, `工程位置座標：TWD97（${Math.round(p[0])}, ${Math.round(p[1])}）`, {}, 'PKG_NOTE'); }; } }
    // P7：文字張／匯入圖放在最前（圖目錄之後）
    const xs = v118XsSheets(); if (xs.length) out.unshift(...xs);
  } catch (e) { console.error('v118 pkgSheets', e); }
  return out;
}; }
{ const _pp = PKG_PARTS.find(p => p[0] === 'qty'); if (_pp) _pp[1] = '工程數量總表（格線表；各座數量表在各工項詳圖）'; }
