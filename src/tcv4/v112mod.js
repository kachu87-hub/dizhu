/* ===================== v11.2 =====================
   40a 防砂壩上游淤砂區：從填方扣除，另列貯砂量（壩卡片、土方表、數量總表；縱斷面另色）
   40b 滯洪沉砂池  40c 目標線（護岸貼 DXF 線）  37 崩塌地版面包
   =================================================== */
const V112 = { sedRef: null, sedMap: null, sedInfo: null, us: [] };
function v112St() { if (!state.v112) state.v112 = { sedOff: {}, ponds: [], tl: { L: null, R: null } }; const z = state.v112; z.sedOff = z.sedOff || {}; z.ponds = z.ponds || []; z.tl = z.tl || { L: null, R: null }; return z; }
function v112SedOn(st) { return !!st && !st.par && !v112St().sedOff[st.id]; }
/* 淤砂區：壩（含固床工）上游面往上游，連續「設計河床高於中心地面」的斷面；遇到別座結構物停止 */
function v112SedCalc() {
  const S = state.sections || [];
  if (V112.sedRef === S && V112.sedMap) return V112;
  const map = new Map(), info = {};
  let XR = []; try { XR = dzExclRanges(); } catch (e) { }
  (state.structs || []).filter(v112SedOn).forEach(st => {
    const r = XR.find(q => q.st === st), up = st.dir > 0 ? -1 : 1;   // dir>0：里程小側為上游
    const ub = r ? (up < 0 ? r.a : r.b) : st.sta;
    const C = S.filter(s => Number.isFinite(s.groundCenter) && Number.isFinite(s.desCenterZ) && (up < 0 ? s.sta <= ub + 0.05 : s.sta >= ub - 0.05))
      .sort((a, b) => Math.abs(a.sta - ub) - Math.abs(b.sta - ub));
    const L = [];
    for (const s of C) {
      const o = XR.find(q => q.st !== st && s.sta >= q.a - 1e-6 && s.sta <= q.b + 1e-6); if (o) break;   // 上一座結構物
      if (map.has(s)) break;
      const dep = s.desCenterZ - s.groundCenter > 0.01;
      if (dep) { L.push(s); continue; }
      if (!L.length && Math.abs(s.sta - ub) < 3) continue;   // 緊靠壩面若剛好未淤，往上再找一站
      break;
    }
    if (!L.length) return;
    L.forEach(s => map.set(s, st.id));
    const ss = L.map(s => s.sta);
    info[st.id] = { st, a: Math.min(...ss), b: Math.max(...ss), secs: L.slice().sort((p, q) => p.sta - q.sta), V: 0, A: 0 };
  });
  V112.sedRef = S; V112.sedMap = map; V112.sedInfo = info;
  return V112;
}
function v112SedVol() {   // 依土方表（平均斷面法）算各座貯砂量
  v112SedCalc(); try { dzEwRows(); } catch (e) { } return V112.sedInfo || {};
}
function v112SedTot() { const I = v112SedVol(); return Object.values(I).reduce((s, o) => s + (o.V || 0), 0); }

/* ---------- 斷面面積：河道填方（河床範圍）在淤砂區改列淤砂 ---------- */
function v112SedReset() {
  (state.sections || []).forEach(s => { const q = s._ew; if (q && q._v112) { q.f = q.f0; delete q._v112; } }); V112.sedRef = null;
}
function v112WrapSed() {
  const _sr = stRecalc; stRecalc = function () { const r = _sr.apply(this, arguments); v112SedReset(); return r; };
  const _sp = dzSecSplit; dzSecSplit = function (sec) {
    const q = _sp.apply(this, arguments); if (!q || q._v112) return q;
    q._v112 = 1; q.sd = 0; q.sid = null; q.f0 = q.f;
    try { const id = v112SedCalc().sedMap.get(sec); if (id) { q.sd = q.f; q.f = 0; q.sid = id; } } catch (e) { }
    return q;
  };
  const _rows = dzEwRows; dzEwRows = function () {
    const R = _rows.apply(this, arguments);
    try {
      const V = v112SedCalc(), I = V.sedInfo || {}; Object.values(I).forEach(o => { o.V = 0; o.A = 0; });
      const GX = typeof grdExclRanges === 'function' ? grdExclRanges() : [];
      const S = (state.sections || []).filter(s => Number.isFinite(s.cutArea) && Number.isFinite(s.fillArea));
      let cs = 0;
      R.forEach((r, i) => {
        const s = S[i], q = s ? dzSecSplit(s) : null; r.sd = q ? q.sd || 0 : 0; r.vs = 0;
        if (i > 0 && s) {
          const p = S[i - 1], pq = dzSecSplit(p), Lg = GX.length ? Math.min(r.L, dzExclLen(p.sta, s.sta, GX)) : 0, Le = Math.max(0, r.L - Lg);
          r.vs = ((pq.sd || 0) + (q.sd || 0)) / 2 * Le;
          const id = q.sid || pq.sid; if (id && I[id]) I[id].V += r.vs;
        }
        if (q && q.sid && I[q.sid]) I[q.sid].A = Math.max(I[q.sid].A, q.sd);
        cs += r.vs; r.cs = cs;
        if (q && q.sid && !r.ex) r.ex = '淤砂區（貯砂，不計填方）';
      });
    } catch (e) { console.error('v112 sed rows', e); }
    return R;
  };
  // 橫斷面文字：加淤砂面積
  const _tx = dzSecCFtxt; dzSecCFtxt = function (sec, u) { const t = _tx.apply(this, arguments); try { const q = dzSecSplit(sec); if (q.sd > 1e-6) return t + `  淤砂:${q.sd.toFixed(1)}${u}`; } catch (e) { } return t; };
}

/* ---------- 縱斷面著色（畫面＋DXF） ---------- */
const V112_SED_CSS = 'rgba(202,138,4,0.30)', V112_SED_LINE = '#ca8a04';
function v112SedPoly(o, minSta, maxSta) {
  const P = o.secs.filter(s => s.sta >= minSta - 1e-6 && s.sta <= maxSta + 1e-6); if (P.length < 1) return null;
  const st = o.st, ub = P.length ? null : null;
  const top = P.map(s => [s.sta, s.desCenterZ]), bot = P.map(s => [s.sta, s.groundCenter]).reverse();
  // 尖端：最遠一站往外延伸到設計線與地面交點（用下一站線性內插）
  return top.concat(bot);
}
function v112WrapProfile() {
  const _dp = stDrawProfile; stDrawProfile = function (sx, sy, minSta, maxSta) {
    try {
      const I = v112SedCalc().sedInfo || {};
      Object.values(I).forEach(o => {
        const pg = v112SedPoly(o, minSta, maxSta); if (!pg || pg.length < 3) return;
        ctx.save(); ctx.beginPath(); pg.forEach(([s, z], k) => { const X = sx(s), Y = sy(z); k ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); ctx.closePath();
        ctx.fillStyle = V112_SED_CSS; ctx.fill(); ctx.strokeStyle = V112_SED_LINE; ctx.lineWidth = 0.8; ctx.setLineDash([4, 3]); ctx.stroke(); ctx.setLineDash([]);
        // 點紋
        ctx.clip(); ctx.fillStyle = 'rgba(161,98,7,0.55)'; const xs = pg.map(p => sx(p[0])), ys = pg.map(p => sy(p[1]));
        const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
        if ((x1 - x0) * (y1 - y0) < 4e6) for (let y = y0, r = 0; y <= y1; y += 7, r++) for (let x = x0 + (r % 2) * 3.5; x <= x1; x += 7) ctx.fillRect(x, y, 1.2, 1.2);
        ctx.restore();
        const m = o.secs[Math.floor(o.secs.length / 2)];
        if (m && m.sta >= minSta && m.sta <= maxSta) { ctx.save(); ctx.font = 'bold 11px "Noto Sans TC"'; ctx.fillStyle = '#a16207'; ctx.textAlign = 'center'; ctx.fillText(`淤砂區 ${o.V > 0 ? Math.round(o.V).toLocaleString() + ' m³' : ''}`, sx(m.sta), sy(m.desCenterZ) - 6); ctx.restore(); }
      });
    } catch (e) { console.error('v112 sed draw', e); }
    return _dp.apply(this, arguments);
  };
  const _dx = stDxfProfile; stDxfProfile = function (D, X, Y, minSta, maxSta, th) {
    const r = _dx.apply(this, arguments);
    try {
      const I = v112SedVol();
      Object.values(I).forEach(o => {
        const pg = v112SedPoly(o, minSta, maxSta); if (!pg || pg.length < 3) return;
        D.poly(pg.map(([s, z]) => [X(s), Y(z)]), 'SED_ZONE', 42, 0, true, 'DASHED');
        o.secs.forEach(s => { if (s.sta >= minSta && s.sta <= maxSta && s.desCenterZ - s.groundCenter > 0.05) D.poly([[X(s.sta), Y(s.desCenterZ)], [X(s.sta), Y(s.groundCenter)]], 'SED_ZONE', 42); });
        const m = o.secs[Math.floor(o.secs.length / 2)];
        if (m) D.text(X(m.sta), Y(m.desCenterZ) + th * 0.6, th * 0.8, `淤砂區（${o.st.name}）貯砂量 ${o.V.toFixed(1)} m3`, 'SED_ZONE', 42);
      });
    } catch (e) { console.error('v112 sed dxf', e); }
    return r;
  };
}

/* ---------- 壩卡片、土方表、數量總表 ---------- */
function v112SedCardHTML(st) {
  if (!st || st.par) return '';
  const on = v112SedOn(st), I = on ? v112SedVol()[st.id] : null;
  const body = !on ? '<span style="color:var(--text-muted);">已關閉：上游填方照一般填方計</span>'
    : I ? `${formatStation(I.a)}～${formatStation(I.b)}（長 ${(I.b - I.a).toFixed(1)} m，${I.secs.length} 個斷面），最大斷面 ${I.A.toFixed(1)} m²，<b style="color:#a16207;">貯砂量 ${I.V.toFixed(1)} m³</b>（不計入填方）`
      : '<span style="color:var(--text-muted);">上游設計河床未高於地面，沒有淤砂區</span>';
  return `<label style="display:flex;gap:4px;align-items:center;" title="壩上游設計河床（淤砂後河床）與原地面之間是自然淤積，不是人工回填：從河道填方扣除，另列貯砂量"><input type="checkbox" ${on ? 'checked' : ''} onchange="v112SedSet(this.checked)"> <b style="color:#a16207;">淤砂區不計填方</b></label><div>${body}</div>`;
}
function v112SedSet(on) {
  const st = state.structs[state.structSel]; if (!st) return; pushUndoSnapshot();
  const Z = v112St(); if (on) delete Z.sedOff[st.id]; else Z.sedOff[st.id] = true;
  v112SedReset(); rebuildAlignmentAndSections();
  updateStatus(on ? `🟫 ${st.name} 上游淤砂區不計填方，另列貯砂量` : `${st.name} 上游淤砂區改回一般填方`);
}
function v112SedCard() {
  const el = document.getElementById('v112Sed'); if (!el) return; const st = state.structs[state.structSel];
  el.innerHTML = v112SedCardHTML(st); el.style.display = st && !st.par ? '' : 'none';
}
function v112WrapUI() {
  const _ud = stUpdDyn; stUpdDyn = function () { const r = _ud.apply(this, arguments); setTimeout(() => { try { v112SedCard(); } catch (e) { } }, 0); return r; };
  const _ew = dzEwUI; dzEwUI = function () {
    const r = _ew.apply(this, arguments);
    try {
      const box = document.getElementById('dzEwBox'), I = Object.values(v112SedVol()); if (box && I.length) {
        const d = document.createElement('div'); d.id = 'v112SedEw'; d.style.cssText = 'font-size:10.5px;color:#a16207;margin-top:3px;line-height:1.5;';
        d.innerHTML = '🟫 淤砂區（壩上游設計河床以下，自然淤積，已從河道填方扣除）：' + I.map(o => `${escAttr(o.st.name)} ${formatStation(o.a)}～${formatStation(o.b)} 貯砂量 <b>${o.V.toFixed(1)}</b> m³`).join('、');
        const k = box.querySelector('div > div:nth-child(2)'); (k && k.parentNode ? k.parentNode.insertBefore(d, k.nextSibling) : box.appendChild(d));
      }
    } catch (e) { console.error('v112 ewui', e); }
    return r;
  };
  const _sh = dzEwSheet; dzEwSheet = function () {
    const sh = _sh.apply(this, arguments); if (!sh) return sh;
    try { const I = Object.values(v112SedVol()); if (I.length) { const k = sh.rows.length - 1; sh.rows.splice(k, 0, [{ v: '　淤砂區（不計入河道填方，另列貯砂量）：' + I.map(o => `${o.st.name}（${formatStation(o.a)}～${formatStation(o.b)}）${o.V.toFixed(3)} m³`).join('、'), s: 6 }]); } } catch (e) { }
    return sh;
  };
  const _tb = ttBuild; ttBuild = function () {
    const B = _tb.apply(this, arguments);
    try {
      const I = Object.values(v112SedVol()); if (I.length && B && B.E) {
        I.forEach(o => B.E.push({ v: o.V, src: [{ n: o.st.name, v: o.V, k: '地形（全線橫斷面法）' }], kinds: new Set(['地形（全線橫斷面法）']), ord: 2, it: `貯砂量（${o.st.name} 上游淤砂區，不計入填方）`, u: 'm³', k: 'sd' }));
      }
    } catch (e) { console.error('v112 tt', e); }
    return B;
  };
}

/* ---------- 存檔／復原 ---------- */
function v112WrapProj() {
  const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); try { if (state.v112) o.data.v112 = JSON.parse(JSON.stringify(state.v112, (k, v) => k.startsWith('_') ? undefined : v)); } catch (e) { } return o; };
  const _ap = applyProject; applyProject = function (obj) { try { state.v112 = obj && obj.data && obj.data.v112 ? JSON.parse(JSON.stringify(obj.data.v112)) : null; V112.sedRef = null; } catch (e) { } return _ap.apply(this, arguments); };
  const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { const r = _pu.apply(this, arguments); V112.us.push(JSON.stringify(state.v112 || null, (k, v) => k && k[0] === '_' ? undefined : v)); if (V112.us.length > state.undoStack.length) V112.us.splice(0, V112.us.length - state.undoStack.length); return r; };
  const _un = undoLastAction; undoLastAction = function () { const had = state.undoStack.length > 0, z = had && V112.us.length ? V112.us.pop() : undefined; if (z !== undefined) { state.v112 = JSON.parse(z); V112.sedRef = null; } return _un.apply(this, arguments); };
}


/* =================== 40b 滯洪沉砂池 =================== */
function v112PdDef(i) { return { id: 'P' + Math.random().toString(36).slice(2, 7), name: '滯洪沉砂池' + i, pts: [], zb: null, zt: null, m: 1.5, cw: 1.0, mf: 1.5, perm: true, aEx: 0, aUn: 0, qs: null, vs: 0, open: true }; }
function v112PdNorm(o, i) { const d = v112PdDef(i + 1); o = Object.assign(d, o || {}); o.pts = (o.pts || []).map(p => [+p[0], +p[1]]); ['m', 'cw', 'mf', 'aEx', 'aUn', 'vs'].forEach(k => { o[k] = Math.max(0, +o[k] || 0); }); if (!(o.m > 0)) o.m = 1.5; return o; }
function v112PdDist(P, x, y) {   // 點到多邊形距離（內部＝0）
  let ins = false, d = Infinity;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const a = P[i], b = P[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) ins = !ins;
    const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)) : 0; d = Math.min(d, Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t));
  }
  return ins ? 0 : d;
}
function v112PdGz(x, y) { try { const r = dzZAt(x, y); if (r) return r.z; } catch (e) { } const z = sampleTINElevationRobust(x, y); return Number.isFinite(z) ? z : null; }
function v112PdCalc(p) {
  const P = p.pts; if (!P || P.length < 3) return null;
  const key = JSON.stringify([P, p.zb, p.zt, p.m, p.cw, p.mf, (state.triangles || []).length, (state.points || []).length]); if (p._k === key && p._r) return p._r;
  const xs = P.map(q => q[0]), ys = P.map(q => q[1]), A0 = dzPolyArea(P);
  let gb = []; P.forEach(q => { const z = v112PdGz(q[0], q[1]); if (z !== null) gb.push(z); });
  const cx = xs.reduce((a, b) => a + b, 0) / P.length, cy = ys.reduce((a, b) => a + b, 0) / P.length, gc = v112PdGz(cx, cy);
  const gMin = Math.min(...gb.concat(gc !== null ? [gc] : [])), gAvg = gb.length ? gb.reduce((a, b) => a + b, 0) / gb.length : gc;
  const zb = Number.isFinite(p.zb) && p.zb !== null ? +p.zb : +((Number.isFinite(gMin) ? gMin : 0) - 2).toFixed(2);
  const zt = Number.isFinite(p.zt) && p.zt !== null ? +p.zt : +(zb + 2).toFixed(2);
  const m = p.m, mf = p.mf || 1.5, cw = p.cw, dT = Math.max(0, (zt - zb) * m), R = dT + cw + Math.min(40, Math.max(3, (zt - (Number.isFinite(gMin) ? gMin : zt)) * mf + 3));
  const x0 = Math.min(...xs) - R, x1 = Math.max(...xs) + R, y0 = Math.min(...ys) - R, y1 = Math.max(...ys) + R;
  const h = Math.max(0.25, Math.sqrt((x1 - x0) * (y1 - y0) / 40000)), nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), a = h * h;
  let cut = 0, fill = 0, miss = 0, Afoot = 0; const D = [], cells = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + (i + 0.5) * h, y = y0 + (j + 0.5) * h, d = v112PdDist(P, x, y); if (d > R) continue;
    D.push(d); const g = v112PdGz(x, y);
    let zd = null;
    if (d <= dT) zd = zb + d / m;
    if (g === null) { if (d <= dT) miss++; continue; }
    let c = 0, f = 0;
    if (d <= dT) { if (g > zd) c = g - zd; else f = zd - g; }
    else if (g >= zt) { const zs = zb + d / m; if (g > zs) c = g - zs; }
    else { const zr = zt - Math.max(0, d - dT - cw) / mf; if (zr > g) f = zr - g; }
    cut += c * a; fill += f * a; if (c > 0.005 || f > 0.005 || d <= dT) { Afoot += a; cells.push([x, y, c > f ? 1 : f > 0.005 ? -1 : 0]); }
  }
  // 高程－容量表（池內：坡面 1:m 由池底向外）
  const tab = [], st = Math.max(0.1, Math.round((zt - zb) / 10 * 20) / 20 || 0.25), E = [];
  for (let e = zb; e < zt - 1e-6; e += st) E.push(+e.toFixed(3)); E.push(zt);
  E.forEach(e => { let V = 0, Ar = 0; const dm = (e - zb) * m; D.forEach(d => { if (d <= dm + 1e-9) { V += (e - zb - d / m) * a; Ar += a; } }); tab.push({ z: e, h: e - zb, A: Ar, V }); });
  const Vcap = tab[tab.length - 1].V;
  // 規範需求：第 92 條泥砂生產量下限（開挖整地 250、其他 30 m³/ha），第 93 條臨時 ×1.5；第 96 條滯洪 臨時 ×1.3、永久 ×1.1
  const qsMin = p.aEx * 250 + p.aUn * 30, Qs = Math.max(qsMin, +p.qs || 0), Vsed = Qs * (p.perm ? 1.0 : 1.5), Vdet = (+p.vs || 0) * (p.perm ? 1.1 : 1.3), Vreq = Vsed + Vdet;
  let zReq = null; if (Vreq > 0) { for (let i = 1; i < tab.length; i++) if (tab[i].V >= Vreq) { const u = tab[i - 1], w = tab[i]; zReq = u.z + (w.z - u.z) * (Vreq - u.V) / ((w.V - u.V) || 1); break; } }
  p._k = key; p._r = { zb, zt, dT, A0, h, cut, fill, miss, Afoot, tab, Vcap, qsMin, Qs, Vsed, Vdet, Vreq, zReq, ok: Vreq <= 0 ? null : Vcap >= Vreq, gAvg, cells };
  return p._r;
}
const V112PD = { sel: 0 };
function v112Pds() { return v112St().ponds; }
function v112PdAdd() { pushUndoSnapshot(); const L = v112Pds(); L.push(v112PdDef(L.length + 1)); V112PD.sel = L.length - 1; v112PdUI(); v112PdStart(V112PD.sel); }
function v112PdDel(i) { const L = v112Pds(), p = L[i]; if (!p || !confirm(`刪除「${p.name}」？`)) return; pushUndoSnapshot(); L.splice(i, 1); V112PD.sel = Math.max(0, Math.min(V112PD.sel, L.length - 1)); v112PdUI(); requestRedraw(); }
function v112PdSet(i, k, v) {
  const p = v112Pds()[i]; if (!p) return; pushUndoSnapshot();
  if (k === 'name') p.name = String(v || p.name); else if (k === 'perm') p.perm = v === true || v === 'true' || v === '1';
  else if (k === 'zb' || k === 'zt' || k === 'qs') { const x = parseFloat(v); p[k] = Number.isFinite(x) ? x : null; }
  else { const x = parseFloat(v); if (Number.isFinite(x) && x >= 0) p[k] = x; }
  p._k = null; v112PdUI(); requestRedraw();
}
function v112PdStart(i) {
  const p = v112Pds()[i]; if (!p) return; V112PD.sel = i; if (state.viewMode !== '2D') setViewMode('2D');
  setTool('PD_ZONE'); state.dzTool = { kind: 'pd', pid: p.id }; state.dzTmp = [];
  const t = document.getElementById('hudToolTip'); if (t) t.innerHTML = `🟦【${escAttr(p.name)}：池底範圍】左鍵依序點選池底頂點，右鍵／Enter／雙擊封閉；Backspace 退回；Esc 取消。`;
  updateStatus(`🟦 請在平面圖點選「${p.name}」池底範圍。`);
}
function v112PdFinish() {
  const P = state.dzTmp.slice(), p = v112Pds().find(q => state.dzTool && q.id === state.dzTool.pid);
  if (p && P.length >= 3) { pushUndoSnapshot(); p.pts = P; p._k = null; const r = v112PdCalc(p); updateStatus(`✅ ${p.name}：池底 ${P.length} 點、${r.A0.toFixed(1)} m²；池底 EL ${r.zb.toFixed(2)}、池頂 EL ${r.zt.toFixed(2)}，容量 ${r.Vcap.toFixed(1)} m³`); }
  else updateStatus('⚠ 池底範圍至少要 3 點。');
  state.dzTmp = []; setTool('PAN'); v112PdUI(); requestRedraw();
}
function v112PdUI() {
  const box = document.getElementById('v112PdBox'); if (!box) return; const L = v112Pds(), f2 = v => Number.isFinite(v) ? v.toFixed(2) : '—', f1 = v => Number.isFinite(v) ? v.toFixed(1) : '—';
  const badge = document.getElementById('v112PdBadge'); if (badge) badge.textContent = L.length + ' 座';
  const num = (i, k, v, st, w, ph) => `<input class="input-num" type="number" step="${st}" style="width:${w || 56}px;" value="${v === null || v === undefined ? '' : v}" placeholder="${ph || ''}" onchange="v112PdSet(${i},'${k}',this.value)">`;
  let h = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px;"><button class="btn primary" onclick="v112PdAdd()">＋ 新增滯洪沉砂池（畫池底範圍）</button></div>`;
  L.forEach((p, i) => {
    const r = v112PdCalc(p), sel = i === V112PD.sel;
    h += `<div style="border:1px solid var(--border-dim);border-radius:4px;padding:4px 6px;margin-top:4px;${sel ? 'background:rgba(14,116,144,.06);' : ''}" onclick="V112PD.sel=${i}">
      <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;"><input class="input-text" style="width:110px;" value="${escAttr(p.name)}" onchange="v112PdSet(${i},'name',this.value)">
        <button class="btn${state.activeTool === 'PD_ZONE' && sel ? ' active' : ''}" style="padding:0 6px;" onclick="event.stopPropagation();v112PdStart(${i})">✏ 池底範圍（${p.pts.length} 點）</button>
        <select class="input-text" onchange="v112PdSet(${i},'perm',this.value)"><option value="1"${p.perm ? ' selected' : ''}>永久性</option><option value="0"${p.perm ? '' : ' selected'}>臨時性</option></select>
        <button class="btn" style="padding:0 6px;color:#dc2626;" onclick="event.stopPropagation();v112PdDel(${i})">刪除</button></div>
      <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:2px 8px;margin-top:4px;font-size:11px;">
        <label>池底高 EL ${num(i, 'zb', p.zb, 0.1, 64, r ? r.zb.toFixed(2) : '')}</label><label>池頂（溢流）EL ${num(i, 'zt', p.zt, 0.1, 64, r ? r.zt.toFixed(2) : '')}</label>
        <label>內坡 1:${num(i, 'm', p.m, 0.1, 44)}</label><label>外坡（填方）1:${num(i, 'mf', p.mf, 0.1, 44)}</label>
        <label>池頂寬（填方堤）${num(i, 'cw', p.cw, 0.1, 44)} m</label><span></span>
        <label title="第 92 條：開挖整地部分每公頃泥砂生產量不得小於 250 m³">開挖整地面積 ${num(i, 'aEx', p.aEx, 0.01, 54)} ha</label>
        <label title="第 92 條：未開挖整地或已完成水土保持處理部分每公頃不得小於 30 m³">其他面積 ${num(i, 'aUn', p.aUn, 0.01, 54)} ha</label>
        <label title="USLE 等方法估算值；空白＝只用第 92 條下限">泥砂生產量（自填）${num(i, 'qs', p.qs, 1, 60, '空白')} m³</label>
        <label title="水文計算之滯洪量 Vs（第 96 條：永久 Vsd＝1.1Vs2、臨時 Vsd＝1.3Vs1）">滯洪量 Vs ${num(i, 'vs', p.vs, 1, 60)} m³</label></div>`;
    if (r) {
      const ok = r.ok === null ? '<span style="color:var(--text-muted);">未填集水面積／滯洪量，不檢核</span>' : r.ok ? `<b style="color:#15803d;">✓ 容量足夠</b>（需要水位 EL ${f2(r.zReq)}）` : `<b style="color:#dc2626;">✗ 容量不足</b>，差 ${f1(r.Vreq - r.Vcap)} m³`;
      h += `<div style="font-size:11px;line-height:1.6;margin-top:4px;">池底 ${f1(r.A0)} m²、深 ${f2(r.zt - r.zb)} m、坡面水平距 ${f2(r.dT)} m｜<b>容量 ${f1(r.Vcap)} m³</b>｜挖方 <b>${f1(r.cut)}</b> m³、填方 <b>${f1(r.fill)}</b> m³${r.miss ? `<span style="color:#c2410c;">（${r.miss} 格無地形，未計）</span>` : ''}<br>
        需求：沉砂 ${f1(r.Vsed)}（泥砂生產量 ${f1(r.Qs)}${p.perm ? '' : '×1.5'}）＋滯洪 ${f1(r.Vdet)}（Vs×${p.perm ? '1.1' : '1.3'}）＝<b>${f1(r.Vreq)}</b> m³　${ok}</div>
        <details style="font-size:11px;"><summary style="cursor:pointer;color:#0369a1;">高程－容量表（${r.tab.length} 列）</summary><table class="pt-table"><thead><tr><th>水位 EL</th><th>水深 m</th><th>水面積 m²</th><th>累積容量 m³</th></tr></thead><tbody>${r.tab.map(t => `<tr><td>${f2(t.z)}</td><td>${f2(t.h)}</td><td>${f1(t.A)}</td><td>${f1(t.V)}</td></tr>`).join('')}</tbody></table>
        <button class="btn" style="margin-top:3px;" onclick="v112PdCsv(${i})">📥 高程－容量表 CSV</button></details>`;
    }
    h += '</div>';
  });
  h += `<div style="font-size:10px;color:var(--text-muted);margin-top:5px;line-height:1.5;">平面畫池底範圍，池底向外以內坡 1:m 升到池頂高；地面高於池頂處邊坡續挖到地面，低於池頂處填築池頂寬＋外坡 1:n 到地面。容量＝池底到池頂（溢流）之間。檢核依水土保持技術規範第 92 條（泥砂生產量下限：開挖整地 250、其他 30 m³/ha）、第 93 條（臨時沉砂 ×1.5）、第 96 條（滯洪：永久 1.1Vs、臨時 1.3Vs）。</div>`;
  box.innerHTML = h;
}
function v112PdCsv(i) {
  const p = v112Pds()[i], r = p && v112PdCalc(p); if (!r) return;
  let c = '﻿水位EL,水深(m),水面積(m2),累積容量(m3)\n'; r.tab.forEach(t => { c += [t.z.toFixed(3), t.h.toFixed(3), t.A.toFixed(2), t.V.toFixed(2)].join(',') + '\n'; });
  c += `\n池底面積(m2),${r.A0.toFixed(2)}\n挖方(m3),${r.cut.toFixed(2)}\n填方(m3),${r.fill.toFixed(2)}\n需求容量(m3),${r.Vreq.toFixed(2)}\n`;
  downloadBlob(c, `${p.name}_高程容量表.csv`, 'text/csv;charset=utf-8;');
}
function v112PdOff(P, d) {   // 多邊形外擴 d（角點斜接，示意用）
  const n = P.length, A = dzPolyArea(P); let s = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } const sg = s > 0 ? -1 : 1;
  return P.map((p, i) => { const a = P[(i - 1 + n) % n], b = P[(i + 1) % n], u1 = [p[0] - a[0], p[1] - a[1]], u2 = [b[0] - p[0], b[1] - p[1]], l1 = Math.hypot(...u1) || 1, l2 = Math.hypot(...u2) || 1;
    const n1 = [sg * u1[1] / l1, -sg * u1[0] / l1], n2 = [sg * u2[1] / l2, -sg * u2[0] / l2], bx = n1[0] + n2[0], by = n1[1] + n2[1], bl = Math.hypot(bx, by) || 1, c = Math.max(0.3, (bx / bl) * n1[0] + (by / bl) * n1[1]), k = Math.min(3, 1 / c);
    return [p[0] + bx / bl * d * k, p[1] + by / bl * d * k]; });
}
function v112PdDrawPlan() {
  if (state.viewMode !== '2D') return; const L = v112Pds(); if (!L.length) return;
  const S = (x, y) => worldToScreen2D(x, y), path = (P) => { ctx.beginPath(); P.forEach((p, i) => { const s = S(p[0], p[1]); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.closePath(); };
  L.forEach((p, i) => {
    if (p.pts.length < 3) return; const r = v112PdCalc(p); ctx.save();
    if (r) { const T = v112PdOff(p.pts, r.dT); path(T); ctx.strokeStyle = '#0e7490'; ctx.lineWidth = 1; ctx.setLineDash([6, 3]); ctx.stroke(); ctx.setLineDash([]); }
    path(p.pts); ctx.fillStyle = 'rgba(56,189,248,0.28)'; ctx.fill(); ctx.strokeStyle = '#0284c7'; ctx.lineWidth = i === V112PD.sel ? 2.2 : 1.4; ctx.stroke();
    const cx = p.pts.reduce((a, q) => a + q[0], 0) / p.pts.length, cy = p.pts.reduce((a, q) => a + q[1], 0) / p.pts.length, s = S(cx, cy);
    ctx.font = 'bold 12px "Noto Sans TC"'; ctx.fillStyle = '#0369a1'; ctx.textAlign = 'center'; ctx.fillText(p.name, s.x, s.y - 4);
    if (r) { ctx.font = '11px "Noto Sans TC"'; ctx.fillText(`底 EL ${r.zb.toFixed(2)}／頂 EL ${r.zt.toFixed(2)}　V＝${r.Vcap.toFixed(0)} m³`, s.x, s.y + 11); }
    ctx.restore();
  });
}
function v112PdDxf(D) {
  v112Pds().forEach(p => {
    if (p.pts.length < 3) return; const r = v112PdCalc(p); if (!r) return;
    D.poly(p.pts, 'POND_BOTTOM', 5, r.zb, true); D.poly(v112PdOff(p.pts, r.dT), 'POND_TOP', 4, r.zt, true, 'DASHED');
    const cx = p.pts.reduce((a, q) => a + q[0], 0) / p.pts.length, cy = p.pts.reduce((a, q) => a + q[1], 0) / p.pts.length;
    D.text(cx, cy + 1.2, 1.0, p.name, 'POND_TEXT', 5); D.text(cx, cy - 0.4, 0.8, `底EL ${r.zb.toFixed(2)} 頂EL ${r.zt.toFixed(2)} V=${r.Vcap.toFixed(1)}m3 挖${r.cut.toFixed(1)} 填${r.fill.toFixed(1)}m3`, 'POND_TEXT', 5);
  });
}

/* =================== 40c 目標線：護岸貼 DXF 線 =================== */
const V112TL = { side: null, cache: new Map(), ck: '' };
function v112TlOn(sd) { const t = v112St().tl[sd]; return !!(t && t.on && t.pts && t.pts.length >= 2); }
function v112TlE(sd, s) {   // 中心線樁號 s 的法線與目標線交點距離（e，未扣內退）
  const t = v112St().tl[sd], key = JSON.stringify([t.pts.length, t.pts[0], (state.alignment || {}).endSta, (state.ips || []).length]);
  if (V112TL.ck !== key) { V112TL.ck = key; V112TL.cache.clear(); }
  const ck = sd + s.toFixed(3); if (V112TL.cache.has(ck)) return V112TL.cache.get(ck);
  let res = null; const g = getPointAndNormalAtStation(s);
  if (g) {
    const sg = sd === 'L' ? 1 : -1, dx = g.nx * sg, dy = g.ny * sg, P = t.pts;   // 偏距 o（左負右正）的點＝中心−n·o → 左側方向 +n
    let best = Infinity;
    for (let i = 1; i < P.length; i++) {
      const a = P[i - 1], b = P[i], ex = b[0] - a[0], ey = b[1] - a[1], den = dx * ey - dy * ex; if (Math.abs(den) < 1e-12) continue;
      const wx = a[0] - g.x, wy = a[1] - g.y, tt = (wx * ey - wy * ex) / den, u = (wx * dy - wy * dx) / den;
      if (u >= -1e-9 && u <= 1 + 1e-9 && tt > 0.05 && tt < best) best = tt;
    }
    if (best < 500) res = best;
  }
  V112TL.cache.set(ck, res); return res;
}
function v112TlStart(sd) {
  if (!(state.rawCadPolys || []).some(p => p.pts.length >= 2)) { alert('目前沒有已匯入的 DXF 線。請先在「匯入資料」開啟含現況河岸線／用地界的 DXF。'); return; }
  if (state.viewMode !== '2D') setViewMode('2D'); V112TL.side = sd; setTool('TL_PICK');
  updateStatus(`🎯 請在平面圖點選${sd === 'L' ? '左' : '右'}岸目標線（DXF 線）；Esc 取消。`);
}
function v112TlSet(sd, k, v) {
  const Z = v112St(); pushUndoSnapshot(); const t = Z.tl[sd] || (Z.tl[sd] = { pts: [], layer: '', inset: 0, on: false });
  if (k === 'on') t.on = !!v; else if (k === 'inset') { const x = parseFloat(v); t.inset = Number.isFinite(x) ? x : 0; } else if (k === 'clear') { Z.tl[sd] = null; }
  V112TL.ck = ''; rebuildAlignmentAndSections(); v112TlUI();
}
function v112TlUI() {
  const box = document.getElementById('v112TlBox'); if (!box) return; const Z = v112St();
  box.innerHTML = ['L', 'R'].map(sd => { const t = Z.tl[sd], n = (state.revs || []).filter(r => r.side === sd).length;
    return `<div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;font-size:11px;margin-top:3px;"><b style="width:30px;">${sd === 'L' ? '左岸' : '右岸'}</b>
      <button class="btn${state.activeTool === 'TL_PICK' && V112TL.side === sd ? ' active' : ''}" style="padding:0 6px;" onclick="v112TlStart('${sd}')">🎯 ${t && t.pts.length ? '重選' : '點選'} DXF 線</button>
      ${t && t.pts.length ? `<span style="color:var(--text-muted);">圖層 ${escAttr(t.layer || '0')}、${t.pts.length} 點</span>
      <label><input type="checkbox" ${t.on ? 'checked' : ''} onchange="v112TlSet('${sd}','on',this.checked)"> 套用（${n} 段護岸）</label>
      <label title="護岸河床邊緣自目標線往中心線內退的距離">內退 <input class="input-num" type="number" step="0.1" style="width:48px;" value="${t.inset || 0}" onchange="v112TlSet('${sd}','inset',this.value)"> m</label>
      <button class="btn" style="padding:0 6px;color:#dc2626;" onclick="v112TlSet('${sd}','clear')">清除</button>` : ''}</div>`; }).join('') +
    `<div style="font-size:10px;color:var(--text-muted);margin-top:4px;line-height:1.5;">選一條 DXF 線（現況河岸線、用地界）當目標，套用後該岸所有護岸逐斷面貼線：e＝中心線法線到目標線的距離－內退。目標線或中心線改動時自動重算；斷面法線碰不到目標線的樁號沿用原 e。關閉「套用」即回到原設定。</div>`;
}
function v112TlDraw() {
  if (state.viewMode !== '2D') return; const Z = v112St();
  ['L', 'R'].forEach(sd => { const t = Z.tl[sd]; if (!t || !t.pts || t.pts.length < 2) return; ctx.save(); ctx.strokeStyle = t.on ? '#e11d48' : 'rgba(225,29,72,0.45)'; ctx.lineWidth = 2; ctx.setLineDash([10, 4, 2, 4]);
    ctx.beginPath(); t.pts.forEach((p, i) => { const s = worldToScreen2D(p[0], p[1]); i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y); }); ctx.stroke(); ctx.restore(); });
}
function v112WrapPdTl() {
  if (typeof DZ_TOOLS !== 'undefined') ['PD_ZONE', 'TL_PICK'].forEach(t => { if (!DZ_TOOLS.includes(t)) DZ_TOOLS.push(t); });
  const _ck = dzClick; dzClick = function (w) { if (state.activeTool !== 'PD_ZONE') return _ck.apply(this, arguments); const q = state.dzTmp[state.dzTmp.length - 1]; if (!q || Math.hypot(q[0] - w.x, q[1] - w.y) * dzPxM() > 4) state.dzTmp.push([+w.x.toFixed(3), +w.y.toFixed(3)]); requestRedraw(); if (typeof axisOvDraw === 'function') axisOvDraw(); };
  const _fn = dzFinish; dzFinish = function () { if (state.activeTool !== 'PD_ZONE') return _fn.apply(this, arguments); v112PdFinish(); };
  ['dblclick', 'contextmenu'].forEach(ev => window.addEventListener(ev, e => { if (e.target && e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay') return; if (state.activeTool === 'PD_ZONE') { e.preventDefault(); e.stopImmediatePropagation(); v112PdFinish(); } }, true));
  window.addEventListener('mousedown', e => {
    if (state.activeTool !== 'TL_PICK' || state.viewMode !== '2D' || e.button !== 0) return; if (e.target && e.target.id !== 'cadCanvas' && e.target.id !== 'axisOverlay') return;
    e.preventDefault(); e.stopImmediatePropagation(); const rc = cadCanvas.getBoundingClientRect(), pl = dzNearPoly(e.clientX - rc.left, e.clientY - rc.top);
    if (!pl) { updateStatus('⚠ 游標附近沒有 DXF 線，請靠近線再點。'); return; }
    const sd = V112TL.side, Z = v112St(); pushUndoSnapshot(); const o = Z.tl[sd] || {}; Z.tl[sd] = { pts: pl.pts.map(p => [+p.x, +p.y]), layer: pl.layer || '', inset: o.inset || 0, on: true };
    setTool('PAN'); V112TL.ck = ''; rebuildAlignmentAndSections(); v112TlUI(); updateStatus(`🎯 ${sd === 'L' ? '左' : '右'}岸目標線：圖層 ${pl.layer || '0'}，${pl.pts.length} 點；該岸護岸已貼線。`);
  }, true);
  window.addEventListener('keydown', e => { if (state.activeTool === 'TL_PICK' && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); setTool('PAN'); v112TlUI(); updateStatus('已取消點選目標線。'); } }, true);
  { const _oa = dzOvActive; dzOvActive = function () { return state.activeTool === 'TL_PICK' || _oa.apply(this, arguments); };
    const _od = dzOvDraw; dzOvDraw = function (oc) { if (state.activeTool !== 'TL_PICK') return _od.apply(this, arguments); const m = AXOV_LAST; if (!m) return; const pl = dzNearPoly(m.x, m.y); if (!pl) return; oc.strokeStyle = '#ff00ff'; oc.lineWidth = 3; oc.beginPath(); pl.pts.forEach((p, i) => { const s = worldToScreen2D(p.x, p.y); i ? oc.lineTo(s.x, s.y) : oc.moveTo(s.x, s.y); }); oc.stroke(); }; }
  // 護岸 e：該岸目標線套用時逐斷面貼線
  const _er = rvERaw; rvERaw = function (rv, s, eDef) {
    if (rv && (rv.side === 'L' || rv.side === 'R') && v112TlOn(rv.side)) { const d = v112TlE(rv.side, s); if (d !== null) return Math.max(0.1, d - (+v112St().tl[rv.side].inset || 0)) + rvWiden(rv, s); }
    return _er.apply(this, arguments);
  };
  // 平面、DXF
  const _dp = rvDrawPlan; rvDrawPlan = function () { const r = _dp.apply(this, arguments); try { v112PdDrawPlan(); v112TlDraw(); } catch (e) { console.error('v112 plan', e); } return r; };
  const _xp = rvDxfPlan; rvDxfPlan = function (D) { const r = _xp.apply(this, arguments); try { v112PdDxf(D); const Z = v112St(); ['L', 'R'].forEach(sd => { const t = Z.tl[sd]; if (t && t.pts && t.pts.length >= 2) D.poly(t.pts, 'TARGET_LINE', 1, 0, false, 'DASHED'); }); } catch (e) { console.error('v112 dxf', e); } return r; };
  // 數量總表：沉砂池挖填
  const _tb = ttBuild; ttBuild = function () { const B = _tb.apply(this, arguments); try { v112Pds().forEach(p => { const r = v112PdCalc(p); if (!r || !B || !B.E) return;
    [['ex', r.cut, '開挖'], ['bf', r.fill, '填築']].forEach(([k, v, t]) => { if (v > 0) { B.E.push({ v, src: [{ n: p.name, v, k: '地形（池體網格法）' }], kinds: new Set(['地形（池體網格法）']), ord: k === 'ex' ? 0 : 1, it: `滯洪沉砂池${t}（${p.name}）`, u: 'm³', k }); if (k === 'ex') B.ex += v; else B.bf += v; } }); }); } catch (e) { console.error('v112 tt pd', e); } return B; };
}
function v112CardsUI() {
  const g = document.getElementById('grdCard'); if (g && !document.getElementById('v112PdCard')) {
    const c = document.createElement('div'); c.className = 'sec-card'; c.id = 'v112PdCard';
    c.innerHTML = `<details id="v112PdDet"><summary class="sec-title" style="cursor:pointer;"><span>🟦 滯洪沉砂池</span><span class="badge-pill" id="v112PdBadge">0 座</span></summary><div id="v112PdBox"></div></details>`;
    g.parentNode.insertBefore(c, g.nextSibling);
  }
  const rvc = document.getElementById('v112PdCard'); if (rvc && !document.getElementById('v112TlCard')) {
    const c = document.createElement('div'); c.className = 'sec-card'; c.id = 'v112TlCard';
    c.innerHTML = `<details id="v112TlDet"><summary class="sec-title" style="cursor:pointer;"><span>🎯 目標線（護岸貼 DXF 線）</span></summary><div id="v112TlBox"></div></details>`;
    rvc.parentNode.insertBefore(c, rvc.nextSibling);
  }
  v112PdUI(); v112TlUI();
}


/* =================== 37 崩塌地版面包 =================== */
const V112L = { hits: [], drag: null };
function v112Lz() { const Z = v112St(); Z.lbl = Z.lbl || {}; Z.lblMode = Z.lblMode || 'auto'; Z.net = Object.assign({ L: 3, tilt: 15, cab: 1.2 }, Z.net || {}); return Z; }
const V112_HP = [[45, 1.5], [-45, 1.5], [45, 1.5, -45], [0, 1.5], [90, 1.5], [45, 3, 0], [-45, 3, 90], [30, 2]];   // 填樣：角度、間距、第二組角度
function v112HatchSeg(P, ang, sp) {   // 多邊形內平行線段（world）
  const a = ang * Math.PI / 180, ux = Math.cos(a), uy = Math.sin(a), nx = -uy, ny = ux, out = [];
  const ds = P.map(p => p[0] * nx + p[1] * ny), d0 = Math.min(...ds), d1 = Math.max(...ds);
  for (let d = Math.ceil(d0 / sp) * sp; d <= d1; d += sp) {
    const X = [];
    for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], da = A[0] * nx + A[1] * ny - d, db = B[0] * nx + B[1] * ny - d; if ((da > 0) !== (db > 0)) { const t = da / (da - db), x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; X.push(x * ux + y * uy); } }
    X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) out.push([[X[i] * ux + d * nx, X[i] * uy + d * ny], [X[i + 1] * ux + d * nx, X[i + 1] * uy + d * ny]]);
  }
  return out;
}
function v112Hatch(P, k) { const h = V112_HP[k % V112_HP.length]; let L = v112HatchSeg(P, h[0], h[1]); if (h.length > 2) L = L.concat(v112HatchSeg(P, h[2], h[1])); return L; }
function v112AreaItems(c) { const o = []; slpItems(c).forEach((it, k) => { if (it.kind !== 'area') return; const r = slpCalc(c, it); if (r.ok) o.push({ it, r, k, zoneDef: it.geo === 'zone' && it.name === '整治區' }); }); return o; }
function v112Range(c) {   // 施工範圍：整治區；沒有就用面狀工項外包凸殼
  if ((c.zone || []).length > 2) return c.zone;
  const pts = []; v112AreaItems(c).forEach(a => a.r.P.forEach(p => pts.push(p))); if (pts.length < 3) return null;
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), lo = [], up = [];
  pts.forEach(p => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
  pts.slice().reverse().forEach(p => { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); });
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function v112LblText(c, it, r) { return `${it.code}區 ${it.name},${slpQtyText(it, r, true)}`; }
function v112LblPos(c, a, th) {   // → {x,y,lead:[x,y]|null}（world；th＝字高 m）
  const Z = v112Lz(), it = a.it, m = slpCentroid(a.r.P), cu = Z.lbl[it.id];
  if (cu && Number.isFinite(cu.x)) return { x: cu.x, y: cu.y, lead: m, man: true };
  const txt = v112LblText(c, it, a.r), w = txt.length * th * 0.95, xs = a.r.P.map(p => p[0]), ys = a.r.P.map(p => p[1]), bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
  const mode = Z.lblMode === 'auto' ? (w <= bw * 0.85 && th * 4 <= bh ? 'in' : 'out') : Z.lblMode;
  if (mode === 'in') return { x: m[0], y: m[1], lead: null };
  const R = v112Range(c) || a.r.P, cx = R.reduce((s, p) => s + p[0], 0) / R.length, cy = R.reduce((s, p) => s + p[1], 0) / R.length;
  let dx = m[0] - cx, dy = m[1] - cy, L = Math.hypot(dx, dy); if (L < 1e-6) { dx = 0; dy = 1; L = 1; } dx /= L; dy /= L;
  const rx = R.map(p => (p[0] - m[0]) * dx + (p[1] - m[1]) * dy), far = Math.max(0, ...rx) + th * 6;
  return { x: m[0] + dx * far + (dx >= 0 ? w / 2 : -w / 2), y: m[1] + dy * far, lead: m };
}
/* 平面（畫面）：施工範圍虛線、填樣、標註（可拖曳） */
function v112SlpPlan() {
  if (state.viewMode !== '2D' || !(state.dzCases || []).length) return; V112L.hits = [];
  const S = (x, y) => worldToScreen2D(x, y), pxm = dzPxM();
  state.dzCases.forEach(c => {
    const R = v112Range(c); if (R) { ctx.save(); ctx.beginPath(); R.forEach((p, i) => { const q = S(p[0], p[1]); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }); ctx.closePath(); ctx.strokeStyle = '#f43f5e'; ctx.lineWidth = 2.6; ctx.setLineDash([14, 6]); ctx.stroke(); ctx.restore(); }
    v112AreaItems(c).forEach(a => {
      if (a.zoneDef && a.it.k === 1) return; const col = SLP_COL[a.k % SLP_COL.length];
      ctx.save(); ctx.strokeStyle = col + 'aa'; ctx.lineWidth = 0.8; ctx.beginPath(); v112Hatch(a.r.P, a.k).forEach(([p, q]) => { const A = S(p[0], p[1]), B = S(q[0], q[1]); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); }); ctx.stroke(); ctx.restore();
      const th = 13 / Math.max(1e-6, pxm), L = v112LblPos(c, a, th), q = S(L.x, L.y), t = v112LblText(c, a.it, a.r);
      if (L.lead) { const m = S(L.lead[0], L.lead[1]); ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(q.x, q.y + 4); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(m.x, m.y, 2.5, 0, 7); ctx.fill(); ctx.restore(); }
      ctx.save(); ctx.font = 'bold 11px "Noto Sans TC"'; const w = ctx.measureText(t).width; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(7,10,15,0.9)'; ctx.strokeText(t, q.x, q.y); ctx.fillStyle = col; ctx.fillText(t, q.x, q.y);
      if (a.r.el) { const e = `EL=${Math.round(a.r.el.lo)}～${Math.round(a.r.el.hi)}m`; ctx.font = '10px "Noto Sans TC"'; ctx.strokeText(e, q.x, q.y + 12); ctx.fillText(e, q.x, q.y + 12); }
      ctx.restore(); V112L.hits.push({ id: a.it.id, x0: q.x - w / 2 - 3, x1: q.x + w / 2 + 3, y0: q.y - 12, y1: q.y + 14 });
    });
  });
}
function v112SlpDxf(D) {   // 全圖平面 DXF：施工範圍、填樣、標註（取代原區內文字）
  const th = 1.2;
  state.dzCases.forEach(c => {
    const R = v112Range(c); if (R) { D.poly(R, 'DZ_RANGE', 1, 0, true, 'DASHED'); D.poly(R.map(p => p), 'DZ_RANGE', 1, 0, true, 'DASHED');
      const top = R.reduce((a, p) => p[1] > a[1] ? p : a, R[0]); D.poly([[top[0], top[1]], [top[0] + 6, top[1] + 6], [top[0] + 16, top[1] + 6]], 'DZ_RANGE', 1); D.text(top[0] + 6.5, top[1] + 6.4, th, '施工範圍', 'DZ_RANGE', 1); }
    slpItems(c).forEach((it, k) => { const r = slpCalc(c, it); if (!r.ok) return; const col = [30, 3, 4, 6, 2, 1, 3, 4][k % 8];
      if (it.kind === 'area') { const a = { it, r, k, zoneDef: it.geo === 'zone' && it.name === '整治區' };
        if (!(a.zoneDef && it.k === 1)) { D.poly(r.P, 'DZ_ITEM', col, 0, true, 'DASHED'); v112Hatch(r.P, k).forEach(sg => D.poly(sg, `DZ_HATCH_${it.code}`, col)); }
        if (a.zoneDef && it.k === 1 && !r.el) return;
        const L = v112LblPos(c, a, th); if (L.lead) { D.poly([L.lead, [L.x, L.y - th * 0.3]], 'DZ_ITEM_TEXT', col); D.circle(L.lead[0], L.lead[1], th * 0.25, 'DZ_ITEM_TEXT', col); }
        D.text(L.x, L.y, th, `${it.code}區 ${it.name},${slpQtyText(it, r, true)}`, 'DZ_ITEM_TEXT', col, { align: 'c' }); if (r.el) D.text(L.x, L.y - th * 1.5, th * 0.85, `EL=${Math.round(r.el.lo)}~${Math.round(r.el.hi)}m`, 'DZ_ITEM_TEXT', col, { align: 'c' }); }
      else if (it.kind === 'line') { r.Ps.forEach(P => D.poly(P, 'DZ_ITEM', col)); const P = r.Ps[0], g = dzBlAt(P, dzPolyLen(P) / 2); D.text(g.x + g.nx * 3, g.y + g.ny * 3, 1.1, slpLabel(c, it, r, true).replace(/～/g, '~'), 'DZ_ITEM_TEXT', col, { align: 'c' }); }
      else { it.pts.forEach(p => D.poly([[p[0], p[1] + 1.2], [p[0] - 0.9, p[1] - 0.6], [p[0] + 0.9, p[1] - 0.6]], 'DZ_ITEM', col, 0, true)); if (it.pts.length) D.text(it.pts[0][0], it.pts[0][1] + 1.8, 1.0, `${it.name} ${r.q}座`, 'DZ_ITEM_TEXT', col, { align: 'c' }); } });
  });
}
function v112LblDrag() {
  const onCv = e => e.target && (e.target.id === 'cadCanvas' || e.target.id === 'axisOverlay');
  window.addEventListener('mousedown', e => {
    if (e.button !== 0 || state.viewMode !== '2D' || !onCv(e) || !['PAN', 'SELECT', undefined, null, ''].includes(state.activeTool)) return;
    const rc = cadCanvas.getBoundingClientRect(), x = e.clientX - rc.left, y = e.clientY - rc.top, h = V112L.hits.find(q => x >= q.x0 && x <= q.x1 && y >= q.y0 && y <= q.y1); if (!h) return;
    e.preventDefault(); e.stopImmediatePropagation(); pushUndoSnapshot(); V112L.drag = { id: h.id, x0: x, y0: y, moved: false };
  }, true);
  window.addEventListener('mousemove', e => { const d = V112L.drag; if (!d) return; e.preventDefault(); e.stopImmediatePropagation(); const rc = cadCanvas.getBoundingClientRect(), w = screenToWorld2D(e.clientX - rc.left, e.clientY - rc.top); v112Lz().lbl[d.id] = { x: +w.x.toFixed(2), y: +w.y.toFixed(2) }; d.moved = true; requestRedraw(); }, true);
  window.addEventListener('mouseup', e => { const d = V112L.drag; if (!d) return; V112L.drag = null; e.preventDefault(); e.stopImmediatePropagation(); if (!d.moved) { state.undoStack.pop(); V112.us.pop(); } else updateStatus('🏷 標註位置已移動（存檔會保留；工項卡「標註歸位」可還原）'); }, true);
}
function v112LblReset() { pushUndoSnapshot(); v112Lz().lbl = {}; requestRedraw(); updateStatus('🏷 標註已全部歸位'); }
function v112LblMode(v) { pushUndoSnapshot(); v112Lz().lblMode = v; requestRedraw(); }

/* 橫斷面／坡面剖面：工項符號 */
function v112SecHits(S, zAt) {   // S：剖面線平面折線；zAt(s)→地面高 → {area:[{s0,s1,..}], line:[{s,..}], els:[]}
  const out = { area: [], line: [], els: [] }, L = dzPolyLen(S); if (!(L > 0)) return out;
  (state.dzCases || []).forEach(c => slpItems(c).forEach((it, k) => { const r = slpCalc(c, it); if (!r.ok) return;
    if (it.kind === 'area') { if (it.geo === 'zone' && it.name === '整治區' && it.k === 1 && !r.el) return; const n = Math.max(20, Math.ceil(L / 0.5)); let a = null;
      for (let i = 0; i <= n; i++) { const s0 = L * i / n, g = dzBlAt(S, s0), inn = slpInPoly(r.P, g.x, g.y); if (inn && a === null) a = s0; if ((!inn || i === n) && a !== null) { const b = inn ? s0 : s0 - L / n; if (b - a > 0.3) out.area.push({ s0: a, s1: b, it, k, r }); a = null; } }
      if (r.el) out.els.push(Math.round(r.el.lo), Math.round(r.el.hi)); }
    else if (it.kind === 'line') r.Ps.forEach(P => dzPolyX(S, P).forEach(s0 => out.line.push({ s: s0, it, k, net: /防護網|落石/.test(it.name), rail: /護欄|柵/.test(it.name), old: /既有/.test(it.name) }))); }));
  out.els = [...new Set(out.els)].sort((a, b) => a - b); return out;
}
function v112NetGeo(s, zAt, up) {   // 防護網：柱腳 (s,z0)，柱頂、錨碇、網面（u＝上坡方向 ±1）
  const N = v112Lz().net, z0 = zAt(s), a = N.tilt * Math.PI / 180, top = [s - up * N.L * Math.sin(a), z0 + N.L * Math.cos(a)], an = s + up * N.L * N.cab, anc = [an, zAt(an)];
  return { base: [s, z0], top, anc, net: [top, [s - up * N.L * 0.45, zAt(s - up * N.L * 0.45)]] };
}
function v112SecDraw(H, zAt, P) {   // P：{seg(a,b,ly,col,w), txt(x,z,h,t,ly,col,al), u(m→畫面縮放用), mark(z)}
  const N = v112Lz().net;
  H.area.forEach(a => { const n = Math.max(2, Math.ceil((a.s1 - a.s0) / 0.5)), pts = []; for (let i = 0; i <= n; i++) { const s0 = a.s0 + (a.s1 - a.s0) * i / n; pts.push([s0, zAt(s0)]); }
    P.thick(pts, a.k); const m = pts[Math.floor(pts.length / 2)], zs = pts.map(q => q[1]); P.lead(m, `${a.it.name} EL=${Math.round(Math.min(...zs))}～${Math.round(Math.max(...zs))}`, a.k); });
  H.line.forEach(l => {
    const z0 = zAt(l.s); if (!Number.isFinite(z0)) return; const up = (zAt(l.s + 1) || z0) >= (zAt(l.s - 1) || z0) ? 1 : -1;
    if (l.net) { const G = v112NetGeo(l.s, zAt, up); P.seg(G.base, G.top, l.k, 2); P.seg(G.top, G.anc, l.k, 1); P.seg(G.net[0], G.net[1], l.k, 1, true); P.anchor(G.anc, l.k);
      P.lead(G.top, `${l.it.name} L＝${N.L}m`, l.k); if (P.dist) P.dist(l.s, `≒${Math.round(Math.abs(l.s - (P.s0 || 0)) * 10) * 10}`, z0, l.k); }
    else { const h = 1.0; P.seg([l.s, z0], [l.s, z0 + h], l.k, 2); P.seg([l.s - 0.25, z0 + h], [l.s + 0.25, z0 + h], l.k, 2); if (l.old) P.seg([l.s - 0.25, z0 + h * 0.2], [l.s + 0.25, z0 + h * 0.8], l.k, 1); P.lead([l.s, z0 + h], l.it.name, l.k); }
  });
  if (P.mark) H.els.forEach(z => P.mark(z));
}
function v112CenterSecS(sec) { const L = sec.readL, R = sec.readR; return { S: [[sec.lx, sec.ly], [sec.rx, sec.ry]], o: s => -L + s, s: o => o + L }; }
function v112WrapSec() {
  const ok = () => (state.dzCases || []).some(c => slpItems(c).some(it => it.kind !== 'point'));
  const _dc = rvDrawCross; rvDrawCross = function (sec, sx, sy, isLarge) {
    const r = _dc.apply(this, arguments); if (!ok()) return r;
    try { const C = v112CenterSecS(sec), zAt = s => secInterp(sec, C.o(s), 'groundZ'), H = v112SecHits(C.S, zAt); if (!H.area.length && !H.line.length) return r;
      const X = s => sx(C.o(s)), col = k => SLP_COL[k % SLP_COL.length];
      v112SecDraw(H, zAt, { s0: sec.readL,
        seg: (a, b, k, w, d) => { ctx.save(); ctx.strokeStyle = col(k); ctx.lineWidth = w * 1.2; if (d) ctx.setLineDash([3, 2]); ctx.beginPath(); ctx.moveTo(X(a[0]), sy(a[1])); ctx.lineTo(X(b[0]), sy(b[1])); ctx.stroke(); ctx.restore(); },
        thick: (pts, k) => { ctx.save(); ctx.strokeStyle = col(k); ctx.lineWidth = 5; ctx.globalAlpha = 0.6; ctx.beginPath(); pts.forEach(([s, z], i) => i ? ctx.lineTo(X(s), sy(z)) : ctx.moveTo(X(s), sy(z))); ctx.stroke(); ctx.restore(); },
        anchor: (p, k) => { ctx.save(); ctx.fillStyle = col(k); ctx.fillRect(X(p[0]) - 3, sy(p[1]) - 3, 6, 6); ctx.restore(); },
        lead: (p, t, k) => { const x = X(p[0]), y = sy(p[1]); ctx.save(); ctx.strokeStyle = col(k); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y - 22); ctx.lineTo(x + 26 + t.length * 11, y - 22); ctx.stroke(); ctx.font = '11px "Noto Sans TC"'; ctx.fillStyle = col(k); ctx.fillText(t, x + 22, y - 25); ctx.restore(); },
        dist: (s, t, z, k) => { ctx.save(); ctx.font = '10px "Noto Sans TC"'; ctx.fillStyle = col(k); ctx.textAlign = 'center'; ctx.fillText(t, (X(s) + sx(0)) / 2, sy(z) + 14); ctx.strokeStyle = col(k); ctx.lineWidth = 0.6; ctx.setLineDash([2, 2]); ctx.beginPath(); ctx.moveTo(X(s), sy(z) + 4); ctx.lineTo(sx(0), sy(z) + 4); ctx.stroke(); ctx.restore(); } });
    } catch (e) { console.error('v112 cross', e); }
    return r;
  };
  const _xc = rvDxfCross; rvDxfCross = function (D, sec, sx, sy, TH) {
    const r = _xc.apply(this, arguments); if (!ok()) return r;
    try { const C = v112CenterSecS(sec), zAt = s => secInterp(sec, C.o(s), 'groundZ'), H = v112SecHits(C.S, zAt); if (!H.area.length && !H.line.length) return r;
      const X = s => sx(C.o(s)), cl = k => [30, 3, 4, 6, 2, 1, 3, 4][k % 8], u = Math.abs(sx(1) - sx(0)) || 1;
      v112SecDraw(H, zAt, { s0: sec.readL,
        seg: (a, b, k, w, d) => D.poly([[X(a[0]), sy(a[1])], [X(b[0]), sy(b[1])]], 'SEC_SLP_ITEM', cl(k), 0, false, d ? 'DASHED' : undefined),
        thick: (pts, k) => { [0, 0.08, 0.16].forEach(dz => D.poly(pts.map(([s, z]) => [X(s), sy(z + dz)]), 'SEC_SLP_ITEM', cl(k))); },
        anchor: (p, k) => D.poly([[X(p[0]) - 0.15 * u, sy(p[1])], [X(p[0]) + 0.15 * u, sy(p[1])], [X(p[0]) + 0.15 * u, sy(p[1]) + 0.3 * u], [X(p[0]) - 0.15 * u, sy(p[1]) + 0.3 * u]], 'SEC_SLP_ITEM', cl(k), 0, true),
        lead: (p, t, k) => { const x = X(p[0]), y = sy(p[1]); D.poly([[x, y], [x + TH * 1.5, y + TH * 2], [x + TH * (2.5 + t.length), y + TH * 2]], 'SEC_SLP_TEXT', cl(k)); D.text(x + TH * 1.8, y + TH * 2.2, TH * 0.85, t, 'SEC_SLP_TEXT', cl(k)); },
        dist: (s, t, z, k) => D.text((X(s) + sx(0)) / 2, sy(z) - TH * 1.2, TH * 0.75, t, 'SEC_SLP_TEXT', cl(k), { align: 'c' }) });
    } catch (e) { console.error('v112 cross dxf', e); }
    return r;
  };
  // 坡面剖面（範例乙型）：工項段落粗線＋引線「工法 EL＝…」，右側高程分區標記
  dzDxfProfiles = function (D) {
    const bb = state.coreBounds || { maxX: 0, minY: 0 }; let ox = (bb.maxX || 0) + 80, oy = (bb.maxY || 0);
    state.dzCases.forEach(c => (c.secs || []).forEach(sec => { const P = dzProfData(c, sec), zs = P.G.map(q => q.z).filter(Number.isFinite); if (!zs.length) return; const z0 = Math.floor(Math.min(...zs)) - 2, X = v => ox + v, Y = z => oy + (z - z0);
      D.text(ox, Y(Math.max(...zs) + 4), 1.6, `${c.name}　坡面剖面 ${sec.name}（1:1）`, 'DZ_PROFILE', 4);
      let pts = []; P.G.forEach(q => { if (Number.isFinite(q.z)) pts.push([X(q.s), Y(q.z)]); else if (pts.length) { D.poly(pts, 'DZ_PROFILE', 7); pts = []; } }); if (pts.length > 1) D.poly(pts, 'DZ_PROFILE', 7);
      D.line(X(0), Y(z0), 0, X(P.L), Y(z0), 0, 'DZ_PROFILE', 8); for (let v = 0; v <= P.L + 1e-6; v += 10) D.text(X(v), Y(z0) - 1.2, 0.8, formatStation(v), 'DZ_TEXT', 8, { align: 'c' });
      P.W.forEach(w => { if (!Number.isFinite(w.z)) return; D.poly([[X(w.s) - 0.25, Y(w.z)], [X(w.s) + 0.25, Y(w.z)], [X(w.s) + 0.25, Y(w.z + w.H)], [X(w.s) - 0.25, Y(w.z + w.H)]], 'DZ_WALL', 1, 0, true); D.text(X(w.s) + 0.5, Y(w.z + w.H) + 0.3, 0.9, `${w.name} H=${dzF(w.H, 2)}m`, 'DZ_TEXT', 1); });
      try { const H = v112SecHits(sec.pts || [], P.zAt), cl = k => [30, 3, 4, 6, 2, 1, 3, 4][k % 8], xr = X(P.L) + 3; let lk = 0;
        v112SecDraw(H, P.zAt, {
          seg: (a, b, k, w, d) => D.poly([[X(a[0]), Y(a[1])], [X(b[0]), Y(b[1])]], 'DZ_SLP_ITEM', cl(k), 0, false, d ? 'DASHED' : undefined),
          thick: (pts, k) => [0, 0.15, 0.3].forEach(dz => D.poly(pts.map(([s, z]) => [X(s), Y(z + dz)]), 'DZ_SLP_ITEM', cl(k))),
          anchor: (p, k) => D.poly([[X(p[0]) - 0.2, Y(p[1])], [X(p[0]) + 0.2, Y(p[1])], [X(p[0]) + 0.2, Y(p[1]) + 0.4], [X(p[0]) - 0.2, Y(p[1]) + 0.4]], 'DZ_SLP_ITEM', cl(k), 0, true),
          lead: (p, t, k) => { const x = X(p[0]), y = Y(p[1]), dy = 4 + (lk++ % 3) * 2.2; D.poly([[x, y], [x + 2, y + dy], [x + 2.5 + t.length * 1.0, y + dy]], 'DZ_SLP_TEXT', cl(k)); D.text(x + 2.2, y + dy + 0.3, 0.9, t.replace(/～/g, '~'), 'DZ_SLP_TEXT', cl(k)); },
          mark: z => { D.line(xr, Y(z), 0, xr + 4, Y(z), 0, 'DZ_SLP_EL', 2); D.text(xr + 4.3, Y(z), 0.9, `EL=${z}`, 'DZ_SLP_EL', 2, { valign: 'm' }); } });
      } catch (e) { console.error('v112 dzprof', e); }
      oy -= (Math.max(...zs) - z0) + 12; }));
  };
}
/* 出圖包：以施工範圍取景、填樣圖例與註、護坡數量展開圖（C-08） */
function v112RangeBB() { let b = null; (state.dzCases || []).forEach(c => { const R = v112Range(c); if (!R) return; v112AreaItems(c).map(a => a.r.P).concat([R]).forEach(P => P.forEach(p => { b = b || { x0: p[0], y0: p[1], x1: p[0], y1: p[1] }; b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]); })); }); return b; }
function v112PkgWrap() {
  const _bb = lyPlanBB; lyPlanBB = function (PX, A, pad) {
    if (V112L.frame) { const b = v112RangeBB(); if (b) { const m = Math.max(b.x1 - b.x0, b.y1 - b.y0) * 0.12 + 10; return { x0: b.x0 - m, y0: b.y0 - m, x1: b.x1 + m, y1: b.y1 + m }; } }
    return _bb.apply(this, arguments);
  };
  const _fs = pkgFitScale; pkgFitScale = function (bb, fixed, U) {
    if (V112L.frame && !fixed) { for (const S of [400, 500, 1000]) { const f = _fs.call(this, bb, S, U); if (!f.over) return f; } }
    return _fs.apply(this, arguments);
  };
  const _ps = lyPlanSheet; lyPlanSheet = function (P) {
    V112L.frame = (P.planFrame || 'cl') === 'zone' && !!v112RangeBB();
    let s; try { s = _ps.apply(this, arguments); } finally { V112L.frame = false; }
    if (!s) return s;
    const items = []; (state.dzCases || []).forEach(c => v112AreaItems(c).forEach(a => { if (!(a.zoneDef && a.it.k === 1) && !items.some(q => q.it.name === a.it.name)) items.push(a); }));
    const hasR = (state.dzCases || []).some(c => v112Range(c)), note = String(P.planNote || '').trim();
    if (items.length || hasR || note) { const ex = s.extra; s.extra = (FD, FF) => { if (ex) ex(FD, FF); const pm = lyPM(FD, FF);
      if (items.length || hasR) { const x0 = 300, w1 = 22, rows = items.length + (hasR ? 1 : 0), yt = PKG_U.y0 + 30 + rows * 6;
        pm.T(x0, yt + 5, 3.2, '坡面工項圖例', {}, 'PKG_LEGEND'); pm.P([[x0, yt], [x0 + 95, yt], [x0 + 95, yt - rows * 6], [x0, yt - rows * 6]], 'PKG_LEGEND', true);
        let i = 0; if (hasR) { const y = yt - 3; pm.L(x0 + 3, y, x0 + 19, y, 'PKG_LEGEND', 'DASHED'); pm.L(x0 + 3, y + 0.4, x0 + 19, y + 0.4, 'PKG_LEGEND', 'DASHED'); pm.T(x0 + w1 + 2, y, 2.8, '施工範圍', { valign: 'm' }, 'PKG_LEGEND'); i = 1; }
        items.forEach(a => { const y1 = yt - i * 6 - 1, y0 = y1 - 4, R = [[x0 + 3, y0], [x0 + 19, y0], [x0 + 19, y1], [x0 + 3, y1]]; pm.P(R, 'PKG_LEGEND', true); v112Hatch(R, a.k).forEach(([p, q]) => pm.L(p[0], p[1], q[0], q[1], 'PKG_LEGEND'));
          pm.T(x0 + w1 + 2, (y0 + y1) / 2, 2.8, a.it.name, { valign: 'm' }, 'PKG_LEGEND'); i++; }); }
      if (note) { let y = PKG_U.y0 + 22; pm.T(124, y, 3.2, '註：', { valign: 't' }, 'PKG_NOTE'); lyWrap(note, 2.8, 160).forEach((t, k) => pm.T(132, y - k * 4.4, 2.8, t, { valign: 't' }, 'PKG_NOTE')); }
    }; }
    return s;
  };
  const _sh = pkgSheets; pkgSheets = function (P) {
    const out = _sh.apply(this, arguments);
    try { if (P.parts && P.parts.plan && P.devOn !== false) { const s = v112DevSheet(); if (s) { const k = out.findIndex(q => q.kind === 'plan'); out.splice(k >= 0 ? k + 1 : out.length, 0, s); } } } catch (e) { console.error('v112 dev', e); }
    return out;
  };
  const _rd = pkgRead; pkgRead = function () { _rd.apply(this, arguments); const el = id => document.getElementById(id); if (!state.pkg) return; if (el('pkgPlanFrame')) state.pkg.planFrame = el('pkgPlanFrame').value; if (el('pkgPlanNote')) state.pkg.planNote = el('pkgPlanNote').value; if (el('pkgDevOn')) state.pkg.devOn = el('pkgDevOn').checked; };
  const _dl = pkgDlg; pkgDlg = function (on) { const r = _dl.apply(this, arguments); try { v112PkgUI(); } catch (e) { console.error('v112 pkgui', e); } return r; };
}
function v112PkgUI() {
  const a = document.getElementById('pkgPlanS'); if (!a || document.getElementById('pkgPlanFrame')) return; const P = state.pkg || {};
  const d = document.createElement('div'); d.id = 'v112PkgOpt'; d.style.cssText = 'font-size:11px;margin:4px 0;display:flex;flex-direction:column;gap:3px;';
  d.innerHTML = `<label>全區平面取景 <select id="pkgPlanFrame" class="input-text"><option value="cl"${P.planFrame !== 'zone' ? ' selected' : ''}>以中心線為主體</option><option value="zone"${P.planFrame === 'zone' ? ' selected' : ''}>以施工範圍為主體（自動 1/400、1/500、1/1000）</option></select></label>
    <label><input type="checkbox" id="pkgDevOn"${P.devOn === false ? '' : ' checked'}> 護坡數量展開圖（三角網逐塊編號，崩塌地有面狀工項時）</label>
    <label>平面圖註（底部）<textarea id="pkgPlanNote" class="input-text" rows="2" style="width:100%;">${escAttr(P.planNote || '')}</textarea></label>`;
  const row = a.closest('div') || a.parentNode; row.parentNode.insertBefore(d, row.nextSibling);
}
function v112DevSheet() {   // 範例乙 C-08：三角網逐塊編號＋「海龍公式計算 ○區 Area＝…」
  const L = []; (state.dzCases || []).forEach(c => slpItems(c).forEach((it, k) => { if (it.kind !== 'area' || it.measure === 'plan') return; const r = slpCalc(c, it); if (r.ok && r.T && r.T.rows.length) L.push({ c, it, r, k }); }));
  if (!L.length) return null;
  const D = makeDXFWriter(); let b = null; const ext = p => { b = b || { x0: p[0], y0: p[1], x1: p[0], y1: p[1] }; b.x0 = Math.min(b.x0, p[0]); b.x1 = Math.max(b.x1, p[0]); b.y0 = Math.min(b.y0, p[1]); b.y1 = Math.max(b.y1, p[1]); };
  L.forEach(q => { const col = [30, 3, 4, 6, 2, 1, 3, 4][q.k % 8], T = q.r.T, many = T.rows.length > 600;
    D.poly(q.r.P, 'DEV_ZONE', col, 0, true); q.r.P.forEach(ext);
    T.rows.forEach(t => { D.poly(t.poly, 'DEV_TIN', 8, 0, true); if (!many) { const a = Math.sqrt(Math.max(0.01, t.A2cut || t.A2full || 1)); D.text(t.cx, t.cy, Math.max(0.15, Math.min(0.9, a * 0.28)), q.it.code + t.no, 'DEV_NO', col, { align: 'c', valign: 'm' }); } }); });
  if (!b) return null; const w = b.x1 - b.x0, h = b.y1 - b.y0, th = Math.max(0.8, Math.max(w, h) / 70); let y = b.y1 - th;
  const x = b.x1 + w * 0.08 + th * 2;
  D.text(x, y, th * 1.2, '三角網 TIN 面積計算如下所示：', 'DEV_TEXT', 7); y -= th * 2.2;
  L.forEach(q => { const A = q.r.T.A3, t = `海龍公式計算${q.it.name} ${q.it.code}區 Area＝${slpFmt(A)}${q.it.k !== 1 ? `，A＝${slpFmt(A)}×${q.it.k}＝${slpFmt(slpR2(slpR2(A) * q.it.k))}` : ''} m²（${q.r.T.rows.length} 塊${q.r.T.src === 'dem' ? '，DEM 格網' : ''}）`; D.text(x, y, th, t, 'DEV_TEXT', 7); y -= th * 1.8; });
  D.text(x, y - th, th * 0.8, '註：每塊三角形以三頂點三維座標算三邊斜距 a、b、c，A＝√[s(s−a)(s−b)(s−c)]；逐塊表見數量表 Excel「坡面三角網面積」。', 'DEV_TEXT', 8);
  const X = pkgParse(D.build()), bb = pkgBB(X.ents); if (!bb) return null; const f = pkgFitScale(bb, 0);
  return { kind: 'dz', title: '護坡數量展開圖', X, ents: X.ents, F: pkgFrameAt(bb, f.S), scale: pkgSc(f.S), unit: '公尺', warn: f.over ? '※ 內容超出圖框' : '' };
}
function v112SlpCardUI() {   // 崩塌地分頁：標註方式、防護網參數
  const box = document.getElementById('dzPanel'); if (!box || !box.querySelector('.slp-card')) return; if (box.querySelector('#v112SlpOpt')) return; const Z = v112Lz();
  const d = document.createElement('div'); d.id = 'v112SlpOpt'; d.style.cssText = 'font-size:11px;margin-top:6px;display:flex;flex-wrap:wrap;gap:6px;align-items:center;border-top:1px dashed var(--border-dim);padding-top:5px;';
  d.innerHTML = `<span>平面標註</span><select class="input-text" onchange="v112LblMode(this.value)"><option value="auto"${Z.lblMode === 'auto' ? ' selected' : ''}>自動（放得下區內文字，否則引線到外側）</option><option value="in"${Z.lblMode === 'in' ? ' selected' : ''}>區內文字</option><option value="out"${Z.lblMode === 'out' ? ' selected' : ''}>引線到圖外</option></select>
    <button class="btn" style="padding:0 6px;" onclick="v112LblReset()" title="平面圖上拖曳過的標註全部回到預設位置">標註歸位</button>
    <span title="橫斷面、坡面剖面上的落石防護網符號">防護網：柱高 L <input class="input-num" type="number" step="0.5" style="width:44px;" value="${Z.net.L}" onchange="v112NetSet('L',this.value)"> m、傾角 <input class="input-num" type="number" step="1" style="width:40px;" value="${Z.net.tilt}" onchange="v112NetSet('tilt',this.value)">°、拉索 <input class="input-num" type="number" step="0.1" style="width:40px;" value="${Z.net.cab}" onchange="v112NetSet('cab',this.value)">×L</span>`;
  box.querySelector('.slp-card').appendChild(d);
}
function v112NetSet(k, v) { const x = parseFloat(v); if (!Number.isFinite(x) || x < 0) return; pushUndoSnapshot(); v112Lz().net[k] = x; requestRedraw(); }
function v112WrapSlp() {
  slpDxfPlan = v112SlpDxf;
  const _sp = slpDrawPlan; slpDrawPlan = function () { const r = _sp.apply(this, arguments); try { v112SlpPlan(); } catch (e) { console.error('v112 slp plan', e); } return r; };
  const _pu = dzPanelUI; dzPanelUI = function () { const r = _pu.apply(this, arguments); try { v112SlpCardUI(); } catch (e) { } return r; };
  v112LblDrag();
}

window.addEventListener('load', () => {
  try { v112WrapSed(); } catch (e) { console.error('v112 sed', e); }
  try { v112WrapProfile(); } catch (e) { console.error('v112 prof', e); }
  try { v112WrapUI(); } catch (e) { console.error('v112 ui', e); }
  try { v112WrapProj(); } catch (e) { console.error('v112 proj', e); }
  try { v112WrapPdTl(); } catch (e) { console.error('v112 pdtl', e); }
  try { v112WrapSec(); } catch (e) { console.error('v112 sec', e); }
  try { v112PkgWrap(); } catch (e) { console.error('v112 pkg', e); }
  try { v112WrapSlp(); } catch (e) { console.error('v112 slp', e); }
  try { const _ap = applyProject; applyProject = function () { const r = _ap.apply(this, arguments); try { v112St().ponds = v112St().ponds.map(v112PdNorm); v112CardsUI(); } catch (e) { } return r; }; } catch (e) { }
  setTimeout(() => { try { v112CardsUI(); } catch (e) { console.error('v112 cards', e); } }, 200);
});
