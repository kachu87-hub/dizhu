/* ===== v11.5（107 號）參數卡：A 反亮補齊、B 邊打邊更新、C 不作用欄位停用＋原因、D 說明行移出格線、E 層數／件數反亮 ===== */
var V115 = { touch: false, dead: new Map(), skipDead: { stf: 1 }, slow: {}, live: null };
/* 重算很慢的型式（單次圖元＋數量 > 60 ms，如 cst、gcg）不做不作用判斷，免得卡住介面 */
function v115Slow(st) { const k = st.sty + '|' + (typeof v114On === 'function' && v114On(st) ? 1 : 0); if (k in V115.slow) return V115.slow[k]; const t = performance.now(); v115Sig(st, Object.assign({}, st.sp || {}, { __v115t: Math.random() }), 1); return (V115.slow[k] = performance.now() - t > 60); }

/* ---------- 共用：原圖參數改值後的「簽章」（圖元＋數量＋外包） ---------- */
function v115Sig(st, sp, full) {
  const ps = Object.assign({}, st, { sp });
  let s = '';
  try { const V = sltViews(ps) || {}; s += JSON.stringify([V.plan, V.sect, V.elev]); } catch (e) { s += 'E'; }
  try { const R = sltRun(ps, !!full); s += JSON.stringify(full ? R : (R.rows || '')); try { s += JSON.stringify(SLT[st.sty].env(R.P, sp)); } catch (e) { } } catch (e) { s += 'E'; }
  return s;
}
function v115Tries(q, v0) {
  if (q.opt) return q.opt.map(o => o[0]).filter(o => String(o) !== String(v0)).slice(0, 2);
  const v = +v0; if (!Number.isFinite(v)) return [];
  const d = Math.max(Math.abs(v) * 0.15, +q.st || 1), out = [v + d, v - d];
  if (Number.isInteger(v)) out.push(v + 1, Math.max(0, v - 1));
  return out.filter(x => x >= 0 || v < 0);
}

/* ---------- C：不作用欄位（目前設定下改了圖面、數量都不變）＋原因 ---------- */
function v115IsDead(st, k) {
  if (!sltOn(st) || V115.skipDead[st.sty] || v115Slow(st)) return false;
  const q = TCO_S[st.sty].PR.find(x => x.k === k); if (!q || q.opt) return false;
  const sp = st.sp || {}, key = st.sty + '|' + k + '|' + (typeof v114On === 'function' && v114On(st) ? 1 : 0) + '|' + JSON.stringify(sp);
  if (V115.dead.has(key)) return V115.dead.get(key);
  const v0 = sp[k] ?? q.def, s0 = v115Sig(st, sp); let dead = true;
  for (const v1 of v115Tries(q, v0)) { if (v115Sig(st, Object.assign({}, sp, { [k]: v1 })) !== s0) { dead = false; break; } }
  if (dead) { const f0 = v115Sig(st, sp, 1); for (const v1 of v115Tries(q, v0)) { if (v115Sig(st, Object.assign({}, sp, { [k]: v1 }), 1) !== f0) { dead = false; break; } } }   // 再以標準圖（含標註、數量表）確認
  if (V115.dead.size > 2000) V115.dead.clear(); V115.dead.set(key, dead); return dead;
}
function v115Why(st, k) {   // 找出「改哪個選項／開關就會作用」當原因
  const PR = TCO_S[st.sty].PR, sp = st.sp || {}, q = PR.find(x => x.k === k) || { nm: k };
  const alive = sp2 => { const s0 = v115Sig(st, sp2, 1), v0 = sp2[k] ?? q.def; return v115Tries(q, v0).some(v1 => v115Sig(st, Object.assign({}, sp2, { [k]: v1 }), 1) !== s0); };
  const ck = 'W|' + st.sty + '|' + k + '|' + JSON.stringify(sp); if (V115.dead.has(ck)) return V115.dead.get(ck);
  let why = null; const t0 = performance.now(), TMO = {};
  try {
    const OP = PR.filter(o => o.opt).sort((a, b) => (/左右|對稱|相同|分開/.test(b.nm + b.opt.map(x => x[1]).join()) ? 1 : 0) - (/左右|對稱|相同|分開/.test(a.nm + a.opt.map(x => x[1]).join()) ? 1 : 0));
    const flips = base => { for (const o of OP) { if (!o.opt || o.k === k) continue; if (performance.now() - t0 > 500) throw TMO; const cur = String(base[o.k] ?? o.def); for (const [ov, ot] of o.opt.filter(x => String(x[0]) !== cur).slice(0, 3)) { if (performance.now() - t0 > 500) throw TMO; if (alive(Object.assign({}, base, { [o.k]: ov }))) return [o, ot]; } } return null; };
    const f0 = flips(sp); if (f0) why = `「${String(f0[0].nm).replace(/[（(].*$/, '').trim()}」改為「${f0[1]}」才作用`;
    if (!why && typeof v114On === 'function' && v114On(st)) { const s1 = Object.assign({}, sp, { __wg: '0' }); if (alive(s1) || flips(s1)) why = '原工具的翼已改由「③ 左右壩翼（同防砂壩）」控制'; }
  } catch (e) { }
  if (!why) why = '目前設定下改這欄，圖面與數量都不變（可能由其他欄位或溪床寬決定）';
  V115.dead.set(ck, why); return why;
}
function v115Short(why) {   // 欄位下方短註；完整原因放游標提示
  let m = /^「(.+?)」改為「(.+?)」才作用$/.exec(why); if (m) return `改「${m[2].replace(/[（(].*$/, '')}」才可改`;
  if (/③/.test(why)) return '由 ③ 壩翼控制'; return '目前不作用';
}
function v115MarkDead() {
  const st = state.structs[state.structSel]; if (!sltOn(st) || V115.skipDead[st.sty]) return; let spent = 0;
  const els = [...document.querySelectorAll('#stBox input[onchange^="sltSet("]')]; let i = 0; const sig = st.sty + JSON.stringify(st.sp || {});
  const step = () => { const cur = state.structs[state.structSel]; if (cur !== st || st.sty + JSON.stringify(st.sp || {}) !== sig) return;
    const t0 = performance.now();
    while (i < els.length && performance.now() - t0 < 14) { const el = els[i++]; if (!el.isConnected) continue; const m = /sltSet\('(\w+)'/.exec(el.getAttribute('onchange')); if (!m) continue;
      let dead = false; try { dead = v115IsDead(st, m[1]); } catch (e) { dead = false; }
      const lab = el.closest('label') || el.parentElement;
      if (dead) { const why = v115Why(st, m[1]); el.disabled = true; el.title = '不作用：' + why; if (lab) { lab.classList.add('v115-off'); lab.classList.remove('v102-chg', 'v102-ngl'); lab.title = '不作用：' + why;
          if (!lab.querySelector('.v115-why')) { const s = document.createElement('span'); s.className = 'v115-why'; s.textContent = v115Short(why); lab.appendChild(s); } } }
      else if (el.disabled && lab && lab.classList.contains('v115-off')) { el.disabled = false; lab.classList.remove('v115-off'); const w = lab.querySelector('.v115-why'); if (w) w.remove(); } }
    spent += performance.now() - t0; if (i < els.length && spent < 4000) setTimeout(step, 30); };
  clearTimeout(V115.mdT); V115.mdT = setTimeout(() => { try { if (v115Slow(st)) return; } catch (e) { return; } step(); }, 300);
}

/* ---------- D：說明行移出格線（不佔欄位格）＋圖例加「灰＝不作用」 ---------- */
function v115FixLegend() {
  const lg = document.getElementById('v102Lg'); if (!lg) return;
  let p = lg.parentElement;
  while (p && p.id !== 'stBox') { const cs = getComputedStyle(p); if (cs.display === 'grid' || cs.display === 'inline-grid') { p.parentNode.insertBefore(lg, p); break; } p = p.parentElement; }
  if (!lg.querySelector('.c')) lg.insertAdjacentHTML('beforeend', '　<span class="c"></span>灰色＝目前不作用（旁註原因）');
}
{ const _r = stRenderUI; stRenderUI = function () { const x = _r.apply(this, arguments); try { v115FixLegend(); v115MarkDead(); } catch (e) { } return x; }; }
(function () { const s = document.createElement('style'); s.textContent = `
.v115-off{opacity:.55;} .v115-off input{background:#1f2937 !important;color:#94a3b8 !important;border-style:solid !important;cursor:not-allowed;}
#stBox label > select.input-select{max-height:30px;align-self:stretch;width:auto !important;max-width:100% !important;min-width:0 !important;flex:1 1 auto !important;}
.v115-why{display:block;grid-column:1/-1;font-size:9.5px;line-height:1.3;color:#f59e0b;opacity:1;white-space:normal;}
.v102-lg .c{display:inline-block;width:12px;height:10px;background:#1f2937;border:1px solid #64748b;margin-left:6px;}`; document.head.appendChild(s); })();

/* ---------- B：原圖參數邊打邊更新（Enter／離開欄位才記一次復原） ---------- */
document.addEventListener('input', e => {
  const el = e.target; if (!el || el.tagName !== 'INPUT' || el.disabled) return; const m = /^sltSet\('(\w+)'/.exec(el.getAttribute('onchange') || ''); if (!m) return;
  const st = state.structs[state.structSel]; if (!sltOn(st)) return; const k = m[1], q = TCO_S[st.sty].PR.find(x => x.k === k); if (!q || q.opt) return;
  if (st.sty === 'g604' && (k === 'p_N_bay' || k === 'p_front_mode')) return;
  const v = parseFloat(el.value); if (!Number.isFinite(v)) return; if (q.min !== undefined && q.min !== '' && v < +q.min) return; if (q.max !== undefined && q.max !== '' && v > +q.max) return;
  clearTimeout(V115.live); V115.live = setTimeout(() => {
    const s = state.structs[state.structSel]; if (s !== st) return;
    if (!V115.touch) { pushUndoSnapshot(); V115.touch = true; }
    st.sp = Object.assign({}, st.sp, { [k]: v }); try { sltSync(st); } catch (x) { } st._it = 0; ST_SIG = '';
    try { stRecalc(true); } catch (x) { } requestRedraw();
    try { if (state.viewMode === 'CROSS') renderFullScreenCrossSections(); } catch (x) { }
  }, 60);
}, true);
{ const _s = sltSet; sltSet = function (k, el) {
    clearTimeout(V115.live);
    if (!V115.touch) return _s.apply(this, arguments);
    V115.touch = false; const pu = pushUndoSnapshot; pushUndoSnapshot = function () { };   // 打字時已記過一次復原
    try { return _s.apply(this, arguments); } finally { pushUndoSnapshot = pu; }
  }; }

/* ---------- A：反亮補齊 ---------- */
/* A1：v11.3 對照卡（v113WSet／v113XSet）也掛反亮：以合成鍵 v113:W:row:sd／v113:X:i:sd 交給原圖比對 */
function v115V113Sp(st, k) {   // 合成鍵 → [基準 sp, 改值 sp 陣列, 名稱]
  const a = k.split(':'), M = typeof v113WM === 'function' ? v113WM(st) : null; if (!M) return null; const sp = Object.assign({}, st.sp || {}), alts = [];
  if (a[1] === 'W') { const row = a[2], sd = a[3], v = v113Get(st, row, sd); if (!Number.isFinite(v)) return null; const d = Math.max(Math.abs(v) * 0.15, 0.1);
    [v + d, Math.max(0, v - d)].forEach(x => { const s = Object.assign({}, sp); try { v113Put(s, st, row, sd, x); alts.push(s); } catch (e) { } });
    const r = (V113ROWS.find(x => x[0] === row) || [row, row])[1]; return [sp, alts, `${sd === 'L' ? '左' : '右'}翼 ${String(r).replace(/\s+/g, ' ')} = ${+v.toFixed(3)}`]; }
  if (a[1] === 'X') { const x = M.X && M.X[+a[2]]; if (!x) return null; const sd = a[3], kk = sd === 'R' && x[2] ? x[2] : x[1], v = +(sp[kk] ?? (TCO_S[st.sty].PR.find(q => q.k === kk) || {}).def); if (!Number.isFinite(v)) return null;
    const d = Math.max(Math.abs(v) * 0.15, 1); [v + d, Math.max(0, v - d)].forEach(y => alts.push(Object.assign({}, sp, { [kk]: y }))); return [sp, alts, `${sd === 'L' ? '左' : '右'}翼 ${x[0]} = ${v / 100} m`]; }
  return null;
}
{ const _d = v102SltDiff; v102SltDiff = function (st, k, vn) {
    if (!/^v113:/.test(k)) return _d.apply(this, arguments);
    const key = 'X|' + st.sty + '|' + k + '|' + vn + '|' + JSON.stringify(st.sp || {}); if (V102H.cache.has(key)) return V102H.cache.get(key);
    let out = { segs: [], box: null, kind: '' }; const r = v115V113Sp(st, k);
    if (r) { const V0 = sltViews(st); for (const s of r[1]) { let V1 = null; try { V1 = sltViews(Object.assign({}, st, { sp: s })); } catch (e) { } if (!V0 || !V1 || !V0[vn] || !V1[vn]) continue; out = v102Diff(V0[vn], V1[vn]); if (out.segs.length || out.box) break; } }
    V102H.cache.set(key, out); return out;
  }; }
{ const _l = v102SltLab; v102SltLab = function (st, k) { if (/^v113:/.test(k)) { const r = v115V113Sp(st, k); return r ? r[2] : k; } return _l.apply(this, arguments); }; }
(function () {
  const keyOf = el => { if (!el || !/^(INPUT|SELECT)$/.test(el.tagName)) return null; const oc = el.getAttribute('onchange') || ''; let m = /^v113WSet\('(\w+)','([LR])'/.exec(oc); if (m) return `v113:W:${m[1]}:${m[2]}`; m = /^v113XSet\((\d+),'([LR])'/.exec(oc); if (m) return `v113:X:${m[1]}:${m[2]}`; return null; };
  const near = el => { if (!el) return null; if (/^(INPUT|SELECT)$/.test(el.tagName)) return el; const lb = el.closest && el.closest('label,td,tr'); return lb ? lb.querySelector('input,select') : null; };
  document.addEventListener('mouseover', e => { const k = keyOf(near(e.target)); if (k && V102H.slt !== k) { V102H.slt = k; requestRedraw(); try { if (state.viewMode === 'CROSS') renderFullScreenCrossSections(); } catch (x) { } } });
  document.addEventListener('mouseout', e => { const k = keyOf(near(e.target)); if (k && V102H.slt === k && !(e.relatedTarget && near(e.relatedTarget) === near(e.target))) { V102H.slt = null; requestRedraw(); try { if (state.viewMode === 'CROSS') renderFullScreenCrossSections(); } catch (x) { } } });
  document.addEventListener('focusin', e => { const k = keyOf(e.target); if (k) { V102H.sltF = k; requestRedraw(); } });
  document.addEventListener('focusout', e => { const k = keyOf(e.target); if (k && V102H.sltF === k) { V102H.sltF = null; requestRedraw(); } });
})();
/* A2：本視圖沒有變化的參數 → 在結構物旁寫出「在哪一張圖會變／只影響數量／不作用」，不再無聲無息 */
function v115HintText(st, k, vn) {
  const NM = { plan: '平面圖', sect: '縱斷面（順水流斷面）', elev: '橫斷面（正視圖）' }, other = ['plan', 'sect', 'elev'].filter(v => v !== vn);
  const vs = other.filter(v => { const D = v102SltDiff(st, k, v); return D && (D.segs.length || D.box); });
  const lab = v102SltLab(st, k);
  if (vs.length) return `${lab}：本圖不變，改的是${vs.map(v => NM[v]).join('、')}`;
  if (!/^v113:/.test(k) && v115IsDead(st, k)) return `${lab}：目前不作用（${v115Why(st, k)}）`;
  return `${lab}：只影響數量或標註，圖形不變`;
}
{ const _sp = sltPaintPrims; sltPaintPrims = function (A, map, o) {
    _sp.apply(this, arguments);
    try { const k = v102SltKey(); if (!k) return; const st = state.structs[state.structSel]; if (!sltOn(st)) return; const V = sltViews(st); if (!V) return;
      const vn = A === V.plan ? 'plan' : A === V.sect ? 'sect' : A === V.elev ? 'elev' : null; if (!vn) return;
      const D = v102SltDiff(st, k, vn); if (D && (D.segs.length || D.box)) return;
      let x0 = Infinity, y0 = Infinity; (A || []).forEach(q => (q.p || []).forEach(p => { const s = map(p); if (s) { x0 = Math.min(x0, s[0]); y0 = Math.min(y0, s[1]); } })); if (!Number.isFinite(x0)) return;
      const tx = v115HintText(st, k, vn), m = ctx.getTransform(), u = 1 / Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1));
      ctx.save(); ctx.font = `bold ${12 * u}px "Noto Sans TC"`; const w = ctx.measureText(tx).width; ctx.fillStyle = 'rgba(11,16,24,.9)'; ctx.fillRect(x0, y0 - 26 * u, w + 12 * u, 19 * u);
      ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 1 * u; ctx.strokeRect(x0, y0 - 26 * u, w + 12 * u, 19 * u); ctx.fillStyle = '#ff9ff0'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.fillText(tx, x0 + 6 * u, y0 - 12 * u); ctx.restore();
    } catch (e) { }
  }; }

/* ---------- E：層數／件數欄位反亮（整數參數以 ±1 重算；頂點數或塊數改變時框出變動範圍） ---------- */
{ const _d = tcHLDiff; tcHLDiff = function (T, R, zc, k) {
    const out = _d.apply(this, arguments); if (!out || out.segs.length || out._v115) return out; out._v115 = 1;
    try { const v = +R[k]; if (!Number.isFinite(v)) return out; const G0 = T.geo(R, zc), toP = G => (G.polys || []).map(pg => ({ p: pg.pts, cl: true }));
      const tries = Number.isInteger(v) ? [v + 1, v - 1] : [v * 1.3 + 0.1, v * 0.7];
      for (const v1 of tries) { if (v1 < 0) continue; const R1 = Object.assign({}, R, { [k]: v1 }); try { if (T.sync) T.sync(R1); } catch (e) { } let G1; try { G1 = T.geo(R1, zc); } catch (e) { continue; }
        let D = v102Diff(toP(G0), toP(G1));
        if (!D.segs.length && !D.box && T.orig) { try { D = v102Diff(tcoSecPrims(T, R).O, tcoSecPrims(T, R1).O); if (D.segs.length || D.box) out.raw = true; } catch (e) { } }
        if (D.box) { const [x0, y0, x1, y1] = D.box; out.segs.push([[x0, y0], [x1, y0]], [[x1, y0], [x1, y1]], [[x1, y1], [x0, y1]], [[x0, y1], [x0, y0]]); out.pts.push([x0, y0], [x1, y1]); out.box = true; break; }
        if (D.segs.length) { out.segs.push(...D.segs); break; } }
    } catch (e) { }
    return out;
  }; }
{ const _dd = dnDrawCross; dnDrawCross = function (sec, sx, sy, isLarge) {
    _dd.apply(this, arguments);
    try { const H = TC_DNHL.focus || TC_DNHL.hover; if (!H) return; const d = state.dns[state.dnSel]; if (!d) return; const v = +d.p[H.k]; if (!Number.isFinite(v)) return;
      const K = () => { const it = dnSecItems(sec).find(x => x.d === d); return it ? it.polys : null; }, P0 = K(); if (!P0) return;
      const at = x => { const old = d.p[H.k]; d.p[H.k] = x; try { return K(); } finally { d.p[H.k] = old; } };
      const lenSegs = (A, B) => { const s = []; if (!B || B.length !== A.length) return s; A.forEach((P, j) => { const Q = B[j]; if (Q.length !== P.length) return; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], a1 = Q[i], b1 = Q[(i + 1) % P.length]; if (Math.abs(Math.hypot(b[0] - a[0], b[1] - a[1]) - Math.hypot(b1[0] - a1[0], b1[1] - a1[1])) > 1e-5) s.push([a, b]); } }); return s; };
      const dd = Math.max(Math.abs(v) * 0.15, 0.02); if ([v + dd, v - dd].some(x => lenSegs(P0, at(x)).length)) return;   // 原本就有亮線
      const tries = Number.isInteger(v) ? [v + 1, v - 1, v + dd] : [v * 1.3 + 0.1, v * 0.7];
      for (const x of tries) { if (x < 0) continue; const P1 = at(x); if (!P1) continue; const D = v102Diff(P0.map(p => ({ p, cl: true })), P1.map(p => ({ p, cl: true }))); if (D.segs.length || D.box) { v102Paint(D, p => [sx(p[0]), sy(p[1])], isLarge ? `${H.nm} = ${H.el && H.el.value}` : ''); break; } }
    } catch (e) { }
  }; }
