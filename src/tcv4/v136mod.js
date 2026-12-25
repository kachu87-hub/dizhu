/* ============================================================================
   v13.6（2026-12-25）下一步 98（174 號方案 A）：結構物專頁「三視圖」
   - 專頁右側分三窗：上方大窗＋下方左右兩窗；每窗可選「現地橫斷／現地縱斷／現地平面」（主畫布，可拖曳把手、反亮照舊）
     或「本體」標準圖的任一圖塊（平面圖、正視圖、側視圖、剖面…，由標準圖自動切出，各窗自己縮放）
   - 預設：壩、固床工＝上方現地橫斷（與立面同方向）、左下本體平面、右下本體側視／剖面
           護岸、擋土牆＝上方本體立面（沒有就本體斷面）、左下本體平面（沒有就畫本段平面）、右下現地橫斷
   - 點參數欄：現地窗照舊亮；本體窗把該參數加減增量重畫標準圖、比對線長，有變的線亮洋紅（件數類亮範圍框）
   - 改參數後本體窗自動重畫；⤢ 放大單窗、再按還原；PNG 匯出三窗合成圖
   - localStorage dizhu.v136='0' 關（專頁回到單窗）
   ============================================================================ */
var V136 = { on: true, P: null, bb: null, B: [], sig: '', cells: null, max: null, hl: null, hlD: new Map(), busy: 0, t: 0, rvp: null };
try { V136.on = localStorage.getItem('dizhu.v136') !== '0'; } catch (e) { }
if (V136.on && typeof PG !== 'undefined') PG.view = 'TRI';
const V136_CELLS = ['top', 'bl', 'br'];
const V136_LIVE = { CROSS: '現地橫斷', PROFILE: '現地縱斷', '2D': '現地平面' };

/* ---------------- 版面 CSS ---------------- */
(function () {
  const s = document.createElement('style');
  s.textContent = `
  #v136Tri { display:none; }
  body.pg-on.pg-tri #v136Tri { display:block; flex:1 1 auto; position:relative; min-height:0; background:#070a0f; }
  body.pg-on.pg-tri #viewportWrap { position:absolute !important; z-index:16; flex:none !important; }
  body.pg-on.pg-tri #viewCtl { transform:scale(.78); transform-origin:right center; }
  body.pg-on.pg-tri #hudTopLeft { display:none; }
  .v136-cell { position:absolute; border:1px solid #1e3a5f; background:#0b1018; overflow:hidden; }
  .v136-cell.live { border-color:#0e7490; }
  .v136-hd { position:absolute; left:0; top:0; right:0; height:26px; display:flex; align-items:center; gap:6px; padding:0 6px; background:#0f1c2e; border-bottom:1px solid #1e3a5f; color:#cbd5e1; font-size:12px; z-index:2; white-space:nowrap; }
  .v136-cell.live .v136-hd { background:#0b2a35; }
  .v136-hd b { color:#7dd3fc; font-weight:700; overflow:hidden; text-overflow:ellipsis; }
  .v136-hd .v136-tag { font-size:10.5px; color:#94a3b8; }
  .v136-hd select { margin-left:auto; max-width:46%; font-size:11.5px; padding:0 3px; height:20px; background:#0b1018; color:#e2e8f0; border:1px solid #334155; border-radius:3px; }
  .v136-hd button { font-size:11px; padding:0 6px; height:20px; line-height:18px; background:#0b1018; color:#cbd5e1; border:1px solid #334155; border-radius:3px; cursor:pointer; }
  .v136-hd button:hover, .v136-hd select:hover { border-color:#22d3ee; }
  body.pg-on.pg-tri #pgBar .btn { padding:3px 7px; }
  .v136-cv { position:absolute; left:0; top:26px; width:100%; height:calc(100% - 26px); cursor:grab; display:block; }
  .v136-msg { position:absolute; left:8px; bottom:6px; font-size:11px; color:#94a3b8; pointer-events:none; z-index:2; }
  .v136-hlt { position:absolute; right:8px; bottom:6px; font-size:11.5px; color:#ff9ff0; background:rgba(11,16,24,.85); padding:1px 6px; border-radius:3px; pointer-events:none; z-index:2; display:none; }
  `;
  document.head.appendChild(s);
})();

/* ---------------- 標準圖切圖塊（格網連通區塊）＋命名 ---------------- */
const V136_KW = /(平面|正視|立面|前視|側視|剖面|斷面|縱斷|橫斷|數量|配筋|鋼筋|詳圖|大樣|說明|樁位|收頭)/;
function v136Role(nm) {
  nm = String(nm).replace(/\s+/g, '');
  if (/數量|說明|鋼筋表|材料/.test(nm)) return 'qty';
  if (/平面/.test(nm)) return 'plan';
  if (/正視|立面|前視/.test(nm)) return 'elev';
  if (/側視/.test(nm)) return 'side';
  if (/剖面|斷面|^S\d|\dK\+\d/.test(nm)) return 'sect';
  return '';
}
function v136TextBox(o) {   // 文字外框（世界座標）
  const w = String(o.s).length * o.h * 0.9, h = o.h;
  let x0 = o.al === 'c' ? o.x - w / 2 : (o.al === 'r' ? o.x - w : o.x), y0 = o.va === 't' ? o.y - h : (o.va === 'm' ? o.y - h / 2 : o.y);
  if (o.rot && Math.abs(o.rot) > 45) return [o.x - h, o.y - w, o.x + h, o.y + w];
  return [x0, y0, x0 + w, y0 + h];
}
function v136Comp(P, bb, txt, R, cs) {   // 格網連通區（txt＝文字也算；R＝膨脹格數）→ [{x0,y0,x1,y1,n}]
  const W = bb.x1 - bb.x0, H = bb.y1 - bb.y0, nx = Math.ceil(W / cs) + 1, ny = Math.ceil(H / cs) + 1, G = new Uint8Array(nx * ny), area = W * H;
  const mk = (x, y) => { const i = Math.floor((x - bb.x0) / cs), j = Math.floor((y - bb.y0) / cs); if (i >= 0 && j >= 0 && i < nx && j < ny) G[j * nx + i] = 1; };
  P.forEach(o => {
    if (o.t === 'l') { const p = o.p; if (!p || p.length < 2) return;
      let a0 = Infinity, b0 = Infinity, a1 = -Infinity, b1 = -Infinity; p.forEach(v => { a0 = Math.min(a0, v[0]); a1 = Math.max(a1, v[0]); b0 = Math.min(b0, v[1]); b1 = Math.max(b1, v[1]); });
      if ((a1 - a0) * (b1 - b0) > 0.45 * area) return;   // 圖框類不計（會把整張連成一塊）
      for (let i = 0; i < p.length - 1 + (o.cl ? 1 : 0); i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.min(400, Math.max(1, Math.ceil(L / (cs * 0.5)))); for (let k = 0; k <= n; k++) mk(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); } }
    else if (txt && o.t === 't' && o.s && !o._sheet) { const r = v136TextBox(o); for (let x = r[0]; x <= r[2] + 1e-9; x += cs * 0.7) for (let y = r[1]; y <= r[3] + 1e-9; y += cs * 0.7) mk(x, y); mk(r[2], r[3]); }
  });
  const D = new Uint8Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (G[j * nx + i]) for (let dj = -R; dj <= R; dj++) for (let di = -R; di <= R; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < nx && b < ny) D[b * nx + a] = 1; }
  const lab = new Int32Array(nx * ny).fill(-1), out = [];
  for (let s0 = 0; s0 < nx * ny; s0++) { if (!D[s0] || lab[s0] >= 0) continue; const id = out.length, st = [s0]; lab[s0] = id; let i0 = Infinity, j0 = Infinity, i1 = -Infinity, j1 = -Infinity, n = 0;
    while (st.length) { const c = st.pop(), i = c % nx, j = (c - i) / nx; if (G[c]) { n++; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j); }
      [c - 1, c + 1, c - nx, c + nx].forEach(q => { if (q < 0 || q >= nx * ny || lab[q] >= 0 || !D[q]) return; if ((q === c - 1 && i === 0) || (q === c + 1 && i === nx - 1)) return; lab[q] = id; st.push(q); }); }
    out.push(n ? { x0: bb.x0 + i0 * cs, y0: bb.y0 + j0 * cs, x1: bb.x0 + (i1 + 1) * cs, y1: bb.y0 + (j1 + 1) * cs, n } : null); }
  return out.filter(Boolean);
}
function v136RectD(a, b) { const dx = Math.max(0, a[0] - b[2], b[0] - a[2]), dy = Math.max(0, a[1] - b[3], b[1] - a[3]); return Math.hypot(dx, dy); }
function v136Blocks(P, bb) {
  const W = bb.x1 - bb.x0, H = bb.y1 - bb.y0; if (!(W > 0 && H > 0)) return [];
  const cs = Math.max(W, H) / 240;
  // 整張圖的總標題（在所有線條之上）不算進任何圖塊
  let ly1 = -Infinity; P.forEach(o => { if (o.t === 'l') o.p.forEach(v => { if (v[1] > ly1) ly1 = v[1]; }); });
  const on0 = (() => { try { const o = pgObj(); return o ? String(pgName(o, PG.kind)) : ''; } catch (e) { return ''; } })();
  P.forEach(o => { if (o.t === 't') { const ss = String(o.s).replace(/\s+/g, ''); if (/STD_TITLE/.test(o.ly || '') && !/圖|斷面|剖面|數量/.test(ss) && (o.y > ly1 + 0.3 * o.h || (on0 && String(o.s).startsWith(on0)))) o._sheet = 1; else delete o._sheet; } });
  let B = v136Comp(P, bb, true, 2, cs); if (!B.length) return [];
  // 一塊裡有兩個以上視圖標題（…圖）→ 依標題拆開：只用線條、少膨脹再找連通區，各歸最近的標題
  const sq = o => String(o.s).replace(/\s+/g, ''), TT = P.filter(o => o.t === 't' && o.s && !o._sheet && ((/圖/.test(sq(o)) && V136_KW.test(sq(o)) && !/見.{0,6}圖/.test(sq(o))) || /數量計算|數量表/.test(sq(o))));
  const hs = TT.map(o => o.h).sort((a, b) => a - b), hT = hs.length ? hs[Math.floor(hs.length / 2)] : 0, titles = TT.filter(o => o.h >= 0.6 * hT).map(o => ({ o, r: v136TextBox(o) }));
  const sub = [];
  B.forEach(b => { const tin = titles.filter(t => { const cx = (t.r[0] + t.r[2]) / 2, cy = (t.r[1] + t.r[3]) / 2; return cx >= b.x0 - cs && cx <= b.x1 + cs && cy >= b.y0 - cs && cy <= b.y1 + cs; });
    if (tin.length < 2) { sub.push(b); return; }
    const C = v136Comp(P.filter(o => { if (o.t !== 'l') return false; return o.p.every(v => v[0] >= b.x0 - cs && v[0] <= b.x1 + cs && v[1] >= b.y0 - cs && v[1] <= b.y1 + cs); }), b, false, 1, cs);
    const G = tin.map(t => ({ x0: t.r[0], y0: t.r[1], x1: t.r[2], y1: t.r[3], n: 0, t: t.o.s }));
    C.forEach(c => { let bi = 0, bd = Infinity; tin.forEach((t, i) => { const d = v136RectD([c.x0, c.y0, c.x1, c.y1], t.r); if (d < bd) { bd = d; bi = i; } }); const g = G[bi]; g.x0 = Math.min(g.x0, c.x0); g.y0 = Math.min(g.y0, c.y0); g.x1 = Math.max(g.x1, c.x1); g.y1 = Math.max(g.y1, c.y1); g.n += c.n; });
    G.forEach(g => { if (g.n) sub.push(g); }); });
  B = sub;
  // 只有文字的圖塊（標題、說明列）併到最近的圖塊；數量表類保留
  const inB = (b, x, y) => x >= b.x0 - cs && x <= b.x1 + cs && y >= b.y0 - cs && y <= b.y1 + cs;
  const nLine = b => P.reduce((n, o) => { if (o.t !== 'l' || !o.p.length) return n; const v = o.p[Math.floor(o.p.length / 2)]; return n + (inB(b, v[0], v[1]) ? 1 : 0); }, 0);
  const isQty = b => P.some(o => o.t === 't' && !o._sheet && /數量/.test(o.s) && inB(b, o.x, o.y));
  for (let it = 0; it < 30; it++) { let done = true;
    for (let i = 0; i < B.length; i++) { const b = B[i]; if (B.length < 2 || nLine(b) > 3 || isQty(b)) continue;
      let bj = -1, bd = Infinity; B.forEach((c, j) => { if (j === i) return; const d = v136RectD([b.x0, b.y0, b.x1, b.y1], [c.x0, c.y0, c.x1, c.y1]); if (d < bd) { bd = d; bj = j; } });
      if (bj < 0 || bd > 0.25 * Math.max(W, H)) continue; const c = B[bj]; c.x0 = Math.min(c.x0, b.x0); c.y0 = Math.min(c.y0, b.y0); c.x1 = Math.max(c.x1, b.x1); c.y1 = Math.max(c.y1, b.y1); c.n = (c.n || 0) + (b.n || 0); if (b.t && !c.t) c.t = b.t; B.splice(i, 1); done = false; break; }
    if (done) break; }
  const big = Math.max(...B.map(b => Math.hypot(b.x1 - b.x0, b.y1 - b.y0)));
  B = B.filter(b => Math.hypot(b.x1 - b.x0, b.y1 - b.y0) >= 0.1 * big || b.n > 60);
  // 命名：區塊內含關鍵字的文字（取字高最大者），否則最大字
  B.forEach((b, k) => {
    const T = P.filter(o => o.t === 't' && o.s && !o._sheet && String(o.s).trim()).filter(o => { const r = v136TextBox(o), cx = (r[0] + r[2]) / 2, cy = (r[1] + r[3]) / 2; return cx >= b.x0 - cs && cx <= b.x1 + cs && cy >= b.y0 - cs && cy <= b.y1 + cs; });
    const sq2 = o => String(o.s).replace(/\s+/g, ''), kw = T.filter(o => V136_KW.test(sq2(o))).sort((a, c) => ((/圖/.test(sq2(c)) ? 1 : 0) - (/圖/.test(sq2(a)) ? 1 : 0)) || (c.h - a.h))[0], any = T.slice().sort((a, c) => c.h - a.h)[0];
    let nm = b.t || (kw ? kw.s : (any && any.h >= 0.6 * Math.max(...T.map(o => o.h)) ? any.s : ''));
    nm = String(nm).replace(/\s+/g, ' ').replace(/([\u4e00-\u9fff（）()]) (?=[\u4e00-\u9fff（）()])/g, '$1').replace(/S\s*=\s*1\s*[:：]\s*\d+/i, '').replace(/[（(][^）)]{8,}[）)]/g, '').trim();
    const o = typeof pgObj === 'function' ? pgObj() : null, on = o ? String(pgName(o, PG.kind)) : ''; if (on && nm.startsWith(on) && nm.length > on.length + 1) nm = nm.slice(on.length).trim();
    if (nm.length > 20) nm = nm.slice(0, 20) + '…';
    b.nm = nm || `圖塊 ${k + 1}`; b.role = v136Role(b.nm); b.area = (b.x1 - b.x0) * (b.y1 - b.y0);
  });
  // 同名且重疊者合併
  for (let i = 0; i < B.length; i++) for (let j = B.length - 1; j > i; j--) { const a = B[i], c = B[j]; if (a.nm === c.nm && v136RectD([a.x0, a.y0, a.x1, a.y1], [c.x0, c.y0, c.x1, c.y1]) <= cs) { a.x0 = Math.min(a.x0, c.x0); a.y0 = Math.min(a.y0, c.y0); a.x1 = Math.max(a.x1, c.x1); a.y1 = Math.max(a.y1, c.y1); a.n = (a.n || 0) + (c.n || 0); a.area = (a.x1 - a.x0) * (a.y1 - a.y0); B.splice(j, 1); } }
  // 同名者加序號
  const cnt = {}; B.forEach(b => { cnt[b.nm] = (cnt[b.nm] || 0) + 1; }); const seen = {}; B.forEach(b => { if (cnt[b.nm] > 1) { seen[b.nm] = (seen[b.nm] || 0) + 1; b.nm = `${b.nm} (${seen[b.nm]})`; } });
  B.sort((a, b) => (b.y1 - a.y1) || (a.x0 - b.x0));
  B.forEach((b, i) => { b.id = 'B' + i; });
  return B;
}

/* ---------------- 物件簽章、標準圖重建 ---------------- */
function v136Sig() {
  const o = pgObj(); if (!o) return '';
  try { return JSON.stringify(PG.kind === 'st' ? [o.id, o.type, o.sty, o.p, o.sp, o.w, o.a, o.sta, o.zB, o.link, o.dir] : [o.id, o.type, o.p, o.s0, o.s1, o.side, o.cps, o.zb]); } catch (e) { return String(Date.now()); }
}
function v136Rebuild() {
  const r = pgStdPrims(); V136.sig = v136Sig(); V136.hlD.clear(); V136.rvp = null;
  if (!r) { V136.P = null; V136.bb = null; V136.B = []; return; }
  V136.P = r.P; V136.bb = r.bb; V136.B = v136Blocks(r.P, r.bb);
}
function v136Blk(id) { return V136.B.find(b => b.id === id) || null; }
function v136Pick(roles, used) {   // 依角色順序挑還沒用過的圖塊
  if (roles[0] === 'side' || roles[0] === 'sect') { const K = V136.B.filter(b => b.role === 'sect' && /\dK\+\d/.test(b.nm) && !used.includes(b.id)); if (!V136.B.some(b => b.role === 'side') && K.length >= 3) { const sv = b => { const m = /(\d+)K\+(\d+(?:\.\d+)?)/.exec(b.nm); return m ? +m[1] * 1000 + +m[2] : 0; }; K.sort((a, b) => sv(a) - sv(b)); return K[Math.floor(K.length / 2)].id; } }
  const sc = b => (V136_KW.test(b.nm.replace(/\s+/g, '')) ? 2 : 0) - (/^壩翼/.test(b.nm) ? 1 : 0);
  for (const ro of roles) { const c = V136.B.filter(b => b.role === ro && !used.includes(b.id)).sort((a, b) => (sc(b) - sc(a)) || (b.area - a.area))[0]; if (c) return c.id; }
  return null;
}
function v136Defaults() {
  const used = [], C = {};
  const take = (cell, roles, fb) => { let id = v136Pick(roles, used); if (!id && fb) id = fb; if (!id) { const c = V136.B.filter(b => b.role !== 'qty' && !used.includes(b.id)).sort((a, b) => b.area - a.area)[0]; id = c ? c.id : (V136.B[0] ? V136.B[0].id : 'ALL'); } used.push(id); C[cell] = { src: id, v: null, user: false }; };
  if (PG.kind === 'st') {
    C.top = { src: 'L:CROSS' };
    take('bl', ['plan']); take('br', ['side', 'sect', 'elev']);
  } else {
    C.br = { src: 'L:CROSS' };
    take('top', ['elev', 'sect', 'side']);
    const pl = v136Pick(['plan'], used); if (pl) { used.push(pl); C.bl = { src: pl, v: null, user: false }; } else C.bl = { src: 'RVPLAN', v: null, user: false };
  }
  V136.cells = C; V136.max = null;
}
function v136LiveCell() { return V136_CELLS.find(c => V136.cells && V136.cells[c] && /^L:/.test(V136.cells[c].src)) || null; }

/* ---------------- DOM ---------------- */
function v136Build() {
  if (document.getElementById('v136Tri')) return true;
  const vw = document.getElementById('viewportWrap'); if (!vw) return false;
  const d = document.createElement('div'); d.id = 'v136Tri';
  d.innerHTML = V136_CELLS.map(c => `<div class="v136-cell" data-c="${c}"><div class="v136-hd"><b class="v136-t"></b><span class="v136-tag"></span><select title="這一窗要看什麼：現地（含地形，可拖曳把手）或本體標準圖的某一圖塊" onchange="v136SetSrc('${c}',this.value)"></select><button onclick="v136Fit('${c}')" title="這一窗縮放到全圖">全圖</button><button class="v136-mx" onclick="v136Max('${c}')" title="放大成整個右側；再按一次還原三窗">⤢</button></div><canvas class="v136-cv"></canvas><div class="v136-msg"></div><div class="v136-hlt"></div></div>`).join('');
  vw.parentNode.insertBefore(d, vw);
  d.querySelectorAll('.v136-cv').forEach(cv => v136Wire(cv));
  if (window.ResizeObserver) new ResizeObserver(() => { if (v136Is()) v136Layout(); }).observe(d);
  return true;
}
function v136Is() { return typeof PG !== 'undefined' && PG.on && PG.view === 'TRI' && document.body.classList.contains('pg-tri'); }
function v136Rects() {   // 各窗在 #v136Tri 內的位置（px）
  const d = document.getElementById('v136Tri'), W = d.clientWidth, H = d.clientHeight, g = 4;
  if (V136.max) { const R = {}; V136_CELLS.forEach(c => { R[c] = c === V136.max ? { x: 0, y: 0, w: W, h: H } : null; }); return R; }
  const ht = Math.round(H * 0.5), wl = Math.round(W * 0.54);
  return { top: { x: 0, y: 0, w: W, h: ht - g / 2 }, bl: { x: 0, y: ht + g / 2, w: wl - g / 2, h: H - ht - g / 2 }, br: { x: wl + g / 2, y: ht + g / 2, w: W - wl - g / 2, h: H - ht - g / 2 } };
}
function v136Layout() {
  const d = document.getElementById('v136Tri'), vw = document.getElementById('viewportWrap'), cs = d && d.parentNode; if (!d || !vw || !V136.cells || !v136Is()) return;   // 已離開三視圖（如 pgOpen 後立刻 pgView）就不再搬主畫布
  const R = v136Rects(), live = v136LiveCell(), dr = d.getBoundingClientRect(), cr = cs.getBoundingClientRect();
  V136_CELLS.forEach(c => {
    const el = d.querySelector(`.v136-cell[data-c="${c}"]`), r = R[c], C = V136.cells[c]; if (!el) return;
    if (!r) { el.style.display = 'none'; return; }
    el.style.display = ''; Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    el.classList.toggle('live', c === live);
    el.querySelector('.v136-cv').style.display = c === live ? 'none' : 'block';
    el.querySelector('.v136-mx').textContent = V136.max ? '⤡' : '⤢';
  });
  if (live && R[live]) { const r = R[live]; Object.assign(vw.style, { left: (dr.left - cr.left + r.x + 1) + 'px', top: (dr.top - cr.top + r.y + 27) + 'px', width: Math.max(10, r.w - 2) + 'px', height: Math.max(10, r.h - 28) + 'px', display: '' }); }
  else Object.assign(vw.style, { left: '-9999px', top: '0px', width: '400px', height: '300px' });
  v136Head(); V136_CELLS.forEach(c => { if (c !== live) v136Draw(c); });
}
function v136Opts(cur) {
  const live = Object.keys(V136_LIVE).map(k => `<option value="L:${k}"${cur === 'L:' + k ? ' selected' : ''}>${V136_LIVE[k]}</option>`).join('');
  const blk = V136.B.map(b => `<option value="${b.id}"${cur === b.id ? ' selected' : ''}>${escAttr(b.nm)}</option>`).join('') + `<option value="ALL"${cur === 'ALL' ? ' selected' : ''}>整張標準圖</option>` + (PG.kind === 'rv' ? `<option value="RVPLAN"${cur === 'RVPLAN' ? ' selected' : ''}>本段平面（中心線＋護岸線）</option>` : '');
  return `<optgroup label="現地（含地形，可拖曳把手）">${live}</optgroup><optgroup label="本體（標準圖）">${blk}</optgroup>`;
}
function v136Title(src) {
  if (/^L:/.test(src)) return V136_LIVE[src.slice(2)] || '現地';
  if (src === 'ALL') return '整張標準圖'; if (src === 'RVPLAN') return '本段平面';
  const b = v136Blk(src); return b ? b.nm : '本體';
}
function v136Head() {
  const d = document.getElementById('v136Tri'); if (!d || !V136.cells) return;
  V136_CELLS.forEach(c => { const el = d.querySelector(`.v136-cell[data-c="${c}"]`), C = V136.cells[c]; if (!el || !C) return; const live = /^L:/.test(C.src);
    el.querySelector('.v136-t').textContent = v136Title(C.src); el.querySelector('.v136-tag').textContent = live ? '現地・含地形' : '本體';
    const sel = el.querySelector('select'), h = v136Opts(C.src); if (sel._h !== h) { sel.innerHTML = h; sel._h = h; } sel.value = C.src; });
}

/* ---------------- 進出三視圖 ---------------- */
function v136Enter() {
  if (!v136Build()) return false;
  document.body.classList.remove('pg-std'); document.body.classList.add('pg-tri');
  try { v136Rebuild(); } catch (e) { console.error('v136Rebuild', e); }
  if (!V136.cells || V136.cells._k !== PG.kind + '|' + PG.id) { v136Defaults(); V136.cells._k = PG.kind + '|' + PG.id; }
  const live = v136LiveCell(); v136Live(live ? V136.cells[live].src.slice(2) : 'CROSS', true);
  requestAnimationFrame(() => { v136Layout(); requestAnimationFrame(() => { v136FitLive(); V136_CELLS.forEach(c => { const C = V136.cells[c]; if (C && !/^L:/.test(C.src)) { C.user = false; C.v = null; } }); v136Layout(); setTimeout(() => v136FitLive(true), 80); }); });
  return true;
}
function v136Exit() {
  document.body.classList.remove('pg-tri'); const vw = document.getElementById('viewportWrap');
  if (vw) ['position', 'left', 'top', 'width', 'height', 'display'].forEach(k => { vw.style[k] = ''; });
}
function v136Live(v, quiet) {
  setViewMode(v);
  if (v === 'CROSS') { state.crossDisplayMode = 'SINGLE'; const k = pgSecIdx(); if (k >= 0) selectStationIndex(k); }
  if (!quiet) requestAnimationFrame(() => requestAnimationFrame(() => { v136FitLive(); setTimeout(() => v136FitLive(true), 60); }));
}
function v136FitLive(soft) { if (!v136Is()) return; const pv = PG.view; PG.view = state.viewMode; try { V136._pgFit(soft); } finally { PG.view = pv; } }
function v136SetSrc(cell, src) {
  const C = V136.cells; if (!C || !C[cell]) return;
  if (/^L:/.test(src)) {   // 現地只有一窗（主畫布）：搬到這一窗，原本那一窗改成本體圖塊
    const old = v136LiveCell();
    if (old && old !== cell) { const used = V136_CELLS.filter(c => c !== old && c !== cell).map(c => C[c].src), prev = C[cell].src; C[old] = { src: !/^L:/.test(prev) ? prev : (v136Pick(['elev', 'sect', 'side', 'plan'], used) || 'ALL'), v: null, user: false }; }
    C[cell] = { src }; v136Live(src.slice(2));
  } else C[cell] = { src, v: null, user: false };
  v136Layout(); updateStatus(`🗗 ${({ top: '上方', bl: '左下', br: '右下' })[cell]}窗改看「${v136Title(src)}」${/^L:/.test(src) ? '（現地只有一窗；其他窗為本體標準圖）' : ''}。`);
}
function v136Max(cell) { V136.max = V136.max === cell ? null : cell; v136Layout(); requestAnimationFrame(() => { v136FitLive(true); V136_CELLS.forEach(c => { const C = V136.cells[c]; if (C && !C.user) C.v = null; v136Draw(c); }); }); }
function v136Fit(cell) { const C = V136.cells && V136.cells[cell]; if (!C) return; if (/^L:/.test(C.src)) { v136FitLive(); return; } C.v = null; C.user = false; v136Draw(cell); }

/* ---------------- 本體窗繪圖 ---------------- */
function v136Cv(cell) { const d = document.getElementById('v136Tri'); return d && d.querySelector(`.v136-cell[data-c="${cell}"] .v136-cv`); }
function v136Box(src) {
  if (src === 'ALL' || !V136.bb) return V136.bb;
  if (src === 'RVPLAN') { const R = v136RvPlan(); return R && R.bb; }
  const b = v136Blk(src); return b || V136.bb;
}
function v136FitV(cv, b) { const r = cv.getBoundingClientRect(); if (!b || !r.width) return null; const pad = 16; return { cx: (b.x0 + b.x1) / 2, cy: (b.y0 + b.y1) / 2, k: Math.max(1e-6, Math.min((r.width - 2 * pad) / Math.max(1e-6, b.x1 - b.x0), (r.height - 2 * pad) / Math.max(1e-6, b.y1 - b.y0))) }; }
function v136Draw(cell) {
  const C = V136.cells && V136.cells[cell], cv = v136Cv(cell); if (!C || !cv || /^L:/.test(C.src)) return;
  const r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1; if (!r.width || !r.height) return;
  if (cv.width !== Math.round(r.width * d) || cv.height !== Math.round(r.height * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); }
  const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.fillStyle = '#0b1018'; c.fillRect(0, 0, r.width, r.height);
  const msg = cv.parentNode.querySelector('.v136-msg'), hlt = cv.parentNode.querySelector('.v136-hlt');
  if (C.src === 'RVPLAN') { v136DrawRvPlan(c, cv, C, r); return; }
  if (!V136.P) { msg.textContent = '此型式沒有標準圖'; hlt.style.display = 'none'; return; }
  if (!C.v) C.v = v136FitV(cv, v136Box(C.src)); const V = C.v; if (!V) return;
  const W = r.width, H = r.height, X = (x, y) => [W / 2 + (x - V.cx) * V.k, H / 2 - (y - V.cy) * V.k];
  const x0 = V.cx - W / 2 / V.k, x1 = V.cx + W / 2 / V.k, y0 = V.cy - H / 2 / V.k, y1 = V.cy + H / 2 / V.k;
  c.lineJoin = 'round';
  V136.P.forEach(o => {
    if (o.t === 'f') return;
    if (o.t === 'l') { const p = o.p; let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity; for (const v of p) { if (v[0] < a0) a0 = v[0]; if (v[0] > a1) a1 = v[0]; if (v[1] < b0) b0 = v[1]; if (v[1] > b1) b1 = v[1]; } if (a1 < x0 || a0 > x1 || b1 < y0 || b0 > y1) return;
      c.beginPath(); p.forEach((v, i) => { const s = X(v[0], v[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); if (o.cl) c.closePath(); c.strokeStyle = o.c === '#ffffff' ? '#e2e8f0' : o.c; c.lineWidth = /DIM|標註/i.test(o.ly || '') ? 0.7 : (o.w >= 0.5 ? 1.1 : 0.9); c.setLineDash(o.d === 1 ? [6, 4] : (o.d === 2 ? [12, 3, 2, 3] : [])); c.stroke(); return; }
    const px = o.h * V.k; if (px < 3 || o.x < x0 - 50 || o.x > x1 + 50 || o.y < y0 - 5 || o.y > y1 + 5) return; const s = X(o.x, o.y);
    c.save(); c.translate(s[0], s[1]); if (o.rot) c.rotate(-o.rot * Math.PI / 180);
    c.font = `${px}px "Noto Sans TC","JetBrains Mono",sans-serif`; c.fillStyle = o.c; c.textAlign = o.al === 'c' ? 'center' : (o.al === 'r' ? 'right' : 'left'); c.textBaseline = o.va === 't' ? 'top' : (o.va === 'm' ? 'middle' : 'bottom'); c.fillText(o.s, 0, 0); c.restore();
  });
  c.setLineDash([]);
  msg.textContent = '';
  const D = v136HlGet('std'); hlt.style.display = 'none';
  if (D && (D.segs.length || D.box)) { const n = v136Paint(c, D, p => X(p[0], p[1]), [x0, y0, x1, y1]); if (V136.hl && V136.hl.lab) { hlt.textContent = n ? V136.hl.lab : `${V136.hl.lab}（此窗範圍內無變動線）`; hlt.style.display = 'block'; } }
  else if (V136.hl && V136.hl.lab && D && !D.pending) { hlt.textContent = `${V136.hl.lab}：不影響此圖`; hlt.style.display = 'block'; }
}
function v136Paint(c, D, map, vb) {   // 亮線（洋紅＋光暈）；回傳此窗內可見的亮線數
  let n = 0; c.save(); c.setLineDash([]); c.lineJoin = 'round'; c.lineCap = 'round'; c.strokeStyle = '#ff4fd8'; c.lineWidth = 2.4; c.shadowColor = '#ff4fd8'; c.shadowBlur = 5;
  const inV = p => !vb || (p[0] >= vb[0] && p[0] <= vb[2] && p[1] >= vb[1] && p[1] <= vb[3]);
  c.beginPath(); D.segs.forEach(([a, b]) => { if (inV(a) || inV(b)) n++; const p = map(a), q = map(b); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); }); c.stroke();
  if (D.box) { const b = D.box, q = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; if (q.some(inV)) n++; c.setLineDash([5, 3]); c.beginPath(); q.map(map).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.stroke(); c.setLineDash([]); }
  c.shadowBlur = 0;
  if (D.kind === 'len') { const seen = new Set(); let m = 0; D.segs.forEach(s => s.forEach(p => { const id = p[0].toFixed(3) + ',' + p[1].toFixed(3); if (seen.has(id) || m > 60) return; seen.add(id); m++; const q = map(p); c.beginPath(); c.arc(q[0], q[1], 2.6, 0, 7); c.fillStyle = '#ffe600'; c.fill(); c.strokeStyle = '#ff4fd8'; c.lineWidth = 1; c.stroke(); })); }
  c.restore(); return n;
}

/* ---------------- 護岸「本段平面」 ---------------- */
function v136RvPlan() {
  if (V136.rvp) return V136.rvp; const rv = pgObj(); if (!rv || PG.kind !== 'rv') return null;
  let L = null; try { L = rvPlanLines(rv, 1); } catch (e) { return null; } if (!L) return null;
  const lines = [], bb = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity }, xy = q => q.x !== undefined ? [q.x, q.y] : q, ext = p => { bb.x0 = Math.min(bb.x0, p[0]); bb.x1 = Math.max(bb.x1, p[0]); bb.y0 = Math.min(bb.y0, p[1]); bb.y1 = Math.max(bb.y1, p[1]); };
  (L.pieces || []).forEach(pc => ['toe', 'top', 'back'].forEach(k => { const P = (pc[k] || []).map(xy).filter(p => Number.isFinite(p[0]) && Number.isFinite(p[1])); if (P.length > 1) { lines.push({ k, P }); P.forEach(ext); } }));
  const lim = rvLim(rv), cl = [], tk = [];
  for (let s = lim.a - 10; s <= lim.b + 10 + 1e-9; s += Math.max(1, (lim.b - lim.a + 20) / 200)) { const g = getPointAndNormalAtStation(s); if (g) cl.push([g.x, g.y]); }
  const st = Math.max(10, Math.pow(10, Math.floor(Math.log10(Math.max(10, lim.b - lim.a)))) / (lim.b - lim.a > 200 ? 1 : 2));
  for (let s = Math.ceil(lim.a / st) * st; s <= lim.b + 1e-9; s += st) { const g = getPointAndNormalAtStation(s); if (g) tk.push({ s, x: g.x, y: g.y, nx: g.nx, ny: g.ny }); }
  if (!Number.isFinite(bb.x0)) cl.forEach(ext); if (!Number.isFinite(bb.x0)) return null;
  const e = Math.max(5, 0.05 * Math.max(bb.x1 - bb.x0, bb.y1 - bb.y0)); bb.x0 -= e; bb.x1 += e; bb.y0 -= e; bb.y1 += e;
  V136.rvp = { lines, cl, tk, bb }; return V136.rvp;
}
function v136DrawRvPlan(c, cv, C, r) {
  const R = v136RvPlan(), msg = cv.parentNode.querySelector('.v136-msg'), hlt = cv.parentNode.querySelector('.v136-hlt'); if (!R) { msg.textContent = '無平面線'; return; }
  if (!C.v) C.v = v136FitV(cv, R.bb); const V = C.v, W = r.width, H = r.height, X = (x, y) => [W / 2 + (x - V.cx) * V.k, H / 2 - (y - V.cy) * V.k];
  const rv = pgObj(), col = rv && rv.side === 'L' ? '#22d3ee' : '#f472b6';
  c.lineJoin = 'round';
  c.strokeStyle = '#ef4444'; c.lineWidth = 1; c.setLineDash([10, 3, 2, 3]); c.beginPath(); R.cl.forEach((p, i) => { const s = X(p[0], p[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.stroke(); c.setLineDash([]);
  R.lines.forEach(l => { c.strokeStyle = l.k === 'toe' ? col : (l.k === 'top' ? '#e2e8f0' : '#94a3b8'); c.lineWidth = l.k === 'toe' ? 1.6 : 1; c.setLineDash(l.k === 'back' ? [5, 3] : []); c.beginPath(); l.P.forEach((p, i) => { const s = X(p[0], p[1]); i ? c.lineTo(s[0], s[1]) : c.moveTo(s[0], s[1]); }); c.stroke(); });
  c.setLineDash([]); c.font = '11px "JetBrains Mono","Noto Sans TC",monospace'; c.fillStyle = '#fbbf24'; c.textAlign = 'center'; c.textBaseline = 'middle';
  R.tk.forEach(t => { const a = X(t.x, t.y), b = X(t.x + (t.nx || 0) * 2, t.y + (t.ny || 0) * 2); c.strokeStyle = '#fbbf24'; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.fillText(formatStation(t.s), a[0], a[1] - 9); });
  msg.textContent = '紅＝中心線　實線＝牆腳／岸頂　虛線＝背側'; hlt.style.display = 'none';
  const D = v136HlGet('rvplan'); if (D && D.segs.length) { v136Paint(c, D, p => X(p[0], p[1])); if (V136.hl && V136.hl.lab) { hlt.textContent = V136.hl.lab; hlt.style.display = 'block'; } }
}

/* ---------------- 平移、縮放 ---------------- */
function v136Wire(cv) {
  const cell = () => cv.parentNode.dataset.c, Cc = () => V136.cells && V136.cells[cell()];
  cv.addEventListener('wheel', e => { const C = Cc(); if (!C || !C.v) return; e.preventDefault(); const r = cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, V = C.v, wx = V.cx + (mx - r.width / 2) / V.k, wy = V.cy - (my - r.height / 2) / V.k, f = e.deltaY < 0 ? 1.15 : 1 / 1.15; V.k *= f; V.cx = wx - (mx - r.width / 2) / V.k; V.cy = wy + (my - r.height / 2) / V.k; C.user = true; v136Draw(cell()); }, { passive: false });
  let dg = null;
  cv.addEventListener('mousedown', e => { const C = Cc(); if (!C || !C.v) return; dg = { x: e.clientX, y: e.clientY, cx: C.v.cx, cy: C.v.cy }; cv.style.cursor = 'grabbing'; });
  window.addEventListener('mousemove', e => { const C = Cc(); if (!dg || !C || !C.v) return; C.v.cx = dg.cx - (e.clientX - dg.x) / C.v.k; C.v.cy = dg.cy + (e.clientY - dg.y) / C.v.k; C.user = true; v136Draw(cell()); });
  window.addEventListener('mouseup', () => { if (dg) { dg = null; cv.style.cursor = 'grab'; } });
  cv.addEventListener('dblclick', () => v136Fit(cell()));
}

/* ---------------- 參數反亮（本體窗） ---------------- */
function v136HlKey() {
  const o = pgObj(); if (!o) return null;
  if (PG.kind === 'rv') { const k = typeof tcHLTag === 'function' ? tcHLTag() : null; if (!k) return null; let lab = ''; try { lab = tcHLLabel(tcType(o.type), o.p, k); } catch (e) { } return { t: 'rv', k, lab }; }
  if (typeof sltOn === 'function' && sltOn(o) && typeof v102SltKey === 'function') { const k = v102SltKey(); if (k) { let lab = ''; try { lab = v102SltLab(o, k); } catch (e) { } return { t: 'slt', k, lab }; } }
  const tag = typeof stHLtag === 'function' ? stHLtag() : null; if (!tag) return null;
  let lab = ''; try { lab = stHLlabel(o) || ''; } catch (e) { } return { t: 'st', k: tag, lab };
}
function v136Lines(P) { return (P || []).filter(o => o.t === 'l'); }
function v136AltSt(st, tag, f) {   // 標準壩參數（stFieldPaths／stTagOf）暫時加減增量
  const paths = stFieldPaths(st).filter(p => stTagOf(p) === tag); if (!paths.length) return null;
  const get = (o, p) => p.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
  const base = f(); const snap = JSON.stringify({ p: st.p, w: st.w, a: st.a });
  for (const sgn of [1, -1]) {
    let ok = false; try { const S = JSON.parse(snap); paths.forEach(p => { const ks = p.split('.'), v = +get(st, p); if (!Number.isFinite(v)) return; const d = Math.max(Math.abs(v) * 0.15, 0.1) * sgn; let o = S; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; if (o && ks[0] in S) { o[ks[ks.length - 1]] = v + d; ok = true; } });
      if (!ok) return null; const p0 = st.p, w0 = st.w, a0 = st.a; st.p = S.p; st.w = S.w; st.a = S.a; let alt = null; try { alt = f(); } catch (e) { alt = null; } finally { st.p = p0; st.w = w0; st.a = a0; st._gk = null; } if (alt) return [base, alt]; } catch (e) { }
  }
  return null;
}
function v136AltSlt(st, k, f) {
  const q = TCO_S[st.sty] && TCO_S[st.sty].PR.find(x => x.k === k); if (!q) return null;
  const sp = st.sp || {}, v0 = sp[k] ?? q.def, base = f();
  const tries = q.opt ? q.opt.map(o => o[0]).filter(o => String(o) !== String(v0)).slice(0, 2) : (() => { const v = +v0, d = Math.max(Math.abs(v) * 0.15, +q.st || 1); return [v + d, v - d]; })();
  for (const v1 of tries) { const s0 = st.sp; st.sp = Object.assign({}, sp, { [k]: v1 }); let alt = null; try { alt = f(); } catch (e) { alt = null; } finally { st.sp = s0; st._gk = null; } if (alt) return [base, alt]; }
  return null;
}
function v136HlCalc(what) {
  const H = V136.hl, o = pgObj(); if (!H || !o) return null;
  if (what === 'rvplan') {
    if (H.t !== 'rv') return null; const r = v102RvAlt(o, H.k, () => rvPlanLines(o, 1)), D = { segs: [], box: null, kind: 'move' };
    const xy = q => q.x !== undefined ? [q.x, q.y] : q;
    if (r && r[0] && r[1] && r[0].pieces && r[1].pieces) r[0].pieces.forEach((pc, i) => { const q = r[1].pieces[i]; if (!q) return; ['toe', 'top', 'back'].forEach(n => { if (v102Moved(pc[n], q[n])) D.segs.push(...v102PolySegs((pc[n] || []).map(xy))); }); });
    return D;
  }
  const f = () => { const r = pgStdPrims(); return r ? v136Lines(r.P) : null; };
  let r = null;
  if (H.t === 'rv') r = v102RvAlt(o, H.k, f);
  else if (H.t === 'slt') r = v136AltSlt(o, H.k, f);
  else r = v136AltSt(o, H.k, f);
  if (!r || !r[0] || !r[1]) return { segs: [], box: null, kind: '' };
  // 比對用的是同一次重畫的基準（座標對齊本體窗目前圖元時，基準＝V136.P 的線）
  return v136Diff(r[0], r[1]);
}
function v136Diff(A, B) {   // 依圖層＋顏色分組逐條比對線長；件數變的組不比（位置整體平移不算）
  const out = { segs: [], box: null, kind: '' }; if (!A || !B) return out;
  const grp = L => { const m = new Map(); L.forEach(o => { const k = (o.ly || '') + '|' + (o.c || ''); if (!m.has(k)) m.set(k, []); m.get(k).push(o); }); return m; };
  const GA = grp(A), GB = grp(B), odd = [];
  GA.forEach((la, k) => { const lb = GB.get(k); if (!lb || lb.length !== la.length) { odd.push(la); return; }
    la.forEach((q, j) => { const r = lb[j]; if (!q.p || !r.p || q.p.length !== r.p.length) return; const n = q.p.length;
      for (let i = 0; i < n - 1 + (q.cl ? 1 : 0); i++) { const a = q.p[i], b = q.p[(i + 1) % n], c = r.p[i], d = r.p[(i + 1) % n], l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(d[0] - c[0], d[1] - c[1]); if (Math.abs(l1 - l0) > 1e-4 && !/DIM|標註|TEXT|TITLE|QTY/i.test(q.ly || '')) out.segs.push([a, b]); } }); });
  if (out.segs.length) { out.kind = 'len'; return out; }
  if (odd.length) { const D = v102Diff(odd.flat(), [].concat(...[...GB.keys()].filter(k => !GA.has(k) || GA.get(k).length !== GB.get(k).length).map(k => GB.get(k)))); if (D.box) { out.box = D.box; out.kind = 'count'; } }
  return out;
}
function v136HlGet(what) {
  const H = V136.hl; if (!H) return null; const key = V136.sig + '|' + H.t + '|' + H.k + '|' + what;
  if (V136.hlD.has(key)) return V136.hlD.get(key);
  if (!V136._hlq) { V136._hlq = setTimeout(() => { V136._hlq = 0; const H2 = V136.hl; if (!H2) return; const k2 = V136.sig + '|' + H2.t + '|' + H2.k + '|';
      ['std', 'rvplan'].forEach(w => { if (V136.hlD.has(k2 + w)) return; if (w === 'rvplan' && PG.kind !== 'rv') return; let D = null; const t0 = performance.now(); try { D = v136HlCalc(w); } catch (e) { D = null; } V136.hlD.set(k2 + w, D || { segs: [], box: null, kind: '' }); V136._hlMs = performance.now() - t0; });
      if (V136.hlD.size > 200) V136.hlD.clear(); v136DrawAll(); }, 90); }
  return { segs: [], box: null, kind: '', pending: true };
}
function v136DrawAll() { if (!v136Is() || !V136.cells) return; const live = v136LiveCell(); V136_CELLS.forEach(c => { if (c !== live) v136Draw(c); }); }

/* ---------------- 定時檢查：參數改了重畫本體、反亮換了重畫 ---------------- */
setInterval(() => {
  if (!v136Is()) return;
  try {
    const s = v136Sig(); if (s !== V136.sig && !V136._rb) { V136._rb = setTimeout(() => { V136._rb = 0; if (!v136Is()) return; const keep = {}; V136_CELLS.forEach(c => { const C = V136.cells[c], b = C && v136Blk(C.src); if (b) keep[c] = b.nm; });
        try { v136Rebuild(); } catch (e) { console.error('v136Rebuild', e); }
        V136_CELLS.forEach(c => { const C = V136.cells[c]; if (!C || /^L:/.test(C.src)) return; if (keep[c]) { const b = V136.B.find(x => x.nm === keep[c]) || V136.B.find(x => x.role && x.role === v136Role(keep[c])); if (b) C.src = b.id; else if (!v136Blk(C.src)) C.src = 'ALL'; } if (!C.user) C.v = null; });
        v136Head(); v136DrawAll(); }, 260); }
    const H = v136HlKey(), hk = H ? H.t + '|' + H.k : '', ok = V136.hl ? V136.hl.t + '|' + V136.hl.k : '';
    if (hk !== ok) { V136.hl = H; v136DrawAll(); }
  } catch (e) { }
}, 150);

/* ---------------- 接上專頁 ---------------- */
V136._pgFit = pgFit;
{ const _v = pgView; pgView = function (v) {
    if (v === 'TRI' && V136.on) { if (!PG.on) return; const o = pgObj(); if (!o) { pgClose(); return; } PG.view = 'TRI'; v136Enter(); pgHead(); return; }
    if (document.body.classList.contains('pg-tri')) v136Exit();
    return _v.apply(this, arguments);
  }; }
{ const _o = pgOpen; pgOpen = function (kind, i, view) {
    // 新開專頁、未指定 view → 預設三視圖。只設 PG.view，不把 'TRI' 傳給原函式（它延後 30 ms 才讀 PG.view），開專頁後立刻 pgView 的呼叫照舊有效
    if (V136.on && !view && !PG.on) PG.view = 'TRI';
    if (V136.on && PG.on && PG.view === 'TRI') { const k = kind === 'st' ? (state.structs[i] || {}).id : (state.revs[i] || {}).id; if (k && !(PG.kind === kind && PG.id === k)) V136.cells = null; }
    return _o.call(this, kind, i, view);
  }; }
{ const _c = pgClose; pgClose = function () { v136Exit(); return _c.apply(this, arguments); }; }
{ const _f = pgFit; pgFit = function (soft) { if (v136Is()) { v136FitLive(soft); if (!soft) V136_CELLS.forEach(c => { const C = V136.cells && V136.cells[c]; if (C && !/^L:/.test(C.src)) { C.v = null; C.user = false; } }); v136DrawAll(); return; } return _f.apply(this, arguments); }; }
{ const _s = pgStep; pgStep = function (d) { if (v136Is() && state.viewMode === 'CROSS') { PG.view = 'CROSS'; try { return _s.call(this, d); } finally { PG.view = 'TRI'; requestAnimationFrame(() => v136FitLive(true)); } } return _s.apply(this, arguments); }; }
{ const _d = pgDim; pgDim = function () { if (v136Is()) { const pv = PG.view; PG.view = state.viewMode; try { return _d.apply(this, arguments); } finally { PG.view = pv; } } return _d.apply(this, arguments); }; }
{ const _h = pgHead; pgHead = function () { const x = _h.apply(this, arguments); try { v136Btn(); document.querySelectorAll('#pgBar [data-pgv]').forEach(b => b.classList.toggle('on', b.dataset.pgv === PG.view)); } catch (e) { } return x; }; }
function v136Btn() {
  if (!V136.on) return; const bar = document.getElementById('pgBar'); if (!bar || bar.querySelector('[data-pgv="TRI"]')) return;
  const ref = bar.querySelector('[data-pgv="CROSS"]'); if (!ref) return; const b = document.createElement('button'); b.className = 'btn'; b.dataset.pgv = 'TRI'; b.textContent = '三視圖';
  b.title = '三窗同時看：現地橫斷（含地形）＋本體平面＋本體側視／立面；點參數三窗一起亮'; b.onclick = () => pgView('TRI'); ref.parentNode.insertBefore(b, ref);
}
{ const _p = pgPng; pgPng = function () {
    if (!v136Is()) return _p.apply(this, arguments);
    const d = document.getElementById('v136Tri'), o = pgObj(), R = v136Rects(), dpr = window.devicePixelRatio || 1, W = d.clientWidth, H = d.clientHeight, out = document.createElement('canvas'); out.width = W * dpr; out.height = H * dpr;
    const c = out.getContext('2d'); c.scale(dpr, dpr); c.fillStyle = '#070a0f'; c.fillRect(0, 0, W, H); const live = v136LiveCell();
    V136_CELLS.forEach(k => { const r = R[k]; if (!r) return; const src = k === live ? cadCanvas : v136Cv(k); c.fillStyle = '#0f1c2e'; c.fillRect(r.x, r.y, r.w, 26); c.fillStyle = '#7dd3fc'; c.font = 'bold 12px "Noto Sans TC"'; c.textBaseline = 'middle'; c.fillText(v136Title(V136.cells[k].src) + (k === live ? '（現地）' : '（本體）'), r.x + 8, r.y + 13);
      try { c.drawImage(src, r.x, r.y + 26, r.w, r.h - 26); } catch (e) { } c.strokeStyle = '#1e3a5f'; c.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1); });
    try { out.toBlob(b => { if (b) downloadBlob(b, `${pgName(o, PG.kind)}_三視圖.png`, 'image/png'); }); } catch (e) { }
  }; }
window.addEventListener('load', () => { setTimeout(() => { try { v136Build(); v136Btn(); } catch (e) { } }, 300); });
window.addEventListener('resize', () => { if (v136Is()) requestAnimationFrame(v136Layout); });
