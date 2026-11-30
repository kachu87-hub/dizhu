/* ============================================================================
   v9.0 整合版（v90mod.js，接在模組鏈最後）
   A 小改與缺陷：設計寬 0 的讀值（v90Num）、平面樁號抽稀、圖例依內容、IP 表限制在畫面內、
     全圖 DXF 補視圖（VPORT）、樁號反轉（整套換算）
   B 鋪面區間、既有物、擋土牆位置、縱斷貼地等見後續段落
   ============================================================================ */
const V90 = { rev: 0 };
function v90Num(id, d) { const e = document.getElementById(id), v = e ? parseFloat(e.value) : NaN; return Number.isFinite(v) && v >= 0 ? v : d; }
const v90Fin = x => x !== null && x !== undefined && x !== '' && Number.isFinite(+x);

/* ---------- A1 平面樁號標籤抽稀（只影響畫面） ---------- */
function v90Interval(minPx) {   // 依目前縮放挑「整樁間隔」：間隔 × 像素/公尺 ≥ minPx
  const sc = (state.cam2D && state.cam2D.scale) || 1, T = state.textScale || 1, need = minPx * T;
  const L = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000];
  return L.find(v => v * sc >= need) || L[L.length - 1];
}
function v90IsCustom(sec) { return (state.customStations || []).some(c => Math.abs((typeof c === "number" ? c : c.s) - sec.sta) < 0.005); }
function v90OnGrid(sta, I) { const q = sta / I; return Math.abs(q - Math.round(q)) < 1e-4; }
function v90KeepLine(sec, isSel) {   // 整樁剖線：縮小時只畫整除間隔者；具名樁與選取樁永遠畫
  if (isSel || sec.ptName || v90IsCustom(sec)) return true;
  if (v90Interval(7) <= 1) return true;
  return v90OnGrid(sec.sta, v90Interval(7));
}
function v90Thin(items) {
  if (!items || items.length < 2) return items;
  const T = state.textScale || 1, minPx = 44 * T, I = v90Interval(46);
  const keep = [], pts = [];
  const far = it => pts.every(p => Math.hypot(p.x - it.pc.x, p.y - it.pc.y) >= minPx);
  const sorted = items.slice().sort((a, b) => b.prio - a.prio || a.sec.sta - b.sec.sta);
  sorted.forEach(it => {
    const named = it.isSel || it.sec.ptName || v90IsCustom(it.sec);
    if (it.isSel) { keep.push(it); pts.push(it.pc); return; }
    if (!named && !v90OnGrid(it.sec.sta, I)) return;
    if (!it.sec.ptName && !v90IsCustom(it.sec) && !far(it)) return;
    keep.push(it); pts.push(it.pc);
  });
  return keep;
}
if (typeof drawStationLabels === 'function') { const _dsl = drawStationLabels; drawStationLabels = function (items) { return _dsl.call(this, v90Thin(items)); }; }

/* ---------- A2 圖例依內容 ---------- */
function v90Legend() {
  const lg = document.getElementById('hudLegend'); if (!lg) return;
  [...lg.querySelectorAll('.legend-row')].forEach(r => {
    if (r.dataset.lgk) return; const t = r.textContent;
    r.dataset.lgk = /中心線/.test(t) ? 'cl' : /平行邊線|路寬/.test(t) ? 'edge' : /IP 切線/.test(t) ? 'ip' : /BC\/MC/.test(t) ? 'curve' : /DXF/.test(t) ? 'dxf' : /背側/.test(t) ? 'rvback' : /水側趾線|岸頂/.test(t) ? 'rv' : /選取中的護岸/.test(t) ? 'rvsel' : 'x';
  });
  const has = {
    cl: state.alignment && state.alignment.segments && state.alignment.segments.length > 0,
    edge: !!document.getElementById('lyrRoadEdge') && document.getElementById('lyrRoadEdge').checked && v90Num('corridorWidth', 14) > 0.2,
    ip: (state.axisNodes || []).length >= 2,
    curve: (state.sections || []).some(s => s.isCurveTick) || (state.customStations || []).length > 0,
    dxf: (state.rawCadPolys || []).length > 0,
    rv: (state.revs || []).length > 0, rvback: (state.revs || []).length > 0, rvsel: (state.revs || []).length > 0 && state.rvSel >= 0,
    pave: (state.dns || []).some(d => typeof v90IsRoad === 'function' && v90IsRoad(d)),
    exist: (state.exo || []).length > 0
  };
  [...lg.querySelectorAll('.legend-row')].forEach(r => { const k = r.dataset.lgk; if (!k) return; const on = has[k] !== false; const d = on ? '' : 'none'; if (r.style.display !== d) r.style.display = d; });
  if (has.pave && !lg.querySelector('[data-lgk="pave"]')) lg.insertAdjacentHTML('beforeend', '<div class="legend-row" data-lgk="pave"><span class="legend-line" style="background:#f59e0b;height:4px;"></span> 路面／鋪面區間</div>');
  if (!has.pave) { const e = lg.querySelector('[data-lgk="pave"]'); if (e) e.remove(); }
  if (has.exist && !lg.querySelector('[data-lgk="exist"]')) lg.insertAdjacentHTML('beforeend', '<div class="legend-row" data-lgk="exist"><span class="legend-line" style="border-top:1.5px dashed #94a3b8;height:0;background:none;"></span> 既有物</div>');
  if (!has.exist) { const e = lg.querySelector('[data-lgk="exist"]'); if (e) e.remove(); }
}
if (typeof render2DCAD === 'function') { const _r2 = render2DCAD; render2DCAD = function () { const r = _r2.apply(this, arguments); try { v90Legend(); } catch (e) { } return r; }; }

/* ---------- A3 IP 表：限制在畫面內、回原位、平面膠囊列加開關 ---------- */
if (typeof drawDraggableCadIpTable === 'function') {
  const _dd = drawDraggableCadIpTable;
  drawDraggableCadIpTable = function () {
    const r = _dd.apply(this, arguments);
    try {
      const R = state.ipTableScreenRect, w = cadCanvas.width / (window.devicePixelRatio || 1), h = cadCanvas.height / (window.devicePixelRatio || 1);
      if (R && V88.ip === 'float' && !V90.clamping) {
        const s = v88Safe(), minX = 4, maxX = Math.max(minX, w - s.r - 60), minY = s.t + 4, maxY = Math.max(minY, h - s.b - 40);
        let nx = R.x, ny = R.y; if (nx > maxX) nx = maxX; if (nx + R.w < 60) nx = 60 - R.w; if (ny > maxY) ny = maxY; if (ny < minY) ny = minY;
        if (Math.abs(nx - R.x) > 0.5 || Math.abs(ny - R.y) > 0.5) { const p = screenToWorld2D(nx, ny); state.ipTableWorldPos = { x: p.x, y: p.y }; V90.clamping = true; setTimeout(() => { V90.clamping = false; requestRedraw(); }, 0); }
      }
    } catch (e) { }
    return r;
  };
}
function v90IpHome() { V88.ip = 'open'; try { v88Chip(); } catch (e) { } requestRedraw(); }
function v90IpUI() {
  const wrap = document.getElementById('viewportWrap'); if (!wrap) return;
  let b = document.getElementById('v90IpHome');
  if (!b) { b = document.createElement('div'); b.id = 'v90IpHome'; b.title = '把 IP 曲線表放回左上角停靠位置'; b.textContent = '↺ 回原位'; b.style.cssText = 'position:absolute;z-index:6;height:24px;line-height:22px;padding:0 9px;border-radius:12px;border:1px solid #3b82f6;background:rgba(10,18,34,.92);color:#93c5fd;font-size:12px;font-weight:700;cursor:pointer;display:none;zoom:var(--ts)'; b.onclick = v90IpHome; wrap.appendChild(b); }
  const chip = document.getElementById('v88IpChip'), on = V88.ip === 'float' && chip && chip.style.display !== 'none';
  if (on) { const T = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ts')) || 1; b.style.left = (chip.offsetLeft + chip.offsetWidth + 6) + 'px'; b.style.top = chip.style.top; b.style.display = 'block'; } else b.style.display = 'none';
  const bar = document.getElementById('v86PlanBar');
  if (bar && !document.getElementById('v90IpBtn')) {
    const x = document.createElement('button'); x.id = 'v90IpBtn'; x.className = 'btn'; x.title = '顯示／收合平面圖上的 IP 資料曲線表'; x.textContent = 'IP 表'; x.onclick = () => { if (typeof v88IpToggle === 'function') v88IpToggle(); }; bar.appendChild(x);
  }
}
setInterval(() => { try { v90IpUI(); } catch (e) { } }, 600);

/* ---------- A4 全圖 DXF：補視圖（VPORT *ACTIVE） ---------- */
function v90AddVport(dxf) {
  const m = dxf.match(/\$EXTMIN\n10\n([-\d.eE+]+)\n20\n([-\d.eE+]+)\n30\n[-\d.eE+]+\n9\n\$EXTMAX\n10\n([-\d.eE+]+)\n20\n([-\d.eE+]+)/);
  if (!m || /\n2\nVPORT\n/.test(dxf)) return dxf;
  const x0 = +m[1], y0 = +m[2], x1 = +m[3], y1 = +m[4], dx = Math.max(1, x1 - x0), dy = Math.max(1, y1 - y0), H = Math.max(dy * 1.1, dx * 1.1 / 1.78), asp = 1.78;
  const f = v => (+v).toFixed(4);
  const vp = ['0', 'TABLE', '2', 'VPORT', '70', '1', '0', 'VPORT', '2', '*ACTIVE', '70', '0', '10', '0.0', '20', '0.0', '11', '1.0', '21', '1.0', '12', f((x0 + x1) / 2), '22', f((y0 + y1) / 2), '13', '0.0', '23', '0.0', '14', '1.0', '24', '1.0', '15', '0.0', '25', '0.0',
    '16', '0.0', '26', '0.0', '36', '1.0', '17', '0.0', '27', '0.0', '37', '0.0', '40', f(H), '41', f(asp), '42', '50.0', '43', '0.0', '44', '0.0', '50', '0.0', '51', '0.0', '71', '0', '72', '100', '73', '1', '74', '3', '75', '0', '76', '0', '77', '0', '78', '0', '0', 'ENDTAB'].join('\n');
  return dxf.replace('0\nSECTION\n2\nTABLES\n', '0\nSECTION\n2\nTABLES\n' + vp + '\n');
}
{ const _bf = buildFullDXF; buildFullDXF = function () { const r = _bf.apply(this, arguments); const o = arguments[0]; return (o && (o.only || o.hook)) ? r : v90AddVport(r); }; }

/* ---------- A5 樁號反轉：整套換算 ---------- */
function v90Swap(o, a, b) { const t = o[a]; o[a] = o[b]; o[b] = t; }
function v90Mir(S, v) { return v90Fin(v) ? +(S - (+v)).toFixed(3) : v; }
function v90MirRange(S, o, k0, k1) { if (!o) return; const a = o[k0], b = o[k1]; o[k0] = v90Fin(b) ? v90Mir(S, b) : null; o[k1] = v90Fin(a) ? v90Mir(S, a) : null; }
function v90Key(S, key) {   // 斷面鍵 "sta.toFixed(2)[|side]" → 反轉後的鍵
  const p = String(key).split('|'), s = parseFloat(p[0]); if (!Number.isFinite(s)) return key;
  const sd = p[1], ns = { pre: 'post', post: 'pre', up: 'dn', dn: 'up' }[sd] || sd;
  return (S - s).toFixed(2) + (ns ? '|' + ns : '');
}
function v90Reverse() {
  const al = state.alignment; if (!state.axisNodes || state.axisNodes.length < 2 || !al || !al.segments || !al.segments.length) return false;
  const S = +al.startSta + +al.endSta, M = v => v90Mir(S, v), R = (o, a, b) => v90MirRange(S, o, a, b), side = o => { if (o && (o.side === 'L' || o.side === 'R')) o.side = o.side === 'L' ? 'R' : 'L'; };
  pushUndoSnapshot();
  // 中心線本身
  state.axisNodes = state.axisNodes.slice().reverse().map((n, i, a) => ({ ...n, r: (i === 0 || i === a.length - 1) ? 0 : n.r }));
  // 結構物：樁號鏡射、水流方向相對樁號反向
  (state.structs || []).forEach(s => { if (v90Fin(s.sta)) s.sta = M(s.sta); if (s.dir === 1 || s.dir === -1) s.dir = -s.dir; if (s.w && s.w.L && s.w.R) v90Swap(s.w, 'L', 'R'); });
  // 護岸
  ['L', 'R'].forEach(sd => {   // 段與段之間的接續（j0＝與前一段的接法）：次序反轉後交給原本的前一段
    const L = (state.revs || []).filter(r => r.side === sd).sort((x, y) => (x.s0 ?? -1e9) - (y.s0 ?? -1e9)), J = L.map(r => r.j0 ? JSON.parse(JSON.stringify(r.j0)) : { m: 'direct', L: 10 });
    L.forEach((r, i) => { r.j0 = i < L.length - 1 ? J[i + 1] : { m: 'direct', L: 10 }; });
  });
  (state.revs || []).forEach(rv => {
    side(rv); R(rv, 's0', 's1'); if (v90Fin(rv.e0) || v90Fin(rv.e1)) v90Swap(rv, 'e0', 'e1');
    (rv.raises || []).forEach(q => R(q, 's0', 's1')); (rv.wids || []).forEach(q => R(q, 's0', 's1'));
    (rv.cps || []).forEach(q => { if (v90Fin(q.s)) q.s = M(q.s); }); if (rv.cps) rv.cps.sort((a, b) => a.s - b.s);
    (rv.bios || []).forEach(q => { if (v90Fin(q.sta)) q.sta = M(q.sta); side(q); });
  });
  // 排水溝／路面（沿中心線者）
  (state.dns || []).forEach(d => { if (d.mode === 'A') { R(d, 's0', 's1'); side(d); } });
  // 整地
  (state.grades || []).forEach(G => { if (G.src !== 'cl') return; R(G, 's0', 's1'); if (G.side === 'L' || G.side === 'R') G.side = G.side === 'L' ? 'R' : 'L';
    if (G.P0 && G.P1) { const t = G.P0; G.P0 = G.P1; G.P1 = t; } [G.P0, G.P1].forEach(P => { if (P && v90Fin(P.eL) && v90Fin(P.eR)) v90Swap(P, 'eL', 'eR'); });
    (G.segs || []).forEach(q => R(q, 'a', 'b')); if (G.segs) G.segs.reverse();
    if (G.ov) { const n = {}; Object.keys(G.ov).forEach(k => { n[(S - parseFloat(k)).toFixed(2)] = G.ov[k]; }); G.ov = n; } G._r = null; });
  (state.tfrs || []).forEach(t => { R(t, 's0', 's1'); side(t); });
  // 縱斷面
  const P = state.profile;
  // v10.0：反向後落差方向相反，VIP 高程要扣掉全部落差總和 ΣΔZ，同一實際位置的設計高才不變（59 號第 1 項）
  if (!P.vips || P.vips.length < 2) { try { const a0 = +al.startSta, a1 = +al.endSta; P.vips = [{ sta: a0, z: +evalProfileLine(a0).toFixed(4), L: 0 }, { sta: a1, z: +evalProfileLine(a1).toFixed(4), L: 0 }]; } catch (e) { } }
  const T = (P.drops || []).reduce((t, d) => t + (+d.dz || 0), 0);
  (P.vips || []).forEach(v => { v.sta = M(v.sta); v.z = +(+v.z - T).toFixed(4); }); P.vips.sort((a, b) => a.sta - b.sta);
  (P.drops || []).forEach(d => { if (v90Fin(d.sta)) d.sta = M(d.sta); if (!d.sid && v90Fin(d.dz)) d.dz = -d.dz; });
  (state.structs || []).forEach(s => { if (!s.link && v90Fin(s.dz)) s.dz = -s.dz; });
  (state.pf.lines || []).forEach(ln => { Object.keys(ln).forEach(k => { if (Array.isArray(ln[k]) && ln[k].length && ln[k][0] && v90Fin(ln[k][0].sta)) { ln[k].forEach(q => { q.sta = M(q.sta); }); ln[k].sort((a, b) => a.sta - b.sta); } }); });
  // 加樁、上下斷面、各斷面個別設定
  (state.customStations || []).forEach(c => { c.s = M(c.s); });
  const nsp = {}; Object.keys(state.splits || {}).forEach(k => { const o = state.splits[k]; if (o && v90Fin(o.sta)) o.sta = M(o.sta); nsp[v90Key(S, k)] = o; }); state.splits = nsp;
  const nP = {}; Object.keys(state.secParams || {}).forEach(k => { const o = Object.assign({}, state.secParams[k]); if (v90Fin(o.HL) || v90Fin(o.HR)) v90Swap(o, 'HL', 'HR'); if (v90Fin(o.nL) || v90Fin(o.nR)) v90Swap(o, 'nL', 'nR'); if (v90Fin(o.WL) || v90Fin(o.WR)) v90Swap(o, 'WL', 'WR'); nP[v90Key(S, k)] = o; }); state.secParams = nP;
  const nE = {}; Object.keys(state.secExt || {}).forEach(k => { const o = Object.assign({}, state.secExt[k]); if (o.L !== undefined || o.R !== undefined) { const L = o.L, R2 = o.R; delete o.L; delete o.R; if (R2 !== undefined) o.L = R2; if (L !== undefined) o.R = L; } if (v90Fin(o.rot)) o.rot = -o.rot; nE[v90Key(S, k)] = o; }); state.secExt = nE;
  const nG = {}; Object.keys(state.secGround || {}).forEach(k => { const a = state.secGround[k]; nG[v90Key(S, k)] = Array.isArray(a) ? a.map(v => ({ ...v, o: -v.o })).sort((x, y) => x.o - y.o) : a; }); state.secGround = nG;
  const nD = {}; Object.keys(state.pf.sideData || {}).forEach(k => { const o = Object.assign({}, state.pf.sideData[k]); if (o.l !== undefined || o.r !== undefined) { const l = o.l, r = o.r; delete o.l; delete o.r; if (r !== undefined) o.l = r; if (l !== undefined) o.r = l; } nD[v90Key(S, k)] = o; }); state.pf.sideData = nD;
  // 既有物、鋪面區間（v90 區間資料）
  (state.att || []).forEach(q => { R(q, 's0', 's1'); side(q); });   // v10.0：附掛工跟著鏡射（59 號第 8 項）
  (state.exo || []).forEach(q => { R(q, 's0', 's1'); side(q); if (q.side === 'C') { const t = q.wL; q.wL = q.wR; q.wR = t; } if (v90Fin(q.o0) && v90Fin(q.o1)) { const a = -q.o1, b = -q.o0; q.o0 = a; q.o1 = b; } if (Array.isArray(q.pr)) q.pr = q.pr.map(r => [+(S - r[0]).toFixed(3), -r[2], -r[1]]).reverse(); });
  state.selectedStaIdx = 0;
  if (typeof RV_SIG !== 'undefined') RV_SIG = ''; if (typeof ST_SIG !== 'undefined') ST_SIG = '';
  rebuildAlignmentAndSections(); try { if (typeof v86Snap === 'function') v86Snap(); } catch (e) { }
  requestRedraw(); return true;
}
function dzAxisReverse() {
  if (!state.axisNodes || state.axisNodes.length < 2) return;
  const n = (state.structs || []).length + (state.revs || []).length + (state.dns || []).length + (state.grades || []).length;
  if (n && !confirm('反轉方向後，樁號改由另一端起算。結構物、護岸、排水溝／路面、整地、縱斷面設計點、加樁、各斷面個別設定會一起換算（左右岸互換），可用 Ctrl＋Z 復原。確定反轉？')) return;
  V86.sup = (V86.sup || 0) + 1; let ok = false; try { ok = v90Reverse(); } finally { V86.sup--; try { v86Snap(); } catch (e) { } }
  if (ok) updateStatus('⇄ 已反轉中心線方向：BP、EP 對調，所有物件的樁號與左右岸已一起換算（Ctrl＋Z 可復原）。');
}
