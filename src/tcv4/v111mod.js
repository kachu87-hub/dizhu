/* ============================================================================
   v11.1：路寬左右不同進土方（36b 做法 A）＋道路標準橫斷面（39a）＋坡度分析（39b）
   state.road：{ on, cut, fill, sh(null＝依規範), ditch:{on,b,d,m}, wid, se }   預設 off → 舊專案數字不變
   state.slp ：{ on(著色), rng:'all'|'dz:i'|'cl', clW, res(最近一次結果) }
   ============================================================================ */
var V111 = { cur: null };
state.road = state.road || null; state.slp = state.slp || null;
function v111RoadDef() { return { on: false, cut: 0.5, fill: 1.5, sh: null, ditch: { on: true, b: 0.6, d: 0.5, m: 0.5 }, wid: true, se: true }; }
function v111Road() { if (!state.road) state.road = v111RoadDef(); return state.road; }
function v111On() { return !!(state.road && state.road.on); }
/* 路肩：一級 0.75、二三級 0.5、四級 0.3；其他規範 0.5；可自訂 */
function v111Sh() { const R = v111Road(); if (Number.isFinite(+R.sh) && R.sh !== null && R.sh !== '') return Math.max(0, +R.sh); return ({ F1: 0.75, F2: 0.5, F3: 0.5, F4: 0.3 })[state.roadRule] ?? 0.5; }
/* 路拱：混凝土、AC 2%，碎石／級配 3% */
function v111Crown(cls) { return /^(GRAVEL|CRS)$/.test(cls) ? 0.03 : 0.02; }
function v111PaveAt(s) { try { const P = v90PvList(); for (const q of P) { const p = q.p; if (s >= v90Lo(p) - 1e-6 && s <= v90Hi(p) + 1e-6 && v90PvLen(p) >= 0.5) return p; } } catch (e) { } return null; }
/* 彎道：加寬（內側）、超高（單斜，內低外高）；BC／EC 半加、MC 全加，之間線性 */
function v111Curve(s) {
  const R = (typeof V90P !== 'undefined' && V90P.rules[state.roadRule]) || null, rd = v111Road(); if (!R || !R.farm || !(rd.wid || rd.se)) return null;
  const a = (typeof v110Arcs === 'function' ? v110Arcs() : []).find(c => s >= c.startSta - 1e-6 && s <= c.endSta + 1e-6); if (!a) return null;
  const L = a.endSta - a.startSta, m = (a.startSta + a.endSta) / 2, k = L > 1e-6 ? 0.5 + 0.5 * (1 - Math.abs(s - m) / (L / 2)) : 1;
  return { inner: a.ccw ? 'L' : 'R', w: rd.wid ? v110Widen(R, a.r) * k : 0, e: rd.se ? v110Super(R, a.r) / 100 * k : 0, r: a.r, ip: a.ipIndex };
}
/* 某樁號、某側的路寬（鋪面左右寬＋內側加寬）；null＝此處沒有鋪面 → 不套道路斷面 */
function v111Half(s, sd) { const p = v111PaveAt(s); if (!p) return null; const c = v111Curve(s); return (sd === 'L' ? p.wL : p.wR) + (c && c.inner === sd ? c.w : 0); }
/* 道路斷面一側（a≥0 為離中心距離）：車道＋路肩同一斜率；挖方側設邊溝後以 1:cut 上到地面；填方側以 1:fill 下到地面 */
function v111Side(s, sd, zc, g, hS) {
  const p = v111PaveAt(s); if (!p) return null; const rd = v111Road(), c = v111Curve(s), W = v111Half(s, sd), sh = v111Sh(), cr = v111Crown(p.cls);
  let sl = -cr; if (c && c.e > cr) sl = c.inner === sd ? -c.e : c.e;   // 超高大於路拱時改單斜
  const A1 = W + sh, z1 = zc + sl * A1, pts = [W, A1], br = [[0, zc], [W, zc + sl * W], [A1, z1]];
  const gg = a => { const z = g(Math.min(a, hS)); return Number.isFinite(z) ? z : z1; };
  let kind = gg(A1) > z1 + 1e-6 ? 'cut' : 'fill', a0 = A1, z0 = z1;
  if (kind === 'cut' && rd.ditch && rd.ditch.on && rd.ditch.d > 0) { const D = rd.ditch, w1 = D.d * D.m; br.push([A1 + w1, z1 - D.d], [A1 + w1 + D.b, z1 - D.d], [A1 + 2 * w1 + D.b, z1]); a0 = A1 + 2 * w1 + D.b; br.slice(-3).forEach(q => pts.push(q[0])); }
  const n = kind === 'cut' ? Math.max(0.01, +rd.cut || 0.5) : Math.max(0.01, +rd.fill || 1.5), dir = kind === 'cut' ? 1 : -1, zs = a => z0 + dir * (a - a0) / n;
  let ct = null, ap = a0, fp = gg(a0) - zs(a0);
  for (let a = a0 + 0.05; a <= hS + 1e-9; a += 0.05) { const f = gg(a) - zs(a); if ((kind === 'cut' && f <= 0) || (kind === 'fill' && f >= 0)) { ct = ap + (-fp) / ((f - fp) || 1e-12) * (a - ap); break; } ap = a; fp = f; }
  if (ct === null) ct = hS; pts.push(ct); br.push([ct, zs(ct)]);
  return { kind, br, ct, W, sh, sl, a0, z0, n, dir, curve: c };
}
function v111Z(rd, a, gZ) {   // 斷面上一點的設計高：轉折點之間線性；過接地點後＝地面
  if (a >= rd.ct - 1e-9) return gZ; const B = rd.br; for (let i = 0; i + 1 < B.length; i++) if (a <= B[i + 1][0] + 1e-9) { const [x0, y0] = B[i], [x1, y1] = B[i + 1]; return y0 + (y1 - y0) * (a - x0) / ((x1 - x0) || 1e-12); }
  return gZ;
}

/* ---------- 坡度分析：水保技術規範 山坡地坡度分級（七級） ---------- */
const V111_SLP = [[5, '一級', '#1a9850'], [15, '二級', '#66bd63'], [30, '三級', '#d9ef8b'], [40, '四級', '#fee08b'], [55, '五級', '#fdae61'], [100, '六級', '#f46d43'], [Infinity, '七級', '#a50026']];
const V111_SLP_ACI = [94, 82, 62, 52, 40, 30, 10];
function v111Slp() { if (!state.slp) state.slp = { on: false, rng: 'all', clW: 30, res: null }; return state.slp; }
function v111TriPct(t) { const P = state.points, a = P[t.a], b = P[t.b], c = P[t.c]; const ux = b.x - a.x, uy = b.y - a.y, uz = b.z - a.z, vx = c.x - a.x, vy = c.y - a.y, vz = c.z - a.z; const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; return { pct: Math.abs(nz) < 1e-12 ? Infinity : Math.hypot(nx, ny) / Math.abs(nz) * 100, A: Math.abs(nz) / 2, cx: (a.x + b.x + c.x) / 3, cy: (a.y + b.y + c.y) / 3 }; }
function v111Cls(pct) { for (let i = 0; i < V111_SLP.length; i++) if (pct <= V111_SLP[i][0] + 1e-9) return i; return 6; }
function v111RngPoly() {   // → { name, test(x,y) }
  const S = v111Slp(), r = S.rng || 'all';
  const inPoly = (x, y, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a.y > y) !== (b.y > y) && x < (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1e-12) + a.x) c = !c; } return c; };
  if (/^dz:\d+$/.test(r)) { const c = (state.dzCases || [])[+r.slice(3)], P = c && (c.zone || c.poly || c.pts); const L = (P || []).map(p => ({ x: p.x ?? p[0], y: p.y ?? p[1] })); if (L.length >= 3) return { name: `崩塌地「${c.name || ''}」整治區`, test: (x, y) => inPoly(x, y, L) }; }
  if (r === 'cl') { const w = Math.max(1, +S.clW || 30), al = state.alignment || {}; return { name: `中心線兩側各 ${w} m`, test: (x, y) => { const pr = projectWorldPointToAlignment(x, y); return !!pr && pr.dist <= w && pr.sta >= al.startSta - 1e-6 && pr.sta <= al.endSta + 1e-6; } }; }
  return { name: '全部地形（三角網）', test: () => true };
}
function v111SlpRun() {
  const T = (state.triangles || []).filter(t => !t.hidden && t.a >= 0 && t.b >= 0 && t.c >= 0); if (!T.length) { updateStatus('⚠ 沒有三角網，請先匯入地形'); return null; }
  const R = v111RngPoly(), A = [0, 0, 0, 0, 0, 0, 0]; let At = 0, Sw = 0; const tri = [];
  T.forEach(t => { const m = v111TriPct(t); if (!R.test(m.cx, m.cy) || !Number.isFinite(m.pct)) return; const k = v111Cls(m.pct); A[k] += m.A; At += m.A; Sw += m.pct * m.A; tri.push([t.a, t.b, t.c, k]); });
  const res = { name: R.name, A, At, avg: At > 0 ? Sw / At : 0, n: tri.length, tri, t: Date.now() }; v111Slp().res = res; return res;
}
function v111SlpRows(res) { res = res || (state.slp && state.slp.res); if (!res) return []; return V111_SLP.map((c, i) => [c[1], i === 0 ? `S ≤ 5%` : (i === 6 ? 'S > 100%' : `${V111_SLP[i - 1][0]}% < S ≤ ${c[0]}%`), res.A[i], res.At > 0 ? res.A[i] / res.At * 100 : 0]); }
function v111SlpCsv() {
  const res = v111SlpRun(); if (!res) return; const L = [['範圍', res.name], ['平均坡度（面積加權）%', res.avg.toFixed(2)], ['三角形數', res.n], [], ['級別', '坡度範圍', '面積 m²', '百分比 %']].concat(v111SlpRows(res).map(r => [r[0], r[1], r[2].toFixed(2), r[3].toFixed(2)])).concat([['合計', '', res.At.toFixed(2), '100.00']]);
  const csv = '﻿' + L.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n'); const b = new Blob([csv], { type: 'text/csv' }), u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = '坡度分析.csv'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000);
  updateStatus(`📐 已匯出坡度分析表（${res.name}，平均坡度 ${res.avg.toFixed(1)}%）`);
}
function v111SlpDxfText() {   // 坡度分級圖 DXF（R12，每級一圖層 SLOPE_n，三角形 SOLID 填色＋分級表）
  const res = v111SlpRun(); if (!res) return null; const P = state.points, o = ['0', 'SECTION', '2', 'ENTITIES'];
  const f = v => (+v).toFixed(3);
  res.tri.forEach(([a, b, c, k]) => { const A = P[a], B = P[b], C = P[c]; o.push('0', 'SOLID', '8', 'SLOPE_' + (k + 1), '62', String(V111_SLP_ACI[k]), '10', f(A.x), '20', f(A.y), '30', '0', '11', f(B.x), '21', f(B.y), '31', '0', '12', f(C.x), '22', f(C.y), '32', '0', '13', f(C.x), '23', f(C.y), '33', '0'); });
  let x0 = Infinity, y1 = -Infinity; res.tri.forEach(([a]) => { x0 = Math.min(x0, P[a].x); y1 = Math.max(y1, P[a].y); }); const th = 2, tx = x0, ty = y1 + 10 * th;
  const U = t => String(t).replace(/[^\x00-\x7f]/g, ch => '\\U+' + ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')), txt = (x, y, s, h) => o.push('0', 'TEXT', '8', 'SLOPE_TABLE', '62', '7', '10', f(x), '20', f(y), '30', '0', '40', f(h || th), '1', U(s));
  txt(tx, ty + 2 * th, `坡度分析 ${res.name}  平均坡度 ${res.avg.toFixed(1)}%`, th * 1.2);
  v111SlpRows(res).forEach((r, i) => { const y = ty - i * th * 1.6; o.push('0', 'SOLID', '8', 'SLOPE_TABLE', '62', String(V111_SLP_ACI[i]), '10', f(tx), '20', f(y), '30', '0', '11', f(tx + 3 * th), '21', f(y), '31', '0', '12', f(tx), '22', f(y + th), '32', '0', '13', f(tx + 3 * th), '23', f(y + th), '33', '0'); txt(tx + 4 * th, y, `${r[0]} ${r[1]}  ${r[2].toFixed(1)} m²  ${r[3].toFixed(1)}%`); });
  o.push('0', 'ENDSEC', '0', 'EOF'); return o.join('\r\n');
}
function v111SlpDxf() { const t = v111SlpDxfText(); if (!t) return; const b = new Blob([t], { type: 'application/dxf' }), u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = '坡度分級圖.dxf'; document.body.appendChild(x); x.click(); x.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); updateStatus('📐 已匯出坡度分級圖 DXF（圖層 SLOPE_1～SLOPE_7、SLOPE_TABLE）'); }
function v111SlpFill(t) {   // 平面著色：分析開啟時依七級著色（只畫範圍內），否則維持原來的青色深淺
  const S = state.slp; if (!(S && S.on)) { const alpha = Math.min(0.55, (t.slope / 45) * 0.5 + 0.05); return `rgba(0, 240, 255, ${alpha.toFixed(2)})`; }
  if (!V111.rng || V111.rngK !== S.rng + '|' + S.clW) { V111.rng = v111RngPoly(); V111.rngK = S.rng + '|' + S.clW; }
  const m = v111TriPct(t); if (!V111.rng.test(m.cx, m.cy)) return 'rgba(0,0,0,0)'; return V111_SLP[v111Cls(m.pct)][2] + 'a6';
}

/* ---------- UI ---------- */
function v111Set(k, v) {
  pushUndoSnapshot(); const R = v111Road();
  if (k === 'on' || k === 'wid' || k === 'se') R[k] = !!v; else if (k === 'dOn') R.ditch.on = !!v; else if (/^d[bdm]$/.test(k)) { const x = +v; if (Number.isFinite(x) && x >= 0) R.ditch[k.slice(1)] = x; } else if (k === 'sh') R.sh = v === '' ? null : Math.max(0, +v); else { const x = +v; if (Number.isFinite(x) && x > 0) R[k] = x; }
  RV_SIG = ''; rebuildAlignmentAndSections(); v90PvUI(true);
  if (k === 'on') updateStatus(R.on ? '🛣 已啟用道路標準橫斷面：有鋪面的路段依左右路寬、路肩、路拱、邊溝與挖填坡自動接地，土方照此計算' : '已關閉道路標準橫斷面（回到原設計線）');
}
function v111SlpSet(k, v) { const S = v111Slp(); if (k === 'on') S.on = !!v; else if (k === 'rng') S.rng = v; else if (k === 'clW') S.clW = Math.max(1, +v || 30); V111.rng = null; v111SlpRun(); v111SlpUI(); requestRedraw(); }
function v111RoadUI() {
  const sel0 = document.querySelector('select[onchange^="v90RuleSet"]'), host = sel0 && sel0.closest('.rvab'); if (!host || host.querySelector('#v111road')) return;
  const R = v111Road(), num = (k, v, w, st) => `<input class="input-num" type="number" style="width:${w || 44}px;" step="${st || 0.05}" value="${v}" onchange="v111Set('${k}',this.value)">`;
  const ex = (state.sections || []).find(s => s.bkInfo && ((s.bkInfo.L && s.bkInfo.L.mode === 'road') || (s.bkInfo.R && s.bkInfo.R.mode === 'road')));
  host.insertAdjacentHTML('beforeend', `<details id="v111road" style="margin-top:6px;font-size:10.5px;"${V111.open ? ' open' : ''} ontoggle="V111.open=this.open"><summary style="cursor:pointer;"><b>道路標準橫斷面</b>（${R.on ? '啟用' : '未啟用'}）</summary>
    <label style="display:flex;gap:4px;align-items:center;margin-top:3px;"><input type="checkbox"${R.on ? ' checked' : ''} onchange="v111Set('on',this.checked)"> 啟用（有鋪面區間的路段：左右路寬分開、路肩、路拱、邊溝、挖填坡自動接地；土方與護岸位置照此計算）</label>
    <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:3px;"><span>挖方坡 1:</span>${num('cut', R.cut)}<span>填方坡 1:</span>${num('fill', R.fill)}<span>路肩每側</span><input class="input-num" type="number" style="width:44px;" step="0.05" value="${R.sh ?? ''}" placeholder="${v111Sh()}" onchange="v111Set('sh',this.value)"><span>m（空白＝依規範：一級 0.75、二三級 0.5、四級 0.3）</span></div>
    <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:3px;"><label><input type="checkbox"${R.ditch.on ? ' checked' : ''} onchange="v111Set('dOn',this.checked)"> 挖方側邊溝</label><span>底寬</span>${num('db', R.ditch.b)}<span>深</span>${num('dd', R.ditch.d)}<span>側坡 1:</span>${num('dm', R.ditch.m)}<span>m</span></div>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:3px;"><label><input type="checkbox"${R.wid ? ' checked' : ''} onchange="v111Set('wid',this.checked)"> 彎道內側加寬</label><label><input type="checkbox"${R.se ? ' checked' : ''} onchange="v111Set('se',this.checked)"> 彎道超高</label><span style="color:var(--text-muted);">（依農路規範表，選農路一～四級時才有）</span></div>
    <div style="color:var(--text-muted);margin-top:2px;">路拱：RC、AC 2%，碎石／級配 3%（依鋪面類別）。路寬取各鋪面區間的左寬、右寬；沒有鋪面的路段維持原設計線。${R.on && !ex ? '<span style="color:#dc2626;">目前沒有斷面套到道路斷面：請先新增鋪面區間。</span>' : ''}</div></details>`);
}
function v111SlpUI() {
  let box = document.getElementById('v111slp'); const host = document.getElementById('tab-tin'); if (!host) return;
  if (!box) { box = document.createElement('div'); box.id = 'v111slp'; box.className = 'sec-card folded'; host.appendChild(box); }
  const S = v111Slp(), res = S.res, opts = [['all', '全部地形（三角網）'], ['cl', '中心線兩側']].concat((state.dzCases || []).map((c, i) => ['dz:' + i, `崩塌地整治區：${c.name || '#' + (i + 1)}`]));
  const rows = res ? v111SlpRows(res).map((r, i) => `<tr><td><span style="display:inline-block;width:10px;height:10px;background:${V111_SLP[i][2]};margin-right:3px;"></span>${r[0]}</td><td>${r[1]}</td><td style="text-align:right;">${r[2].toFixed(1)}</td><td style="text-align:right;">${r[3].toFixed(1)}</td></tr>`).join('') : '';
  const wasOpen = !box.classList.contains('folded');
  box.innerHTML = `<div class="sec-title" style="cursor:pointer;" onclick="this.parentNode.classList.toggle('folded')"><span>📐 坡度分析（水保七級）</span></div><div class="v111b" style="font-size:11px;">
    <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;"><span>範圍</span><select class="input-select" onchange="v111SlpSet('rng',this.value)">${opts.map(o => `<option value="${o[0]}"${o[0] === S.rng ? ' selected' : ''}>${escAttr(o[1])}</option>`).join('')}</select>${S.rng === 'cl' ? `<span>各</span><input class="input-num" type="number" style="width:44px;" value="${S.clW}" onchange="v111SlpSet('clW',this.value)"><span>m</span>` : ''}</div>
    <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:4px;"><button class="btn primary" onclick="v111SlpRun();v111SlpUI();">計算</button><label><input type="checkbox"${S.on ? ' checked' : ''} onchange="v111SlpSet('on',this.checked)"> 平面著色</label><button class="btn" onclick="v111SlpCsv()">匯出表格</button><button class="btn" onclick="v111SlpDxf()">匯出 DXF</button></div>
    ${res ? `<div style="margin-top:4px;">${escAttr(res.name)}：平均坡度 <b>${res.avg.toFixed(1)}%</b>（面積加權）、面積 ${res.At.toFixed(1)} m²（平面積）</div><table style="width:100%;font-size:10.5px;border-collapse:collapse;margin-top:2px;"><tr><th style="text-align:left;">級別</th><th style="text-align:left;">坡度</th><th style="text-align:right;">面積 m²</th><th style="text-align:right;">%</th></tr>${rows}</table>` : '<div style="color:var(--text-muted);margin-top:4px;">按「計算」：以三角網每個三角形的坡度分級，統計平面面積。</div>'}
    <div style="color:var(--text-muted);margin-top:3px;">分級：一級 ≤5%、二級 5～15%、三級 15～30%、四級 30～40%、五級 40～55%、六級 55～100%、七級 >100%（水土保持技術規範）。</div></div>`;
  if (wasOpen) box.classList.remove('folded');
}

/* ---------- 掛上 ---------- */
window.addEventListener('load', () => {
  // 斷面參數：道路模式下，無護岸側的 e 改用該側路寬；記下目前樁號給 rvBank 判斷左右
  try { const _p = rvParams; rvParams = function (params, s, side) { const r = _p.apply(this, arguments); V111.cur = null;
      try { if (v111On()) { ['L', 'R'].forEach(sd => { if (!params.rv[sd]) { const w = v111Half(s, sd); if (w !== null) params['e' + sd] = w; } }); V111.cur = { s, k: 0, zc: null }; } } catch (e) { } return r; }; } catch (e) { console.error('v111 rvParams', e); }
  // 道路模式：讀取寬度要涵蓋挖填坡接地點（高差 × 坡比＋路寬＋路肩＋邊溝，最多 120 m）
  try { const _r = stReachAt; stReachAt = function (s) { const r0 = _r.apply(this, arguments); try { if (v111On()) { const wL = v111Half(s, 'L'), wR = v111Half(s, 'R'); if (wL !== null || wR !== null) { const R = v111Road(), zc = getDesignZ(s), g = groundAt(s), dz = Number.isFinite(zc) && Number.isFinite(g) ? Math.abs(zc - g) : 5, D = R.ditch && R.ditch.on ? R.ditch.b + 2 * R.ditch.d * R.ditch.m : 0;
        return Math.max(r0, Math.min(120, Math.max(wL || 0, wR || 0) + v111Sh() + D + (dz + 6) * Math.max(R.cut, R.fill) + 2)); } } } catch (e) { } return r0; }; } catch (e) { console.error('v111 reach', e); }
  // 護岸 e 自動（W/2）時，道路模式改用該側路寬（做法 A）
  try { const _a = rvAt; rvAt = function (rv, s, eDef) { if (v111On() && rv && rv.e0 === null && rv.e1 === null && (rv.side === 'L' || rv.side === 'R')) { const w = v111Half(s, rv.side); if (w !== null) { const A = [].slice.call(arguments); A[2] = w; return _a.apply(this, A); } } return _a.apply(this, arguments); }; } catch (e) { console.error('v111 rvAt', e); }
  try { const _b = rvBank; rvBank = function (R, e, zc, hS, g, BF) { if (!R && V111.cur && V111.cur.k < 2) { const sd = V111.cur.k === 0 ? 'L' : 'R'; V111.cur.k++; const rd = v111Side(V111.cur.s, sd, zc, g, hS); if (rd) { const pts = rd.br.map(q => q[0]).filter(a => a > 1e-9); return { B: { mode: 'road', e: 1e9, rd, sd }, pts }; } } else if (R && V111.cur) V111.cur.k++; return _b.apply(this, arguments); }; } catch (e) { console.error('v111 rvBank', e); }
  try { const _d = designOffsetZ; designOffsetZ = function (off, zc, p, slope, gZ, bk) { const B = bk ? bk[off < 0 ? -1 : 1] : null; if (B && B.mode === 'road') return Math.abs(off) <= 1e-9 ? zc : v111Z(B.rd, Math.abs(off), gZ); if (Math.abs(off) <= 1e-9 && bk && ((bk[-1] && bk[-1].mode === 'road') || (bk[1] && bk[1].mode === 'road'))) return zc; return _d.apply(this, arguments); }; } catch (e) { console.error('v111 dz', e); }
  try { const _u = v90PvUI; v90PvUI = function () { const r = _u.apply(this, arguments); try { v111RoadUI(); } catch (e) { console.error('v111 ui', e); } return r; }; } catch (e) { }
  try { const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); const Z = {}; if (state.road) Z.road = JSON.parse(JSON.stringify(state.road)); if (state.slp) Z.slp = { on: !!state.slp.on, rng: state.slp.rng, clW: state.slp.clW }; if (Object.keys(Z).length) o.data.v111 = Z; return o; };
    const _ap = applyProject; applyProject = function (obj) { try { const Z = (obj && obj.data && obj.data.v111) || {}; state.road = Z.road ? Object.assign(v111RoadDef(), Z.road, { ditch: Object.assign(v111RoadDef().ditch, Z.road.ditch || {}) }) : null; state.slp = Z.slp ? Object.assign({ on: false, rng: 'all', clW: 30, res: null }, Z.slp) : null; V111.rng = null; } catch (e) { } const r = _ap.apply(this, arguments); try { v111SlpUI(); } catch (e) { } return r; }; } catch (e) { console.error('v111 proj', e); }
  try { if (typeof switchSideTab === 'function') { const _s = switchSideTab; switchSideTab = function (id) { const r = _s.apply(this, arguments); if (id === 'tab-tin') try { v111SlpUI(); } catch (e) { } return r; }; } } catch (e) { }
  // 復原：道路斷面設定跟著主程式快照一起進退
  try { V111.us = []; const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { const n0 = state.undoStack.length, r = _pu.apply(this, arguments); V111.us.push(JSON.stringify(state.road || null)); if (V111.us.length > state.undoStack.length) V111.us.splice(0, V111.us.length - state.undoStack.length); return r; };
    const _un = undoLastAction; undoLastAction = function () { const had = state.undoStack.length > 0, rd = had && V111.us.length ? V111.us.pop() : undefined; if (rd !== undefined) state.road = JSON.parse(rd); return _un.apply(this, arguments); }; } catch (e) { console.error('v111 undo', e); }
  setTimeout(() => { try { v111SlpUI(); } catch (e) { } }, 300);
});
