/* ============================================================================
   v12.9：下一步 80、81、82
   80 護岸切開後跑到另一岸：「位置：自動／上邊坡／下邊坡」只用在擋土牆類；
      切開／拆開／複製出的新段沿用原段左右岸並改「手動」；自動換岸時狀態列＋健康檢查提示；
      健康檢查卡開著時，改完會重算
   81 起終點（或護岸端點所在）斷面有偏角時：護岸趾線／頂線／背線、收頭封牆接到斜斷面線；
      數量依新端點算；斜斷面的橫斷圖護岸位置換算成沿斜線距離 e/cosθ
   82 新放防砂壩／副壩／固床工寬度依該樁兩岸護岸（沒有護岸的一岸用河寬一半）：
      一般固床工全長＝溪床寬＋兩岸各嵌入 2 m；防砂壩／副壩溢洪口照預設，壩翼水平段加長到護岸牆腳外 2 m；
      原圖型式用原本的「依溪床寬」；兩岸不對稱時中心偏移；結構物卡加「📏 依溪床寬」鈕
   ============================================================================ */
const V129 = { ids: new Set(), loading: false, flips: [], cs: null, inRc: false, ends: new Map(), hcT: 0 };
function v129IsWall(rv) { try { return tcType(rv.type).cat === 'wall'; } catch (e) { return false; } }

/* ---------------- 80 位置自動只給擋土牆；新段改手動 ---------------- */
if (typeof v90ApplyRvPos === 'function') {
  const _ap90 = v90ApplyRvPos;
  v90ApplyRvPos = function (rv) {
    if (!rv || !rv.pos) return false;
    if (!v129IsWall(rv)) { rv.pos = ''; return false; }   // 溪流護岸不依地形換岸
    const was = rv.side, r = _ap90.apply(this, arguments);
    if (r && rv.side !== was) { rv._v129flip = { from: was, to: rv.side }; V129.flips.push(rv); }
    return r;
  };
}
function v129NewRevs() {   // 新出現（切開／拆開／複製）的段：帶著 pos 的一律改手動，連同來源段
  if (V129.loading) { (state.revs || []).forEach(r => V129.ids.add(r.id)); return; }
  const fresh = (state.revs || []).filter(r => r && !V129.ids.has(r.id));
  fresh.forEach(c => {
    if (c.pos) {
      (state.revs || []).forEach(o => { if (o !== c && V129.ids.has(o.id) && o.pos === c.pos && o.type === c.type) o.pos = ''; });
      c.pos = ''; V129.posMsg = true;
    }
    V129.ids.add(c.id);
  });
}
if (typeof rebuildAlignmentAndSections === 'function') {
  const _rb129 = rebuildAlignmentAndSections;
  rebuildAlignmentAndSections = function () {
    V129.flips = []; V129.posMsg = false;
    try { v129NewRevs(); } catch (e) { console.warn(e); }
    const r = _rb129.apply(this, arguments);
    try {
      if (V129.flips.length) updateStatus('🧱 位置：自動（依地形）→ ' + V129.flips.map(x => `「${rvName(x)}」改到${x.side === 'L' ? '左' : '右'}岸`).join('、') + '；若不是要這樣，請把該段的位置改「手動」。');
      else if (V129.posMsg) setTimeout(() => { try { const el = document.getElementById('statusMsg') || document.getElementById('cmdMsg'); updateStatus((el ? el.textContent + '　' : '') + '（新段沿用原段左右岸，位置改為手動）'); } catch (e) { } }, 0);
    } catch (e) { }
    try { if (document.getElementById('v128Hc') && typeof v128Health === 'function') { clearTimeout(V129.hcT); const why = (V128.hcLast && V128.hcLast.why) || 'load'; V129.hcT = setTimeout(() => { try { if (document.getElementById('v128Hc')) v128Health(why); } catch (e) { } }, 700); } } catch (e) { }
    return r;
  };
}
if (typeof applyProject === 'function') {
  const _apj129 = applyProject;
  applyProject = function () {
    V129.loading = true; let r;
    try { r = _apj129.apply(this, arguments); } finally { V129.loading = false; }
    try {
      let n = 0; (state.revs || []).forEach(rv => { V129.ids.add(rv.id); if (rv.pos && !v129IsWall(rv)) { rv.pos = ''; n++; } });
      if (n) { RV_SIG = ''; try { rvRenderUI(); } catch (e) { } }
    } catch (e) { console.warn(e); }
    return r;
  };
}
if (typeof rvRenderUI === 'function') {
  const _rvr129 = rvRenderUI;
  rvRenderUI = function () {
    const r = _rvr129.apply(this, arguments);
    try {
      const rv = state.revs[state.rvSel];
      document.querySelectorAll('.v90pos').forEach(s => {
        if (!rv || !v129IsWall(rv)) { s.remove(); return; }
        const T = { manual: '位置：手動', auto: '位置：自動（上邊坡）', up: '位置：上邊坡', dn: '位置：下邊坡' };
        [...s.options].forEach(o => { if (T[o.value]) o.textContent = T[o.value]; });
      });
    } catch (e) { }
    return r;
  };
}
if (typeof v128HcItems === 'function') {
  const _hc129 = v128HcItems;
  v128HcItems = function () {
    const out = _hc129.apply(this, arguments);
    try {
      (state.revs || []).forEach((rv, i) => {
        const f = rv._v129flip; if (!f || rv.side !== f.to || !rv.pos) return;
        out.push({ sev: 'warn', cat: '護岸', obj: rvName(rv), msg: `位置設為依地形自動，已從${f.from === 'L' ? '左' : '右'}岸改到${f.to === 'L' ? '左' : '右'}岸；若不是要這樣，請到專頁把位置改「手動」`, go: { tab: 'tab-earth', card: 'rvCard', sel: () => rvSel(i), view: '2D' }, hc: true });
      });
    } catch (e) { }
    return out;
  };
}

/* ---------------- 81 斜斷面端點 ---------------- */
function v129Th(s) { try { const v = secRotOf(s); return Math.abs(v) > 0.05 ? v : 0; } catch (e) { return 0; } }
function v129FreeEnds(rv) {   // 自由端（非接壩）且該樁斷面有偏角 → [{s, at:0|1, th}]
  const al = state.alignment, P = rvPiecesInfo(rv), out = []; if (!P.length || !al.segments || !al.segments.length) return out;
  const f = P[0], l = P[P.length - 1];
  if (!f.ja) { const s = Math.max(f.a, al.startSta), th = v129Th(s); if (th) out.push({ s, at: 0, th }); }
  if (!l.jb) { const s = Math.min(l.b, al.endSta), th = v129Th(s); if (th) out.push({ s, at: 1, th }); }
  return out;
}
function v129Line(s) {   // 斜斷面線：中心線點＋旋轉後法線
  const g = getPointAndNormalAtStation(s); if (!g) return null; const r = secRotGeom(g, s);
  return { cx: g.x, cy: g.y, nx: r.nx, ny: r.ny, tx: g.tx, ty: g.ty };
}
function v129F(L, p) { return L.nx * (p[1] - L.cy) - L.ny * (p[0] - L.cx); }
function v129U(L, p, d) { const den = L.nx * d[1] - L.ny * d[0]; if (Math.abs(den) < 1e-6) return null; return -v129F(L, p) / den; }
function v129Cut(pts, L, atStart) {   // 線的端點延伸／截短到斜斷面線
  if (!pts || pts.length < 2) return pts;
  const q = atStart ? pts.slice() : pts.slice().reverse(), P0 = q[0], P1 = q[1];
  let dx = P0[0] - P1[0], dy = P0[1] - P1[1]; const n = Math.hypot(dx, dy); if (n < 1e-9) return pts; dx /= n; dy /= n;
  const u = v129U(L, P0, [dx, dy]); if (u === null || Math.abs(u) > 80) return pts;
  if (u >= 0) q.unshift([P0[0] + dx * u, P0[1] + dy * u]);
  else {
    const sg = Math.sign(v129F(L, P0)); if (!sg) return pts;
    while (q.length > 2 && Math.sign(v129F(L, q[1])) === sg) q.shift();
    const f0 = v129F(L, q[0]), f1 = v129F(L, q[1]); if (Math.sign(f1) === sg || Math.abs(f0 - f1) < 1e-12) return atStart ? q : q.reverse();
    const t = f0 / (f0 - f1); q[0] = [q[0][0] + (q[1][0] - q[0][0]) * t, q[0][1] + (q[1][1] - q[0][1]) * t];
  }
  return atStart ? q : q.reverse();
}
if (typeof rvPlanLines === 'function') {
  const _pl129 = rvPlanLines;
  rvPlanLines = function (rv, step) {
    const o = _pl129.apply(this, arguments);
    try {
      if (!o || !o.pieces || !o.pieces.length) return o;
      const E = v129FreeEnds(rv); if (!E.length) return o;
      E.forEach(en => {
        const L = v129Line(en.s); if (!L) return;
        const pc = en.at ? o.pieces[o.pieces.length - 1] : o.pieces[0]; if (Math.abs((en.at ? pc.b : pc.a) - en.s) > 0.05) return;
        ['toe', 'top', 'back'].forEach(k => { pc[k] = v129Cut(pc[k], L, !en.at); });
        // 收頭封牆：依 rvWings 順序找到此端的封牆，沿其外伸方向剪切到斜線上
        const eD = rvEDefAt(o.pieces[0].a); let wi = 0;
        rvWings(rv).forEach(w => {
          const C = rvCapGeo(rvAt(rv, w.s, eD), rv.p); if (!C) return; const Q = o.wings[wi++]; if (!Q || Math.abs(w.s - en.s) > 0.05) return;
          let dx = Q[2][0] - Q[1][0], dy = Q[2][1] - Q[1][1]; const n = Math.hypot(dx, dy); if (n < 1e-9) { dx = L.tx; dy = L.ty; } else { dx /= n; dy /= n; }
          const uA = v129U(L, Q[0], [dx, dy]), uB = v129U(L, Q[1], [dx, dy]); if (uA === null || uB === null) return;
          const sh = (p, u) => [p[0] + dx * u, p[1] + dy * u];
          Q[0] = sh(Q[0], uA); Q[1] = sh(Q[1], uB); Q[2] = sh(Q[2], uB); Q[3] = sh(Q[3], uA);
        });
      });
    } catch (e) { console.warn('v129 rvPlanLines', e); }
    return o;
  };
}
function v129EndDL(rv, en) {   // 趾線在此端的延伸量（＋延長、－縮短）
  const L = v129Line(en.s); if (!L) return 0;
  const g = getPointAndNormalAtStation(en.s), sg = rvSg(rv), e = rvAt(rv, en.s, rvEDefAt(en.s)).e, P = [g.x - g.nx * sg * e, g.y - g.ny * sg * e];
  const d = en.at ? [g.tx, g.ty] : [-g.tx, -g.ty], u = v129U(L, P, d); return u === null || Math.abs(u) > 80 ? 0 : u;
}
if (typeof rvLen === 'function') {
  const _len129 = rvLen;
  rvLen = function (rv, sA, sB, eA, eB) {
    const r = _len129.apply(this, arguments);
    try {
      if (!V129.inRc || !r || !(r.len > 0)) return r;
      let E = V129.ends.get(rv); if (!E) { E = v129FreeEnds(rv).map(en => Object.assign(en, { dl: v129EndDL(rv, en) })); V129.ends.set(rv, E); }
      let add = 0; E.forEach(en => { if (!en.at && Math.abs(Math.min(sA, sB) - en.s) < 0.03) add += en.dl; if (en.at && Math.abs(Math.max(sA, sB) - en.s) < 0.03) add += en.dl; });
      if (add) return Object.assign({}, r, { len: Math.max(r.len * 0.1, r.len + add) });
    } catch (e) { }
    return r;
  };
}
if (typeof rvRecalc === 'function') {
  const _rc129 = rvRecalc;
  rvRecalc = function () { V129.inRc = true; V129.ends = new Map(); try { return _rc129.apply(this, arguments); } finally { V129.inRc = false; } };
}
/* 斜斷面：護岸在斷面上的位置＝沿斜線距離 e/cosθ */
if (typeof rvAt === 'function') {
  const _at129 = rvAt;
  rvAt = function (rv, s) {
    const R = _at129.apply(this, arguments);
    const c = V129.cs; if (!c || !R || !c.rot || Math.abs(s - c.sta) > 1e-3) return R;
    const k = Math.cos(Math.min(60, Math.abs(c.rot)) * Math.PI / 180); if (k > 0.9999) return R;
    return Object.assign({}, R, { e: R.e / k });
  };
}
function v129CS(f, i) { return function () { const sec = arguments[i], o = V129.cs; V129.cs = sec && sec.rot ? sec : null; try { return f.apply(this, arguments); } finally { V129.cs = o; } }; }
if (typeof rvSecQ === 'function') rvSecQ = v129CS(rvSecQ, 0);
if (typeof rvDrawCross === 'function') rvDrawCross = v129CS(rvDrawCross, 0);
if (typeof rvDxfCross === 'function') rvDxfCross = v129CS(rvDxfCross, 1);

/* ---------------- 82 新放結構物寬度依護岸／河寬 ---------------- */
function v129Bed(s) {   // 該樁溪床：每岸取有效護岸（同岸重疊取起點較後者；忽略結構物截斷），沒有就用設計河寬一半
  let W = null;
  try { const S = state.sections || []; let b = null, d = 1e9; S.forEach(x => { const k = Math.abs(x.sta - s); if (k < d && x.params && x.params.W > 0) { d = k; b = x; } }); if (b) W = b.params.W; } catch (e) { }
  if (!(W > 0)) { const v = parseFloat((document.getElementById('desWidth') || {}).value); W = v > 0 ? v : 8; }
  const one = side => {
    let best = null;
    (state.revs || []).forEach((r, i) => { if (r.side !== side || r.ign) return; const L = rvLim(r); if (s < L.a - 1e-6 || s > L.b + 1e-6) return; if (!best || L.a >= best.a - 1e-9) best = { r, a: L.a }; });
    if (!best) return { e: W / 2, src: '河寬' };
    const e = rvAt(best.r, s, rvEDefAt(s)).e; return Number.isFinite(e) && e > 0 ? { e, src: rvName(best.r) } : { e: W / 2, src: '河寬' };
  };
  const L = one('L'), R = one('R');
  return { eL: L.e, eR: R.e, B: L.e + R.e, c: (R.e - L.e) / 2, srcL: L.src, srcR: R.src, W };
}
if (typeof sltBedW === 'function') { sltBedW = function (st) { try { return v129Bed(st.sta).B; } catch (e) { return null; } }; }
function v129FitSt(st, quiet) {
  if (!st || st.par) return null;
  const b = v129Bed(st.sta), r2 = x => Math.round(x * 100) / 100; let how = '';
  st.p.off = r2((st.dir || 1) * b.c);
  if (typeof sltOn === 'function' && sltOn(st)) {
    const T = SLT[st.sty] || {}, sel = state.structSel, pu = pushUndoSnapshot;
    if (T.wKey || T.fit) { try { state.structSel = state.structs.indexOf(st); pushUndoSnapshot = function () { }; sltFitW(); } catch (e) { console.warn(e); } finally { pushUndoSnapshot = pu; state.structSel = sel; } how = '原圖型式依溪床寬'; }
    else how = '此型式寬度固定，只置中';
  } else if (st.type === 'sill') { st.p.w = r2(b.B + 4); how = `全長 ${rvF(st.p.w)} m（溪床寬＋兩岸各嵌入 2 m）`; }
  else {
    const wh = st.p.w / 2, need = [];
    ['L', 'R'].forEach(sd => { if (st.eq && sd === 'R') return; const w = st.w[sd], e = stEff(st, sd), want = r2(b.B / 2 + 2 - wh - (e.r1 || 0)); if (want > (w.r2 || 0)) { w.r2 = want; need.push(sd === 'L' ? '左' : '右'); } });
    how = `溢洪口寬照預設 ${rvF(st.p.w)} m` + (need.length ? `，壩翼水平段加長到護岸牆腳外 2 m（${need.join('、')}翼 r2）` : '，壩翼已到護岸');
  }
  ST_SIG = ''; try { st._it = 0; } catch (e) { }
  rebuildAlignmentAndSections();
  const msg = `📏 ${st.name}：依 ${formatStation(st.sta)} 溪床寬 ${rvF(b.B)} m（左 ${b.srcL} ${rvF(b.eL)}／右 ${b.srcR} ${rvF(b.eR)}）→ ${how}` + (Math.abs(st.p.off) > 0.005 ? `；中心偏移 ${rvF(st.p.off)} m` : '') + '。';
  if (!quiet) updateStatus(msg); else setTimeout(() => updateStatus(msg), 0);
  return b;
}
function v129FitBtn() { const st = state.structs[state.structSel]; if (!st) return; pushUndoSnapshot(); v129FitSt(st); try { stRenderUI(); } catch (e) { } }
function v129FitOn() { try { return localStorage.getItem('dizhu.v129fit') !== '0'; } catch (e) { return true; } }
if (typeof stAdd === 'function') {
  const _sa129 = stAdd;
  stAdd = function () {
    const n0 = state.structs.length, r = _sa129.apply(this, arguments);
    try { const st = state.structs[state.structSel]; if (v129FitOn() && st && state.structs.length > n0 && !st.par) v129FitSt(st, true); } catch (e) { console.warn('v129 stAdd', e); }
    return r;
  };
}
/* 81：端點小方塊也畫在斜斷面線上 */
if (typeof rvHandlePt === 'function') {
  const _hp129 = rvHandlePt;
  rvHandlePt = function (rv, wh) {
    const hp = _hp129.apply(this, arguments);
    try {
      if (!hp) return hp; const en = v129FreeEnds(rv).find(x => x.at === (wh === 's1' ? 1 : 0)); if (!en) return hp;
      const L = v129Line(en.s); if (!L) return hp; const d = en.at ? [L.tx, L.ty] : [-L.tx, -L.ty], u = v129U(L, [hp.x, hp.y], d);
      if (u === null || Math.abs(u) > 80) return hp; return Object.assign({}, hp, { x: hp.x + d[0] * u, y: hp.y + d[1] * u });
    } catch (e) { return hp; }
  };
}
