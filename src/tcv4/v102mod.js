/* v10.2（2026-12-02）整批修改：反亮、護岸截斷、附掛工、既有物、安定檢核第 2 期等 */

/* ======================= 一、參數反亮修補（78 號 R1～R6）＋反向對應 ======================= */
/* R2：滑鼠移入優先於點入（點過欄位或點線定位後，再滑到別欄要跟著換） */
stHLtag = function () { const h = state.stHL || {}; return h.hover || h.focus || null; };
tcHLTag = function () { return TC_HL.hover || TC_HL.focus; };
if (typeof dnDrawCross === 'function') { const _dd = dnDrawCross; dnDrawCross = function () { const f = TC_DNHL.focus; if (TC_DNHL.hover) TC_DNHL.focus = null; try { return _dd.apply(this, arguments); } finally { TC_DNHL.focus = f; } }; }

var V102H = { slt: null, sltF: null, cache: new Map(), ng: {}, rev: null };
function v102SltKey() { return V102H.slt || V102H.sltF; }
/* R1：原圖型式參數欄（onchange="sltSet('k',this)"）以事件委派掛移入／點入 */
(function () {
  const keyOf = el => { if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) return null; const m = /slt(?:Set|SetX|SetLR)\('([\w]+)'/.exec(el.getAttribute('onchange') || ''); return m ? m[1] : null; };
  const near = el => { if (!el) return null; if (/^(INPUT|SELECT)$/.test(el.tagName)) return el; const lb = el.closest && el.closest('label'); return lb ? lb.querySelector('input,select') : null; };
  document.addEventListener('mouseover', e => { const k = keyOf(near(e.target)); if (k && V102H.slt !== k) { V102H.slt = k; requestRedraw(); } else if (!k && V102H.slt && !(e.target.closest && e.target.closest('label'))) { V102H.slt = null; requestRedraw(); } });
  document.addEventListener('mouseout', e => { const k = keyOf(near(e.target)); if (k && V102H.slt === k && !(e.relatedTarget && near(e.relatedTarget) === near(e.target))) { V102H.slt = null; requestRedraw(); } });
  document.addEventListener('focusin', e => { const k = keyOf(e.target); if (k) { V102H.sltF = k; requestRedraw(); } });
  document.addEventListener('focusout', e => { const k = keyOf(e.target); if (k && V102H.sltF === k) { V102H.sltF = null; requestRedraw(); } });
})();

/* 兩組圖元比對 → { segs:[[a,b]], box:[x0,y0,x1,y1]|null, kind:'len'|'move'|'count' } */
function v102Sig(q) { return (q.p || []).map(p => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(';'); }
function v102Diff(A, B) {
  const out = { segs: [], box: null, kind: '' }; if (!A || !B) return out;
  const segsOf = (q, f) => { const P = q.p || [], n = P.length; for (let i = 0; i < n - 1 + (q.cl ? 1 : 0); i++) f(P[i], P[(i + 1) % n], i); };
  if (A.length === B.length) {
    A.forEach((q, j) => { const r = B[j]; if (!q.p || !r.p || q.p.length !== r.p.length) return;
      segsOf(q, (a, b, i) => { const c = r.p[i], d = r.p[(i + 1) % r.p.length], l0 = Math.hypot(b[0] - a[0], b[1] - a[1]), l1 = Math.hypot(d[0] - c[0], d[1] - c[1]); if (Math.abs(l1 - l0) > 1e-4) out.segs.push([a, b]); }); });
    if (out.segs.length) { out.kind = 'len'; return out; }
    A.forEach((q, j) => { const r = B[j]; if (!q.p || !r.p) return; const mv = q.p.length !== r.p.length || q.p.some((p, i) => Math.hypot(p[0] - r.p[i][0], p[1] - r.p[i][1]) > 1e-4); if (mv) segsOf(q, (a, b) => out.segs.push([a, b])); });
    if (out.segs.length) { out.kind = 'move'; return out; }
  }
  const SA = new Set(A.map(v102Sig)), SB = new Set(B.map(v102Sig)); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const ext = q => (q.p || []).forEach(p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
  A.forEach(q => { if (!SB.has(v102Sig(q))) ext(q); }); B.forEach(q => { if (!SA.has(v102Sig(q))) ext(q); });
  if (x1 >= x0) { out.box = [x0, y0, x1, y1]; out.kind = 'count'; }
  return out;
}
/* 畫亮線（R6：2.4 px＋光暈）；小於 20 px 時加閃爍框（不自動放大） */
function v102Paint(D, map, lab) {
  if (!D || (!D.segs.length && !D.box)) return false;
  const m = ctx.getTransform(), sc = Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1)), u = 1 / sc;   // 縱斷面等在相機變換內畫：線寬、字、框以螢幕 px 計
  ctx.save(); ctx.setLineDash([]); ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2.4 * u; ctx.shadowColor = '#ff4fd8'; ctx.shadowBlur = 5;
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity; const ext = s => { bx0 = Math.min(bx0, s[0]); by0 = Math.min(by0, s[1]); bx1 = Math.max(bx1, s[0]); by1 = Math.max(by1, s[1]); };
  ctx.beginPath(); D.segs.forEach(([a, b]) => { const p = map(a), q = map(b); if (!p || !q) return; ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ext(p); ext(q); }); ctx.stroke();
  if (D.box) { const c = [[D.box[0], D.box[1]], [D.box[2], D.box[1]], [D.box[2], D.box[3]], [D.box[0], D.box[3]]].map(map).filter(Boolean); if (c.length === 4) { ctx.setLineDash([5 * u, 3 * u]); ctx.beginPath(); c.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]); c.forEach(ext); } }
  ctx.shadowBlur = 0;
  if (D.kind === 'len') { const seen = new Set(); let n = 0; D.segs.forEach(s => s.forEach(p => { const id = p[0].toFixed(3) + ',' + p[1].toFixed(3); if (seen.has(id) || n > 40) return; seen.add(id); n++; const q = map(p); if (!q) return; ctx.beginPath(); ctx.arc(q[0], q[1], 2.6 * u, 0, 7); ctx.fillStyle = '#ffe600'; ctx.fill(); ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = u; ctx.stroke(); })); }
  if (bx1 >= bx0 && Math.max(bx1 - bx0, by1 - by0) * sc < 20) {   // 太小看不到：閃爍圓框（不自動放大）
    const t = (Date.now() % 900) / 900, r = (14 + 8 * t) * u, cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2; ctx.strokeStyle = t < 0.5 ? '#ff4fd8' : '#ffe600'; ctx.lineWidth = 2.2 * u; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
    clearTimeout(V102H._ft); V102H._ft = setTimeout(requestRedraw, 80);
  }
  if (lab && bx1 >= bx0) { ctx.font = `bold ${12 * u}px "Noto Sans TC"`; const w = ctx.measureText(lab).width, lx = bx1 + 8 * u, ly = by0 - 4 * u; ctx.fillStyle = 'rgba(11,16,24,.88)'; ctx.fillRect(lx, ly - 15 * u, w + 10 * u, 18 * u); ctx.fillStyle = '#ff9ff0'; ctx.textAlign = 'left'; ctx.fillText(lab, lx + 5 * u, ly - 2 * u); }
  ctx.restore(); return true;
}
function v102SltLab(st, k) { const q = TCO_S[st.sty].PR.find(x => x.k === k); if (!q) return k; const v = (st.sp || {})[k] ?? q.def; return `${String(q.nm).replace(/[（(].*$/, '')} = ${q.opt ? ((q.opt.find(o => String(o[0]) === String(v)) || [v, v])[1]) : v}`; }
function v102SltDiff(st, k, vn) {   // 原圖型式：參數 k 加減增量 → 該視圖（plan／sect／elev）圖元比對
  const q = TCO_S[st.sty] && TCO_S[st.sty].PR.find(x => x.k === k); if (!q) return null;
  const sp = st.sp || {}, v0 = sp[k] ?? q.def, key = st.sty + '|' + k + '|' + vn + '|' + JSON.stringify(sp);
  if (V102H.cache.has(key)) return V102H.cache.get(key);
  const V0 = sltViews(st); let out = { segs: [], box: null, kind: '' };
  const tries = q.opt ? q.opt.map(o => o[0]).filter(o => String(o) !== String(v0)).slice(0, 2) : (() => { const v = +v0, d = Math.max(Math.abs(v) * 0.15, +q.st || 1); return [v + d, v - d]; })();
  for (const v1 of tries) { let V1 = null; try { V1 = sltViews(Object.assign({}, st, { sp: Object.assign({}, sp, { [k]: v1 }) })); } catch (e) { V1 = null; } if (!V0 || !V1 || !V0[vn] || !V1[vn]) continue; out = v102Diff(V0[vn], V1[vn]); if (out.segs.length || out.box) break; }
  if (V102H.cache.size > 300) V102H.cache.clear(); V102H.cache.set(key, out); return out;
}
{ const _sp = sltPaintPrims; sltPaintPrims = function (A, map, o) {
    _sp.apply(this, arguments);
    try { const k = v102SltKey(); if (!k) return; const st = state.structs[state.structSel]; if (!sltOn(st)) return; const V = sltViews(st); if (!V) return;
      const vn = A === V.plan ? 'plan' : A === V.sect ? 'sect' : A === V.elev ? 'elev' : null; if (!vn) return;
      const D = v102SltDiff(st, k, vn); if (D) v102Paint(D, map, v102SltLab(st, k)); } catch (e) { }
  }; }
/* R3：護岸／擋土牆平面、縱斷面也亮（原本只有橫斷面） */
function v102RvAlt(rv, k, f) {   // 暫時把 rv.p[k] 加減增量，回傳 f() 結果陣列 [base, alt]
  const q = tcType(rv.type).params.find(x => x.k === k); if (!q || q.u === 'sel' || q.u === 'chk') return null;
  const v = +rv.p[k]; if (!Number.isFinite(v)) return null; const T = tcType(rv.type), d = Math.max(Math.abs(v) * 0.15, q.st || 0.1), p0 = rv.p, base = f();
  for (const dd of [d, -d]) { const np = Object.assign({}, p0, { [k]: v + dd }); try { if (T.sync) T.sync(np); } catch (e) { } rv.p = np; let alt = null; try { alt = f(); } catch (e) { alt = null; } finally { rv.p = p0; } if (alt) return [base, alt]; }
  return null;
}
function v102Moved(a, b) { if (!a || !b) return false; if (a.length !== b.length) return true; for (let i = 0; i < a.length; i++) { const p = a[i], q = b[i], x = p.x !== undefined ? [p.x, p.y] : p, y = q.x !== undefined ? [q.x, q.y] : q; if (Math.hypot(x[0] - y[0], x[1] - y[1]) > 1e-3) return true; } return false; }
function v102PolySegs(P) { const s = []; for (let i = 0; i + 1 < P.length; i++) s.push([P[i], P[i + 1]]); return s; }
{ const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try { const k = tcHLTag(), rv = state.revs[state.rvSel]; if (!k || !rv || state.viewMode !== '2D') return;
      const ck = 'P|' + rv.id + '|' + k + '|' + JSON.stringify(rv.p) + '|' + RV_ZVER + '|' + rv.s0 + '|' + rv.s1; let D = V102H.cache.get(ck);
      if (!D) { D = { segs: [], box: null, kind: 'move' }; const r = v102RvAlt(rv, k, () => rvPlanLines(rv, 1));
        if (r && r[0] && r[1]) r[0].pieces.forEach((pc, i) => { const q = r[1].pieces[i]; if (!q) return; ['toe', 'top', 'back'].forEach(n => { if (v102Moved(pc[n], q[n])) D.segs.push(...v102PolySegs(pc[n])); }); });
        V102H.cache.set(ck, D); }
      v102Paint(D, p => { const s = worldToScreen2D(p[0], p[1]); return [s.x, s.y]; }, tcHLLabel(tcType(rv.type), rv.p, k));
    } catch (e) { }
  }; }
{ const _dp = rvDrawProfile; rvDrawProfile = function (sx, sy, minSta, maxSta) {
    _dp.apply(this, arguments);
    try { const k = tcHLTag(), rv = state.revs[state.rvSel]; if (!k || !rv) return;
      const ck = 'F|' + rv.id + '|' + k + '|' + JSON.stringify(rv.p) + '|' + RV_ZVER + '|' + Math.round(minSta) + '|' + Math.round(maxSta); let D = V102H.cache.get(ck);
      if (!D) { D = { segs: [], box: null, kind: 'move' }; const r = v102RvAlt(rv, k, () => rvProfLines(rv, minSta, maxSta)); if (r) r[0].forEach((ln, i) => { const q = r[1][i]; if (q && v102Moved(ln.pts, q.pts)) D.segs.push(...v102PolySegs(ln.pts)); }); V102H.cache.set(ck, D); }
      v102Paint(D, p => [sx(p[0]), sy(p[1])], tcHLLabel(tcType(rv.type), rv.p, k));
    } catch (e) { }
  }; }
/* R4：件數類（頂點數會變）→ 改標變動範圍框 */
{ const _d = tcHLDiff; tcHLDiff = function (T, R, zc, k) {
    const out = _d.apply(this, arguments); if (!out || out.segs.length || out._v102) return out; out._v102 = 1;
    try { const q = T.params.find(x => x.k === k), v = +R[k], d = Math.max(Math.abs(v) * 0.15, (q && q.st) || 0.1), G0 = T.geo(R, zc), toP = G => (G.polys || []).map(pg => ({ p: pg.pts, cl: true }));
      for (const dd of [d, -d]) { let G1; try { G1 = T.geo(Object.assign({}, R, { [k]: v + dd }), zc); } catch (e) { continue; } const D = v102Diff(toP(G0), toP(G1));
        if (D.box) { const [x0, y0, x1, y1] = D.box; out.segs.push([[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]); out.pts.push([x0, y0], [x1, y1]); out.box = true; break; }
        if (D.segs.length) { out.segs.push(...D.segs); break; } } } catch (e) { }
    return out;
  }; }
/* R5：不影響圖面的參數 → 欄名後標「不影響圖面」 */
function v102NgTag(lab) { if (!lab || lab.classList.contains('v102-ngl')) return; lab.classList.add('v102-ngl'); const i = lab.querySelector('input,select'); if (i) i.title = (i.title ? i.title + '\n' : '') + '不影響圖面：此參數只影響數量、檢核或說明，不改變平面／縱斷／橫斷形狀，所以移入時圖上不會亮'; }
function v102NgMarkRv() {
  const rv = state.revs[state.rvSel]; if (!rv) return; const T = tcType(rv.type), L = rvLim(rv), s = (L.a + L.b) / 2;
  let R = null; try { R = rvAt(rv, s, rvEDefAt(s)); } catch (e) { return; }
  document.querySelectorAll('.rv-detail [data-rv^="p."]').forEach(el => { const k = el.getAttribute('data-rv').slice(2), q = T.params.find(x => x.k === k); if (!q || q.u === 'sel' || q.u === 'chk') return;
    const key = 'rv|' + T.id + '|' + k; if (V102H.ng[key] === undefined) { let D = null; try { D = tcHLDiff(T, R, 0, k); } catch (e) { } let geo = !!(D && D.segs.length); if (!geo) { const r = v102RvAlt(rv, k, () => rvProfLines(rv, L.a, L.b)); geo = !!(r && r[0].some((ln, i) => r[1][i] && v102Moved(ln.pts, r[1][i].pts))); } V102H.ng[key] = !geo; }
    if (V102H.ng[key]) v102NgTag(el.closest('label') || el.parentElement); });
}
function v102NgMarkSlt() {
  const st = state.structs[state.structSel]; if (!sltOn(st)) return; const els = [...document.querySelectorAll('#stBox [onchange^="sltSet("]')]; let i = 0;
  const step = () => { const t0 = performance.now(); while (i < els.length && performance.now() - t0 < 12) { const el = els[i++]; if (!el.isConnected) continue; const m = /sltSet\('(\w+)'/.exec(el.getAttribute('onchange')); if (!m) continue; const key = 'slt|' + st.sty + '|' + m[1];
      if (V102H.ng[key] === undefined) { V102H.ng[key] = ['plan', 'sect', 'elev'].every(vn => { const D = v102SltDiff(st, m[1], vn); return !D || (!D.segs.length && !D.box); }); }
      if (V102H.ng[key]) v102NgTag(el.closest('label')); }
    if (i < els.length) setTimeout(step, 30); };
  setTimeout(step, 60);
}
{ const _r = rvRenderUI; rvRenderUI = function () { const x = _r.apply(this, arguments); try { setTimeout(v102NgMarkRv, 40); } catch (e) { } return x; }; }
{ const _r = stRenderUI; stRenderUI = function () { const x = _r.apply(this, arguments); try { v102NgMarkSlt(); } catch (e) { } return x; }; }
/* 反向對應：滑鼠移到結構物線上 → 對應參數欄外框亮、線也亮 */
function v102RevClr() { document.querySelectorAll('.v102-rhl').forEach(e => e.classList.remove('pg-fhl', 'v102-rhl')); if (V102H.rev && state.stHL && state.stHL.hover === V102H.rev) { state.stHL.hover = null; requestRedraw(); } V102H.rev = null; }
window.addEventListener('load', () => {
  const cv = document.getElementById('cadCanvas'); if (!cv) return; let raf = 0, ev = null;
  cv.addEventListener('mousemove', e => { ev = e; if (raf) return; raf = requestAnimationFrame(() => { raf = 0; const e2 = ev; if (!e2 || e2.buttons) return;
    try { const v = state.viewMode, c = state.cams && state.cams[v], r = cv.getBoundingClientRect(), cx = e2.clientX - r.left, cy = e2.clientY - r.top; if (typeof camInv !== 'function' || typeof ST_PK === 'undefined') return;
      const sc = c ? state.textScale * c.k : 1, tol = 7 / sc, b = camInv(cx, cy); let best = null, bd = tol;
      ST_PK.forEach(o => { if (o.v !== v || o.st !== state.structs[state.structSel]) return; for (let i = 0; i + 1 < o.p.length; i++) { const a = o.p[i], q = o.p[i + 1], dx = q[0] - a[0], dy = q[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((b.x - a[0]) * dx + (b.y - a[1]) * dy) / L2)) : 0, d = Math.hypot(b.x - a[0] - t * dx, b.y - a[1] - t * dy); if (d < bd) { bd = d; best = o; } } });
      if (!best || !best.t || !best.t.length) { if (V102H.rev) v102RevClr(); return; }
      const tag = best.t[0]; if (V102H.rev === tag) return; v102RevClr(); V102H.rev = tag; state.stHL = state.stHL || {}; state.stHL.hover = tag; requestRedraw();
      const F = stFieldPaths(best.st).filter(p => best.t.includes(stTagOf(p))), labs = [];
      F.forEach(p => { const inp = document.getElementById(stIdOf(p)), lab = inp && (inp.closest('.stlab') || inp); if (lab) { lab.classList.add('pg-fhl', 'v102-rhl'); labs.push(lab.dataset.lab || (lab.querySelector('span') || {}).textContent || p); } });
      if (labs.length) updateStatus(`↔ 此線對應參數：${[...new Set(labs)].slice(0, 4).join('、')}（點一下跳到欄位）`);
    } catch (err) { } }); });
  cv.addEventListener('mouseleave', () => { if (V102H.rev) v102RevClr(); });
});

/* ======================= 二、護岸自動截斷方案 A（78 號） ======================= */
TC_ZKINDS[0][1] = '防砂壩類（含梳子壩、曲型副壩等原圖型式）'; TC_ZKINDS[2][1] = '固床工類（含箱涵、靜水池、魚道）';
var V102CUT = { side: null, cat: null, sig: '', msg: null };
function v102ZKind(st) { if (!st) return 'dam'; if (st.type === 'dam' || st.type === 'sub') return st.type; if (st.type && st.type !== 'sill') return st.type; return (typeof stCls === 'function' && stCls(st) === 'dam') ? 'dam' : 'sill'; }
function v102CutOf(st, side) { const c = st && st.cut && st.cut[side]; return c === 'cut' || c === 'no' ? c : 'rule'; }
function v102SltZone(st, side) {   // 原圖型式（曲型副壩以外）：以原圖平面外形求截斷範圍（護岸牆腳所在橫距處）
  const V = sltViews(st); if (!V || !V.plan || !V.plan.length) return null;
  const sg = side === 'L' ? -1 : 1, e = rvEDefAt(st.sta), xs = sg * e * st.dir - (+(st.p && st.p.off) || 0);
  const ext = A => { let a = Infinity, b = -Infinity; A.forEach(q => (q.p || []).forEach(p => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); })); return b > a ? [a, b] : null; };
  const hit = V.plan.filter(q => { const xs2 = (q.p || []).map(p => p[1]); return xs2.length && Math.min(...xs2) <= xs + 0.05 && Math.max(...xs2) >= xs - 0.05; });
  const body = hit.filter(q => !q.c || /^#fff(fff)?$/i.test(q.c)), U = ext(body.length ? body : hit.length ? hit : V.plan); if (!U) return null;   // 以壩體主外形（白線）為準，護坦、襯砌不截斷
  const sA = st.sta + st.dir * U[0], sB = st.sta + st.dir * U[1]; return { a: Math.min(sA, sB), b: Math.max(sA, sB), sUp: sA, endS: sB };
}
{ const _rz = rvZones; rvZones = function () {
    const Z = _rz(); let sig = ''; const side = V102CUT.side;
    Z.forEach(z => { const st = (state.structs || []).find(t => t.id === z.sid); if (!st) return; const k = v102ZKind(st); if (z.kind === 'cdam') z.cdam = true; z.kind = k; z.cls = k;
      if (k === 'dam' && sltOn(st) && st.sty !== 'cdam' && SLT_VIEW[st.sty]) { try { const F = { L: v102SltZone(st, 'L'), R: v102SltZone(st, 'R') }; if (F.L && F.R) { const U = side ? F[side] : { a: Math.min(F.L.a, F.R.a), b: Math.max(F.L.b, F.R.b), sUp: F.L.sUp, endS: F.L.endS }; Object.assign(z, U, { walls: false, hw: null, slt: true }); sig += z.sid + ':' + [F.L.a, F.L.b, F.R.a, F.R.b].map(x => x.toFixed(3)).join(':') + ';'; } } catch (e) { } }
      sig += z.sid + '=' + k + (st.cut ? JSON.stringify(st.cut) : '') + ';'; });
    if (sig !== V102CUT.sig) { V102CUT.sig = sig; RV_ZVER++; }
    Z.sort((p, q) => p.a - q.a);
    if (!side) return Z;
    const cat = V102CUT.cat, out = [];
    Z.forEach(z => { const st = (state.structs || []).find(t => t.id === z.sid), c = v102CutOf(st, side); if (c === 'no') return; if (c === 'cut' && cat && !tcPrioOn(z.kind, cat)) out.push(Object.assign({}, z, { kind: 'force' })); else out.push(z); });
    return out;
  }; }
{ const _p = tcPrioOn; tcPrioOn = function (kind, cat) { if (kind === 'force') return true; return _p.apply(this, arguments); }; }
{ const _pi = rvPiecesInfo; rvPiecesInfo = function (rv) { const o = V102CUT.side, c = V102CUT.cat; V102CUT.side = rv.side; V102CUT.cat = tcType(rv.type).cat; try { return _pi.apply(this, arguments); } finally { V102CUT.side = o; V102CUT.cat = c; } }; }
{ const _fs = rvFaceSta; rvFaceSta = function (rv, j, sE) { const st = j && j.sid !== undefined ? (state.structs || []).find(t => t.id === j.sid) : null; if (st && sltOn(st) && st.sty !== 'cdam') return j.s; return _fs.apply(this, arguments); }; }
function v102CutSet(sid, side, v) {
  const st = (state.structs || []).find(t => t.id === sid); if (!st) return; pushUndoSnapshot();
  const c = Object.assign({}, st.cut || {}); if (v === 'rule') delete c[side]; else c[side] = v; st.cut = Object.keys(c).length ? c : undefined; if (!st.cut) delete st.cut;
  RV_ZDIRTY = true; ST_SIG = ''; RV_SIG = ''; rebuildAlignmentAndSections(); try { if (typeof pgExtra === 'function') pgExtra(); } catch (e) { }
}
function v102CutList(st) {   // 與此結構物重疊的護岸 → [{rv, side, cut:bool, zone}]
  const z = rvZones().find(q => q.sid === st.id); if (!z) return [];
  return state.revs.filter(rv => { const L = rvLim(rv); return L.a < z.b + 1 && L.b > z.a - 1; }).map(rv => ({ rv, side: rv.side, cut: rvPiecesInfo(rv).some(pc => (pc.ja && pc.ja.sid === st.id) || (pc.jb && pc.jb.sid === st.id)) }));
}
function v102CutHTML(st) {
  if (!st || st.par) return ''; const k = v102ZKind(st), cats = (typeof TC_CATS !== 'undefined' ? TC_CATS : [{ id: 'rev', nm: '護岸' }, { id: 'wall', nm: '擋土牆' }]);
  const rule = cats.map(c => `${c.label || c.id}${tcPrioOn(k, c.id) ? '截斷' : '不截斷'}`).join('、'), L = v102CutList(st);
  const row = sd => { const v = v102CutOf(st, sd), rs = L.filter(x => x.side === sd);
    return `<div style="display:flex;align-items:center;gap:6px;margin:3px 0;font-size:11.5px;"><b style="width:36px;">${sd === 'L' ? '左岸' : '右岸'}</b><select class="input-select" style="width:150px;" onchange="v102CutSet('${st.id}','${sd}',this.value)">
      <option value="rule"${v === 'rule' ? ' selected' : ''}>依規則（${rule}）</option><option value="cut"${v === 'cut' ? ' selected' : ''}>截斷護岸</option><option value="no"${v === 'no' ? ' selected' : ''}>不截斷（護岸穿過）</option></select>
      <span style="color:#475569;">${rs.length ? rs.map(x => `${escAttr(rvName(x.rv))}${x.cut ? ' ✂已截斷' : ' 未截斷'}`).join('；') : '此岸無護岸'}</span></div>`; };
  return `<div class="pg-grp"><div class="pg-gh">與護岸銜接（自動截斷）</div><div class="pg-gb">
    <div style="font-size:11px;color:#475569;line-height:1.55;">類別：${k === 'dam' ? '防砂壩類' : k === 'sub' ? '副壩' : '固床工類'}。截斷時護岸收頭貼壩面（有側牆則接側牆並順接），截斷端各計 1 處伸縮縫；不截斷時護岸基礎頂著結構物兩端通過。規則表在護岸分頁「截斷優先序」，這裡可個別左右岸改。</div>
    ${row('L')}${row('R')}</div></div>`;
}
function v102RvPieces(rv) {   // 每段實長與主材料量
  const q = rv._q; if (!q) return []; const T = tcType(rv.type), pcs = rvPiecesInfo(rv), it = T.items.find(x => x.k === T.prim) || { it: '主材料', u: 'm³' };
  return pcs.map((pc, i) => { const S = q.segs.filter(s => s.pi === i), Lb = S.reduce((a, s) => a + s.Lb, 0), V = S.reduce((a, s) => a + ((s.it || {})[T.prim] || 0), 0);
    return { nm: `${rvShort(rv)}-${i + 1}`, a: pc.a, b: pc.b, Lb, V, it: it.it, u: it.u, ja: pc.ja && pc.ja.zone, jb: pc.jb && pc.jb.zone }; });
}
function v102RvCutHTML(rv) {
  if (!rv || !rv._q) return ''; const P = v102RvPieces(rv); if (P.length < 2 && !P.some(p => p.ja || p.jb)) return '';
  return `<div class="pg-grp"><div class="pg-gh">分段（被結構物截斷，共 ${P.length} 段）</div><div class="pg-gb"><table class="pg-tb" style="width:100%;font-size:11px;border-collapse:collapse;"><tr><th>段</th><th>樁號</th><th>實長 m</th><th>${escAttr(P[0].it)}（${P[0].u}）</th><th>端點</th></tr>` +
    P.map(p => `<tr><td>${p.nm}</td><td>${formatStation(p.a)}～${formatStation(p.b)}</td><td style="text-align:right">${rvF(p.Lb)}</td><td style="text-align:right">${rvF(p.V)}</td><td>${[p.ja ? '起接「' + escAttr(p.ja) + '」' : '', p.jb ? '迄接「' + escAttr(p.jb) + '」' : ''].filter(Boolean).join('、') || '－'}</td></tr>`).join('') + '</table></div></div>';
}
{ const _rc = rvRecalc; rvRecalc = function () {
    const x = _rc.apply(this, arguments);
    try { const M = {}; state.revs.forEach(rv => { const z = rvPiecesInfo(rv).flatMap(pc => [pc.ja, pc.jb]).filter(Boolean).map(j => j.zone); M[rv.id] = [...new Set(z)].join('、'); });
      const prev = V102CUT.msg; V102CUT.msg = M;
      if (prev) { const ch = state.revs.filter(rv => M[rv.id] && M[rv.id] !== prev[rv.id] && prev[rv.id] !== undefined); if (ch.length) { const rv = ch[0]; updateStatus(`✂ 「${rvName(rv)}」已在「${M[rv.id]}」處自動截斷，共 ${rvPiecesInfo(rv).length} 段（分段數量見專頁；結構物專頁可改不截斷）`); } }
    } catch (e) { }
    return x;
  }; }
/* 平面斷口記號 */
{ const _dp = rvDrawPlan; rvDrawPlan = function () {
    _dp.apply(this, arguments);
    try { if (state.viewMode !== '2D') return; state.revs.forEach(rv => { if (!rvVis(rv)) return; const P = rvPlanLines(rv, 1); if (!P) return; const pcs = rvPiecesInfo(rv);
        P.pieces.forEach((pc, i) => { const inf = pcs.find(q => Math.abs(q.a - pc.a) < 0.05 && Math.abs(q.b - pc.b) < 0.05) || pcs[i]; if (!inf) return;
          [[inf.ja, 0], [inf.jb, 1]].forEach(([j, e]) => { if (!j) return; const t = e ? pc.toe[pc.toe.length - 1] : pc.toe[0], b = e ? pc.back[pc.back.length - 1] : pc.back[0]; if (!t || !b) return; const A = worldToScreen2D(t[0], t[1]), B = worldToScreen2D(b[0], b[1]);
            ctx.save(); ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke(); ctx.setLineDash([]);
            if (Math.hypot(B.x - A.x, B.y - A.y) > 6) { ctx.fillStyle = '#f472b6'; ctx.font = '11px "Noto Sans TC"'; ctx.textAlign = 'center'; ctx.fillText('✂', (A.x + B.x) / 2, (A.y + B.y) / 2 - 4); } ctx.restore(); }); }); });
    } catch (e) { }
  }; }
/* 護岸清單列：段數徽章 */
{ const _r = rvRenderUI; rvRenderUI = function () { const x = _r.apply(this, arguments);
    try { document.querySelectorAll('#rvBox div[onclick^="rvSel("]').forEach(r => { const m = /rvSel\((\d+)\)/.exec(r.getAttribute('onclick')); const rv = m && state.revs[+m[1]]; if (!rv || !rv._q || rv._q.nPc < 2 || r.querySelector('.v102-pc')) return; const b = document.createElement('span'); b.className = 'v102-pc'; b.textContent = `✂ ${rv._q.nPc} 段`; b.title = '被結構物截斷成多段（分段數量見專頁）'; const pg = r.querySelector('.rv-row-pg'); r.insertBefore(b, pg || null); }); } catch (e) { }
    return x; }; }
/* 數量表：護岸分段 */
{ const _bk = stQtyBook; stQtyBook = function () { const B = _bk.apply(this, arguments);
    try { const H = a => a.map(v => ({ v, s: 1 })), rows = [[{ v: '護岸分段數量（被結構物截斷者）', s: 5 }], ['各段實長、主材料量由各段斷面平均斷面法計算，合計＝護岸數量表'], [], H(['護岸', '段', '起樁號', '迄樁號', '實長 m', '主材料', '數量', '單位', '端點'])]; let n = 0;
      state.revs.forEach(rv => { if (!rv._q || rv._q.nPc < 2) return; v102RvPieces(rv).forEach(p => { n++; rows.push([rvName(rv), p.nm, formatStation(p.a), formatStation(p.b), +p.Lb.toFixed(3), p.it, +p.V.toFixed(3), p.u, [p.ja ? '起接' + p.ja : '', p.jb ? '迄接' + p.jb : ''].filter(Boolean).join('、')]); }); });
      if (n) { B.sheets.push({ name: '護岸截斷分段', cols: [14, 10, 12, 12, 10, 24, 10, 6, 30], rows, freeze: 4, merges: ['A1:I1'] }); B.n += 1; } } catch (e) { console.error('v102 rv pieces sheet', e); }
    return B; }; }
/* 排水溝：不斷開，穿過壩類時列入檢核清單 */
if (typeof chkCollect === 'function') { const _ck = chkCollect; chkCollect = function () { const out = _ck.apply(this, arguments);
    try { (state.dns || []).forEach(d => { if (d.mode !== 'A' || (typeof dnOn === 'function' && !dnOn(d))) return; const a = Math.min(d.s0, d.s1), b = Math.max(d.s0, d.s1);
        rvZones().forEach(z => { if (z.kind !== 'dam' && z.kind !== 'sub') return; if (z.a < b && z.b > a) out.push({ sev: 'warn', cat: '排水溝', obj: d.name, msg: `沿線穿過「${z.name}」（${formatStation(z.a)}～${formatStation(z.b)}），排水溝不會自動斷開；請確認改用涵管跨越或調整起迄樁號`, go: { tab: 'tab-dn', view: 'CROSS', sta: (z.a + z.b) / 2 } }); }); }); } catch (e) { }
    return out; }; }
(function () { const s = document.createElement('style'); s.textContent = `.v102-ng{display:inline-block;margin-left:4px;padding:0 4px;border-radius:3px;font-size:9.5px;color:#64748b;background:rgba(100,116,139,.12);font-weight:400;white-space:nowrap;}
.v102-pc{display:inline-block;margin:0 4px;padding:0 5px;border-radius:8px;font-size:10px;color:#be185d;background:rgba(244,114,182,.15);}`; document.head.appendChild(s); })();
/* st.cut（個別左右岸截斷覆寫）隨存檔、復原保存 */
{ const _c = stClean; stClean = function () { const a = _c.apply(this, arguments); a.forEach((o, i) => { const s = state.structs[i]; if (s && s.cut) o.cut = Object.assign({}, s.cut); }); return a; }; }
{ const _n = stNorm; stNorm = function (o) { const st = _n.apply(this, arguments); if (o && o.cut && typeof o.cut === 'object') st.cut = Object.assign({}, o.cut); return st; }; }

/* ======================= 三、壩附掛工「壩翼端／副壩」改疊在壩翼頂（下一步第 7 項） ======================= */
var V102ATT = { rng: null };
function v102IsWing(a) { return a && a.host === 'st' && (a.at === 'wing' || a.at === 'sub'); }
function v102WingSt(a) { const h = v99St(a); if (!h) return null; return a.at === 'sub' ? v100SubOf(h) : h; }
function v102AttW(a) { const p = a.p; return a.kind === 'gab' ? p.b * p.nC + Math.max(0, p.nL - 1) * (p.sb || 0) : a.kind === 'bag' ? p.b * p.nC : a.kind === 'pile' ? (p.nr - 1) * p.sr + p.D : p.B + p.m * p.t; }
function v102SltWing(st) {   // 原圖型式：由正視圖（elev）結構線上緣包絡求兩翼頂水平段 → {L:{x2,x3,x4,zW}, R:{…}, uC}（x 取絕對值，面向下游右正）
  const V = sltViews(st); if (!V || !V.elev || !V.elev.length) return null; const k = 'w|' + st.sty + '|' + JSON.stringify(st.sp || {}); V102ATT.wc = V102ATT.wc || new Map(); if (V102ATT.wc.has(k)) return V102ATT.wc.get(k);
  const W = V.elev.filter(q => !q.c || /^#fff(fff)?$/i.test(q.c)), A = W.length ? W : V.elev, segs = [];
  A.forEach(q => { const P = q.p || []; for (let i = 0; i + 1 < P.length; i++) segs.push([P[i], P[i + 1]]); if (q.cl && P.length > 2) segs.push([P[P.length - 1], P[0]]); });
  let x0 = Infinity, x1 = -Infinity; segs.forEach(([p, q]) => { x0 = Math.min(x0, p[0], q[0]); x1 = Math.max(x1, p[0], q[0]); }); if (!(x1 - x0 > 0.5)) return null;
  const top = x => { let z = -Infinity; segs.forEach(([p, q]) => { const a = Math.min(p[0], q[0]), b = Math.max(p[0], q[0]); if (x < a - 1e-6 || x > b + 1e-6) return; const zz = b - a < 1e-6 ? Math.max(p[1], q[1]) : p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]); z = Math.max(z, zz); }); return z; };
  const n = Math.min(800, Math.max(60, Math.round((x1 - x0) / 0.05))), X = [], Z = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; X.push(x); Z.push(top(x)); }
  let im = -1, zm = Infinity; for (let i = Math.round(n * 0.2); i <= Math.round(n * 0.8); i++) if (Z[i] < zm - 1e-6) { zm = Z[i]; im = i; }   // 溢洪口（中段最低）
  if (im < 0) return null; let j0 = im, j1 = im; while (j0 > 0 && Math.abs(Z[j0 - 1] - zm) < 0.02) j0--; while (j1 < n && Math.abs(Z[j1 + 1] - zm) < 0.02) j1++; const xc = (X[j0] + X[j1]) / 2;
  const side = sg => { const idx = []; for (let i = 0; i <= n; i++) if (sg < 0 ? X[i] < xc : X[i] > xc) idx.push(i); if (!idx.length) return null; const zW = Math.max(...idx.map(i => Z[i])); if (!(zW > zm + 0.05)) return null;
    const out = sg < 0 ? idx[0] : idx[idx.length - 1]; let i = out; while (Math.abs(Z[i] - zW) > 0.02 && (sg < 0 ? i < im : i > im)) i -= sg; const e = i, dx = (x1 - x0) / n;
    while ((sg < 0 ? i + 1 < im : i - 1 > im) && Math.abs(Z[i - sg] - Z[i]) / dx <= 0.35 && Z[i - sg] >= zW - 1.0) i -= sg;   // 翼頂：自翼端往內，坡度 ≤ 0.35（平或緩坡）
    const xa = Math.abs(X[i]), xb = Math.abs(X[e]); return { x2: Math.abs(X[sg < 0 ? j0 : j1]), x3: Math.min(xa, xb), x4: Math.max(xa, xb), zW, zIn: Z[i], zOut: Z[e] }; };
  let uC = 0; if (V.sect && V.sect.length) { let zt = -Infinity; V.sect.forEach(q => (q.p || []).forEach(p => { zt = Math.max(zt, p[1]); })); let ua = Infinity, ub = -Infinity; V.sect.forEach(q => (q.p || []).forEach(p => { if (p[1] >= zt - 0.05) { ua = Math.min(ua, p[0]); ub = Math.max(ub, p[0]); } })); if (ub >= ua) uC = (ua + ub) / 2; }
  const r = { L: side(-1), R: side(1), uC }; if (V102ATT.wc.size > 100) V102ATT.wc.clear(); V102ATT.wc.set(k, r); return r;
}
function v102WingGeo(a) {   // → [{sd, st, x0, x1（壩軸向，面向下游右正）, o0, o1（斷面橫距）, z0, uC, len}]
  const st = v102WingSt(a); if (!st) return []; let g = null; try { g = stGeo(st); } catch (e) { return []; } const pl = stPlace(st), d = st.dir < 0 ? -1 : 1, off = +(st.p.off) || 0;
  const SW = (typeof sltOn === 'function' && sltOn(st)) ? v102SltWing(st) : null;
  if (SW) return v99Sides(a).map(sd => { const sx = (sd === 'L' ? -1 : 1) * d, S = sx < 0 ? SW.L : SW.R; if (!S || !(S.x4 > S.x3 + 0.05)) return null;
    const len = Math.min(S.x4 - S.x3, Math.max(0.5, +a.L || 99)), xa = S.x4 - len, x0 = sx * xa, x1 = sx * S.x4, zA = S.zIn + (S.zOut - S.zIn) * (xa - S.x3) / Math.max(1e-6, S.x4 - S.x3), dz = +a.dz || 0;
    return { sd, st, x0, x1, o0: d * (x0 + off), o1: d * (x1 + off), z0: pl.zS + zA + dz, z1: pl.zS + S.zOut + dz, uC: SW.uC, len }; }).filter(Boolean);
  return v99Sides(a).map(sd => { const sx = (sd === 'L' ? -1 : 1) * d, S = sx < 0 ? g.L : g.R; let xa = S.x3 < S.x4 - 0.05 ? S.x3 : S.x2, xb = S.x4; if (!(xb > xa)) return null;
    const len = Math.min(xb - xa, Math.max(0.5, +a.L || 99)); xa = xb - len; const x0 = sx * xa, x1 = sx * xb, zW = S.zW;
    return { sd, st, x0, x1, o0: d * (x0 + off), o1: d * (x1 + off), z0: pl.zS + zW + (+a.dz || 0), uC: (g.uU(zW) + g.uD(zW)) / 2, len }; }).filter(Boolean);
}
function v102WingShape(a, G) {   // 沿壩軸立面（斷面座標 o, z）
  const p = a.p, P = [], lo = Math.min(G.o0, G.o1), hi = Math.max(G.o0, G.o1), z = G.z0, z1 = G.z1 ?? G.z0, zf = o => Math.abs(G.o1 - G.o0) < 1e-6 ? z : z + (z1 - z) * (o - G.o0) / (G.o1 - G.o0);   // 翼頂緩坡：底面跟著翼頂
  const R = (x0, b0, x1, b1) => { const s0 = zf(x0) - z, s1 = zf(x1) - z; P.push([[x0, b0 + s0], [x1, b0 + s1], [x1, b1 + s1], [x0, b1 + s0]]); };
  if (a.kind === 'gab' || a.kind === 'bag') for (let i = 0; i < p.nL; i++) R(lo, z + i * p.h, hi, z + (i + 1) * p.h);
  else if (a.kind === 'pile') { const n = Math.floor((hi - lo) / p.sp + 1e-9) + 1; for (let k = 0; k < n; k++) { const x = lo + Math.min(hi - lo, k * p.sp); R(x - p.D / 2, z - p.he, x + p.D / 2, z + p.hp); } }
  else R(lo, z, hi, z + p.t);
  return P;
}
function v102WingSec(a) { const st = v102WingSt(a); if (!st) return null; let best = null; (state.sections || []).forEach(s => { if (!best || Math.abs(s.sta - st.sta) < Math.abs(best.sta - st.sta)) best = s; }); return best && Math.abs(best.sta - st.sta) < 1.5 ? best : null; }
{ const _r = v99Ranges; v99Ranges = function (a) { if (V102ATT.rng) return V102ATT.rng; if (v102IsWing(a)) { const st = v102WingSt(a); return st ? [[st.sta - 0.001, st.sta + 0.001]] : []; } return _r.apply(this, arguments); }; }
{ const _l = v99Len; v99Len = function (a) { if (!V102ATT.rng && v102IsWing(a)) return v102WingGeo(a).reduce((t, G) => t + G.len, 0); return _l.apply(this, arguments); }; }
{ const _q = v99Qty; v99Qty = function (a) {
    if (!v102IsWing(a) || V102ATT.rng) return _q.apply(this, arguments);
    const GG = v102WingGeo(a), M = new Map(); let L = 0;
    GG.forEach(G => { V102ATT.rng = [[0, G.len]]; let Q; try { Q = _q.call(this, Object.assign({}, a, { side: G.sd })); } finally { V102ATT.rng = null; } L += G.len;
      Q.rows.forEach(r => { const o = M.get(r.it); if (o) { o.v += r.v; o.fx += `；${G.sd === 'L' ? '左' : '右'}翼 ${rvF(G.len)} m`; } else M.set(r.it, Object.assign({}, r, { fx: `沿壩軸（翼頂）${G.sd === 'L' ? '左' : '右'}翼 ${rvF(G.len)} m：` + r.fx.replace(/，?含 1 側|× 1 側/g, '') })); }); });
    return { L, rows: [...M.values()] };
  }; }
{ const _s = v99SecPolys; v99SecPolys = function (sec, a) {
    if (!v102IsWing(a)) return _s.apply(this, arguments); const S = v102WingSec(a); if (!S || S !== sec) return [];
    return v102WingGeo(a).map(G => ({ sd: G.sd, polys: v102WingShape(a, G) }));
  }; }
{ const _p = v99Plan; v99Plan = function (a) {
    if (!v102IsWing(a)) return _p.apply(this, arguments); const W = v102AttW(a), P = q => (q && q.x !== undefined ? [q.x, q.y] : q);
    return v102WingGeo(a).map(G => { const l0 = [], l1 = [], n = 6; for (let k = 0; k <= n; k++) { const x = G.x0 + (G.x1 - G.x0) * k / n; l0.push(P(stWorld(G.st, G.uC - W / 2, x))); l1.push(P(stWorld(G.st, G.uC + W / 2, x))); } return { l0, l1 }; }).filter(o => o.l0.every(Boolean) && o.l1.every(Boolean));
  }; }
{ const _k = rvKeyStations; rvKeyStations = function () { const out = _k.apply(this, arguments); const bad = new Set(); (state.att || []).forEach((a, i) => { if (v102IsWing(a)) { bad.add(`附掛#${i + 1}起`); bad.add(`附掛#${i + 1}迄`); } }); return bad.size ? out.filter(o => !bad.has(o.ptName)) : out; }; }
if (typeof v95Exo === 'function') { const _ex = v95Exo; v95Exo = function (O, M, E) {   // 3D：翼頂附掛工以順水流兩端兩環放樣
    let n = _ex.apply(this, arguments) || 0;
    try { (state.att || []).forEach(a => { if (!v102IsWing(a)) return; const col = V99A.kinds[a.kind].c3, W = v102AttW(a);
        v102WingGeo(a).forEach(G => { const g = getPointAndNormalAtStation(G.st.sta); if (!g) return; const d = G.st.dir < 0 ? -1 : 1;
          v102WingShape(a, G).forEach(pg => { const xz = v95Ring(pg), ring = u => ({ xz, w: xz.map(([o, z]) => [g.x + g.tx * d * u - g.nx * o - O[0], g.y + g.ty * d * u - g.ny * o - O[1], z - O[2]]) });
            v95Loft(M, E, [ring(G.uC - W / 2), ring(G.uC + W / 2)], col); n++; }); }); }); } catch (e) { console.error('v102 wing 3D', e); }
    return n;
  }; }

/* ======================= 四、既有物入口（76 號）與縱斷面顯示（下一步第 13 項） ======================= */
/* 工具列「既有物」不收進「⋯ 更多」 */
if (typeof v101XBtn === 'function') { const _b = v101XBtn; v101XBtn = function () { const r = _b.apply(this, arguments); const b = document.getElementById('v101XBtn'); if (b && b.dataset.v83o !== undefined) { delete b.dataset.v83o; try { v86FitPlan(); } catch (e) { } } return r; }; }
/* 卡片自畫「從 DXF 指認」列；「＋新增既有物」改名「＋手動輸入」＋說明 */
function v102ExBar() {
  const eh = document.getElementById('v101ExHost'); if (!eh) return;
  const add = [...eh.querySelectorAll('button')].find(x => /新增既有物|手動輸入/.test(x.textContent)); if (!add) return;
  if (!/手動輸入/.test(add.textContent)) { add.textContent = '＋ 手動輸入'; add.title = '沒有 DXF 底圖時，手動填樁號、偏距、寬、高'; }
  if (!eh.querySelector('#v100XBar')) { const s = document.createElement('div'); s.id = 'v100XBar'; s.style.cssText = 'display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin:4px 0;font-size:10.5px;';
    s.innerHTML = `<span>從 DXF 指認</span><select id="v100XKind" class="input-select" style="width:92px;" onchange="V100X.kind=this.value">${Object.keys(V100X_K).map(k => `<option value="${k}"${k === V100X.kind ? ' selected' : ''}>${V90P.exK[k].name}</option>`).join('')}</select><button class="btn" onclick="v100XStart()" title="在平面圖點 DXF 線，投影到中心線得逐樁偏距">🖱 平面點選</button><button class="btn" onclick="v100XLayerUI()" title="整個圖層一次轉成既有物">📚 依圖層</button>`;
    add.insertAdjacentElement('beforebegin', s); }
  if (!eh.querySelector('#v102ExHint')) { const h = document.createElement('div'); h.id = 'v102ExHint'; h.style.cssText = 'font-size:10.5px;color:var(--text-muted);line-height:1.5;margin:2px 0 4px;';
    h.textContent = '有 DXF 底圖時，用「🖱 平面點選」直接點圖上的線（游標移上去會亮黃色並顯示圖層）；整層一次轉用「📚 依圖層」；沒有 DXF 才用「＋ 手動輸入」。在平面圖點既有物本身也可選取。'; const bar = eh.querySelector('#v100XBar'); bar.insertAdjacentElement('beforebegin', h); }
}
if (typeof v90PvUI === 'function') { const _u = v90PvUI; v90PvUI = function () { const r = _u.apply(this, arguments); try { v102ExBar(); } catch (e) { console.error('v102ExBar', e); } return r; }; }
/* 平面圖點既有物本身 → 選取、卡片展開該筆 */
function v102ExHit(w, tolPx) {
  const tol = (tolPx || 7) / (typeof dzPxM === 'function' ? dzPxM() : 1); let best = -1, bd = tol;
  const near = L => { for (let i = 0; i + 1 < L.length; i++) { const a = L[i], b = L[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((w.x - a[0]) * dx + (w.y - a[1]) * dy) / L2)) : 0, d = Math.hypot(w.x - a[0] - t * dx, w.y - a[1] - t * dy); if (d < bd) return d; } return null; };
  (state.exo || []).forEach((q, i) => { let Ls = []; try { if (q.ol && q.ol.length) { const G = v101ExGeo(q); if (G) Ls = G.lines.concat([G.hull.concat([G.hull[0]])]); } else { const P = v93ExPlan(q); if (P) Ls = [P.L0, P.L1]; } } catch (e) { }
    Ls.forEach(L => { const d = near(L); if (d !== null && d < bd) { bd = d; best = i; } }); });
  return best;
}
window.addEventListener('load', () => {
  const cv = document.getElementById('cadCanvas'); if (!cv) return; let d0 = null;
  cv.addEventListener('mousedown', e => { d0 = e.button === 0 ? [e.clientX, e.clientY] : null; });
  cv.addEventListener('click', e => {
    try { if (!d0 || Math.hypot(e.clientX - d0[0], e.clientY - d0[1]) > 4 || state.viewMode !== '2D' || (state.activeTool && !/^(PAN|SELECT|NONE)?$/.test(state.activeTool))) return;
      const r = cv.getBoundingClientRect(), cx = e.clientX - r.left, cy = e.clientY - r.top; if (typeof pgHitAt === 'function' && pgHitAt(cx, cy)) return;
      const w = screenToWorld2D(cx, cy), i = v102ExHit(w); if (i < 0) return;
      V90X_SEL = i; V90P_OPEN.ex = true; const c = document.getElementById('v101ExCard'); if (c) c.classList.remove('folded'); v90PvUI(true); requestRedraw();
      updateStatus(`🧱 已選取既有物「${v93ExTxt(state.exo[i])}」（左側「平面」分頁既有物卡片已展開該筆）`);
    } catch (err) { }
  });
});
/* 縱斷面既有物：壩畫示意壩體、同種類相距 <2 m 合併、長區間放下方「既有物」帶（左右各一列）、文字避讓 */
function v102ExProf(a, b) {
  const out = { dam: [], culv: [], band: [] }; if ((state.sections || []).length < 2 || typeof groundAt !== 'function') return out;
  const G = {}; (state.exo || []).forEach(q => { let s0 = v90Lo(q), s1 = q.kind === 'culv' ? v90Lo(q) : v90Hi(q); try { if (q.ol && q.ol.length && typeof v101OlExt === 'function') { const E = v101OlExt(q); if (Number.isFinite(E.s0) && Number.isFinite(E.s1)) { s0 = Math.min(E.s0, E.s1); s1 = Math.max(E.s0, E.s1); } } } catch (e) { }
    if (s1 < a - 1e-6 || s0 > b + 1e-6) return; const k = q.kind + '|' + (q.kind === 'dam' || q.kind === 'culv' ? '' : q.side || ''); (G[k] = G[k] || []).push({ q, s0, s1 }); });
  Object.values(G).forEach(L => { L.sort((p, r) => p.s0 - r.s0); const M = []; L.forEach(o => { const m = M[M.length - 1]; if (m && o.s0 - m.s1 < 2) { m.s1 = Math.max(m.s1, o.s1); m.n++; m.qs.push(o.q); } else M.push({ q: o.q, qs: [o.q], s0: o.s0, s1: o.s1, n: 1 }); });
    M.forEach(m => { const q = m.q, txt = (/^既有/.test(q.name) ? '' : '既有') + q.name + (m.n > 1 ? `（${m.n} 筆合併）` : '');
      if (q.kind === 'culv') { const z = groundAt(m.s0); if (Number.isFinite(z)) out.culv.push({ s: m.s0, zc: z - q.w / 2 - 0.3, txt: v93ExTxt(q) }); return; }
      if (q.kind === 'dam') { const w = Math.max(1, m.s1 - m.s0, +q.w || 2), sc = (m.s0 + m.s1) / 2, s0 = sc - w / 2, s1 = sc + w / 2, zs = []; for (let k = -2; k <= 6; k++) { const z = groundAt(s0 - 3 + (w + 6) * k / 4 / 1); if (Number.isFinite(z)) zs.push(z); }
        const zA = groundAt(s0 - 1.5), zB = groundAt(s1 + 1.5), zT = Math.max(...[zA, zB, groundAt(sc)].filter(Number.isFinite)), zb = Math.min(...[zA, zB, groundAt(sc)].filter(Number.isFinite));
        const top = Math.max(zT, zb + (+q.h || 2)), bot = zb - Math.max(1, (+q.h || 2) * 0.35); out.dam.push({ s0, s1, sc, top, bot, txt }); return; }
      out.band.push({ s0: m.s0, s1: m.s1, side: q.side === 'L' ? 'L' : 'R', txt }); }); });
  return out;
}
function v102ExRows(band, X, minGap) {   // 文字避讓：同岸列內重疊時往下錯開（最多 3 層）
  const rows = { L: [[], [], []], R: [[], [], []] }; return band.slice().sort((p, q) => p.s0 - q.s0).map(m => { const x0 = X(m.s0), x1 = X(m.s1), tw = m.txt.length * minGap, lx0 = Math.min(x0, (x0 + x1) / 2 - tw / 2), lx1 = Math.max(x1, (x0 + x1) / 2 + tw / 2);
    let k = 0; for (; k < 3; k++) if (!rows[m.side][k].some(([p, q]) => lx0 < q + 4 * minGap / 10 && lx1 > p)) break; k = Math.min(k, 2); rows[m.side][k].push([lx0, lx1]); return Object.assign({ row: k }, m); });
}
if (typeof v93ExProf === 'function') { v93ExProf = function () { return []; }; }   // 舊的括號＋文字改由下方重畫
{ const _pp = rvDrawProfile; rvDrawProfile = function (sx, sy, a, b) {
    _pp.apply(this, arguments);
    try { const E = v102ExProf(a, b); if (!E.dam.length && !E.culv.length && !E.band.length) return;
      const m = ctx.getTransform(), sc = Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1)), u = 1 / sc;
      ctx.save(); ctx.strokeStyle = V93_EXCOL; ctx.fillStyle = V93_EXCOL; ctx.lineWidth = 1.3 * u; ctx.setLineDash([]); ctx.font = `${10.5 * u}px "Noto Sans TC"`; ctx.textAlign = 'center';
      E.dam.forEach(d => { const x0 = sx(d.s0), x1 = sx(d.s1), yt = sy(d.top), yb = sy(d.bot), tw = (x1 - x0) * 0.25; ctx.beginPath(); ctx.moveTo(x0, yb); ctx.lineTo(x1, yb); ctx.lineTo(x1 - tw, yt); ctx.lineTo(x0 + tw, yt); ctx.closePath(); ctx.globalAlpha = 0.25; ctx.fill(); ctx.globalAlpha = 1; ctx.stroke(); ctx.textBaseline = 'bottom'; ctx.fillText(d.txt, (x0 + x1) / 2, yt - 4 * u); });
      E.culv.forEach(c => { const x = sx(c.s), y = sy(c.zc); ctx.beginPath(); ctx.arc(x, y, 5 * u, 0, 7); ctx.stroke(); ctx.textBaseline = 'top'; ctx.fillText(c.txt, x, y + 8 * u); });
      if (E.band.length) { let zl = Infinity; for (let s = a; s <= b; s += Math.max(1, (b - a) / 200)) { const z = groundAt(s); if (Number.isFinite(z)) zl = Math.min(zl, z); } const y0 = sy(zl) + 16 * u, rh = 13 * u;
        const R = v102ExRows(E.band.concat([{ s0: a, s1: a + 1e-6, side: 'L', txt: '左岸既有物', hd: 1 }, { s0: a, s1: a + 1e-6, side: 'R', txt: '右岸既有物', hd: 1 }]), sx, 10.5 * u), nL = Math.max(1, ...R.filter(r => r.side === 'L').map(r => r.row + 1));
        ctx.font = `${10 * u}px "Noto Sans TC"`;
        R.sort((p, q) => (q.hd || 0) - (p.hd || 0)).forEach(r => { const y = y0 + ((r.side === 'L' ? 0 : nL) + r.row) * rh, x0 = sx(r.s0), x1 = sx(r.s1);
          if (r.hd) { ctx.font = `bold ${10 * u}px "Noto Sans TC"`; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(r.txt, x0 + 2 * u, y - 1 * u); ctx.font = `${10 * u}px "Noto Sans TC"`; return; }
          ctx.beginPath(); ctx.moveTo(x0, y - 3 * u); ctx.lineTo(x0, y + 1 * u); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.moveTo(x1, y - 3 * u); ctx.lineTo(x1, y + 1 * u); ctx.stroke();
          ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.fillText(r.txt, (x0 + x1) / 2, y - 1 * u); }); }
      ctx.restore(); } catch (e) { console.error('v102ExProf', e); }
  }; }
{ const _xpp = rvDxfProfile; rvDxfProfile = function (D, X, Y, a, b, th) {
    _xpp.apply(this, arguments);
    try { const E = v102ExProf(a, b);
      E.dam.forEach(d => { const x0 = X(d.s0), x1 = X(d.s1), tw = (x1 - x0) * 0.25; D.poly([[x0, Y(d.bot)], [x1, Y(d.bot)], [x1 - tw, Y(d.top)], [x0 + tw, Y(d.top)]], 'PROF_EXIST', 8, 0, true); D.text((x0 + x1) / 2, Y(d.top) + th * 0.4, th * 0.7, d.txt, 'PROF_EXIST', 8, { align: 'c', valign: 'b' }); });
      E.culv.forEach(c => { D.circle(X(c.s), Y(c.zc), th * 0.35, 'PROF_EXIST', 8); D.text(X(c.s), Y(c.zc) - th * 0.6, th * 0.7, c.txt, 'PROF_EXIST', 8, { align: 'c', valign: 't' }); });
      if (E.band.length) { let zl = Infinity; for (let s = a; s <= b; s += Math.max(1, (b - a) / 200)) { const z = groundAt(s); if (Number.isFinite(z)) zl = Math.min(zl, z); } const y0 = Y(zl) - th * 1.6, rh = th * 1.2;
        const R = v102ExRows(E.band.concat([{ s0: a, s1: a + 1e-6, side: 'L', txt: '左岸既有物', hd: 1 }, { s0: a, s1: a + 1e-6, side: 'R', txt: '右岸既有物', hd: 1 }]), X, th * 0.7), nL = Math.max(1, ...R.filter(r => r.side === 'L').map(r => r.row + 1));
        R.forEach(r => { const y = y0 - ((r.side === 'L' ? 0 : nL) + r.row) * rh, x0 = X(r.s0), x1 = X(r.s1); if (r.hd) { D.text(x0 + th * 0.2, y + th * 0.1, th * 0.6, r.txt, 'PROF_EXIST', 8, { align: 'l', valign: 'b' }); return; }
          D.poly([[x0, y + th * 0.3], [x0, y], [x1, y], [x1, y + th * 0.3]], 'PROF_EXIST', 8, 0, false); D.text((x0 + x1) / 2, y + th * 0.1, th * 0.6, r.txt, 'PROF_EXIST', 8, { align: 'c', valign: 'b' }); }); }
    } catch (e) { console.error('v102ExProfDxf', e); }
  }; }

/* ======================= 五、舊專案自動名依類別改名（下一步第 10 項） ======================= */
function v102AutoNm(st) { if (!st || st.type !== 'sill' || !st.sty || typeof V101C === 'undefined' || !V101C.nm[st.sty]) return null; return V101C.nm[st.sty][0]; }
function v102Rename(only, arr) {   // 只改「固床工N」或其他型式自動名（名稱＋數字），自訂名不動；arr＝載入前的原始陣列
  const L = arr || state.structs || [], autoRe = new RegExp('^(固床工|' + Object.values((typeof V101C !== 'undefined' && V101C.nm) || {}).map(x => x[0]).join('|') + ')(\\d+)$'), used = {}, out = [];
  const nmOf = st => v102AutoNm(st) || (st.type === 'sill' ? '固床工' : null);
  L.forEach(st => { const m = autoRe.exec(st.name || ''), nm = nmOf(st); if (!m || !nm) return; used[nm] = used[nm] || new Set(); if (m[1] === nm) used[nm].add(+m[2]); });
  L.forEach(st => { const m = autoRe.exec(st.name || ''), nm = nmOf(st); if (!m || !nm || m[1] === nm) return; if (only && st !== only) return; out.push(st); });
  out.forEach(st => { const nm = nmOf(st), U = used[nm] || (used[nm] = new Set()); let k = 1; while (U.has(k)) k++; U.add(k); st._renamed = st.name; st.name = nm + k; });
  return out;
}
var V102REN = [];
{ const _ap = applyProject; applyProject = function (obj) {   // 載入前先改原始資料（不算修改、圖面文字一致）
    V102REN = []; try { const D = obj && obj.data; if (D) { const lists = [D.structs].concat(Array.isArray(D.cls) ? D.cls.map(c => c && c.structs) : []).filter(Array.isArray);
      lists.forEach(A => { const R = v102Rename(null, A); R.forEach(st => { V102REN.push(`「${st._renamed}」→「${st.name}」`); delete st._renamed; }); }); } } catch (e) { console.error('v102Rename', e); }
    const r = _ap.apply(this, arguments); if (V102REN.length) setTimeout(() => updateStatus(`🔤 舊專案結構物自動名已依型式改名：${[...new Set(V102REN)].join('、')}（自訂名稱不動）`), 900); return r; }; }
if (typeof sltSetType === 'function') { const _t = sltSetType; sltSetType = function () { const r = _t.apply(this, arguments); try { const st = state.structs[state.structSel]; const R = v102Rename(st); if (R.length) { ST_SIG = ''; stRenderUI(); rebuildAlignmentAndSections(); } } catch (e) { } return r; }; }

/* ======================= 六、固床工＋80φ基樁：樁位可增刪、圖上加樁／拖樁（下一步第 14 項） ======================= */
var V102PILE = { on: false, drag: null };
function v102GspSt() { const st = state.structs[state.structSel]; return sltOn(st) && st.sty === 'gsp' ? st : null; }
function v102PileRel(st) { const P = sltRun(st).P; return P.piles.map(q => ({ x: Math.round(q.x - P.xC), row: q.row })); }
function v102PileSet(st, L, msg) {
  pushUndoSnapshot(); L = L.slice().sort((a, b) => a.x - b.x);
  st.sp = Object.assign({}, st.sp, { p_pmode: 'LIST', __pu: L.filter(q => q.row === 0).map(q => Math.round(q.x)), __pd: L.filter(q => q.row === 1).map(q => Math.round(q.x)) });
  sltSync(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); const P = sltRun(st).P;
  updateStatus(`🔩 ${st.name}：${msg || '樁位已更新'}；基樁 ${P.piles.length} 支${P.pileDrop ? `（已剔除基礎外 ${P.pileDrop} 支）` : ''}，數量表、平面、3D、DXF 同步。`);
}
function v102PileEdit(i, f, el) { const st = v102GspSt(); if (!st) return; const L = v102PileRel(st), q = L[i]; if (!q) return; if (f === 'x') { const v = parseFloat(el.value); if (!Number.isFinite(v)) return; q.x = v; } else q.row = +el.value ? 1 : 0; v102PileSet(st, L, `第 ${i + 1} 支樁改為 ${q.x} cm（${q.row ? '下游排' : '上游排'}）`); }
function v102PileDel(i) { const st = v102GspSt(); if (!st) return; const L = v102PileRel(st); L.splice(i, 1); v102PileSet(st, L, `刪除第 ${i + 1} 支樁`); }
function v102PileAdd(x, row) { const st = v102GspSt(); if (!st) return; const L = v102PileRel(st);
  if (!Number.isFinite(x)) { const xs = L.map(q => q.x).sort((a, b) => a - b); let best = 0, bg = -1; for (let i = 0; i + 1 < xs.length; i++) if (xs[i + 1] - xs[i] > bg) { bg = xs[i + 1] - xs[i]; best = (xs[i] + xs[i + 1]) / 2; } x = Math.round(best); }
  L.push({ x: Math.round(x), row: row ? 1 : 0 }); v102PileSet(st, L, `加一支樁於距中心 ${Math.round(x)} cm（${row ? '下游排' : '上游排'}）`); }
function v102PileAuto() { const st = v102GspSt(); if (!st) return; pushUndoSnapshot(); st.sp = Object.assign({}, st.sp, { p_pmode: 'FIT' }); delete st.sp.__pu; delete st.sp.__pd; sltSync(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections(); }
function v102PileMode(on) { V102PILE.on = on === undefined ? !V102PILE.on : !!on; if (V102PILE.on && state.viewMode !== 'CROSS') { const st = v102GspSt(); if (st) { setViewMode('CROSS'); state.crossDisplayMode = 'SINGLE'; const k = state.sections.findIndex(x => Math.abs(x.sta - st.sta) < 0.05); if (k >= 0) selectStationIndex(k); } }
  ST_SIG = ''; stRenderUI(); updateStatus(V102PILE.on ? '🔩 圖上加樁：在橫斷面（壩址）點一下加在上游排，Shift＋點加在下游排；按住既有樁可左右拖動；Esc 結束。' : '已結束圖上加樁。'); requestRedraw(); }
st3GspUI = function (st) {
  const P = sltRun(st).P, L = v102PileRel(st), md = P.pmode, mdT = { FIT: '依基礎寬自動排樁', AUTO: '依樁距自動排樁（自訂左右界）', LIST: '依樁位清單' }[md] || md;
  return `<div style="margin-top:6px;font-size:11px;">
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-bottom:4px;"><b>基樁 ${P.piles.length} 支</b><span style="color:var(--text-muted);">（${mdT}；上游排 ${L.filter(q => !q.row).length}、下游排 ${L.filter(q => q.row).length}）</span>${P.pileDrop ? `<span style="color:#b45309;">⚠ 已剔除基礎外 ${P.pileDrop} 支</span>` : ''}</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px;"><button class="btn" onclick="v102PileAdd()" title="在最大間隙中間加一支（上游排）；之後可改位置">＋ 加一支</button><button class="btn${V102PILE.on ? ' active' : ''}" onclick="v102PileMode()" title="在橫斷面點一下加樁（Shift＝下游排）、按住樁左右拖動">🖱 圖上加樁／拖樁</button><button class="btn" onclick="v102PileAuto()" title="改回依基礎寬自動排樁（改尺寸時自動增減）">↻ 自動排樁</button><button class="btn" onclick="st3PileReset()" title="清單恢復原圖 22 支樁位（基礎外的會自動剔除）">↺ 原圖樁位</button></div>
    <div style="max-height:180px;overflow:auto;border:1px solid var(--border-dim);border-radius:4px;"><table style="width:100%;border-collapse:collapse;font-size:10.5px;"><tr style="background:rgba(3,105,161,.08);"><th>#</th><th>距溢流口中心 cm（左負右正）</th><th>排</th><th></th></tr>
    ${L.map((q, i) => `<tr><td style="text-align:center;">${i + 1}</td><td><input type="number" class="input-num" style="width:78px;" step="10" value="${q.x}" onchange="v102PileEdit(${i},'x',this)"></td><td><select class="input-select" style="width:64px;" onchange="v102PileEdit(${i},'row',this)"><option value="0"${q.row ? '' : ' selected'}>上游排</option><option value="1"${q.row ? ' selected' : ''}>下游排</option></select></td><td><button class="btn" style="padding:0 6px;" onclick="v102PileDel(${i})" title="刪除這支">✕</button></td></tr>`).join('')}</table></div>
    <div style="color:var(--text-muted);margin-top:3px;line-height:1.5;">自動排樁：左右界＝樁頭高程處基礎兩端內縮「淨距 p_edge＋樁半徑」、密排區＝溢流口；改尺寸時支數自動增減。改清單任一支即改為「依樁位清單」。任何模式都會剔除基礎外的樁。</div></div>`;
};
function v102PileHit(e) {   // → {st, x（距中心 cm）, near（樁索引或 -1）}
  const st = v102GspSt(); if (!st || state.viewMode !== 'CROSS' || state.crossDisplayMode !== 'SINGLE') return null; const sec = state.sections[state.selectedStaIdx]; if (!sec || Math.abs(sec.sta - st.sta) > 0.6) return null;
  const M = v92Map(sec); if (!M) return null; const cv = document.getElementById('cadCanvas'), r = cv.getBoundingClientRect(), b = camInv(e.clientX - r.left, e.clientY - r.top), c = state.cams.CROSS;
  const o = (b.x - M.L.X0) / M.ppm, x = (o * st.dir - (+st.p.off || 0)) * 100, tol = 9 / (M.ppm * c.k * state.textScale) * 100;
  const L = v102PileRel(st); let near = -1, bd = tol; L.forEach((q, i) => { const d = Math.abs(q.x - x); if (d < bd) { bd = d; near = i; } });
  return { st, x, near, L };
}
window.addEventListener('mousedown', e => { if (!V102PILE.on || e.button !== 0 || e.target.id !== 'cadCanvas') return; const H = v102PileHit(e); if (!H) return; e.stopPropagation(); e.preventDefault();
  V102PILE.drag = { H, x0: e.clientX, moved: false, i: H.near }; }, true);
window.addEventListener('mousemove', e => { const D = V102PILE.drag; if (!D) return; e.stopPropagation(); if (Math.abs(e.clientX - D.x0) > 3) D.moved = true; if (D.moved && D.i >= 0) { const H = v102PileHit(e); if (H) { D.nx = Math.round(H.x / 10) * 10; updateStatus(`🔩 拖動第 ${D.i + 1} 支樁 → 距中心 ${D.nx} cm（放開確定）`); } } }, true);
window.addEventListener('mouseup', e => { const D = V102PILE.drag; if (!D) return; V102PILE.drag = null; e.stopPropagation();
  if (D.i >= 0 && D.moved && Number.isFinite(D.nx)) { const L = D.H.L; L[D.i].x = D.nx; v102PileSet(D.H.st, L, `第 ${D.i + 1} 支樁拖到 ${D.nx} cm`); }
  else if (D.i < 0 && !D.moved) v102PileAdd(Math.round(D.H.x / 10) * 10, e.shiftKey ? 1 : 0); }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && V102PILE.on) { e.stopImmediatePropagation(); v102PileMode(false); } }, true);

/* ======================= 七、原圖型式：預設組合、原圖值／已改標示、依溪床寬改了哪幾欄、左右岸標示（下一步第 15、16 項） ======================= */
const V102PRE = {
  steel: { STD: ['標準（原圖）', {}], ASYM_LR: ['左右不對稱', { p_L_wL: 350, p_L_wR: 750, p_L_cribL: 350, p_L_cribR: 450, p_H_upperL: 360, p_H_upperR: 420, p_L_fndL: 680, p_L_fndR: 860 }],
    WIDE_FND: ['加寬基礎', { p_L_fndL: 900, p_L_fndR: 900, p_H_f1: 230, p_H_f2: 120, p_B_toe: 60, p_B_fslp_D: 60, p_B_fnd_body: 500 }], HIGH_400: ['格框高 400', { p_H_crib: 400, p_N_beam: 42 }] },
  comb: { default: ['標準（原圖，5 墩）', {}], medium: ['中型（3 墩）', { p_N_pier: 3, __ph: [450, 380, 450], p_W_pier: 220, p_W_slot: 140, p_W_ovf_L: 1690, p_W_ovf_R: 1690, p_W_slope_L: 400, p_W_slope_R: 400, p_W_wing_L: 1500, p_W_wing_R: 1600, p_W_cut_L: 700, p_W_cut_R: 800, p_H_wing_rise: 120, p_H_upper: 380, p_H_lower: 450, p_T_base: 100, p_D_key: 200, p_L_apron_dn: 1200 }],
    large: ['大型（7 墩）', { p_N_pier: 7, __ph: [650, 600, 550, 500, 550, 600, 650], p_W_pier: 250, p_W_slot: 150, p_W_ovf_L: 2525, p_W_ovf_R: 2525, p_W_slope_L: 550, p_W_slope_R: 550, p_W_wing_L: 2600, p_W_wing_R: 2800, p_W_cut_L: 1100, p_W_cut_R: 1300, p_H_wing_rise: 150, p_H_upper: 550, p_H_lower: 650, p_T_base: 120, p_D_key: 330, p_L_apron_dn: 1800 }] }
};
function v102PreApply(key) {
  const st = state.structs[state.structSel]; if (!sltOn(st) || !V102PRE[st.sty] || !V102PRE[st.sty][key]) return; const [nm, o] = V102PRE[st.sty][key];
  pushUndoSnapshot(); const keep = {}; Object.keys(st.sp || {}).forEach(k => { if (!/^p_/.test(k) && !/^__p[hud]$/.test(k)) keep[k] = st.sp[k]; });   // 只重設原圖參數（樁位等清單也重設）
  st.sp = Object.assign(keep, JSON.parse(JSON.stringify(o))); sltSync(st); st._it = 0; ST_SIG = ''; rebuildAlignmentAndSections();
  updateStatus(`🧩 ${st.name}：套用原工具預設組合「${nm}」（其餘參數回到原圖值）。`);
}
{ const _ph = sltParamHTML; sltParamHTML = function (st) {
    let h = _ph.apply(this, arguments); const P = V102PRE[st.sty]; if (!P) return h;
    const cur = Object.keys(P).find(k => { const o = P[k][1]; return Object.keys(o).every(q => JSON.stringify((st.sp || {})[q]) === JSON.stringify(o[q])) && Object.keys(st.sp || {}).filter(q => /^p_/.test(q) && !(q in o)).every(q => String(st.sp[q]) === String((TCO_S[st.sty].PR.find(x => x.k === q) || {}).def)); }) || '';
    const sel = `<div style="display:flex;gap:6px;align-items:center;margin:4px 0;font-size:11px;"><span style="color:var(--text-muted);" title="原工具的「預設組合」下拉">原工具預設組合</span><select class="input-select" style="width:150px;" onchange="if(this.value)v102PreApply(this.value)"><option value="">${cur ? '' : '（已自訂）'}</option>${Object.keys(P).map(k => `<option value="${k}"${k === cur ? ' selected' : ''}>${escAttr(P[k][0])}</option>`).join('')}</select></div>`;
    return h.replace(/(\u0003)/, '$1' + sel);
  }; }
/* 欄位旁標「已改（原圖 x）」；原圖值者不標 */
function v102MarkOrig() {
  const st = state.structs[state.structSel]; if (!sltOn(st)) return; const PR = TCO_S[st.sty].PR, sp = st.sp || {};
  document.querySelectorAll('#stBox [onchange^="sltSet("]').forEach(el => { const m = /sltSet\('(\w+)'/.exec(el.getAttribute('onchange')); if (!m) return; const q = PR.find(x => x.k === m[1]); const lab = el.closest('label'); if (!q || !lab) return;
    const v = sp[q.k], ch = v !== undefined && String(v) !== String(q.def), dv = q.opt ? ((q.opt.find(o => String(o[0]) === String(q.def)) || [q.def, q.def])[1]) : q.def;
    lab.classList.toggle('v102-chg', ch); el.title = ch ? `已改；原圖值：${dv}` : `原圖值`; });
  const g = document.querySelector('#stBox select[onchange^="if(this.value)v102PreApply"]') || document.querySelector('#stBox [onchange^="sltSet("]');
  const host = g && g.closest('label, div'); if (host && !document.getElementById('v102Lg')) { const d = document.createElement('div'); d.id = 'v102Lg'; d.className = 'v102-lg'; d.innerHTML = '<span class="a"></span>橘色左緣＝已改（游標停留看原圖值）　<span class="b"></span>虛線框＝不影響圖面'; host.parentNode.insertBefore(d, host); }
}
{ const _r = stRenderUI; stRenderUI = function () { const x = _r.apply(this, arguments); try { v102MarkOrig(); } catch (e) { } return x; }; }
/* 依溪床寬改寬時，狀態列列出改了哪幾欄 */
function v102SpDiff(st, before) { const PR = TCO_S[st.sty] ? TCO_S[st.sty].PR : [], A = before || {}, B = st.sp || {}, out = [];
  new Set(Object.keys(A).concat(Object.keys(B))).forEach(k => { if (!/^p_/.test(k)) return; const q = PR.find(x => x.k === k); if (!q) return; const a = A[k] ?? (q && q.def), b = B[k] ?? (q && q.def); if (String(a) !== String(b)) out.push(`${String(q.nm).replace(/[（(].*$/, '').trim()} ${a}→${b}`); }); return out; }
if (typeof sltFitW === 'function') { const _f = sltFitW; sltFitW = function () { const st = state.structs[state.structSel], b = st && JSON.parse(JSON.stringify(st.sp || {})); const r = _f.apply(this, arguments);
    try { const st2 = state.structs[state.structSel]; if (sltOn(st2)) { const d = v102SpDiff(st2, b); if (d.length) setTimeout(() => updateStatus(`📏 ${st2.name}：依溪床寬改了 ${d.length} 欄：${d.join('、')}（可復原）`), 30); } } catch (e) { } return r; }; }
if (typeof sltSetType === 'function') { const _t = sltSetType; sltSetType = function (v) { const r = _t.apply(this, arguments);
    try { const st = state.structs[state.structSel]; if (sltOn(st)) { const d = v102SpDiff(st, {}); if (d.length) setTimeout(() => updateStatus(`🧱 ${st.name}：型式改為「${SLT[st.sty].label}」，並依溪床寬自動改了：${d.join('、')}（其餘為原圖值）`), 30); } } catch (e) { } return r; }; }
/* 橫斷面左右岸標示：畫面左右各標岸別與面向 */
function v102FlowDir() { const s = (state.structs || []).find(q => !q.par); if (s) return s.dir < 0 ? -1 : 1; try { return typeof stDownDir === 'function' ? stDownDir((state.alignment.startSta + state.alignment.endSta) / 2) : 1; } catch (e) { return 1; } }
if (typeof renderFullScreenCrossSections === 'function') { const _rf = renderFullScreenCrossSections; renderFullScreenCrossSections = function () { const r = _rf.apply(this, arguments);
    try { if (state.crossDisplayMode !== 'SINGLE' || state.viewMode !== 'CROSS') return r; const d = v102FlowDir(), W = cadCanvas.width / devicePixelRatio, H = cadCanvas.height / devicePixelRatio, y = typeof PG !== 'undefined' && PG.on ? 64 : 124;
      ctx.save(); ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); ctx.font = 'bold 12px "Noto Sans TC"'; ctx.textBaseline = 'top';
      const L = d > 0 ? '左岸' : '右岸', R = d > 0 ? '右岸' : '左岸', f = d > 0 ? '面向下游（里程增加＝下游）' : '面向上游（里程增加＝上游）';
      [[L, 'left', 14], [R, 'right', W - 70]].forEach(([t, al, x]) => { ctx.textAlign = al; ctx.fillStyle = 'rgba(15,23,42,.75)'; const w = ctx.measureText(t).width; ctx.fillRect(al === 'left' ? x - 3 : x - w - 3, y - 2, w + 6, 17); ctx.fillStyle = '#fbbf24'; ctx.fillText(t, x, y); });
      ctx.textAlign = 'center'; ctx.font = '11px "Noto Sans TC"'; ctx.fillStyle = '#94a3b8'; ctx.fillText(f + '；結構物參數的左／右＝面向下游', W / 2, y + 1); ctx.restore(); } catch (e) { }
    return r; }; }
(function () { const s = document.createElement('style'); s.textContent = `.v102-chg input,.v102-chg select{box-shadow:inset 4px 0 0 #f59e0b !important;}
.v102-ngl input,.v102-ngl select{border-style:dashed !important;border-color:#64748b !important;}
.v102-lg{font-size:10px;color:var(--text-muted);margin:2px 0 4px;display:flex;align-items:center;gap:4px;flex-wrap:wrap;}
.v102-lg .a{display:inline-block;width:10px;height:12px;border-left:4px solid #f59e0b;}.v102-lg .b{display:inline-block;width:12px;height:10px;border:1px dashed #64748b;margin-left:6px;}`; document.head.appendChild(s); })();

/* ======================= 八、安定檢核第 2 期（下一步第 2、11 項） ======================= */
function v102StabDam(st) { if (!st || st.par || !(typeof sbIsDam === 'function' && sbIsDam(st)) || !(st.p.h1 > 0) || (st.type || 'dam') === 'dam') return null; try { return sbCalc(st); } catch (e) { return null; } }
/* 擋土牆：前方被動土壓選項（本牆覆寫 pp＝1；Rankine Kp，γt＝背填土，深度＝牆趾至河床／地面） */
{ const _w = wcCalc; wcCalc = function (rv) {
    const R = _w.apply(this, arguments); R.rv = rv; const o = R.P.ov || {}; if (!(o.pp === 1 || o.pp === '1' || o.pp === true)) return R;
    const Df = Math.max(0, 0 - (R.G.zf ?? -R.Hw)), phi = sbD2R(R.P.phi), Kp = Math.pow(Math.tan(Math.PI / 4 + phi / 2), 2), Pp = 0.5 * Kp * R.P.gt * Df * Df; if (!(Pp > 0)) return R;
    R.Kp = Kp; R.Pp = Pp; R.Df = Df;
    R.cs.forEach(c => { c.F.push({ nm: `Pp 前方被動土壓（抵抗）Kp=${Kp.toFixed(3)}、深 ${rvF(Df)} m`, Rv: 0, Rh: -Pp, x: Df / 3, M: Pp * Df / 3 });
      let V = 0, Hh = 0, Mr = 0, Mo = 0; c.F.forEach(q => { V += q.Rv; Hh += q.Rh; if (q.M >= 0) Mr += q.M; else Mo -= q.M; }); const B = R.B;
      const x = (Mr - Mo) / V, e = B / 2 - x, qmax = Math.abs(e) <= B / 6 ? V / B * (1 + 6 * Math.abs(e) / B) : (x > 0 && x < B ? 2 * V / (3 * Math.min(x, B - x)) : Infinity), qmin = Math.abs(e) <= B / 6 ? V / B * (1 - 6 * Math.abs(e) / B) : 0;
      const FSo = Mo > 0 ? Mr / Mo : Infinity, FSs = Hh > 0 ? R.P.f * V / Hh : Infinity, FSb = qmax > 0 ? 3 * R.P.qa / qmax : Infinity, k = c.crit;
      Object.assign(c, { V, H: Hh, Mr, Mo, x, e, qmax, qmin, FSo, FSs, FSb, ok: { o: FSo >= k.o - 1e-9, s: FSs >= k.s - 1e-9, e: Math.abs(e) <= B / k.e + 1e-9 && V > 0, b: FSb >= k.b - 1e-9 } }); c.pass = c.ok.o && c.ok.s && c.ok.e && c.ok.b; });
    R.pass = R.cs.every(c => c.pass); return R;
  }; }
/* 逐樁號檢核（原本只取起點典型斷面）：每個斷面依該樁號有效參數（加高、層數等）重算 */
const V102WC = new Map();
function v102WcStations(rv) {
  if (!rv || !wcIs(rv)) return []; const key = rv.id + '|' + JSON.stringify(rv.p) + '|' + JSON.stringify((state.wc || {})[rv.id] || {}) + '|' + JSON.stringify(state.dc || {}) + '|' + RV_ZVER + '|' + (rv.raises || []).length + '|' + JSON.stringify(rv.raises || []) + '|' + (state.sections || []).length;
  if (V102WC.has(key)) return V102WC.get(key);
  const out = [], pcs = rvPiecesInfo(rv);
  (state.sections || []).forEach(sec => { if (!pcs.some(pc => sec.sta >= pc.a - 0.02 && sec.sta <= pc.b + 0.02)) return; let R0; try { R0 = rvAt(rv, sec.sta, rvEDefAt(sec.sta)); } catch (e) { return; }
    const p = Object.assign({}, rv.p, { H: R0.H }); if (R0.N_layer !== undefined) p.N_layer = R0.N_layer; let R; try { R = wcCalc(Object.assign({}, rv, { p })); } catch (e) { return; }
    const m = k => Math.min(...R.cs.map(c => c[k])); out.push({ s: sec.sta, H: R0.H, pass: R.pass, FSo: m('FSo'), FSs: m('FSs'), FSb: m('FSb'), e: Math.max(...R.cs.map(c => Math.abs(c.e))), B: R.B, bad: R.cs.filter(c => !c.pass).map(c => c.nm + '：' + ['o', 's', 'e', 'b'].filter(k => !c.ok[k]).map(k => ({ o: '傾倒', s: '滑動', e: '偏心', b: '承載' })[k]).join('、')).join('；') }); });
  if (V102WC.size > 40) V102WC.clear(); V102WC.set(key, out); return out;
}
function v102WcPass(R) { if (!R) return true; if (!R.pass) return false; const S = R.rv ? v102WcStations(R.rv) : []; return S.every(x => x.pass); }
function v102WcSet(id, k, v) { pushUndoSnapshot(); state.wc = state.wc || {}; const o = state.wc[id] = Object.assign({}, state.wc[id] || {}); if (v === '' || v === null || v === undefined || v === false) delete o[k]; else o[k] = v; try { wcRender(); } catch (e) { } RV_SIG = ''; try { rvRenderUI(); } catch (e) { } }
{ const _h = wcHTML; wcHTML = function (rv) {
    let h = _h.apply(this, arguments); if (!h) return h; const S = v102WcStations(rv), ng = S.filter(x => !x.pass), o = ((state.wc || {})[rv.id]) || {}, pp = o.pp === 1 || o.pp === '1';
    const worst = S.length ? S.reduce((a, x) => (Math.min(x.FSo, x.FSs, x.FSb) < Math.min(a.FSo, a.FSs, a.FSb) ? x : a), S[0]) : null;
    const st = `<details style="margin-top:3px;"${ng.length ? ' open' : ''}><summary style="cursor:pointer;">逐樁號檢核：${S.length} 樁，${ng.length ? `<b style="color:#dc2626;">${ng.length} 樁 N.G.</b>` : '<b style="color:#16a34a;">全部 O.K.</b>'}${worst ? `（最不利 ${formatStation(worst.s)}，H=${rvF(worst.H)} m）` : ''}</summary>
      <div class="pt-table-wrap"><table class="pt-table" style="font-size:10.5px;"><thead><tr><th>樁號</th><th>H</th><th>傾倒</th><th>滑動</th><th>|e|</th><th>承載</th><th></th></tr></thead><tbody>${S.map(x => `<tr${x.pass ? '' : ' style="background:rgba(220,38,38,.08);"'}><td>${formatStation(x.s)}</td><td>${rvF(x.H)}</td><td>${sbF(x.FSo)}</td><td>${sbF(x.FSs)}</td><td>${sbF(x.e)}</td><td>${sbF(x.FSb)}</td><td>${x.pass ? '✓' : '✗ ' + escAttr(x.bad)}</td></tr>`).join('')}</tbody></table></div></details>`;
    const ppRow = `<label style="display:flex;gap:6px;align-items:center;margin-top:3px;" title="勾選後計入牆趾前方（河床或地面以下）被動土壓為抵抗力；不勾＝不計（偏安全，預設）"><input type="checkbox"${pp ? ' checked' : ''} onchange="v102WcSet('${rv.id}','pp',this.checked?1:'')"> 計入前方被動土壓（Rankine Kp）</label>`;
    h = h.replace('每公尺、典型斷面（起點參數）', '每公尺、典型斷面（起點參數；逐樁號結果見下方）');
    h = h.replace('不計前方被動土壓（偏安全）', pp ? '已計前方被動土壓（本牆勾選）' : '不計前方被動土壓（偏安全，可在下方勾選）');
    return h.replace(/(<details style="margin-top:3px;"><summary style="cursor:pointer;">本牆覆寫)/, ppRow + st + '$1');
  }; }
/* 數量表：擋土牆逐樁檢核 */
{ const _bk = stQtyBook; stQtyBook = function () { const B = _bk.apply(this, arguments);
    try { const H = a => a.map(v => ({ v, s: 1 })), r3 = v => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : ''), rows = [[{ v: '擋土牆逐樁號穩定檢核（每公尺；常時／地震時取最不利）', s: 5 }], [], H(['擋土牆', '樁號', 'H (m)', '底寬 B (m)', '傾倒 FS', '滑動 FS', '|e| (m)', '承載 FS', '結果'])]; let n = 0;
      (state.revs || []).forEach(rv => { if (!wcIs(rv)) return; v102WcStations(rv).forEach(x => { n++; rows.push([rvName(rv), formatStation(x.s), r3(x.H), r3(x.B), r3(x.FSo), r3(x.FSs), r3(x.e), r3(x.FSb), x.pass ? 'O.K.' : 'N.G. ' + x.bad]); }); });
      if (n) { B.sheets.push({ name: '擋土牆逐樁檢核', cols: [14, 12, 8, 10, 9, 9, 9, 9, 40], rows, freeze: 3, merges: ['A1:I1'] }); B.n += 1; } } catch (e) { console.error('v102 wc sheet', e); }
    return B; }; }
/* 檢核清單：逐樁號 N.G. */
if (typeof chkCollect === 'function') { const _ck = chkCollect; chkCollect = function () { const out = _ck.apply(this, arguments);
    try { (state.revs || []).forEach(rv => { if (!wcIs(rv)) return; let R0 = null; try { R0 = wcCalc(rv); } catch (e) { } if (!R0 || !R0.pass) return;   // 典型斷面已 N.G. 者原檢核已列，不重複
      const ng = v102WcStations(rv).filter(x => !x.pass); if (!ng.length) return; out.push({ sev: 'warn', cat: '擋土牆穩定', obj: rvName(rv), msg: `逐樁號檢核 ${ng.length} 樁 N.G.（${ng.slice(0, 3).map(x => formatStation(x.s)).join('、')}${ng.length > 3 ? '…' : ''}）：${ng[0].bad}`, go: { tab: 'tab-rv', view: 'CROSS', sta: ng[0].s } }); }); } catch (e) { }
    return out; }; }

/* ======================= 九、把手第 3 期：平面把手（結構物移樁號／左右偏移）；縱斷面把手太小提示（下一步第 1、9 項） ======================= */
var V102PH = { drag: null, H: [] };
function v102PlanHandles() {   // 選取中的結構物：◆ 壩軸中心（沿中心線移樁號）、◇ 右翼端（左右偏移 off）
  V102PH.H = []; if (state.viewMode !== '2D' || !V101H.on) return; const st = state.structs[state.structSel]; if (!st || st.par || !getPointAndNormalAtStation(st.sta)) return;
  let g = null; try { g = stGeo(st); } catch (e) { return; } const P = q => (q && q.x !== undefined ? [q.x, q.y] : q), c = P(stWorld(st, 0, 0)), w = P(stWorld(st, 0, g.xmax)); if (!c || !w) return;
  const S = p => worldToScreen2D(p[0], p[1]); V102PH.H.push({ k: 'sta', st, p: S(c) }, { k: 'off', st, p: S(w) });
  ctx.save(); ctx.setLineDash([]); V102PH.H.forEach(h => { const { x, y } = h.p; ctx.beginPath(); if (h.k === 'sta') { ctx.moveTo(x, y - 7); ctx.lineTo(x + 7, y); ctx.lineTo(x, y + 7); ctx.lineTo(x - 7, y); } else { ctx.arc(x, y, 6, 0, 7); }
    ctx.closePath(); ctx.fillStyle = h.k === 'sta' ? 'rgba(255,79,216,.85)' : 'rgba(250,204,21,.9)'; ctx.fill(); ctx.strokeStyle = '#0b1018'; ctx.lineWidth = 1.2; ctx.stroke(); });
  ctx.restore();
}
{ const _dp = stDrawPlan; stDrawPlan = function () { _dp.apply(this, arguments); try { v102PlanHandles(); } catch (e) { } }; }
window.addEventListener('mousedown', e => { if (e.button !== 0 || e.target.id !== 'cadCanvas' || state.viewMode !== '2D' || !V102PH.H.length || state.panMode) return;
  const r = e.target.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = V102PH.H.find(q => Math.hypot(q.p.x - x, q.p.y - y) <= 9); if (!h) return;
  e.stopPropagation(); e.preventDefault(); pushUndoSnapshot(); V102PH.drag = { h, st: h.st, sta0: h.st.sta, off0: +h.st.p.off || 0 }; updateStatus(h.k === 'sta' ? `↔ 拖曳「${h.st.name}」沿中心線移動（樁號）；放開確定` : `↔ 拖曳「${h.st.name}」左右偏移；放開確定`); }, true);
window.addEventListener('mousemove', e => { const D = V102PH.drag; if (!D) return; e.stopPropagation(); const cv = document.getElementById('cadCanvas'), r = cv.getBoundingClientRect(), w = screenToWorld2D(e.clientX - r.left, e.clientY - r.top), al = state.alignment;
  if (D.h.k === 'sta') { let best = null; const n = 400; for (let i = 0; i <= n; i++) { const s = al.startSta + (al.endSta - al.startSta) * i / n, g = getPointAndNormalAtStation(s); if (!g) continue; const d = Math.hypot(g.x - w.x, g.y - w.y); if (!best || d < best.d) best = { s, d }; }
    if (best) { const lo = Math.max(al.startSta, best.s - (al.endSta - al.startSta) / n), hi = Math.min(al.endSta, best.s + (al.endSta - al.startSta) / n); let s = best.s; for (let k = 0; k < 30; k++) { const m1 = lo + (hi - lo) * k / 30, g = getPointAndNormalAtStation(m1), d = g ? Math.hypot(g.x - w.x, g.y - w.y) : 1e9; if (d < best.d) { best.d = d; s = m1; } }
      D.st.sta = Math.round(s * 2) / 2; D.nv = D.st.sta; updateStatus(`↔ 「${D.st.name}」樁號 → ${formatStation(D.st.sta)}（每 0.5 m；放開確定）`); } }
  else { const g = getPointAndNormalAtStation(D.st.sta); if (!g) return; const o = -((w.x - g.x) * g.nx + (w.y - g.y) * g.ny); let gx = null; try { gx = stGeo(D.st); } catch (er) { } const x = D.st.dir * o - (gx ? gx.xmax : 0); D.st.p.off = Math.round(x * 10) / 10; D.nv = D.st.p.off; updateStatus(`↔ 「${D.st.name}」左右偏移 off → ${D.st.p.off} m（面向下游右為正；放開確定）`); }
  D.st._gk = null; requestRedraw(); }, true);
window.addEventListener('mouseup', e => { const D = V102PH.drag; if (!D) return; V102PH.drag = null; e.stopPropagation(); const st = D.st; if (D.nv === undefined) return;
  st._it = 0; st._boost = 0; st._gk = null; const cur = st; state.structs.sort((a, c) => a.sta - c.sta); state.structSel = state.structs.indexOf(cur); ST_SIG = ''; RV_ZDIRTY = true; rebuildAlignmentAndSections();
  updateStatus(D.h.k === 'sta' ? `✅ 「${st.name}」已移到 ${formatStation(st.sta)}（原 ${formatStation(D.sta0)}；可復原）` : `✅ 「${st.name}」左右偏移 off＝${st.p.off} m（原 ${D.off0}；可復原）`); }, true);
/* 縱斷面：選取結構物太小（把手看不到）→ 畫面上方顯示「放大到結構物」 */
function v102PfHint() {
  let b = document.getElementById('v102PfHint'); const st = state.structs[state.structSel], M = typeof V101H !== 'undefined' && V101H.pm, c = state.cams && state.cams.PROFILE;
  let show = false; if (state.viewMode === 'PROFILE' && st && M && c && V101H.on && !(typeof PG !== 'undefined' && PG.on)) { try { const C = v101ProfCtx(st), F = C ? v92Flat(C.polys()) : []; if (F.length) { const xs = F.map(p => M.sx(p[0])), ys = F.map(p => M.sy(p[1])); show = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) * c.k * state.textScale < 40; } } catch (e) { } }
  if (!show) { if (b) b.style.display = 'none'; return; }
  if (!b) { b = document.createElement('button'); b.id = 'v102PfHint'; b.className = 'btn'; b.style.cssText = 'position:absolute;z-index:30;left:50%;transform:translateX(-50%);top:112px;background:#0e7490;color:#fff;border-color:#22d3ee;font-size:12px;'; b.onclick = () => { v101FitProf(false); b.style.display = 'none'; }; const host = document.getElementById('cadCanvas').parentElement; host.appendChild(b); }
  b.textContent = `🔍 「${st.name}」在此縮放下太小、把手看不到：點這裡放大`; b.style.display = '';
}
{ let t = 0; const _rl = renderLoop; renderLoop = function () { const r = _rl.apply(this, arguments); const n = Date.now(); if (n - t > 300) { t = n; try { v102PfHint(); } catch (e) { } } return r; }; }

/* ======================= 十、p24 平行不穩：卡片開合記憶只在使用者操作時寫入（載入初期、離開頁面時不寫） ======================= */
var V102FOLD = { user: 0, bye: false };
['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, () => { V102FOLD.user = Date.now(); }, true));
['beforeunload', 'pagehide'].forEach(ev => window.addEventListener(ev, () => { V102FOLD.bye = true; }));
if (typeof v91SaveFold === 'function') { const _s = v91SaveFold; v91SaveFold = function () { if (V102FOLD.bye) return; if (performance.now() < 6000 && Date.now() - V102FOLD.user > 1500) return; return _s.apply(this, arguments); }; }
