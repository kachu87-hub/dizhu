/* ===================== v12.5（2026-12-16）=====================
   71 特徵線卡片好用：路面拉平移到清單上方＋圖上點兩條線、兩下拉不可選同條、套用結果顯示、配對距離警告；
      清單依來源（圖層）分組：中文名、長度、整組勾選／刪除、可收合；加入整層合併首尾相接線段、不重複加入；土坎類提醒
   72 橫斷面特徵線標記加大＋垂直虛線＋線名；斷面讀取寬涵蓋 40 m 內的特徵線，更遠的在斷面上提示；選線時顯示經過樁號
   68d 平面詳圖沿中心線方向旋轉取景（出圖包選項，預設開）
   ============================================================== */
var V125 = { col: {}, pick: [], last: null, warn: '', fa: -1, fb: -1, reach: 40, pad: 3 };

/* ---------- 共用 ---------- */
function v125Len(L) { let s = 0; for (let i = 1; i < L.pts.length; i++) s += Math.hypot(L.pts[i].x - L.pts[i - 1].x, L.pts[i].y - L.pts[i - 1].y); if (L.closed && L.pts.length > 2) s += Math.hypot(L.pts[0].x - L.pts[L.pts.length - 1].x, L.pts[0].y - L.pts[L.pts.length - 1].y); return s; }
function v125LyName(ly) { const k = String(ly || '').replace(/^\$/, ''), c = (typeof V103_CODES === 'object' && V103_CODES[k]) ? V103_CODES[k][0] : ''; return c ? `${ly}　${c}` : String(ly); }
function v125SrcName(src) { src = String(src || ''); if (/^dxf:/.test(src)) return v125LyName(src.slice(4)); if (/^code:/.test(src)) return '測點代碼 ' + src.slice(5); return src === 'draw' ? '手畫' : src; }
function v125StaRange(L) { let a = Infinity, b = -Infinity; try { L.pts.forEach(q => { const r = projectWorldPointToAlignment(q.x, q.y); if (r && r.dist < 80) { a = Math.min(a, r.sta); b = Math.max(b, r.sta); } }); } catch (e) { } return Number.isFinite(a) ? [a, b] : null; }
function v125ProjZ(q, L) { let best = null; for (let i = 0; i < L.pts.length - 1; i++) { const a = L.pts[i], b = L.pts[i + 1], dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / l2)), d = Math.hypot(a.x + dx * t - q.x, a.y + dy * t - q.y); if (!best || d < best.d) best = { d, t, i, end: (i === 0 && t <= 1e-6) || (i === L.pts.length - 2 && t >= 1 - 1e-6) }; } return best; }
/* 兩線配對品質：A 點投影到 B 的平均距離、可配對比例（投影不落在 B 端點外） */
function v125PairInfo(A, B) {
  if (!A || !B || A === B || A.pts.length < 2 || B.pts.length < 2) return null;
  const D = []; let n = 0; A.pts.forEach(q => { const r = v125ProjZ(q, B); if (!r) return; n++; if (!r.end) D.push(r.d); });
  const m = D.length ? D.reduce((s, d) => s + d, 0) / D.length : Infinity;
  return { mean: m, ov: n ? D.length / n : 0 };
}
function v125PairWarn(P) { if (!P) return ''; if (!P.ov || P.ov < 0.3) return '兩條線沿線方向幾乎沒有重疊，可能不是同一段路的兩側。'; if (P.mean > 40) return `兩條線平均相距 ${P.mean.toFixed(1)} m，太遠，可能不是同一條路的兩側。`; if (P.mean < 1) return `兩條線平均只相距 ${P.mean.toFixed(2)} m，可能是重複的線。`; return ''; }
/* 預設配對：最長的標準線＋與它配對品質最好（2～40 m、重疊多）的另一條 */
function v125AutoPair() {
  const I = V123.brk.map((L, i) => i).filter(i => { const L = V123.brk[i]; return L.on && !v123IsBnd(L) && L.pts.length >= 2; });
  if (I.length < 2) return [I[0] ?? -1, -1];
  const len = i => v125Len(V123.brk[i]); I.sort((a, b) => len(b) - len(a));
  let best = null; for (const a of I.slice(0, 6)) for (const b of I) { if (a === b) continue; const P = v125PairInfo(V123.brk[a], V123.brk[b]); if (!P || P.ov < 0.3 || P.mean < 1 || P.mean > 40) continue; const sc = P.ov * Math.min(len(a), len(b)); if (!best || sc > best.sc) best = { a, b, sc }; }
  return best ? [best.a, best.b] : [I[0], I[1]];
}
function v125FlatIdx() { const n = V123.brk.length, ok = i => i >= 0 && i < n && !v123IsBnd(V123.brk[i]); if (!ok(V125.fa) || !ok(V125.fb) || V125.fa === V125.fb) { const [a, b] = v125AutoPair(); if (!ok(V125.fa)) V125.fa = a; if (!ok(V125.fb) || V125.fb === V125.fa) V125.fb = b === V125.fa ? -1 : b; } return [V125.fa, V125.fb]; }

/* ---------- 71 路面拉平 ---------- */
function v125Flat(ia, ib) {
  const A = V123.brk[ia], B = V123.brk[ib];
  if (!A || !B || ia === ib) { V125.last = { err: '請選兩條「不同」的路邊線（左、右各一條）。' }; v123UI(); updateStatus(V125.last.err); return; }
  const z0 = A.pts.map(q => q.z).concat(B.pts.map(q => q.z)), P = v125PairInfo(A, B);
  v123ForceFlat(ia, ib);
  const z1 = A.pts.map(q => q.z).concat(B.pts.map(q => q.z)); let n = 0, s = 0, mx = 0;
  z0.forEach((z, k) => { if (!Number.isFinite(z) || !Number.isFinite(z1[k])) return; const d = Math.abs(z1[k] - z); if (d > 5e-4) { n++; s += d; mx = Math.max(mx, d); } });
  V125.fa = ia; V125.fb = ib;
  V125.last = { a: A.name, b: B.name, n, avg: n ? s / n : 0, mx, warn: v125PairWarn(P) };
  v123UI(); updateStatus(`路面拉平：${A.name}＋${B.name}，改了 ${n} 點高程（平均 ${(n ? s / n : 0).toFixed(3)} m、最大 ${mx.toFixed(3)} m）。可按 Ctrl＋Z 復原。`);
}
function v125FlatUI(esc) {
  const L = V123.brk.map((x, i) => ({ x, i })).filter(o => !v123IsBnd(o.x)); if (L.length < 2) return '';
  const [fa, fb] = v125FlatIdx(), opt = (sel, excl) => L.map(o => `<option value="${o.i}"${o.i === sel ? ' selected' : ''}${o.i === excl ? ' disabled' : ''}>${esc(o.x.name)}（${v125Len(o.x).toFixed(0)} m）</option>`).join('');
  const P = fa >= 0 && fb >= 0 ? v125PairInfo(V123.brk[fa], V123.brk[fb]) : null, w = v125PairWarn(P), R = V125.last;
  return `<div id="v125Flat" style="border:1px solid var(--border-color,#334155);border-radius:6px;padding:5px;display:flex;flex-direction:column;gap:4px;background:rgba(251,146,60,.06);">
    <div style="font-weight:600;">🛣 路面拉平（強制橫向水平）</div>
    <div style="color:var(--text-muted);font-size:10px;">選路的左、右兩條路邊線，同一斷面兩邊高程取平均，路面就變水平。不做時各用自己的實測高程（有真實橫坡）。</div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;"><span>左</span><select class="input-select" id="v123FA" style="max-width:150px;" onchange="V125.fa=+this.value;if(V125.fb===V125.fa)V125.fb=-1;v123UI()">${opt(fa, fb)}</select>
      <span>右</span><select class="input-select" id="v123FB" style="max-width:150px;" onchange="V125.fb=+this.value;v123UI()">${fb < 0 ? '<option value="-1" selected>（請選）</option>' : ''}${opt(fb, fa)}</select></div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;">
      <button class="btn amber" id="v125FlatGo" onclick="v125Flat(V125.fa,V125.fb)"${fa < 0 || fb < 0 || fa === fb ? ' disabled' : ''}>套用</button>
      <button class="btn" onclick="v125PickTool()" title="在平面圖上依序點兩條特徵線（左、右路邊），點完自動套用">🖱 圖上點兩條</button>
      ${P && Number.isFinite(P.mean) ? `<span style="font-size:10px;color:var(--text-muted);">兩線平均相距 ${P.mean.toFixed(1)} m</span>` : ''}</div>
    ${w ? `<div style="color:var(--cad-amber,#f59e0b);font-size:10px;">⚠ ${esc(w)}</div>` : ''}
    ${R ? (R.err ? `<div style="color:var(--cad-red);font-size:10.5px;">✖ ${esc(R.err)}</div>` : `<div style="color:#22c55e;font-size:10.5px;">✔ 已套用 ${esc(R.a)}＋${esc(R.b)}：改了 ${R.n} 點高程（平均 ${R.avg.toFixed(3)} m、最大 ${R.mx.toFixed(3)} m）。Ctrl＋Z 可復原。</div>${R.warn ? `<div style="color:var(--cad-amber,#f59e0b);font-size:10px;">⚠ ${esc(R.warn)}</div>` : ''}`) : ''}
  </div>`;
}
/* 圖上點兩條特徵線 */
function v125PickTool() { V125.pick = []; setTool('V125_PAIR'); const el = document.getElementById('hudToolTip'); if (el) el.innerHTML = '🛣【路面拉平】在平面圖上依序點左、右兩條路邊特徵線（10 px 內），點完自動套用；Esc 取消。'; updateStatus('路面拉平：請點第 1 條路邊線。'); requestRedraw(); }
function v125HitLine(w) {
  const m = worldToScreen2D(w.x, w.y); let best = -1, bd = 10;
  V123.brk.forEach((L, i) => { if (v123IsBnd(L)) return; for (let k = 0; k < L.pts.length - 1; k++) { const a = worldToScreen2D(L.pts[k].x, L.pts[k].y), b = worldToScreen2D(L.pts[k + 1].x, L.pts[k + 1].y), d = distToSegment(m.x, m.y, a.x, a.y, b.x, b.y); if (d < bd) { bd = d; best = i; } } });
  return best;
}
function v125Down(e) {
  if (state.activeTool !== 'V125_PAIR' || state.viewMode !== '2D') return;
  const cv = document.getElementById('cadCanvas'); if (e.target !== cv || e.button === 1) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (e.button === 2) { V125.pick = []; setTool('PAN'); requestRedraw(); return; }
  const i = v125HitLine(v123WorldFromEvent(e)); if (i < 0) { updateStatus('附近沒有特徵線（10 px 內）。'); return; }
  if (V125.pick.includes(i)) { updateStatus('這條已經選過了，請點另一側的路邊線。'); return; }
  V125.pick.push(i); requestRedraw();
  if (V125.pick.length === 1) { updateStatus(`已選 ${V123.brk[i].name}，請點另一側的路邊線。`); return; }
  const [a, b] = V125.pick; V125.pick = []; setTool('PAN'); V125.fa = a; V125.fb = b; v125Flat(a, b);
}
function v125DrawPlan() {
  const S = new Set(V125.pick); if (state.activeTool === 'V125_PAIR') { [V125.fa, V125.fb].forEach(() => { }); }
  if (!S.size) return; ctx.save(); ctx.strokeStyle = '#fde047'; ctx.lineWidth = 4; ctx.setLineDash([]);
  S.forEach(i => { const L = V123.brk[i]; if (!L) return; ctx.beginPath(); L.pts.forEach((q, k) => { const s = worldToScreen2D(q.x, q.y); if (k) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.stroke(); });
  ctx.restore();
}

/* ---------- 71 清單分組 ---------- */
function v125Groups(rows, esc) {
  const G = new Map(); V123.brk.forEach((L, i) => { const k = String(L.src || 'draw'); if (!G.has(k)) G.set(k, []); G.get(k).push(i); });
  let h = ''; G.forEach((I, k) => {
    const all = I.every(i => V123.brk[i].on), some = I.some(i => V123.brk[i].on), tot = I.reduce((s, i) => s + v125Len(V123.brk[i]), 0), hasSel = I.includes(V123.sel);
    const col = V125.col[k] !== undefined ? V125.col[k] : (I.length > 6 && !hasSel), ka = esc(k).replace(/'/g, '&#39;');
    h += `<tr class="v125g" style="background:rgba(148,163,184,.12);"><td><input type="checkbox" title="整組套用／不套用"${all ? ' checked' : ''}${!all && some ? ' data-mixed="1"' : ''} onchange="v125GSet('${ka}','on',this.checked)"></td>
      <td colspan="4"><a href="#" onclick="v125GSet('${ka}','col');return false;" style="color:var(--text-main,#e2e8f0);font-weight:600;text-decoration:none;">${col ? '▸' : '▾'} ${esc(v125SrcName(k))}</a> <span style="color:var(--text-muted);font-size:9.5px;">${I.length} 條・${tot.toFixed(0)} m</span></td>
      <td><button class="btn" style="padding:0 4px;" title="刪除這一組全部 ${I.length} 條" onclick="v125GSet('${ka}','del')">✕</button></td></tr>`;
    if (!col) I.forEach(i => { h += rows[i]; });
  });
  return h;
}
function v125GSet(k, what, v) {
  const I = V123.brk.map((L, i) => i).filter(i => String(V123.brk[i].src || 'draw') === k);
  if (what === 'col') { const cur = V125.col[k] !== undefined ? V125.col[k] : (I.length > 6 && !I.includes(V123.sel)); V125.col[k] = !cur; v123UI(); return; }
  if (!I.length) return; pushUndoSnapshot();
  if (what === 'on') I.forEach(i => { V123.brk[i].on = !!v; });
  else if (what === 'del') { V123.brk = V123.brk.filter((L, i) => !I.includes(i)); V123.sel = -1; V125.fa = V125.fb = -1; V125.last = null; updateStatus(`已刪除「${v125SrcName(k)}」${I.length} 條特徵線（Ctrl＋Z 復原）。`); }
  v123Rebuild();
}

/* ---------- 71c 加入整層：合併首尾相接、不重複加入；71e 土坎提醒 ---------- */
function v125Merge(polys, tol) {
  const P = polys.map(p => ({ layer: p.layer, pts: p.pts.map(q => ({ x: q.x, y: q.y, z: q.z })) })), eq = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) <= tol;
  let go = true; while (go) { go = false;
    for (let i = 0; i < P.length && !go; i++) for (let j = 0; j < P.length && !go; j++) { if (i === j) continue; const a = P[i].pts, b = P[j].pts;
      if (eq(a[0], a[a.length - 1]) && a.length > 2) continue; if (eq(b[0], b[b.length - 1]) && b.length > 2) continue;
      let m = null; if (eq(a[a.length - 1], b[0])) m = a.concat(b.slice(1)); else if (eq(a[a.length - 1], b[b.length - 1])) m = a.concat(b.slice(0, -1).reverse()); else if (eq(a[0], b[b.length - 1])) m = b.concat(a.slice(1)); else if (eq(a[0], b[0])) m = b.slice().reverse().concat(a.slice(1));
      if (m) { P[i].pts = m; P.splice(j, 1); go = true; } } }
  return P;
}
function v125Sig(pts) { const a = pts[0], b = pts[pts.length - 1], r = v => Math.round(v * 100), A = r(a.x) + ',' + r(a.y), B = r(b.x) + ',' + r(b.y); return pts.length + ':' + [A, B].sort().join('|'); }
if (typeof v123AddPolys === 'function') { const _ap5 = v123AddPolys; v123AddPolys = function (polys, src, type) {
    const have = new Set(V123.brk.map(L => L.sig || v125Sig(L.pts))), N = polys.length;
    polys = polys.filter(p => p.pts && p.pts.length >= 2 && !have.has(v125Sig(p.pts)));
    if (!polys.length) { updateStatus(N ? `這 ${N} 條特徵線已經加過了，沒有重複加入。` : '沒有可加入的線。'); return; }
    const n0 = V123.brk.length, r = _ap5.call(this, polys, src, type), A = V123.brk.slice(n0);
    if (A.length === polys.length) A.forEach((L, k) => { L.sig = v125Sig(polys[k].pts); });
    if (polys.length < N) updateStatus(`已加入 ${polys.length} 條特徵線；另 ${N - polys.length} 條已經加過，沒有重複加入。`);
    return r; }; }
if (typeof v123AddLayer === 'function') { v123AddLayer = function (lyr, type) {
    const P0 = (state.rawCadPolys || []).filter(p => p.layer === lyr && p.pts.length >= 2); if (!P0.length) { updateStatus('此圖層沒有線。'); return; }
    const P = v125Merge(P0, 0.05), k = String(lyr).replace(/^\$/, ''), nm = (typeof V103_CODES === 'object' && V103_CODES[k]) ? V103_CODES[k][0] : '';
    V125.warn = /坎/.test(nm) ? `${v125LyName(lyr)}：土坎的線常畫在坎頂或坎腳之間，頂點高程取「最近測點」可能混到坎頂與坎腳，地形會被拉歪。路面拉平只要用路邊線；土坎線不確定時先取消勾選。` : '';
    v123AddPolys(P, 'dxf:' + lyr, type);
    if (P.length < P0.length) updateStatus(`${v125LyName(lyr)}：${P0.length} 段首尾相接的線合併成 ${P.length} 條特徵線。`);
    try { v123UI(); } catch (e) { } }; }

/* ---------- 72 橫斷面標記 ---------- */
function v125BrkReach(cx, cy, nx, ny, sd) {   // 斷面讀取寬涵蓋 40 m 內的特徵線（＋3 m）
  if (!V123.brk.length || !v123Opt().on || !Number.isFinite(nx)) return 0; const R = V125.reach, sg = sd === 'L' ? 1 : -1, A = { x: cx, y: cy }, B = { x: cx + sg * nx * R, y: cy + sg * ny * R };
  let r = 0; V123.brk.forEach(L => { if (!L.on || v123IsBnd(L)) return; for (let i = 0; i < L.pts.length - 1; i++) { const X = v123SegX(A, B, L.pts[i], L.pts[i + 1]); if (X) r = Math.max(r, X.t * R + V125.pad); } });
  return Math.min(R + V125.pad, r);
}
function v125CrossMark(sec, sx, sy, hl, hr, nx, ny) {
  { const L0 = Math.hypot(sec.lx - sec.cx, sec.ly - sec.cy); if (L0 > 1e-6) { nx = (sec.lx - sec.cx) / L0; ny = (sec.ly - sec.cy) / L0; } }   // v12.3 以顯示寬當單位向量長度 → 裁切顯示時位置被縮放，改用實際左端
  const H = v123SecHits(sec.cx, sec.cy, nx, ny, hl, hr), S = sec.samples, m = ctx.getTransform(), u = 1 / Math.max(1e-6, Math.hypot(m.a, m.b) / (window.devicePixelRatio || 1));
  let zTop = -Infinity, zBot = Infinity; S.forEach(s => { [s.groundZ, s.desZ].forEach(z => { if (Number.isFinite(z)) { zTop = Math.max(zTop, z); zBot = Math.min(zBot, z); } }); });
  ctx.save(); ctx.textAlign = 'center';
  H.sort((a, b) => a.o - b.o).forEach((h, k) => {
    const z = Number.isFinite(h.z) ? h.z : secInterp(sec, h.o, 'groundZ'); if (!Number.isFinite(z)) return; const x = sx(h.o), y = sy(z), col = h.L.type === 'wall' ? '#ef4444' : '#fb923c', sel = V123.brk.indexOf(h.L) === V123.sel;
    ctx.strokeStyle = col; ctx.lineWidth = (sel ? 1.6 : 1) * u; ctx.setLineDash([4 * u, 3 * u]); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, Number.isFinite(zTop) ? Math.min(sy(zTop), y) - 22 * u : y - 40 * u); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6 * u, y + 10 * u); ctx.lineTo(x + 6 * u, y + 10 * u); ctx.closePath(); ctx.fill();
    ctx.font = `bold ${10.5 * u}px "JetBrains Mono"`; ctx.fillText(z.toFixed(2), x, y + 22 * u);
    const ty = (Number.isFinite(zTop) ? Math.min(sy(zTop), y) : y) - (26 + (k % 2) * 12) * u; ctx.font = `${9.5 * u}px "JetBrains Mono"`; ctx.fillText(h.L.name, x, ty);
  });
  // 範圍外的特徵線（150 m 內）提示
  try { const far = v123SecHits(sec.cx, sec.cy, nx, ny, 150, 150).filter(h => h.o < -hl - 1e-3 || h.o > hr + 1e-3);
    if (far.length) { const d = Math.max(...far.map(h => Math.abs(h.o))); ctx.textAlign = 'left'; ctx.fillStyle = '#fb923c'; ctx.font = `${10 * u}px "JetBrains Mono"`; ctx.fillText(`⚠ 顯示範圍外另有 ${far.length} 處特徵線（最遠 ${d.toFixed(1)} m）`, sx(S[0].offset) + 4 * u, (Number.isFinite(zTop) ? sy(zTop) : sy(sec.groundCenter)) - (H.length ? 50 : 12) * u); } } catch (e) { }
  ctx.restore();
}

/* ---------- 平面：圖上點兩條時亮黃 ---------- */
window.addEventListener('load', () => {
  try { const _dp5 = dzDrawPlan; dzDrawPlan = function () { const r = _dp5.apply(this, arguments); try { v125DrawPlan(); } catch (e) { } return r; }; } catch (e) { }
  window.addEventListener('mousedown', v125Down, true);
  window.addEventListener('contextmenu', e => { if (state.activeTool === 'V125_PAIR' && e.target && e.target.id === 'cadCanvas') e.preventDefault(); }, true);
  window.addEventListener('keydown', e => { if (state.activeTool === 'V125_PAIR' && e.key === 'Escape') { V125.pick = []; setTool('PAN'); requestRedraw(); } }, true);
});

/* ---------- 68d 平面詳圖沿中心線方向旋轉取景（state.pkg.detRot，預設開） ---------- */
function v125RotEnt(e, c, ang) {   // 繞 c 旋轉 ang（弧度）；處理 LINE／POLYLINE／LWPOLYLINE／TEXT／INSERT／CIRCLE／ARC
  const cs = Math.cos(ang), sn = Math.sin(ang), dg = ang * 180 / Math.PI, l = e.l.slice(); let inV = e.t !== 'POLYLINE', px = {}, b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const f = v => String(+(+v).toFixed(4));
  for (let i = 0; i + 1 < l.length; i += 2) {
    const k = l[i].trim();
    if (k === '0') { if (l[i + 1] === 'VERTEX') inV = true; continue; }
    const n = +k;
    if (n >= 10 && n <= 18) { if (inV) px[n] = i; continue; }
    if (n >= 20 && n <= 28 && inV && px[n - 10] !== undefined) { const ix = px[n - 10], x = +l[ix + 1], y = +l[i + 1]; delete px[n - 10]; if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
      const dx = x - c.x, dy = y - c.y, X = c.x + dx * cs - dy * sn, Y = c.y + dx * sn + dy * cs; l[ix + 1] = f(X); l[i + 1] = f(Y); b.x0 = Math.min(b.x0, X); b.x1 = Math.max(b.x1, X); b.y0 = Math.min(b.y0, Y); b.y1 = Math.max(b.y1, Y); continue; }
    if ((k === '50' && /^(TEXT|INSERT|ARC|MTEXT)$/.test(e.t)) || (k === '51' && e.t === 'ARC')) l[i + 1] = f(((+l[i + 1] + dg) % 360 + 360) % 360);
  }
  if ((e.t === 'TEXT' || e.t === 'INSERT') && !l.some((x, i) => i % 2 === 0 && x.trim() === '50') && Math.abs(dg) > 1e-6) { const j = l.findIndex((x, i) => i % 2 === 0 && x.trim() === '8'); if (j >= 0) l.splice(l.length, 0, ' 50', f((dg % 360 + 360) % 360)); }
  if ((e.t === 'CIRCLE' || e.t === 'ARC') && Number.isFinite(b.x0)) { const r = Math.max(0, (e.x1 - e.x0) / 2); b.x0 -= r; b.y0 -= r; b.x1 += r; b.y1 += r; }
  return Object.assign({}, e, { l }, Number.isFinite(b.x0) ? b : {});
}
function v125Windows(pts, half, w, h) {   // 沿中心線切窗：每窗依弦方向旋轉後須放得進 w×h（留 6%）
  const out = []; let i0 = 0; const n = pts.length; if (n < 2) return out;
  const Q = p => { const e = half + 8; return [[p[0], p[1]], [p[0] - p[3] * e, p[1] - p[4] * e], [p[0] + p[3] * e, p[1] + p[4] * e]]; };
  const fit = (a, z) => { let th = Math.atan2(pts[z][1] - pts[a][1], pts[z][0] - pts[a][0]); if (th > Math.PI / 2) th -= Math.PI; if (th <= -Math.PI / 2) th += Math.PI;
    const cs = Math.cos(-th), sn = Math.sin(-th); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let k = a; k <= z; k++) Q(pts[k]).forEach(([x, y]) => { const X = x * cs - y * sn, Y = x * sn + y * cs; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); });
    return { ok: x1 - x0 <= w * 0.94 && y1 - y0 <= h * 0.94, th, rc: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } }; };
  while (i0 < n - 1) { let j = i0 + 1, best = fit(i0, j); while (j + 1 < n) { const t = fit(i0, j + 1); if (!t.ok) break; j++; best = t; }
    const cs = Math.cos(best.th), sn = Math.sin(best.th), c = { x: best.rc.x * cs - best.rc.y * sn, y: best.rc.x * sn + best.rc.y * cs };
    out.push({ th: best.th, c }); if (j >= n - 1) break; i0 = j; }
  return out;
}
function v125RectPoly(W, w, h) { const cs = Math.cos(W.th), sn = Math.sin(W.th); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [W.c.x + a * w / 2 * cs - b * h / 2 * sn, W.c.y + a * w / 2 * sn + b * h / 2 * cs]); }
function v125North(pm, x, y, s, ang) {   // 指北針（ang：北方向相對紙面上方的旋轉，弧度，逆時針為正）
  const cs = Math.cos(ang), sn = Math.sin(ang), R = ([a, b]) => [x + a * cs - b * sn, y + a * sn + b * cs];
  pm.P([[0, 9 * s], [-3 * s, -4 * s], [0, -1.5 * s], [3 * s, -4 * s]].map(R), 'PKG_NORTH', true);
  const a = R([0, 9 * s]), b = R([0, -1.5 * s]); pm.L(a[0], a[1], b[0], b[1], 'PKG_NORTH'); pm.C(x, y + 1 * s * 0, 4.2 * s, 'PKG_NORTH');
  const t = R([0, 11.5 * s]); pm.T(t[0], t[1] - 1.6 * s, 4.5 * s, 'N', { align: 'c' }, 'PKG_NORTH');
}
function v125IdxPoly(pm, d, mm) {   // 全區平面上畫旋轉的詳圖範圍框
  const P = d._poly.map(([x, y]) => mm(x, y)), A = PKG_PAPER; if (P.some(p => p[0] < A.ix0 - 1 || p[0] > A.ix1 + 1 || p[1] < A.iy0 - 1 || p[1] > A.iy1 + 1)) { if (P.every(p => p[0] < A.ix0 || p[0] > A.ix1 || p[1] < A.iy0 || p[1] > A.iy1)) return; }
  pm.P(P, 'PKG_INDEXBOX', true, 'DASHED'); const top = P.reduce((a, p) => p[1] > a[1] ? p : a, P[0]); pm.T(top[0] + 1.5, top[1] - 1.5, 3, d.title, { valign: 't' }, 'PKG_INDEXBOX');
}
if (typeof lyDetailSheets === 'function') { const _ld5 = lyDetailSheets; lyDetailSheets = function (P, PX) {
    const out0 = _ld5.apply(this, arguments); if ((P.detRot ?? (state.pkg || {}).detRot) === false || !out0.length) return out0;
    try {
      const S = +P.detS || 500, k = S / 1000, U = PKG_U, w = (U.x1 - U.x0 - 6) * k, h = (U.y1 - U.y0 - 6) * k, out = [], multi = typeof clMulti === 'function' && clMulti();
      lyAllAlign(Math.max(1, S / 250)).forEach(a => {
        const WS = v125Windows(a.pts, a.half, w, h); if (!WS.length) return;
        WS.forEach((W, i) => {
          const ang = -W.th, rot = q => ({ x: W.c.x + (q[0] - W.c.x) * Math.cos(ang) - (q[1] - W.c.y) * Math.sin(ang), y: W.c.y + (q[0] - W.c.x) * Math.sin(ang) + (q[1] - W.c.y) * Math.cos(ang) });
          const r = { x0: W.c.x - w / 2, x1: W.c.x + w / 2, y0: W.c.y - h / 2, y1: W.c.y + h / 2 };
          const D = makeDXFWriter();
          [i - 1, i + 1].forEach(j => { const q = WS[j]; if (!q) return; const pp = v125RectPoly(q, w, h).map(rot); D.poly(pp.map(p => [p.x, p.y]), 'PKG_MATCH', 1, 0, true, 'DASHED');
            const cc = rot([(q.c.x + W.c.x) / 2, (q.c.y + W.c.y) / 2]); D.text(cc.x, cc.y, 3 * k, `接續第 ${j + 1} 張`, 'PKG_MATCH', 1, { align: 'c', valign: 'm' }); });
          const MX = pkgParse(D.build()), F = pkgFrameAt({ x0: W.c.x, x1: W.c.x, y0: W.c.y, y1: W.c.y }, S);
          let E = PX.ents.map(e => v125RotEnt(e, W.c, ang)); if (P.fmt === 'r12') E = lyClip(E, r, 2 * k);
          const t0 = out0[0], title = `平面詳圖(${i + 1}/${WS.length})${multi ? '－' + a.name : ''}`;
          out.push(Object.assign({}, t0, { _rect: undefined, _poly: v125RectPoly(W, w, h), _rot: W.th, kind: 'detail', title, parts: [{ X: PX, ents: E }, { X: MX, ents: MX.ents }], F, scale: pkgSc(S), unit: '公尺', warn: '',
            extra: (FD, FF) => { const pm = lyPM(FD, FF); v125North(pm, 394, 268, 0.8, ang); lyScaleBar(pm, 352, PKG_U.y1 - 9, S); } }));
        });
      });
      return out.length ? out : out0;
    } catch (e) { console.error('v125 detRot', e); return out0; }
  }; }
