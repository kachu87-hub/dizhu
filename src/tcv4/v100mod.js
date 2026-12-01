/* ============================================================================
   v10.0 整合版
   一、59 號 bug 修正（共用件數單位、存檔重開刷新結構物卡片…）
   二、階梯式固床工（分段寬度與階數，stf）各面修正（62 號）
   ============================================================================ */
var V100_INTU = ['支', '塊', '片', '個', '組', '只', '袋', '處', '孔', '座', '籠', '根'];
function v100IsInt(u) { return V100_INTU.includes(String(u || '').trim()); }
/* ---- 排水溝件數取整（59 號第 4 項） ---- */
{
  const _r = dnRows; dnRows = function (d) {
    const R = _r.apply(this, arguments);
    return (R || []).map(r => { if (!r || !v100IsInt(r.u) || !Number.isFinite(+r.v)) return r; const v0 = +r.v, v = Math.ceil(v0 - 1e-9); return Math.abs(v - v0) > 1e-6 ? Object.assign({}, r, { v, fx: `${r.fx || ''}（${v0.toFixed(2)} 取整數）` }) : r; });
  };
}
/* ---- 存檔重開後刷新結構物卡片（59 號第 12 項） ---- */
{
  const _ap = applyProject; applyProject = function () {
    const r = _ap.apply(this, arguments);
    try { const n = (state.structs || []).length; if (!(state.structSel >= 0 && state.structSel < n)) state.structSel = n ? 0 : -1; if (typeof ST_SIG !== 'undefined') ST_SIG = ''; if (typeof stRenderUI === 'function') stRenderUI(); } catch (e) { console.error('v100 apply', e); }
    return r;
  };
}

/* ============================================================================
   二、階梯式固床工（分段寬度與階數，stf）：62 號
   1. 依溪床寬：各段頂寬、第 1／末段趾寬 bL、bR、低水槽位置與寬、中心線位置一起等比例縮（扣側牆寬）
   2. 基準高程、橫向基準直接用模型值：zRef＝頂部平台（Hs−低水槽深）、yc＝低水槽中心（無低水槽取 xc）
   3. 左右：原圖正視「自下游往上游看」由左至右＝面向下游的右岸→左岸，X 反號
   4. 平面、正視：加階線、側牆、低水槽線；外框與 3D 改相鄰切面放樣（不再鋸齒）
   5. 縱斷設計線：落差移到下游趾（樁號＋d1/2）
   ============================================================================ */
function v100StfLay(P) {
  const ns = Math.max(1, Math.min(8, Math.round(P.ns || 1))), tw = +P.tw || 0, segs = []; let X = 0;
  for (let i = 1; i <= ns; i++) { const w = Math.max(10, +P['w' + i] || 0), n = Math.max(2, Math.round(+P['n' + i] || 2)); segs.push({ i, w, n, x0: X, x1: X + w }); X += w + (i < ns ? tw : 0); }
  const Wt = X, Hs = +P.Hs, Lt = +P.L, Lp = Math.min(+P.Lp, Lt - 50), Lst = Lt - Lp;
  const oL = Math.min(segs[0].w - 10, segs[0].w - P.bL), oR = Math.min(segs[ns - 1].w - 10, segs[ns - 1].w - P.bR), kL = oL / Hs, kR = oR / Hs;
  const xl = y => kL * (Hs - y), xr = y => Wt - kR * (Hs - y);
  segs.forEach(s => { s.t = Lst / s.n; s.h = Hs / s.n; });
  const sL = (s, y) => s.i === 1 ? xl(y) : Math.max(s.x0, xl(y)), sR = (s, y) => s.i === ns ? xr(y) : Math.min(s.x1, xr(y));
  return { ns, tw, segs, Wt, Hs, Lt, Lp, Lst, xl, xr, sL, sR, oL, oR };
}
/* 依溪床寬等比例（62 號第三節 1） */
function v100StfFit(sp, W) {
  const P = TCO_S.stf.getParams(sp), Y = v100StfLay(P), sw = Y.segs.reduce((t, s) => t + s.w, 0), avail = W * 100 - Y.tw * (Y.ns - 1);
  const k = Math.max(0.05, avail / Math.max(1, sw)), o = {};
  const map = y => { const s = Y.segs.find(q => y >= q.x0 - 1e-6 && y <= q.x1 + Y.tw + 1e-6) || Y.segs[Y.segs.length - 1]; const pre = Y.segs.filter(q => q.i < s.i).reduce((t, q) => t + q.w * k + Y.tw, 0); return pre + Math.min(s.w, y - s.x0) * k + Math.max(0, y - s.x1); };
  Y.segs.forEach(s => { o['p_w' + s.i] = Math.max(50, Math.round(s.w * k)); });
  o.p_bL = Math.max(10, Math.round(P.bL * k)); o.p_bR = Math.max(10, Math.round(P.bR * k));
  o.p_cx0 = Math.max(0, Math.round(map(+P.cx0))); o.p_cb = Math.max(0, Math.round(P.cb * k)); o.p_xc = Math.max(0, Math.round(map(+P.xc)));
  return o;
}
if (typeof SLT !== 'undefined' && SLT.stf) { SLT.stf.fit = v100StfFit; SLT.stf.fitTxt = '依此樁號溪床寬等比例設定各段頂寬、趾寬與低水槽位置（扣側牆寬）'; }
/* 基準高程與橫向基準（62 號第三節 2、4） */
{
  const _g = v98CaseGeo; v98CaseGeo = function (r, P, cfg) {
    const g = _g.apply(this, arguments);
    try { if (g && r && r.__M && /階梯式固床工/.test(r.__M.name || '') && P && Number.isFinite(+P.Hs)) {
      g.zRef = +P.Hs - (+P.chn ? +P.cd || 0 : 0);
      g.yc = +P.chn ? +P.cx0 + (+P.ck || 0) + (+P.cb || 0) / 2 : +P.xc;
      const S0 = V98G.CICUT.slice(g.M, g.yc), main = (S0.parts[0] || { polys: [] }).polys.flat(); g.sAx = main.length ? Math.min(...main.map(q => q[0])) : g.s0;
      g.flip = true; g.P = P; } } catch (e) { console.error('v100 stf geo', e); }
    return g;
  };
  const _s = v98CaseSolids; v98CaseSolids = function (g) {
    if (!g || !g.flip) return _s.apply(this, arguments);
    const M = g.M, N = Math.min(240, Math.max(40, Math.ceil((g.y1 - g.y0) / 20)));
    let ys = []; for (let i = 0; i <= N; i++) ys.push(g.y0 + (g.y1 - g.y0) * i / N);
    try { (V98G.CICUT.cuts(M, {}) || []).forEach(y => { if (y > g.y0 && y < g.y1) ys.push(y); }); } catch (e) { }
    try { const Y = v100StfLay(g.P); Y.segs.forEach(s => [s.x0, s.x1, s.x1 + Y.tw].forEach(y => { if (y > g.y0 && y < g.y1) ys.push(y); })); } catch (e) { }
    ys = [...new Set(ys.map(y => +y.toFixed(3)))].sort((p, q) => p - q);
    const X = y => (g.yc - y) / 100, U = s => (s - g.sAx) / 100, Z = z => (z - g.zRef) / 100, raw = {};
    for (let i = 0; i + 1 < ys.length; i++) { if (ys[i + 1] - ys[i] < 0.5) continue; const Sl = V98G.CICUT.slice(M, (ys[i] + ys[i + 1]) / 2);
      Sl.parts.forEach((p, pi) => { const c = /既有/.test(p.pt.nm) ? V98.col.exist : p.pt.hatch === 'pc' ? V98.col.pc : p.pt.hatch === 'rock' ? V98.col.rock : V98.col.conc;
        p.polys.forEach((Q, qi) => { if (Q.length < 3) return; const k = pi + ':' + qi; (raw[k] = raw[k] || []).push({ c, P: Q.map(([s, z]) => [U(s), Z(z)]), xa: X(ys[i + 1]), xb: X(ys[i]) }); }); }); }
    const out = [];
    Object.keys(raw).forEach(k => { const L = raw[k].sort((a, b) => a.xa - b.xa); let run = null;
      const flush = () => { if (run && run.R.length >= 2) out.push(run); run = null; };
      L.forEach((s, i) => { const prev = L[i - 1], ok = run && prev && Math.abs(prev.xb - s.xa) < 1e-6 && prev.P.length === s.P.length && Math.hypot(prev.P[0][0] - s.P[0][0], prev.P[0][1] - s.P[0][1]) < 1.0;
        if (!ok) { flush(); run = { t: 'lx', g: k, c: s.c, R: [{ x: s.xa, P: s.P }] }; }
        run.R.push({ x: (s.xa + s.xb) / 2, P: s.P }); run.end = { x: s.xb, P: s.P }; });
      if (run) { run.R.push(run.end); flush(); } out.forEach(o => { delete o.end; }); });
    try { out.push(...v100StfLines(g)); } catch (e) { console.error('v100 stf lines', e); }
    out.__stf = 1; return out;
  };
}
/* 階線、側牆、低水槽線（平面 [u,x]、正視 [x,z]） */
function v100StfLines(g) {
  const P = g.P, Y = v100StfLay(P), X = y => (g.yc - y) / 100, U = s => (s - g.sAx) / 100, Z = z => (z - g.zRef) / 100, out = [], col = '#e2e8f0';
  const add = (pl, el, d) => out.push({ t: 'ln', pl, el, c: col, d: !!d });
  Y.segs.forEach(s => { for (let j = 0; j < s.n; j++) { const zr = (j + 1) * s.h, y0 = Y.sL(s, zr), y1 = Y.sR(s, zr); if (!(y1 > y0)) continue; const sv = Y.Lt - (j + 1) * s.t;
    add([[U(sv), X(y0)], [U(sv), X(y1)]], j < s.n - 1 ? [[X(y0), Z(zr)], [X(y1), Z(zr)]] : null); } });
  Y.segs.slice(0, -1).forEach(s => [s.x1, s.x1 + Y.tw].forEach(y => add([[U(0), X(y)], [U(Y.Lt), X(y)]], [[X(y), Z(-P.Tf)], [X(y), Z(Y.Hs)]])));
  if (+P.chn && +P.cd > 0) { const c1 = +P.cx0, c2 = c1 + (+P.ck || 0), c3 = c2 + (+P.cb || 0), c4 = c3 + (+P.ck || 0); [c1, c2, c3, c4].forEach(y => add([[U(0), X(y)], [U(Y.Lt), X(y)]], null, true)); }
  return out;
}
{
  const _v = v98Views; v98Views = function (S, xs) {
    if (!S || !S.__stf) return _v.apply(this, arguments);
    const plan = [], sect = [], elev = [], pv = (p, c, cl, d) => ({ p, cl: cl !== false, c, f: null, d: !!d }), G = {};
    S.forEach(s => { if (s.t === 'lx') (G[s.g] = G[s.g] || []).push(s); else if (s.t === 'ln') { if (s.pl) plan.push(pv(s.pl, s.c, false, s.d)); if (s.el) elev.push(pv(s.el, s.c, false, s.d)); } });
    Object.values(G).forEach(L => { const R = L.flatMap(s => s.R).sort((a, b) => a.x - b.x), c = L[0].c, up = [], dn = [], top = [], bot = [];
      R.forEach(r => { const ur = v98Rg(r.P, 0), zr = v98Rg(r.P, 1); up.push([ur[0], r.x]); dn.push([ur[1], r.x]); top.push([r.x, zr[1]]); bot.push([r.x, zr[0]]); });
      plan.push(pv(up.concat(dn.reverse()), c)); elev.push(pv(top.concat(bot.reverse()), c));
      const near = R.reduce((b, r) => (!b || Math.abs(r.x - xs) < Math.abs(b.x - xs) ? r : b), null); if (near && xs >= R[0].x - 1e-9 && xs <= R[R.length - 1].x + 1e-9) sect.push(pv(near.P, c)); });
    return { plan, sect, elev };
  };
  const _3 = v98Solid3D; v98Solid3D = function (M, E, s, W, edge) {
    if (s.t === 'ln') return 0;
    if (s.t === 'lx') { const R = s.R.map(r => ({ xz: r.P, w: r.P.map(([u, z]) => W(u, r.x, z)) })); if (R.some(r => r.w.some(v => !v))) return 0; v3dLoft(M, edge ? E : null, R, v98Col(s.c)); return 1; }
    return _3.apply(this, arguments);
  };
}
/* 左右與寬度、趾寬檢核 */
if (typeof SLT !== 'undefined' && SLT.stf) {
  const _e = SLT.stf.env; SLT.stf.env = function (P) {
    const e = _e.apply(this, arguments), g = P && P.__g; if (!g || !g.flip) return e;
    return Object.assign({}, e, { whL: (g.y1 - g.yc) / 100, whR: (g.yc - g.y0) / 100, h2: Math.max(0.1, (+P.Hs - (+P.chn ? +P.cd || 0 : 0)) / 100), h3: Math.max(0.1, (g.zRef - g.z0) / 100 - Math.max(0.1, (+P.Hs - (+P.chn ? +P.cd || 0 : 0)) / 100)) });
  };
  const _r = TCO_S.stf.run; TCO_S.stf.run = function (R, opt) {
    const o = _r.apply(this, arguments);
    try { const P = o.P, Y = v100StfLay(P), s1 = Y.segs[0], sn = Y.segs[Y.segs.length - 1];
      o.checks = (o.checks || []).concat([{ ok: P.bL <= s1.w + 1e-6, text: `第 1 段趾寬 bL ${P.bL} cm ${P.bL <= s1.w ? '≦' : '＞'} 頂寬 ${s1.w} cm${P.bL <= s1.w ? '' : '（趾比頂寬，外形上窄下寬，請確認）'}` },
        { ok: P.bR <= sn.w + 1e-6, text: `第 ${sn.i} 段趾寬 bR ${P.bR} cm ${P.bR <= sn.w ? '≦' : '＞'} 頂寬 ${sn.w} cm${P.bR <= sn.w ? '' : '（趾比頂寬，外形上窄下寬，請確認）'}` },
        { ok: true, text: '方向：原圖正視為自下游往上游看，第 1 段在右岸（面向下游）；縱斷設計線於下游趾接下游河床' }]); } catch (e) { }
    return o;
  };
}
/* 縱斷設計線落差移到下游趾（62 號第三節「共用」，採建議） */
function v100DropOff(st) { return st && st.type === 'sill' && st.sty === 'stf' && !st.par ? Math.max(0, (+st.p.d1 || 0) / 2) : 0; }
{
  const _sd = stSyncDrops; stSyncDrops = function () {
    _sd.apply(this, arguments);
    try { const P = state.profile; let ch = false; (state.structs || []).forEach(st => { const off = v100DropOff(st); if (!(off > 0)) return; const d = P.drops.find(q => q.sid === st.id); if (d) { d.sta = +(st.sta + (st.dir < 0 ? -1 : 1) * off).toFixed(3); ch = true; } }); if (ch) P.drops.sort((a, b) => a.sta - b.sta); } catch (e) { console.error('v100 drops', e); }
  };
  const _de = stDesign; stDesign = function (st) {
    const off = v100DropOff(st); if (!(off > 0)) return _de.apply(this, arguments); const d = st.dir < 0 ? -1 : 1;
    return { up: getDesignZ(st.sta - d * 1e-3), dn: getDesignZ(st.sta + d * (off + 1e-3)) };
  };
  const _fd = stFitDesign; stFitDesign = function (st, zBt) {   // 落差在下游趾：設計線調整點跟著移到落差樁號
    const off = v100DropOff(st); if (!(off > 0)) return _fd.apply(this, arguments); const d = st.dir < 0 ? -1 : 1, p = st.p;
    if (d > 0) return _fd.apply(this, arguments);   // 順樁號：上游側（固定側）在壩頂，照原法
    if (off < 0.6) return _fd.apply(this, arguments);
    ensureVipMode(); buildProfileModel(); const t = zBt + p.h3, dz = t - getDesignZBefore(st.sta - off); if (Math.abs(dz) < 5e-4) return;   // 逆樁號：固定側是下游，落差在 sta−off；壩頂與落差兩點一起平移
    const V = state.profile.vips; [st.sta - off, st.sta].forEach(sa => { let v = V.find(q => Math.abs(q.sta - sa) < 0.3); if (!v) { v = { sta: +(+sa).toFixed(3), z: +evalProfileLine(sa).toFixed(3), L: 0 }; V.push(v); V.sort((a, b) => a.sta - b.sta); } v.z = +(v.z + dz).toFixed(3); });
  };
  const _zb = stZBlink; stZBlink = function (st) {
    const off = v100DropOff(st); if (!(off > 0)) return _zb.apply(this, arguments); const d = st.dir < 0 ? -1 : 1;
    return +(d > 0 ? getDesignZBefore(st.sta) - st.p.h2 - st.p.h3 : getDesignZBefore(st.sta - off) - st.p.h3).toFixed(3);
  };
}

/* ============================================================================
   三、排水分頁：排水溝型式下拉、說明文字、分頁不再因沒有資料而藏起來
   ============================================================================ */
function v100DnKinds() { return (typeof DN_ORDER !== 'undefined' ? DN_ORDER : []).filter(k => DN_TYPES[k] && !(typeof DN2 !== 'undefined' && DN2[k] && (DN2[k].fac || DN2[k].road))); }
{
  const _ui = dnPanelUI; dnPanelUI = function () {
    _ui.apply(this, arguments);
    try { const box = document.getElementById('dnPanel'); if (!box || !box.firstElementChild || box.querySelector('#v100DnType')) return;
      const K = v100DnKinds(); if (!K.includes(state.dnPickType)) state.dnPickType = K.includes('rect') ? 'rect' : K[0];
      box.querySelectorAll('div').forEach(el => { if (el.childElementCount) return; const s = el.textContent;
        if (/斷面：矩形溝、U 型溝、梯形溝。/.test(s)) el.textContent = s.replace('斷面：矩形溝、U 型溝、梯形溝。', `斷面型式共 ${K.length} 種（含標準圖移植），先在「排水溝型式」選好再新增；道路邊坡設施、沿線護岸另在下方新增。`);
        else if (/^新增型式：/.test(s)) el.remove(); });
      const b = box.querySelector('button[onclick="dnAdd(\'A\')"]'); const g = b && b.parentElement; if (!g) return;
      g.insertAdjacentHTML('beforebegin', `<label style="display:flex;gap:6px;align-items:center;margin-top:5px;font-size:11px;"><span style="white-space:nowrap;">排水溝型式</span><select id="v100DnType" class="input-select" style="flex:1;min-width:0;" onchange="state.dnPickType=this.value">${K.map(k => `<option value="${k}"${k === state.dnPickType ? ' selected' : ''}>${escAttr(DN_TYPES[k].label)}</option>`).join('')}</select></label>`);
    } catch (e) { console.error('v100 dnUI', e); }
  };
}
window.addEventListener('load', () => { try { const w = (typeof V91W !== 'undefined') && V91W.find(x => x.k === 'dn'); if (w) { w.has = () => !!(state.alignment && (state.alignment.segments || []).length); } if (typeof v91RailApply === 'function') v91RailApply(); } catch (e) { } try { dnPanelUI(); } catch (e) { } });

/* ============================================================================
   六之一、壩附掛工：掛點加「壩翼端（接岸處）」「側牆」「副壩」，結構物面板加「＋ 附掛工」
   七、附掛工整組移到護岸分頁（護岸卡片底部）；名冊列 4 種附掛工
   ============================================================================ */
if (typeof V99A !== 'undefined') {
  V99A.atSt = { wing: '壩翼端（接岸處）', wall: '側牆（牆內側往溪中）', sub: '副壩（翼端接岸處）', dn: '壩下游沿岸', up: '壩上游沿岸', both: '上下游沿岸' };
}
function v100SubOf(st) {   // 主壩下游最近的副壩（100 m 內）
  if (!st) return null; if (st.type === 'sub') return st; const d = st.dir < 0 ? -1 : 1;
  return (state.structs || []).filter(q => q.type === 'sub' && (q.sta - st.sta) * d > 0 && Math.abs(q.sta - st.sta) < 100).sort((a, b) => Math.abs(a.sta - st.sta) - Math.abs(b.sta - st.sta))[0] || null;
}
function v100StRanges(a, st) {
  const half = Math.max(0.25, (+a.L || 10) / 2);
  if (a.at === 'wing') return [[st.sta - half, st.sta + half]];
  if (a.at === 'sub') { const s = v100SubOf(st); return s ? [[s.sta - half, s.sta + half]] : []; }
  if (a.at === 'wall') { let g = null; try { g = stGeo(st); } catch (e) { } const W = g && g.acc && g.acc.walls || []; const sds = v99Sides(a).map(x => x === 'L' ? -1 : 1), L = W.filter(w => sds.includes(w.sd)); if (!L.length) return [];
    const d = st.dir < 0 ? -1 : 1, u0 = Math.min(...L.map(w => Math.min(w.uS, w.u0))), u1 = Math.max(...L.map(w => w.u1)), s0 = st.sta + d * u0, s1 = st.sta + d * u1; return [[Math.min(s0, s1), Math.max(s0, s1)]]; }
  if (a.at === 'dn' || a.at === 'up' || a.at === 'both') {   // 使用者 2026-11-30 選定：自壩下游面（上游面）起算，不與壩身重疊
    let g = null; try { g = stGeo(st); } catch (e) { } const d = st.dir < 0 ? -1 : 1, s = st.sta, L = Math.max(0, +a.L || 0);
    const uD = g && Number.isFinite(g.uDnB) ? Math.max(0, g.uDnB) : 0, uU = g && Number.isFinite(g.uUpB) ? Math.min(0, g.uUpB) : 0, R = [];
    const seg = (u0, u1) => { const x = s + d * u0, y = s + d * u1; R.push([Math.min(x, y), Math.max(x, y)]); };
    if (a.at !== 'up') seg(uD, uD + L); if (a.at !== 'dn') seg(uU, uU - L); return R;
  }
  return null;
}
{
  const _an = v99Anchor; v99Anchor = function (sec, a, sd) {
    if (a.host === 'st' && a.at === 'wall') { const st = v99St(a); try { const g = st && stGeo(st), R = g && g.acc; if (R && R.walls && R.walls.length) { const sg = sd === 'L' ? -1 : 1, u = (sec.sta - st.sta) * (st.dir < 0 ? -1 : 1), w = R.walls.find(q => q.sd === sg); if (w) { const a0 = R.bh(Math.max(u, R.toe), sg); return { a0, k: -1, z0: v99Surf(sec, sg * Math.max(0, a0 - 0.05)) }; } } } catch (e) { } }
    return _an.apply(this, arguments);
  };
}
function v100AttAddSt(i) {   // 結構物面板「＋ 附掛工」：以這座為宿主
  const st = (state.structs || [])[i ?? state.structSel]; if (!st) return;
  pushUndoSnapshot(); state.att = state.att || []; state.att.push(v99Norm({ host: 'st', hid: st.id, at: st.type === 'sub' ? 'wing' : 'wing', side: 'LR', kind: 'gab', L: 10 }));
  V99_SEL = state.att.length - 1; V99_OPEN = true; rebuildAlignmentAndSections();
  try { const w = V91W.find(x => x.k === 'rv'); if (w) { V91.work.add('rv'); v91RailApply(); v91WGo(w); } } catch (e) { }
  v99UI(true); setTimeout(() => { const b = document.getElementById('v99Att'); if (b) b.scrollIntoView({ block: 'center' }); }, 80);
  updateStatus(`🧩 已在「${st.name}」新增附掛工（壩翼端、兩岸）；可在護岸分頁改掛點（壩翼端、側牆、副壩、上下游沿岸）與種類。`);
}
function v100AttAddKind(kind) {   // 名冊選附掛工：有護岸掛第一段護岸；否則掛第一座結構物；都沒有掛中心線
  if (!state.alignment || !(state.alignment.segments || []).length) { updateStatus('請先繪製中心線。'); return; }
  v99Add(); const a = state.att[state.att.length - 1]; if (a && V99A.kinds[kind]) { a.kind = kind; a.p = v99Def(kind); } rebuildAlignmentAndSections();
  try { const w = V91W.find(x => x.k === 'rv'); if (w) { V91.work.add('rv'); v91RailApply(); v91WGo(w); } } catch (e) { } v99UI(true);
}
{
  const _ui = stRenderUI; stRenderUI = function () {
    const r = _ui.apply(this, arguments);
    try { const st = (state.structs || [])[state.structSel], box = document.getElementById('stBox'); if (st && box) { const n = (state.att || []).filter(a => a.host === 'st' && a.hid === st.id).length, key = st.id + '|' + n, c = box.querySelector('.st-att-btn'); if (c && c.dataset.k === key) return r; if (c) c.remove();
      const tgt = box;
      if (tgt) tgt.insertAdjacentHTML('beforeend', `<div class="st-att-btn" data-k="${key}" style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:11px;"><button class="btn" onclick="v100AttAddSt()" title="以這座為宿主新增附掛工（壩翼端、側牆、副壩、上下游沿岸）">🧩 ＋ 附掛工</button><span style="color:var(--text-muted);">這座已掛 ${n} 筆（清單在護岸分頁）</span></div>`); } } catch (e) { console.error('v100 stAtt', e); }
    return r;
  };
}
window.addEventListener('load', () => { try { const w = V91W.find(x => x.k === 'rv'); if (w) { const h = w.has; w.has = () => h() || (state.att || []).length > 0; } } catch (e) { } });

/* ============================================================================
   五、擋土牆：A 用重力式護岸引擎做「重力式擋土牆」「半重力式擋土牆」（無標準圖，預設值同重力式護岸；
       半重力式鋼筋無配筋表，以 kg/m³ 估算並在標準圖註明）；B 木排樁擋土牆、木構擋土柵列在擋土牆類
   ============================================================================ */
if (typeof TC_TYPES !== 'undefined' && TC_TYPES.grav && !TC_TYPES.rwg) {
  const G0 = TC_TYPES.grav;
  tcReg(Object.assign({}, G0, { id: 'rwg', cat: 'wall', label: '重力式擋土牆', code: '1-03', template: false,
    note: '重力式擋土牆（以重力式護岸引擎建置：背側直立、前面 1:n、矩形基礎）；無標準圖，預設值同重力式護岸，可依設計改' }));
  const P = G0.params.concat([{ k: 'rbk', nm: '鋼筋估算量', u: 'kg/m³', st: 5, def: 30, g: 'main', tip: '半重力式擋土牆無配筋表：以每立方公尺混凝土的鋼筋量估算（kg/m³），標準圖與數量表會註明' }]);
  tcReg(Object.assign({}, G0, { id: 'rwsg', cat: 'wall', label: '半重力式擋土牆', code: '0102-1', template: false, params: P,
    note: '半重力式擋土牆（以重力式護岸引擎建置，少量配筋）；無標準圖，預設值同重力式護岸；鋼筋以 kg/m³ 估算',
    items: G0.items.concat([{ k: 'rebar', it: '鋼筋（kg/m³ 估算，無配筋表）', u: 'kg', fx: R => `混凝土量 × ${rvF(R && R.rbk !== undefined ? R.rbk : 30, 0)} kg/m³` }]),
    qty(G, R) { const q = G0.qty(G, R); q.rebar = q.conc * ((R && Number.isFinite(+R.rbk)) ? +R.rbk : 30); return q; },
    stdDims(K) { G0.stdDims(K); try { const { G, R, zc, T, X } = K; T(X(G.a0b + 2.2), G.zf - 0.2, 0.22, `鋼筋以 ${rvF(R.rbk, 0)} kg/m³ 估算（無配筋表）`, '#fbbf24', 4, 'STD_DIM', { al: 'l', va: 'm' }); } catch (e) { } } }));
  if (typeof TC_PEND !== 'undefined') TC_PEND.length = 0;
}

/* ============================================================================
   四、工項清單（名冊）：分類依 64 號修改（74 項）＋可自訂（隱藏、排序、改名、移類別、另存「我的型式」）
   ============================================================================ */
const V100C = {
  grp: { 'sl:bcul': '15', 'sl:still': '17', 'tfr:1': '4', 'dn:njn': '29', 'dn:njr': '29', 'dn:rff': '13', 'dn:lwp': '11', 'dn:wcf': '11' },
  name: { 'sl:n1': '固床工（溢流口型）', 'sl:gcg': '固床工（中段缺口、塊石混凝土）', 'sl:stf': '階梯式固床工（分段寬度與階數）' },
  extra: [
    { id: 'att:pile', g: '11', name: '木樁（附掛工）', sub: '掛在護岸牆頂／牆趾、壩翼端、側牆或中心線偏距', code: '附掛工', mat: ['木樁'], kind: 'att', type: 'pile', alias: '木樁 排樁 附掛' },
    { id: 'att:gab', g: '6', name: '石籠（附掛工）', sub: '掛在護岸、壩翼端／側牆、中心線偏距', code: '附掛工', mat: ['石籠'], kind: 'att', type: 'gab', alias: '石籠 蛇籠 附掛' },
    { id: 'att:bag', g: '6', name: '土包袋（附掛工）', sub: '掛在護岸、壩翼端／側牆、中心線偏距', code: '附掛工', mat: ['土包袋'], kind: 'att', type: 'bag', alias: '土包袋 太空包 太空袋 附掛' },
    { id: 'att:rip', g: '9', name: '拋石基礎保護（附掛工）', sub: '掛在護岸牆趾、壩翼端／側牆（埋入）', code: '附掛工', mat: ['塊石'], kind: 'att', type: 'rip', alias: '拋石 基礎保護 附掛' },
    { id: 'dz:frb', g: '25', name: '自由梁護坡（型框植生護坡）', sub: '崩塌地整治區內設定', code: '0201-1', mat: ['混凝土', '植生'], kind: 'dz', type: 'frb', alias: '自由梁 自由型框 格樑' },
    { id: 'dz:fix', g: '25', name: '混凝土固定框護坡', sub: '崩塌地整治區內設定', code: '0202', mat: ['混凝土'], kind: 'dz', type: 'fix', alias: '固定框 格框' },
    { id: 'dz:pcf', g: '25', name: '預鑄混凝土格框植生護坡', sub: '崩塌地整治區內設定', code: '預鑄格框', mat: ['預鑄混凝土', '植生'], kind: 'dz', type: 'pcf', alias: '預鑄格框 格框植生' }],
  KEY: 'dz_cat_cfg2'
};
function v100CatCfg() { try { const o = JSON.parse(localStorage.getItem(V100C.KEY) || '{}'); return Object.assign({ hide: [], order: {}, name: {}, grp: {}, my: [] }, o || {}); } catch (e) { return { hide: [], order: {}, name: {}, grp: {}, my: [] }; } }
function v100CatSave(c) { try { localStorage.setItem(V100C.KEY, JSON.stringify(c)); } catch (e) { } }
let V100_CATRAW = null;
{
  const _ci = catItems; catItems = function () {
    const A = _ci.apply(this, arguments).filter(it => !(it.pend && /擋土牆/.test(it.name)));
    A.forEach(it => { if (V100C.grp[it.id]) it.g = V100C.grp[it.id]; if (V100C.name[it.id]) { it.alias = ((it.alias || '') + ' ' + it.name + ' 雪山坑').trim(); it.name = V100C.name[it.id]; } });
    ['rwg', 'rwsg', 'rwc'].forEach(id => { if (TC_TYPES[id] && !A.some(x => x.id === 'rv:' + id)) A.push({ id: 'rv:' + id, g: '11', name: TC_TYPES[id].label, sub: id === 'rwc' ? '擋土牆（懸臂式，倒 T 形）' : '擋土牆（重力式護岸引擎）', code: TC_TYPES[id].code, mat: id !== 'rwg' ? ['混凝土', '鋼筋（估算）'] : ['混凝土'], kind: 'rv', type: id, note: TC_TYPES[id].note }); });
    V100C.extra.forEach(x => { if (!A.some(y => y.id === x.id)) A.push(Object.assign({}, x)); });
    V100_CATRAW = A.map(x => x);
    const C = v100CatCfg();
    (C.my || []).forEach(m => { const b = A.find(x => x.id === m.base); if (!b) return; A.push(Object.assign({}, b, { id: m.id, name: m.name, g: m.g || b.g, sub: '我的型式（' + b.name + '）', mine: m, alias: (b.alias || '') + ' 我的型式' })); });
    A.forEach((it, i) => { it._i = i; if (C.name[it.id]) { it._orig = it.name; it.name = C.name[it.id]; } if (C.grp[it.id]) it.g = C.grp[it.id]; it._hid = C.hide.includes(it.id); it._ord = Number.isFinite(+C.order[it.id]) ? +C.order[it.id] : 1e4 + i; });
    return A;
  };
}
/* 名冊選用：附掛工、崩塌地、我的型式 */
{
  const _pk = catPick; catPick = function (id) {
    const it = catItems().find(x => x.id === id); if (!it || it.pend) return _pk.apply(this, arguments);
    const mode = CAT ? CAT.mode : 'add';
    if (it.kind === 'att' && mode !== 'swap') { catClose(); v100AttAddKind(it.type); if (it.mine && it.mine.p) { const a = state.att[state.att.length - 1]; if (a) { Object.assign(a.p, it.mine.p); rebuildAlignmentAndSections(); v99UI(true); } } updateStatus(`📚 已新增「${it.name}」，可在護岸分頁的「附掛工」改宿主、掛點與尺寸。`); return; }
    if (it.kind === 'dz' && mode !== 'swap') { catClose(); try { if (state.viewMode !== '2D') setViewMode('2D'); const w = V91W.find(x => x.k === 'dz'); if (w) { V91.work.add('dz'); v91RailApply(); v91WGo(w); } } catch (e) { } updateStatus(`📚 ${it.name}：在「崩塌地」分頁的整治區卡片內選用（先新增或選一個整治區）。`); return; }
    state.v100My = it.mine || null;
    if (it.mine && it.kind === 'rv') { catClose(); state.rvLastType = it.type; rvWizard(); if (RVW) { RVW.type = it.type; RVW.p = Object.assign(tcDefaults(it.type), JSON.parse(JSON.stringify(it.mine.p || {}))); rvWizRender(); } return; }
    if (it.mine && it.kind === 'dn') { state.v100DnMy = it.mine; }
    return _pk.apply(this, arguments);
  };
  const _sa = stAdd; stAdd = function () {
    const my = state.v100My && state.v100My.kind === 'st' ? state.v100My : null, n0 = (state.structs || []).length, r = _sa.apply(this, arguments);
    try { if (my && state.structs.length > n0) { const st = state.structs[state.structSel] || state.structs[state.structs.length - 1]; if (st && st.type === my.type) { Object.assign(st.p, JSON.parse(JSON.stringify(my.p || {}))); if (my.sp) st.sp = JSON.parse(JSON.stringify(my.sp)); if (my.w) st.w = JSON.parse(JSON.stringify(my.w)); if (my.a) st.a = JSON.parse(JSON.stringify(my.a)); if (typeof sltSync === 'function' && st.sty && st.sty !== 'gen') try { sltSync(st); } catch (e) { } st._gk = null; ST_SIG = ''; rebuildAlignmentAndSections(); } } } catch (e) { console.error('v100 myst', e); }
    return r;
  };
  const _da = dnAdd; dnAdd = function (mode, type) {
    const my = state.v100DnMy, n0 = (state.dns || []).length, r = _da.apply(this, arguments);
    try { if (my && state.dns.length > n0) { const d = state.dns[state.dns.length - 1]; if (d && d.type === my.type) { Object.assign(d.p, JSON.parse(JSON.stringify(my.p || {}))); d._k = null; dnPanelUI(); requestRedraw(); } } } catch (e) { }
    return r;
  };
}
function v100CatSet(id, k, v) {
  const C = v100CatCfg();
  if (k === 'hide') { C.hide = C.hide.filter(x => x !== id); if (v) C.hide.push(id); }
  else if (k === 'name') { const raw = (V100_CATRAW || []).find(x => x.id === id), my = C.my.find(m => m.id === id); v = String(v || '').trim(); if (my) my.name = v || my.name; else if (!v || (raw && raw.name === v)) delete C.name[id]; else C.name[id] = v; }
  else if (k === 'grp') { const raw = (V100_CATRAW || []).find(x => x.id === id), my = C.my.find(m => m.id === id); if (my) my.g = v; else if (raw && raw.g === v) delete C.grp[id]; else C.grp[id] = v; }
  else if (k === 'del') { C.my = C.my.filter(m => m.id !== id); C.hide = C.hide.filter(x => x !== id); delete C.order[id]; }
  v100CatSave(C); CAT_TH.delete(id); catRender();
}
function v100CatMove(id, d) {
  const C = v100CatCfg(), A = catItems(), it = A.find(x => x.id === id); if (!it) return;
  const L = A.filter(x => x.g === it.g && !x.pend).sort((a, b) => a._ord - b._ord), i = L.findIndex(x => x.id === id), j = i + d; if (j < 0 || j >= L.length) return;
  const t = L[i]; L[i] = L[j]; L[j] = t; L.forEach((x, k) => { C.order[x.id] = k; }); v100CatSave(C); catRender();
}
function v100CatReset() { if (!confirm('清除名冊的所有自訂（隱藏、排序、改名、移類別）？「我的型式」會保留。')) return; const C = v100CatCfg(); v100CatSave({ hide: [], order: {}, name: {}, grp: {}, my: C.my }); catRender(); }
function v100MySrc() {   // 目前選取、可另存的物件
  const out = [], st = (state.structs || [])[state.structSel], rv = (state.revs || [])[state.rvSel], dn = (state.dns || [])[state.dnSel], at = (state.att || [])[typeof V99_SEL !== 'undefined' ? V99_SEL : -1];
  if (st) out.push({ k: 'st', t: `結構物：${st.name}`, o: st }); if (rv) out.push({ k: 'rv', t: `護岸：${rvName(rv)}（${tcType(rv.type).label}）`, o: rv }); if (dn) out.push({ k: 'dn', t: `排水：${dn.name}（${DN_TYPES[dn.type].label}）`, o: dn }); if (at) out.push({ k: 'att', t: `附掛工：${V99A.kinds[at.kind].name}`, o: at });
  return out;
}
function v100MySave(k) {
  const S = v100MySrc().find(x => x.k === k); if (!S) { updateStatus('請先選取一座結構物、一段護岸、一條排水溝或一筆附掛工。'); return; }
  const o = S.o, cl = x => JSON.parse(JSON.stringify(x || {})); let base = '', rec = { kind: k };
  if (k === 'st') { base = o.type === 'sill' ? 'sl:' + (o.sty || 'gen') : 'st:' + o.type; Object.assign(rec, { type: o.type, sty: o.sty, p: cl(o.p), sp: o.sp ? cl(o.sp) : null, w: cl(o.w), a: cl(o.a) }); delete rec.p.__g; }
  else if (k === 'rv') { base = 'rv:' + o.type; Object.assign(rec, { type: o.type, p: cl(o.p) }); }
  else if (k === 'dn') { base = 'dn:' + o.type; Object.assign(rec, { type: o.type, p: cl(o.p) }); }
  else { base = 'att:' + o.kind; Object.assign(rec, { type: o.kind, p: cl(o.p) }); }
  const b = (V100_CATRAW || catItems()).find(x => x.id === base); if (!b) { updateStatus('⚠ 這個型式不在名冊內，無法另存。'); return; }
  const H = k === 'rv' ? `H=${rvF(o.p.H, 2)}m` : k === 'st' && o.p && Number.isFinite(+o.p.h2) ? `h2=${(+o.p.h2).toFixed(2)}m` : '';
  const nm = prompt('我的型式名稱：', `${b.name}${H ? ' ' + H : ''}（我的）`); if (nm === null) return;
  const C = v100CatCfg(); rec.id = 'my:' + Date.now().toString(36) + Math.floor(Math.random() * 1e3); rec.base = base; rec.name = String(nm).trim() || b.name; rec.g = b.g; C.my.push(rec); v100CatSave(C);
  updateStatus(`★ 已另存「${rec.name}」為我的型式（放在名冊「${(CAT_GROUPS.find(g => g.k === rec.g) || {}).t || ''}」類，本機記住，也會隨專案存檔）。`); if (CAT) catRender();
}
/* 名冊畫面：加「自訂清單」模式 */
{
  catRender = function () {
    const d = document.getElementById('catDlg'); if (!d || !CAT) return;
    const fav = catFav(), q = CAT.q.trim().toLowerCase(), sel = state.structs[state.structSel], ED = !!CAT.edit, ALL = catItems();
    const L = ALL.filter(it => ED || !it._hid).filter(it => !q || [it.name, it.sub, it.alias || '', it._orig || '', ...(it.mat || [])].join(' ').toLowerCase().includes(q)).filter(it => CAT.mode !== 'swap' || it.kind === 'st').sort((a, b) => a._ord - b._ord);
    const gopt = cur => CAT_GROUPS.map(G => `<option value="${G.k}"${G.k === cur ? ' selected' : ''}>${escAttr(G.t)}</option>`).join('');
    const card = it => { const on = fav.includes(it.id), ck = CAT.cmp.includes(it.id), th = catThumb(it), cur = CAT.mode === 'swap' && sel && it.kind === 'st' && it.type === sel.type && (sel.type !== 'sill' || it.sty === (sel.sty || 'gen')), id = it.id.replace(/'/g, "\\'");
      const edit = ED && !it.pend ? `<div style="display:flex;flex-direction:column;gap:3px;border-top:1px dashed #cbd5e1;padding-top:4px;font-size:10.5px;color:#334155;">
          <input class="input-text" style="font-size:11px;padding:2px 4px;" value="${escAttr(it.name)}" title="顯示名稱（清空＝還原）" onchange="v100CatSet('${id}','name',this.value)">
          <select class="input-select" style="font-size:10.5px;" title="移到別的類別" onchange="v100CatSet('${id}','grp',this.value)">${gopt(it.g)}</select>
          <div style="display:flex;gap:4px;align-items:center;"><button class="btn" style="padding:0 6px;" title="往前" onclick="v100CatMove('${id}',-1)">▲</button><button class="btn" style="padding:0 6px;" title="往後" onclick="v100CatMove('${id}',1)">▼</button>
          <label style="display:flex;gap:3px;align-items:center;margin-left:auto;"><input type="checkbox" ${it._hid ? 'checked' : ''} onchange="v100CatSet('${id}','hide',this.checked)">隱藏</label>${it.mine ? `<button class="btn" style="padding:0 6px;color:#dc2626;" title="刪除這個我的型式" onclick="v100CatSet('${id}','del',1)">✕</button>` : ''}</div></div>` : '';
      return `<div style="border:1px solid ${cur ? '#c2410c' : it.mine ? '#f59e0b' : '#cbd5e1'};border-radius:8px;background:#fff;padding:6px;display:flex;flex-direction:column;gap:4px;${it.pend || it._hid ? 'opacity:.55;' : ''}">
        <div style="height:96px;border-radius:5px;background:#f8fafc;display:flex;align-items:center;justify-content:center;overflow:hidden;cursor:${it.pend ? 'default' : 'pointer'};" ${it.pend || ED ? '' : `onclick="catPick('${id}')"`}>${th ? `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:100%;height:100%;"><img src="${th}" style="max-width:100%;max-height:96px;">${it.pend ? '<span style="position:absolute;right:4px;bottom:3px;font-size:10px;color:#64748b;background:rgba(248,250,252,.9);padding:0 4px;border-radius:4px;">待建置（通用示意）</span>' : ''}${it.mine ? '<span style="position:absolute;left:4px;top:3px;font-size:10px;color:#b45309;background:#fef3c7;padding:0 5px;border-radius:4px;">我的型式</span>' : ''}</div>` : `<span style="font-size:11px;color:#94a3b8;">${it.pend ? '待建置' : '（無縮圖）'}</span>`}</div>
        <div style="display:flex;justify-content:space-between;gap:4px;align-items:flex-start;"><div style="font-size:12.5px;font-weight:700;color:#0f172a;line-height:1.3;">${escAttr(it.name)}${it._orig ? `<div style="font-size:10px;font-weight:400;color:#94a3b8;">原名：${escAttr(it._orig)}</div>` : ''}${it.sub ? `<div style="font-size:10.5px;font-weight:400;color:#64748b;">${escAttr(it.sub)}</div>` : ''}</div>
          ${it.pend ? '' : `<span title="加星號置頂" style="cursor:pointer;font-size:15px;color:${on ? '#f59e0b' : '#cbd5e1'};" onclick="catStar('${id}')">★</span>`}</div>
        <div style="display:flex;gap:3px;flex-wrap:wrap;">${(it.mat || []).map(m => `<span style="font-size:10px;padding:1px 6px;border-radius:9px;background:#e0f2fe;color:#075985;">${escAttr(m)}</span>`).join('')}</div>
        ${it.pend ? '<div style="font-size:10.5px;color:#94a3b8;">尚未建置</div>' : ED ? edit : `<div style="display:flex;justify-content:space-between;align-items:center;gap:4px;"><label style="font-size:10.5px;color:#475569;display:flex;gap:3px;align-items:center;"><input type="checkbox" ${ck ? 'checked' : ''} onchange="catCmp('${id}',this.checked)">比較</label><button class="btn ${cur ? '' : 'amber'}" style="padding:2px 10px;" onclick="catPick('${id}')">${cur ? '目前型式' : '選用'}</button></div>`}
      </div>`; };
    const favL = L.filter(it => fav.includes(it.id) && !it._hid);
    const sec = (t, A) => A.length ? `<div style="margin:10px 0 6px;font-size:13px;font-weight:700;color:#0369a1;border-bottom:1px solid #e2e8f0;padding-bottom:3px;">${t}<span style="font-weight:400;color:#94a3b8;font-size:11px;">　${A.filter(x => !x.pend).length} 種</span></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;">${A.map(card).join('')}</div>` : '';
    const cmpL = ALL.filter(it => CAT.cmp.includes(it.id)), nHid = ALL.filter(x => x._hid).length, src = v100MySrc();
    d.innerHTML = `<div style="width:min(1080px,96vw);max-height:92vh;background:#f1f5f9;border-radius:10px;box-shadow:0 20px 50px rgba(0,0,0,.35);display:flex;flex-direction:column;overflow:hidden;font-family:inherit;">
      <div style="display:flex;align-items:center;gap:10px;padding:10px 14px;background:#0f172a;color:#fff;flex-wrap:wrap;"><b style="font-size:15px;">📚 工項清單（名冊）</b><span style="font-size:11.5px;color:#94a3b8;">${CAT.mode === 'swap' ? '更換「' + escAttr(sel ? sel.name : '') + '」的型式（防砂壩、副壩、固床工可互換）' : ED ? '自訂模式：改名、移類別、▲▼ 排序、勾「隱藏」；設定存在本機並隨專案存檔' : '依國有林工程構造物種類分類；點縮圖或「選用」即設為新增型式'}</span>
        <input type="search" placeholder="搜尋名稱、材質…" value="${escAttr(CAT.q)}" oninput="CAT.q=this.value;catRender();this.focus();this.setSelectionRange(this.value.length,this.value.length);" style="margin-left:auto;width:200px;padding:4px 8px;border-radius:5px;border:1px solid #334155;background:#1e293b;color:#fff;" id="catQ">
        ${CAT.mode === 'swap' ? '' : `<button class="btn ${ED ? 'amber' : ''}" onclick="CAT.edit=!CAT.edit;catRender()" title="隱藏、排序、改名、移類別">${ED ? '✓ 完成自訂' : '✏️ 自訂清單'}</button>`}
        <button class="btn" onclick="catClose()">關閉 ✕</button></div>
      ${CAT.mode === 'swap' ? '' : `<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;padding:5px 14px;background:#e2e8f0;font-size:11px;color:#334155;"><span>★ 目前參數另存為「我的型式」：</span>${src.length ? src.map(s => `<button class="btn" style="padding:1px 8px;font-size:11px;" onclick="v100MySave('${s.k}')">${escAttr(s.t)}</button>`).join('') : '<span style="color:#64748b;">（先在面板選取一座結構物、一段護岸、一條排水溝或一筆附掛工）</span>'}${ED ? `<button class="btn" style="margin-left:auto;padding:1px 8px;font-size:11px;" onclick="v100CatReset()">還原預設清單</button>` : (nHid ? `<span style="margin-left:auto;color:#64748b;">已隱藏 ${nHid} 項（按「自訂清單」可看到）</span>` : '')}</div>`}
      <div style="overflow:auto;padding:4px 14px 14px;">
        ${cmpL.length >= 2 ? catCmpHTML(cmpL) : (cmpL.length === 1 ? '<div style="font-size:11px;color:#64748b;margin-top:8px;">再勾選 1～2 種即可並排比較。</div>' : '')}
        ${favL.length && !ED ? sec('★ 常用', favL) : ''}
        ${CAT_GROUPS.map(G => { const A = L.filter(it => it.g === G.k), built = ALL.map(it => it.name + ' ' + (it.alias || '')), P = (CAT_NAMES[G.k] || '').split('、').filter(n => n && !built.some(b => b.includes(n) || n.includes(b.replace(/（.*$/, '').split(' ')[0]))).filter(n => !q || n.toLowerCase().includes(q));
          if (CAT.mode === 'swap' && !A.length) return ''; if (!A.length && !P.length) return ''; if (!A.length && !ED && !q) return '';
          return `<div style="margin:10px 0 6px;font-size:13px;font-weight:700;color:#0369a1;border-bottom:1px solid #e2e8f0;padding-bottom:3px;">${escAttr(G.t)}${G.n ? `<span style="font-weight:400;color:#64748b;font-size:11px;">（${escAttr(G.n)}）</span>` : ''}<span style="font-weight:400;color:#94a3b8;font-size:11px;">　已建置 ${A.filter(x => !x.pend).length} 種${P.length ? `／待建置 ${P.length}` : ''}</span></div>` +
            (A.length ? `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:8px;">${A.map(card).join('')}</div>` : '') +
            (P.length && CAT.mode !== 'swap' ? `<div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;">${P.map(n => `<span title="待建置" style="font-size:10.5px;padding:1px 7px;border-radius:9px;background:#e2e8f0;color:#64748b;">${escAttr(n)}</span>`).join('')}</div>` : ''); }).join('')}
        ${L.length ? '' : '<div style="padding:20px;color:#64748b;">找不到符合的型式。</div>'}
      </div></div>`;
    const qi = document.getElementById('catQ'); if (qi && CAT.q) { qi.focus(); }
  };
}
/* 自訂清單隨專案存檔、讀檔時合併 */
{
  const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { o.data.v100 = Object.assign(o.data.v100 || {}, { catCfg: v100CatCfg() }); } catch (e) { } return o; };
  const _ap = applyProject; applyProject = function (obj) {
    try { const P = obj && obj.data && obj.data.v100 && obj.data.v100.catCfg; if (P) { const C = v100CatCfg(); C.hide = [...new Set(C.hide.concat(P.hide || []))]; Object.assign(C.order, P.order || {}); Object.assign(C.name, P.name || {}); Object.assign(C.grp, P.grp || {}); (P.my || []).forEach(m => { if (!C.my.some(x => x.id === m.id)) C.my.push(m); }); v100CatSave(C); } } catch (e) { }
    return _ap.apply(this, arguments);
  };
}
/* 改名同步到型式顯示名稱（內部代號不變，舊專案檔照常讀取） */
if (typeof SLT !== 'undefined') Object.entries({ n1: '固床工（溢流口型）', gcg: '固床工（中段缺口、塊石混凝土）', stf: '階梯式固床工（分段寬度與階數）' }).forEach(([k, v]) => { if (SLT[k]) SLT[k].label = v; });
{
  const _cp = catPrims; catPrims = function (it) {
    try { if (it && it.kind === 'att') { const a = v99Norm({ kind: it.type }); return v99Shape(a).map(p => ({ p: p.map(([u, v]) => [u, v]), cl: true, c: '#a16207', f: 'rgba(161,98,7,0.14)' })).concat([{ p: [[-0.6, 0], [3, 0]], cl: false, c: '#475569' }]); }
      if (it && it.kind === 'dz') { const g = '#15803d', f = 'rgba(21,128,61,0.10)', P = [{ p: [[0, 0], [5, 3]], cl: false, c: '#475569' }]; for (let i = 0; i <= 4; i++) P.push({ p: [[i * 1.2, i * 0.72], [i * 1.2 - 0.5, i * 0.72 + 0.84]], cl: false, c: g }); P.push({ p: [[0, 0], [5, 3], [4.5, 3.84], [-0.5, 0.84]], cl: true, c: g, f }); return P; } } catch (e) { }
    return _cp.apply(this, arguments);
  };
}

/* ============================================================================
   八、左側面板：每種視圖各自記住寬度（橫斷面預設約畫面 1/4，可拖寬／收窄），結構物參數改緊湊多欄
   ============================================================================ */
const V100PW = { key: 'tc_uim_pw_v', min: 200 };
function v100PwAll() { try { return JSON.parse(localStorage.getItem(V100PW.key) || '{}') || {}; } catch (e) { return {}; } }
function v100Ts() { const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ts')); return v > 0 ? v : 1; }
function v100PwDef(v) { const rail = (typeof UIM === 'object' && UIM.rail) || 56; return v === 'CROSS' ? Math.round(Math.max(V100PW.min, Math.min(720, window.innerWidth / v100Ts() * 0.25 - rail))) : null; }
function v100PwApply(v) {
  if (typeof UIM !== 'object') return; const S = v100PwAll(), w = S[v] || v100PwDef(v) || S._base || UIM.pw; if (!(w >= V100PW.min) || Math.abs(w - UIM.pw) < 1) return;
  if (!S._base && v !== 'CROSS') S._base = UIM.pw;
  UIM.pw = Math.round(w); document.documentElement.style.setProperty('--uim-pw', UIM.pw + 'px'); try { uimFixFixed(); } catch (e) { } try { resizeCanvases(); } catch (e) { } try { requestRedraw(); } catch (e) { }
}
{
  const _sv = setViewMode; setViewMode = function (v) { const r = _sv.apply(this, arguments); try { v100PwApply(state.viewMode || v); } catch (e) { } return r; };
  window.addEventListener('mouseup', () => { try { const g = document.querySelector('.side-panel .uim-grip'); if (g && g.classList.contains('on')) { setTimeout(() => { const S = v100PwAll(); S[state.viewMode || '2D'] = UIM.pw; try { localStorage.setItem(V100PW.key, JSON.stringify(S)); } catch (e) { } }, 0); } } catch (e) { } }, true);
  window.addEventListener('load', () => { try { const g = document.querySelector('.side-panel .uim-grip'); if (g) { g.title = '拖曳調整面板寬度（平面、縱斷、橫斷、3D 各自記住；雙擊恢復預設）'; g.addEventListener('dblclick', () => { const S = v100PwAll(); delete S[state.viewMode || '2D']; try { localStorage.setItem(V100PW.key, JSON.stringify(S)); } catch (e) { } setTimeout(() => v100PwApply(state.viewMode || '2D'), 0); }); } } catch (e) { } });
}
/* 結構物參數緊湊多欄（約 3 欄，面板越寬欄數越多；可切回一般） */
function v100Compact() { try { return localStorage.getItem('tc_st_compact') !== '0'; } catch (e) { return true; } }
function v100CompactSet(on) { try { localStorage.setItem('tc_st_compact', on ? '1' : '0'); } catch (e) { } v100CompactApply(); }
function v100CompactApply() { const b = document.getElementById('stBox'); if (!b) return; b.classList.toggle('v100c', v100Compact()); b.querySelectorAll('label > span:first-child').forEach(s => { if (!s.title) s.title = s.textContent; }); const t = b.querySelector('.v100c-tg'); if (t) t.textContent = v100Compact() ? '▦ 緊湊' : '☰ 一般'; }
window.addEventListener('load', () => {
  const css = document.createElement('style'); css.textContent = `
  #stBox.v100c div[style*="grid-template-columns:1fr;"], #stBox.v100c div[style*="grid-template-columns:1fr 1fr;gap:1px 10px"] { grid-template-columns:repeat(auto-fill,minmax(58px,1fr)) !important; gap:3px 6px !important; }
  #stBox.v100c div[style*="grid-template-columns:1fr;"] > label, #stBox.v100c div[style*="grid-template-columns:1fr 1fr;gap:1px 10px"] > label { flex-direction:column !important; align-items:stretch !important; justify-content:flex-start !important; gap:1px !important; font-size:10.5px !important; line-height:1.25; min-width:0; }
  #stBox.v100c div[style*="grid-template-columns:1fr;"] > label > span:first-child, #stBox.v100c div[style*="grid-template-columns:1fr 1fr;gap:1px 10px"] > label > span:first-child { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; color:var(--text-muted); }
  #stBox.v100c div[style*="grid-template-columns:1fr;"] > label input, #stBox.v100c div[style*="grid-template-columns:1fr;"] > label select, #stBox.v100c div[style*="grid-template-columns:1fr 1fr;gap:1px 10px"] > label input { width:100% !important; min-width:0; box-sizing:border-box; padding:1px 4px !important; height:22px !important; font-size:11px !important; }
  #stBox.v100c div[style*="grid-template-columns:1fr;"] > label > span:last-child { display:flex; min-width:0; }
  .v100c-tg { position:absolute; right:6px; top:4px; font-size:10px; padding:0 6px !important; z-index:2; }`;
  document.head.appendChild(css);
});
{
  const _ui = stRenderUI; stRenderUI = function () {
    const r = _ui.apply(this, arguments);
    try { const b = document.getElementById('stBox'); if (b) { if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; if (!b.querySelector('.v100c-tg')) b.insertAdjacentHTML('afterbegin', `<button class="btn v100c-tg" title="參數欄：緊湊多欄／一般單欄" onclick="v100CompactSet(!v100Compact())"></button>`); v100CompactApply(); } } catch (e) { }
    return r;
  };
}

/* ============================================================================
   六之二、DXF 底圖讀檔補強（60 號）：圖塊 INSERT 展開（含旋轉、縮放，測量點圖塊照舊只當點）、
           ARC／CIRCLE／ELLIPSE／SPLINE 轉折線、HATCH 只畫外框；記錄線型與圖塊名稱供圖層判斷
   ============================================================================ */
function v100DxfPairs(txt) {
  const L = String(txt || '').split(/\r\n|\r|\n/), P = []; let i = 0;
  while (i < L.length - 1) { const c = L[i].trim(); if (/^-?\d+$/.test(c)) { P.push([parseInt(c, 10), L[i + 1].trim()]); i += 2; } else i++; }
  return P;
}
function v100Arc(cx, cy, r, a0, a1, ccw) {   // 角度（度），回傳點列
  let s = a0 * Math.PI / 180, e = a1 * Math.PI / 180; if (ccw === false) { const t = s; s = e; e = t; } while (e <= s) e += Math.PI * 2;
  const n = Math.max(6, Math.min(180, Math.ceil((e - s) / (Math.PI / 36)))), out = []; for (let k = 0; k <= n; k++) { const t = s + (e - s) * k / n; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); } return out;
}
function v100Spline(ctrl, knots, deg, fit) {
  if (fit && fit.length >= 2) return fit;
  const n = ctrl.length; if (n < 2) return ctrl; const p = Math.max(1, Math.min(deg || 3, n - 1));
  if (!knots || knots.length !== n + p + 1) { knots = []; for (let i = 0; i < n + p + 1; i++) knots.push(i <= p ? 0 : i >= n ? n - p : i - p); }
  const out = [], a = knots[p], b = knots[n], M = Math.max(16, n * 8);
  for (let k = 0; k <= M; k++) { const t = Math.min(b - 1e-9, a + (b - a) * k / M); let s = p; while (s < n - 1 && t >= knots[s + 1]) s++;
    const d = []; for (let j = 0; j <= p; j++) d.push(ctrl[s - p + j].slice());
    for (let r = 1; r <= p; r++) for (let j = p; j >= r; j--) { const i = s - p + j, den = knots[i + p - r + 1] - knots[i], al = den ? (t - knots[i]) / den : 0; d[j] = [(1 - al) * d[j - 1][0] + al * d[j][0], (1 - al) * d[j - 1][1] + al * d[j][1]]; }
    out.push(d[p]); }
  return out;
}
function v100DxfExtra(txt) {   // → {polys:[{pts:[[x,y]],layer,col,lt,blk,kind}], n:{…}}
  const P = v100DxfPairs(txt), blocks = {}, out = [], n = { insert: 0, arc: 0, circle: 0, ellipse: 0, spline: 0, hatch: 0, skipPt: 0 };
  let k = 0, sec = '';
  const readEnt = () => { const t = P[k][1].toUpperCase(), e = { t, g: [] }; k++; while (k < P.length && P[k][0] !== 0) { e.g.push(P[k]); k++; } return e; };
  const gv = (e, c) => { const q = e.g.find(x => x[0] === c); return q ? q[1] : null; }, gn = (e, c, d) => { const v = parseFloat(gv(e, c)); return Number.isFinite(v) ? v : d; };
  const geo = e => {   // 單一圖元 → 折線陣列
    const R = [];
    if (e.t === 'LINE') R.push([[gn(e, 10, 0), gn(e, 20, 0)], [gn(e, 11, 0), gn(e, 21, 0)]]);
    else if (e.t === 'LWPOLYLINE') { const xs = e.g.filter(q => q[0] === 10).map(q => +q[1]), ys = e.g.filter(q => q[0] === 20).map(q => +q[1]), pts = xs.map((x, i) => [x, ys[i]]).filter(p => p.every(Number.isFinite)); if ((parseInt(gv(e, 70)) || 0) & 1) pts.push(pts[0]); if (pts.length > 1) R.push(pts); }
    else if (e.t === 'ARC') R.push(v100Arc(gn(e, 10, 0), gn(e, 20, 0), gn(e, 40, 0), gn(e, 50, 0), gn(e, 51, 360), true));
    else if (e.t === 'CIRCLE') R.push(v100Arc(gn(e, 10, 0), gn(e, 20, 0), gn(e, 40, 0), 0, 360, true));
    else if (e.t === 'ELLIPSE') { const cx = gn(e, 10, 0), cy = gn(e, 20, 0), mx = gn(e, 11, 1), my = gn(e, 21, 0), ra = gn(e, 40, 1), t0 = gn(e, 41, 0), t1 = gn(e, 42, Math.PI * 2), a = Math.hypot(mx, my), b = a * ra, rot = Math.atan2(my, mx), pts = []; let e1 = t1; while (e1 <= t0) e1 += Math.PI * 2;
      const m = Math.max(12, Math.ceil((e1 - t0) / (Math.PI / 36))); for (let i = 0; i <= m; i++) { const t = t0 + (e1 - t0) * i / m, x = a * Math.cos(t), y = b * Math.sin(t); pts.push([cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)]); } R.push(pts); }
    else if (e.t === 'SPLINE') { const kn = e.g.filter(q => q[0] === 40).map(q => +q[1]), cx = e.g.filter(q => q[0] === 10).map(q => +q[1]), cy = e.g.filter(q => q[0] === 20).map(q => +q[1]), fx = e.g.filter(q => q[0] === 11).map(q => +q[1]), fy = e.g.filter(q => q[0] === 21).map(q => +q[1]);
      const pts = v100Spline(cx.map((x, i) => [x, cy[i]]), kn, parseInt(gv(e, 71)) || 3, fx.map((x, i) => [x, fy[i]])); if (pts.length > 1) R.push(pts); }
    else if (e.t === 'HATCH') { let i = 0; const G = e.g; let cur = null, edgeMode = false;   // 邊界：聚合線路徑與直線／弧邊
      while (i < G.length) { const [c, v] = G[i];
        if (c === 92) { if (cur && cur.length > 1) R.push(cur); cur = []; edgeMode = !((parseInt(v) || 0) & 2); }
        else if (cur && !edgeMode && c === 10) { const y = G[i + 1] && G[i + 1][0] === 20 ? +G[i + 1][1] : NaN; if (Number.isFinite(+v) && Number.isFinite(y)) cur.push([+v, y]); }
        else if (cur && edgeMode && c === 72) { const ty = parseInt(v); if (ty === 1) { const f = cc => { const q = G.slice(i, i + 12).find(x => x[0] === cc); return q ? +q[1] : NaN; }; const a = [f(10), f(20)], b = [f(11), f(21)]; if (a.concat(b).every(Number.isFinite)) { if (!cur.length) cur.push(a); cur.push(b); } }
          else if (ty === 2) { const f = cc => { const q = G.slice(i, i + 14).find(x => x[0] === cc); return q ? +q[1] : NaN; }; const A = v100Arc(f(10), f(20), f(40), f(50), f(51), f(73) !== 0); if (A.every(p => p.every(Number.isFinite))) cur.push(...A); } }
        else if (c === 97 || c === 75) { /* 邊界結束／填滿樣式 */ }
        i++; }
      if (cur && cur.length > 1) R.push(cur); }
    return R;
  };
  // 1. 圖塊定義
  while (k < P.length) { const [c, v] = P[k]; const u = String(v).toUpperCase();
    if (c === 0 && u === 'SECTION') { k++; if (P[k] && P[k][0] === 2) { sec = P[k][1].toUpperCase(); k++; } continue; }
    if (c === 0 && u === 'ENDSEC') { sec = ''; k++; continue; }
    if (sec === 'BLOCKS' && c === 0 && u === 'BLOCK') { const b = readEnt(), name = (gv(b, 2) || '').toUpperCase(), bp = [gn(b, 10, 0), gn(b, 20, 0)], ents = [];
      while (k < P.length && !(P[k][0] === 0 && P[k][1].toUpperCase() === 'ENDBLK')) { if (P[k][0] === 0) { const e = readEnt(); if (e.t === 'POLYLINE') { const vs = []; while (k < P.length && P[k][0] === 0 && P[k][1].toUpperCase() === 'VERTEX') { const vv = readEnt(); vs.push([gn(vv, 10, 0), gn(vv, 20, 0)]); } if (k < P.length && P[k][1].toUpperCase() === 'SEQEND') readEnt(); if ((parseInt(gv(e, 70)) || 0) & 1) vs.push(vs[0]); e.pl = vs; } ents.push(e); } else k++; }
      blocks[name] = { bp, ents }; continue; }
    k++; }
  // 2. 圖元
  const lt = {}; k = 0; sec = '';
  const push = (pts, ly, col, ltp, blk, kind) => { if (pts.length > 1 && pts.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1]))) out.push({ pts, layer: ly, col, lt: ltp || lt[ly] || '', blk: blk || '', kind, ins: curIns }); }; let curIns = 0;   // v10.1：記圖塊實體編號
  const xform = (pts, T) => pts.map(([x, y]) => { const u = (x - T.bp[0]) * T.sx, v = (y - T.bp[1]) * T.sy; return [T.x + u * T.c - v * T.s, T.y + u * T.s + v * T.c]; });
  const expand = (name, T, ly, col, depth) => { const B = blocks[name]; if (!B || depth > 4) return; B.ents.forEach(e => { const el = gv(e, 8), L = !el || el === '0' ? ly : el, cl = gv(e, 62) !== null && +gv(e, 62) !== 0 ? +gv(e, 62) : col;
      if (e.t === 'INSERT') { const T2 = v100InsT(e, gv, gn, blocks); if (T2) { const comb = { bp: T2.bp, sx: T2.sx, sy: T2.sy, x: 0, y: 0, c: T2.c, s: T2.s }; const inner = (nm) => nm; void inner; const sub = blocks[T2.name]; if (sub) sub.ents.forEach(() => { }); expand2(T2, T, L, cl, depth + 1); } return; }
      const G = e.pl ? [e.pl] : geo(e); G.forEach(pts => push(xform(pts, T), L, cl, gv(e, 6), name, e.t)); }); };
  const expand2 = (T2, Tout, ly, col, depth) => { const B = blocks[T2.name]; if (!B) return; B.ents.forEach(e => { const el = gv(e, 8), L = !el || el === '0' ? ly : el, cl = gv(e, 62) !== null ? +gv(e, 62) : col; if (e.t === 'INSERT') return; const G = e.pl ? [e.pl] : geo(e); G.forEach(pts => push(xform(xform(pts, T2), Tout), L, cl, gv(e, 6), T2.name, e.t)); }); };
  while (k < P.length) { const [c, v] = P[k]; const u = String(v).toUpperCase();
    if (c === 0 && u === 'SECTION') { k++; if (P[k] && P[k][0] === 2) { sec = P[k][1].toUpperCase(); k++; } continue; }
    if (c === 0 && u === 'ENDSEC') { sec = ''; k++; continue; }
    if (sec === 'TABLES' && c === 0 && u === 'LAYER') { const e = readEnt(); const nm = gv(e, 2), l6 = gv(e, 6); if (nm && l6) lt[nm] = l6; continue; }
    if (sec !== 'ENTITIES' || c !== 0) { k++; continue; }
    const e = readEnt(), ly = gv(e, 8) || '0', col = gv(e, 62) !== null ? +gv(e, 62) : null;
    if (e.t === 'INSERT') { const att = (parseInt(gv(e, 66)) || 0) === 1; if (att) { while (k < P.length && P[k][0] === 0 && ['ATTRIB'].includes(P[k][1].toUpperCase())) readEnt(); if (k < P.length && P[k][0] === 0 && P[k][1].toUpperCase() === 'SEQEND') readEnt(); }
      const T = v100InsT(e, gv, gn, blocks); if (!T) continue; const B = blocks[T.name], ext = B ? v100BlkExt(B, geo) : 0;
      if (att || ext * Math.max(Math.abs(T.sx), Math.abs(T.sy)) < 0.3) { n.skipPt++; continue; }   // 測量點圖塊（帶屬性或很小）：照舊只當點
      n.insert++; curIns = n.insert; expand(T.name, T, ly, col, 0); curIns = 0; continue; }
    if (e.t === 'ARC' || e.t === 'ELLIPSE' || e.t === 'SPLINE' || e.t === 'HATCH' || (e.t === 'CIRCLE' && gn(e, 40, 0) >= 0.3)) { geo(e).forEach(pts => push(pts, ly, col, gv(e, 6), '', e.t)); n[e.t.toLowerCase()]++; continue; }
  }
  return { polys: out, n, blocks: Object.keys(blocks).length };
}
function v100InsT(e, gv, gn, blocks) { const name = (gv(e, 2) || '').toUpperCase(), B = blocks[name]; if (!B) return null; const r = gn(e, 50, 0) * Math.PI / 180; return { name, bp: B.bp, sx: gn(e, 41, 1), sy: gn(e, 42, gn(e, 41, 1)), x: gn(e, 10, 0), y: gn(e, 20, 0), c: Math.cos(r), s: Math.sin(r) }; }
function v100BlkExt(B, geo) { if (B._ext !== undefined) return B._ext; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; B.ents.forEach(e => { if (e.t === 'INSERT' || e.t === 'ATTDEF' || e.t === 'TEXT' || e.t === 'MTEXT' || e.t === 'POINT') return; (e.pl ? [e.pl] : geo(e)).forEach(pts => pts.forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); })); }); B._ext = Number.isFinite(x0) ? Math.hypot(x1 - x0, y1 - y0) : 0; return B._ext; }
{
  const _pd = parseDXFToSurveyPoints; parseDXFToSurveyPoints = function (txt) {
    const r = _pd.apply(this, arguments);
    try { const X = v100DxfExtra(txt), C = (state.rawCadPolys || []);
      X.polys.forEach(p => C.push({ pts: p.pts.map(([x, y]) => ({ x, y, z: 0 })), color: typeof aciToColor === 'function' ? aciToColor(p.col ?? 7, p.layer) : '#94a3b8', layer: p.layer, z: 0, lt: p.lt, blk: p.blk, x100: p.kind, ins: p.ins || 0 }));
      state.rawCadPolys = C; state.v100Dxf = X.n;
      const t = Object.entries({ 圖塊展開: X.n.insert, 弧: X.n.arc, 圓: X.n.circle, 橢圓: X.n.ellipse, 雲形線: X.n.spline, 填滿外框: X.n.hatch }).filter(([, v]) => v > 0).map(([k, v]) => `${k} ${v}`).join('、');
      if (t) setTimeout(() => updateStatus(`📐 DXF 底圖補讀：${t}（測量點圖塊 ${X.n.skipPt} 個照舊只當點）。`), 50);
      requestRedraw(); } catch (e) { console.error('v100 dxf extra', e); }
    return r;
  };
}

/* ===== 六之三、平面指認既有物（60 號）：逐條點選、依圖層批次 =====
   指認的線投影到中心線，得逐樁偏距 q.pr＝[[s,o0,o1],…]（左負右正）；既有防砂壩只畫示意。 */
var V100X = { kind: 'wall', road0: null };
const V100X_K = { wall: '擋土牆（點牆面線）', ditch: '水溝（點近中心那條邊線）', road: '路面邊線（依序點兩條）', dam: '防砂壩（點橫越河道的壩線）', culv: '橫向排水（點橫越的管線）' };
function v100XSo(pl) {   // DXF 線 → [{s,o}]（每 1 m 一點、只取中心線範圍內 60 m 以內）
  const P = (pl.pts || []).map(p => [p.x, p.y]); if (P.length < 2) return [];
  let L = 0; for (let i = 1; i < P.length; i++) L += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
  const step = Math.max(1, L / 400), out = [], al = state.alignment || {};
  const add = (x, y) => { const pr = projectWorldPointToAlignment(x, y); if (!pr || pr.dist > 60) return; const g = getPointAndNormalAtStation(pr.sta); if (!g) return; if (pr.sta < al.startSta - 0.01 || pr.sta > al.endSta + 0.01) return; out.push({ s: pr.sta, o: -((x - g.x) * g.nx + (y - g.y) * g.ny) }); };
  for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(d / step)); for (let k = 0; k < n; k++) add(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n); }
  add(P[P.length - 1][0], P[P.length - 1][1]); return out;
}
function v100XBin(so) { const B = {}; so.forEach(p => { const k = Math.round(p.s); (B[k] = B[k] || []).push(p.o); }); return Object.keys(B).map(Number).sort((a, b) => a - b).map(k => ({ s: k, lo: Math.min(...B[k]), hi: Math.max(...B[k]), o: B[k].reduce((a, b) => a + b, 0) / B[k].length })); }
function v100XFrom(kind, pls) {   // → exo 物件或 null（附 msg）
  const K = V90P.exK[kind], src = [...new Set(pls.map(p => p.layer || '0'))].join('、'), al = state.alignment;
  const so = pls.map(v100XSo); if (so.some(a => a.length < 1)) return { err: '這條線不在中心線兩側 60 m 內或超出起迄樁號。' };
  const r2 = v => +v.toFixed(2), r3 = v => +v.toFixed(3);
  if (kind === 'dam' || kind === 'culv') {   // 橫越線：取最靠中心的點當樁號
    const A = so[0]; let c = A[0]; A.forEach(p => { if (Math.abs(p.o) < Math.abs(c.o)) c = p; }); const lo = Math.min(...A.map(p => p.o)), hi = Math.max(...A.map(p => p.o));
    if (kind === 'culv') { const sd = (lo + hi) / 2 < 0 ? 'L' : 'R'; return v90ExNorm({ kind, s0: r2(c.s), s1: r2(c.s), side: sd, d: r2(Math.max(0, Math.min(Math.abs(lo), Math.abs(hi)) * (lo * hi < 0 ? 0 : 1))), w: K.w, src }); }
    const s0 = Math.max(al.startSta, c.s - K.w / 2), s1 = Math.min(al.endSta, c.s + K.w / 2);
    return v90ExNorm({ kind, s0: r2(s0), s1: r2(s1), side: 'C', wL: r2(Math.max(0.5, -lo)), wR: r2(Math.max(0.5, hi)), w: K.w, h: K.h, src, name: '既有防砂壩（示意）' });
  }
  let B; if (kind === 'road') { const M = {}; so.forEach(a => v100XBin(a).forEach(b => { const m = M[b.s] = M[b.s] || { s: b.s, lo: Infinity, hi: -Infinity, n: 0 }; m.lo = Math.min(m.lo, b.lo); m.hi = Math.max(m.hi, b.hi); m.n++; })); B = Object.values(M).filter(m => pls.length < 2 || m.n >= 2).sort((a, b) => a.s - b.s); if (B.length < 2) return { err: '兩條邊線沒有重疊的樁號段。' }; }
  else { B = v100XBin(so[0]); if (B.length < 2) return { err: '這條線沿中心線方向太短（不到 1 m）。' }; }
  const s0 = B[0].s, s1 = B[B.length - 1].s, mean = f => B.reduce((a, b) => a + f(b), 0) / B.length;
  if (kind === 'road') { const pr = B.map(b => [b.s, r3(b.lo), r3(b.hi)]); return v90ExNorm({ kind, s0, s1, side: 'C', wL: r2(Math.max(0, -mean(b => b.lo))), wR: r2(Math.max(0, mean(b => b.hi))), w: r2(mean(b => b.hi - b.lo)), pr, src }); }
  const sd = mean(b => b.o) < 0 ? 'L' : 'R', w = K.w, pr = B.map(b => sd === 'L' ? [b.s, r3(b.o - w), r3(b.o)] : [b.s, r3(b.o), r3(b.o + w)]);
  return v90ExNorm({ kind, s0, s1, side: sd, d: r2(Math.abs(mean(b => b.o))), w, pr, src });
}
function v100XPush(arr) { if (!arr.length) return; pushUndoSnapshot(); arr.forEach(q => state.exo.push(q)); V90X_SEL = state.exo.length - 1; V90P_OPEN.ex = true; rebuildAlignmentAndSections(); v90PvUI(true); requestRedraw(); }
function v100XNear(w) { const tol = 10 / dzPxM(); let best = null, bd = tol; (state.rawCadPolys || []).forEach(pl => { const P = pl.pts; for (let i = 0; i + 1 < P.length; i++) { const a = P[i], b = P[i + 1], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((w.x - a.x) * dx + (w.y - a.y) * dy) / L2)) : 0, d = Math.hypot(a.x + t * dx - w.x, a.y + t * dy - w.y); if (d < bd) { bd = d; best = pl; } } }); return best; }
function v100XStart() {
  if (!state.alignment || !(state.alignment.segments || []).length) { updateStatus('請先繪製中心線。'); return; }
  if (!(state.rawCadPolys || []).length) { updateStatus('⚠ 沒有 DXF 底圖線可指認，請先匯入 DXF。'); return; }
  const k = (document.getElementById('v100XKind') || {}).value || V100X.kind; V100X.kind = k; V100X.road0 = null;
  if (state.viewMode !== '2D' && typeof setViewMode === 'function') setViewMode('2D');
  setTool('V100_PICK'); state.dzTmp = [];
  const t = document.getElementById('hudToolTip'); if (t) t.innerHTML = `🧱【指認既有物：${V100X_K[k]}】在平面圖點 DXF 線；可連續點多條，右鍵或 Esc 結束。`;
  updateStatus(`🧱 指認既有物（${V90P.exK[k].name}）：請點 DXF 線。`);
}
if (typeof DZ_TOOLS !== 'undefined' && !DZ_TOOLS.includes('V100_PICK')) DZ_TOOLS.push('V100_PICK');
{
  const _ck = dzClick; dzClick = function (w) {
    if (state.activeTool !== 'V100_PICK') return _ck.apply(this, arguments);
    const pl = v100XNear(w); if (!pl) { updateStatus('⚠ 游標附近沒有 DXF 線，請靠近線再點。'); return; }
    const k = V100X.kind;
    if (k === 'road' && !V100X.road0) { V100X.road0 = pl; state.dzTmp = pl.pts.map(p => [p.x, p.y]); requestRedraw(); updateStatus('🛣 已選第一條路面邊線（黃色），請點另一側邊線。'); return; }
    const q = v100XFrom(k, k === 'road' ? [V100X.road0, pl] : [pl]); V100X.road0 = null; state.dzTmp = [];
    if (!q || q.err) { updateStatus('⚠ ' + ((q && q.err) || '無法指認。')); requestRedraw(); return; }
    v100XPush([q]); updateStatus(`✅ 已指認${q.name}：${formatStation(v90Lo(q))}～${formatStation(v90Hi(q))}（${q.side === 'L' ? '左' : q.side === 'C' ? '中' : '右'}，圖層 ${q.src}）；可繼續點，右鍵或 Esc 結束。`);
  };
}
/* 依圖層批次 */
const V100X_GUESS = [[/擋土|牆|WALL|RW|RETAIN/i, 'wall'], [/溝|DITCH|DRAIN|GUTTER|側溝|截水/i, 'ditch'], [/壩|DAM|CHECK/i, 'dam'], [/涵|管|CULV|PIPE/i, 'culv'], [/路|ROAD|EDGE|PAVE|鋪面/i, 'road']];
function v100XLayers() { const M = {}; (state.rawCadPolys || []).forEach(pl => { const L = pl.layer || '0', m = M[L] = M[L] || { layer: L, n: 0, names: new Set() }; m.n++; if (pl.blk) m.names.add(pl.blk); if (pl.lt) m.names.add(pl.lt); }); return Object.values(M).sort((a, b) => b.n - a.n); }
function v100XGuess(m) { let mp = {}; try { mp = JSON.parse(localStorage.getItem('dz_exo_laymap') || '{}'); } catch (e) { } if (mp[m.layer] !== undefined) return mp[m.layer]; const s = m.layer + ' ' + [...m.names].join(' '); const g = V100X_GUESS.find(([re]) => re.test(s)); return g ? g[1] : ''; }
function v100XLayerUI() {
  if (!(state.rawCadPolys || []).length) { updateStatus('⚠ 沒有 DXF 底圖線，請先匯入 DXF。'); return; }
  let d = document.getElementById('v100XDlg'); if (d) d.remove(); d = document.createElement('div'); d.id = 'v100XDlg';
  d.style.cssText = 'position:fixed;left:50%;top:12%;transform:translateX(-50%);z-index:9999;background:var(--bg-panel,#fff);color:var(--text-main,#111);border:1px solid var(--border-dim,#ccc);border-radius:8px;box-shadow:0 8px 30px rgba(0,0,0,.3);padding:10px 12px;width:min(460px,92vw);max-height:76vh;overflow:auto;font-size:12px;';
  const opt = cur => `<option value=""${cur === '' ? ' selected' : ''}>（不轉）</option>` + Object.keys(V90P.exK).map(k => `<option value="${k}"${k === cur ? ' selected' : ''}>${V90P.exK[k].name}</option>`).join('');
  const rows = v100XLayers().map((m, i) => `<tr><td style="padding:2px 4px;max-width:210px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${escAttr(m.layer)}">${escAttr(m.layer)}</td><td style="text-align:right;padding:2px 4px;">${m.n}</td><td><select class="input-select v100x-ly" data-l="${escAttr(m.layer)}">${opt(v100XGuess(m))}</select></td></tr>`).join('');
  d.innerHTML = `<div style="display:flex;align-items:center;margin-bottom:6px;"><b>📚 依圖層轉成既有物</b><button class="btn" style="margin-left:auto;padding:0 8px;" onclick="document.getElementById('v100XDlg').remove()">✕</button></div>
    <div style="color:var(--text-muted);font-size:11px;margin-bottom:6px;">系統依圖層名、圖塊名、線型先猜種類，可改；選好會記住，下次同名圖層自動帶出。路面邊線同一圖層的線合成一段路面；防砂壩、橫向排水取橫越中心線的線；只轉中心線兩側 60 m 內的線。</div>
    <table style="width:100%;border-collapse:collapse;"><tr style="color:var(--text-muted);"><th style="text-align:left;">圖層</th><th>線數</th><th>轉成</th></tr>${rows}</table>
    <div style="display:flex;gap:6px;margin-top:8px;"><button class="btn primary" onclick="v100XLayerRun()">轉換</button><span id="v100XMsg" style="align-self:center;color:var(--text-muted);font-size:11px;"></span></div>`;
  document.body.appendChild(d);
}
function v100XLayerRun(map) {
  if (!map) { map = {}; document.querySelectorAll('#v100XDlg .v100x-ly').forEach(s => { map[s.dataset.l] = s.value; }); }
  try { const mp = JSON.parse(localStorage.getItem('dz_exo_laymap') || '{}'); Object.assign(mp, map); localStorage.setItem('dz_exo_laymap', JSON.stringify(mp)); } catch (e) { }
  const out = [], skip = { n: 0 }, C = state.rawCadPolys || [];
  Object.keys(map).forEach(L => { const k = map[L]; if (!k) return; const pls = C.filter(p => (p.layer || '0') === L);
    if (k === 'road') { const q = v100XFrom('road', pls); if (q && !q.err) out.push(q); else skip.n += pls.length; return; }
    pls.forEach(pl => { if (k === 'dam' || k === 'culv') { const so = v100XSo(pl); if (!so.length || !(Math.min(...so.map(p => p.o)) < 0 && Math.max(...so.map(p => p.o)) > 0)) { skip.n++; return; } }
      const q = v100XFrom(k, [pl]); if (q && !q.err) out.push(q); else skip.n++; }); });
  v100XPush(out); const msg = `已轉成既有物 ${out.length} 筆${skip.n ? `，略過 ${skip.n} 條（離中心線太遠、太短或沒橫越）` : ''}。`;
  const m = document.getElementById('v100XMsg'); if (m) m.textContent = msg; updateStatus('✅ ' + msg); return out.length;
}
{   // 既有物區塊加入「平面指認」與「依圖層」按鈕
  const _u = v90PvUI; v90PvUI = function () { const r = _u.apply(this, arguments); try { const box = document.getElementById('v90Pv'); if (box && !document.getElementById('v100XBar')) { const b = [...box.querySelectorAll('button')].find(x => /新增既有物/.test(x.textContent)); if (b) { const s = document.createElement('div'); s.id = 'v100XBar'; s.style.cssText = 'display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:4px;font-size:10.5px;';
    s.innerHTML = `<span>從 DXF 指認</span><select id="v100XKind" class="input-select" style="width:92px;" onchange="V100X.kind=this.value">${Object.keys(V100X_K).map(k => `<option value="${k}"${k === V100X.kind ? ' selected' : ''}>${V90P.exK[k].name}</option>`).join('')}</select><button class="btn" onclick="v100XStart()" title="在平面圖點 DXF 線，投影到中心線得逐樁偏距">🖱 平面點選</button><button class="btn" onclick="v100XLayerUI()" title="整個圖層一次轉成既有物">📚 依圖層</button>`; b.insertAdjacentElement('afterend', s); } } } catch (e) { } return r; };
}
