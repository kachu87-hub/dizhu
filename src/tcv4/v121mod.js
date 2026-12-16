/* ============ v12.1：62 曲型副壩／原圖壩依護岸實際位置截斷／61 控制點表 e－樁號折線圖 ============ */
const V121 = { rv: null, chart: true };   // chart：窄抽屜（表上方）時折線圖是否展開（記住使用者收合）

/* ---------- 62 截斷：以「這段護岸」實際牆腳 e 求與壩平面外形的交點 ----------
   原本 cdamFace／v102SltZone 用設計寬一半 rvEDefAt，且曲型副壩在弧寬範圍內一律截在弧端翼牆
   → 截斷落在壩下游、護岸穿過弧身；壩左右移、護岸改 e 都不更新。 */
function v121Cross(poly, X) {   // 折線（閉合）與直線 x＝X 的交點 u 值
  const U = [], n = poly.length;
  for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; if ((a[0] - X) * (b[0] - X) > 0 || Math.abs(b[0] - a[0]) < 1e-9) continue; U.push(a[1] + (b[1] - a[1]) * (X - a[0]) / (b[0] - a[0])); }
  return U;
}
const V121M = new WeakMap();   // 幾何物件（P／sltViews）→ Map(護岸位置鍵 → 截斷區)；rvPiecesInfo 每次都會叫 rvZones，要快取
function v121Memo(obj, key, f) { if (!obj || typeof obj !== 'object') return f(); let m = V121M.get(obj); if (!m) { m = new Map(); V121M.set(obj, m); } if (m.has(key)) return m.get(key); const v = f(); if (m.size > 200) m.clear(); m.set(key, v); return v; }
function v121E(rv, s) { return rvERaw(rv, s, rvEDefAt(s)); }   // 牆腳距中心線（含拉寬、目標線）
function v121CdamZone(st, rv) {   // 曲型副壩：牆腳在弧寬內 → 弧身上游面～下游面；超出弧端回傳 null（沿用翼牆邏輯）
  const P = sltRun(st).P, sg = rvSg(rv), off = +(st.p && st.p.off) || 0;
  return v121Memo(P, [st.sta, st.dir, off, rv.side, rv._v121, V121.gen].join('|'), () => {
  const F = v121Memo(P, 'frame', () => TCO_S.cdam.geo.frame(P));
  let s = st.sta, out = null;
  for (let it = 0; it < 4; it++) {
    const X = (sg * v121E(rv, s) * st.dir - off) * 100; if (Math.abs(X) >= P.x0E) return null;
    const U = v121Cross(F, X); if (U.length < 2) return null;
    const u0 = Math.min(...U), u1 = Math.max(...U), sA = st.sta + st.dir * u0 / 100, sB = st.sta + st.dir * u1 / 100;
    out = { a: Math.min(sA, sB), b: Math.max(sA, sB), sUp: sA, endS: sB };
    const m = (out.a + out.b) / 2; if (Math.abs(m - s) < 0.005) break; s = m;
  }
  return out; });
}
function v121SltZone(st, rv) {   // 原圖型式：同 v102SltZone，但用實際 e，且取白線與 x＝牆腳的實際交點
  const V = sltViews(st); if (!V || !V.plan || !V.plan.length) return null;
  const sg = rvSg(rv), off = +(st.p && st.p.off) || 0;
  return v121Memo(V, [st.sta, st.dir, off, rv.side, rv._v121, V121.gen].join('|'), () => {
  const body = V.plan.filter(q => !q.c || /^#fff(fff)?$/i.test(q.c)), src = body.length ? body : V.plan;
  let s = st.sta, out = null;
  for (let it = 0; it < 4; it++) {
    const xs = sg * v121E(rv, s) * st.dir - off, U = [];
    src.forEach(q => { const p = (q.p || []).map(r => [r[1], r[0]]); if (p.length < 2) return; for (let i = 1; i < p.length; i++) U.push(...v121Cross([p[i - 1], p[i]], xs).slice(0, 1)); });
    if (U.length < 2) return null;
    const u0 = Math.min(...U), u1 = Math.max(...U), sA = st.sta + st.dir * u0, sB = st.sta + st.dir * u1;
    out = { a: Math.min(sA, sB), b: Math.max(sA, sB), sUp: sA, endS: sB };
    const m = (out.a + out.b) / 2; if (Math.abs(m - s) < 0.005) break; s = m;
  }
  return out; });
}
{ const _rz = rvZones; rvZones = function () {
    const Z = _rz.apply(this, arguments), rv = V121.rv; if (!rv) return Z;
    return Z.map(z => {
      const st = (state.structs || []).find(t => t.id === z.sid); if (!st) return z;
      let U = null;
      try { if (z.cdam && st.sty === 'cdam') U = v121CdamZone(st, rv); else if (z.slt) U = v121SltZone(st, rv); } catch (e) { U = null; }
      return U ? Object.assign({}, z, U) : z;
    });
  }; }
function v121Sig(rv) {   // 護岸在各曲型／原圖壩處的牆腳 e（e 變了就要重算截斷）
  let s = ''; (state.structs || []).forEach(st => { if (!(typeof sltOn === 'function' && sltOn(st))) return; try { s += st.id + ':' + v121E(rv, st.sta).toFixed(3) + ':' + ((st.p && st.p.off) || 0) + ';'; } catch (e) { } });
  return s;
}
/* 簽章只在每次重建（前、後各一次）重算一次：rvPiecesInfo 每次重建被呼叫上千次，逐次算 e 太慢 */
V121.gen = 0;
{ const _rb = rebuildAlignmentAndSections; rebuildAlignmentAndSections = function () { V121.gen++; try { return _rb.apply(this, arguments); } finally { V121.gen++; } }; }
{ const _pi = rvPiecesInfo; rvPiecesInfo = function (rv) {
    const o = V121.rv; V121.rv = rv;
    try { if (rv._v121g !== V121.gen) { rv._v121g = V121.gen; const k = v121Sig(rv); if (rv._v121 !== k) { rv._v121 = k; rv._pck = null; } } return _pi.apply(this, arguments); }
    finally { V121.rv = o; }
  }; }

/* ---------- 61 控制點表：e－樁號小折線圖（寬時在表右、窄時在表上方可收合；表格列／平面點／圖上點三向亮顯） ---------- */
(function () {
  const st = document.createElement('style');
  st.textContent = `
  #v83Drawer .v121-wrap { display:flex; gap:12px; align-items:flex-start; }
  #v83Drawer .v121-wrap > .v120-cols { flex:0 1 auto; min-width:0; }
  #v83Drawer .v121-ch { flex:0 0 auto; position:sticky; top:var(--v120-bh, 26px); }
  #v83Drawer .v121-ch summary { font-size:11px; color:#94a3b8; cursor:pointer; user-select:none; }
  #v83Drawer .v121-ch svg { display:block; background:rgba(148,163,184,.06); border:1px solid rgba(148,163,184,.25); border-radius:4px; }
  #v83Drawer .v121-ch circle.v121-p { cursor:pointer; }
  #v83Drawer .v121-ch circle.v121-p.on { r:5.5px; fill:#22d3ee; stroke:#0b1018; }
  `;
  document.head.appendChild(st);
})();
const V121_CW = 260, V121_CH = 150, V121_NARROW = 2 * (V120_COLW + 10) + V121_CW + 12 + 16;   // 放得下 2 欄表＋折線圖才放右邊，否則放表上方（表格不少欄）
{ const _c = v120Cols; v120Cols = function (pg) { const w = (pg && pg.clientWidth) || 600; if (w >= V121_NARROW && v121HasCps()) return Math.max(1, Math.floor((w - 16 - V121_CW - 12 + 10) / (V120_COLW + 10))); return _c.apply(this, arguments); }; }
function v121HasCps() { try { const rv = v119CpRv(); return !!(rv && rv.cps && rv.cps.length); } catch (e) { return false; } }
function v121ChartSvg(rv, w, hh) {
  const cps = rv.cps || [], L = rvLim(rv), h = hh || V121_CH, ml = 34, mr = 8, mt = 8, mb = 20;
  const N = 80, cur = []; for (let i = 0; i <= N; i++) { const s = L.a + (L.b - L.a) * i / N; let e = null; try { e = v121E(rv, s) - rvWiden(rv, s); } catch (er) { } if (Number.isFinite(e)) cur.push([s, e]); }
  const es = cur.map(q => q[1]).concat(cps.map(c => c.e)); let e0 = Math.min(...es), e1 = Math.max(...es); if (!(e1 - e0 > 0.2)) { const m = (e0 + e1) / 2; e0 = m - 0.5; e1 = m + 0.5; } const pad = (e1 - e0) * 0.08; e0 -= pad; e1 += pad;
  const X = s => ml + (s - L.a) / ((L.b - L.a) || 1) * (w - ml - mr), Y = e => mt + (e1 - e) / (e1 - e0) * (h - mt - mb);
  const sec = state.sections && state.sections[state.selectedStaIdx], s0 = sec ? sec.sta : null;
  const tk = n => Array.from({ length: n + 1 }, (_, i) => i / n);
  let g = '';
  tk(3).forEach(t => { const e = e0 + (e1 - e0) * t, y = Y(e).toFixed(1); g += `<line x1="${ml}" x2="${w - mr}" y1="${y}" y2="${y}" stroke="rgba(148,163,184,.15)"/><text x="${ml - 3}" y="${+y + 3}" fill="#94a3b8" font-size="9" text-anchor="end">${e.toFixed(1)}</text>`; });
  tk(2).forEach(t => { const s = L.a + (L.b - L.a) * t, x = X(s).toFixed(1); g += `<text x="${x}" y="${h - 6}" fill="#94a3b8" font-size="9" text-anchor="${t === 0 ? 'start' : t === 1 ? 'end' : 'middle'}">${formatStation(s)}</text>`; });
  if (s0 !== null && s0 >= L.a && s0 <= L.b) g += `<line x1="${X(s0).toFixed(1)}" x2="${X(s0).toFixed(1)}" y1="${mt}" y2="${h - mb}" stroke="#facc15" stroke-dasharray="3 3" stroke-width="1"><title>目前橫斷面 ${formatStation(s0)}</title></line>`;
  g += `<polyline points="${cur.map(q => X(q[0]).toFixed(1) + ',' + Y(q[1]).toFixed(1)).join(' ')}" fill="none" stroke="rgba(34,211,238,.35)" stroke-width="3"><title>實際牆腳 e（含順接修圓前）</title></polyline>`;
  g += `<polyline points="${cps.map(c => X(c.s).toFixed(1) + ',' + Y(c.e).toFixed(1)).join(' ')}" fill="none" stroke="#22d3ee" stroke-width="1.2"/>`;
  cps.forEach((c, k) => { g += `<circle class="v121-p${k === V120.foc || k === V120.hov ? ' on' : ''}" data-k="${k}" cx="${X(c.s).toFixed(1)}" cy="${Y(c.e).toFixed(1)}" r="3.5" fill="#0b1018" stroke="#22d3ee" stroke-width="1.4" onclick="v121Pick(${k})"><title>控${k + 1} ${formatStation(c.s)} e=${rvF(c.e)}</title></circle>`; });
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${g}</svg>`;
}
function v121Pick(k) {   // 圖上點 → 表格該列（焦點到 e 欄，圖面同點亮）
  const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'); if (!pg) return;
  const inp = pg.querySelector(`input[data-v119cp="${k}|e"]`); if (!inp) return;
  const tr = inp.closest('tr'); if (tr) { const pr = pg.getBoundingClientRect(), r = tr.getBoundingClientRect(); if (r.top < pr.top + 40 || r.bottom > pr.bottom) pg.scrollTop += (r.top - pr.top) - pg.clientHeight / 2; }
  inp.focus(); inp.select();
}
function v121ChartHi() { document.querySelectorAll('#v83Drawer .v121-ch circle.v121-p').forEach(c => { const k = +c.dataset.k; c.classList.toggle('on', k === V120.foc || k === V120.hov); }); }
{ const _h = v120RowHi; v120RowHi = function () { const r = _h.apply(this, arguments); v121ChartHi(); return r; }; }
/* 平面懸停（v120 的 mousemove 已更新 V120.hov）→ 圖上同點亮 */
{ let last = -2; window.addEventListener('mousemove', e => {
    const c = e.target && e.target.closest ? e.target.closest('#v83Drawer .v121-ch circle.v121-p') : null;   // 圖上點懸停 → 平面同點亮（v120 的監聽會先把 hov 清成 -1）
    if (c) { const k = +c.dataset.k; if (V120.hov !== k) { V120.hov = k; requestRedraw(); } }
    if (V120.hov !== last) { last = V120.hov; v121ChartHi(); }
  }, false); }
{ const _r = v119CpRender; v119CpRender = function () {
    let first = false, sc0 = 0; try { first = !V120.lastOpen || V120.lastRv !== v119CpRv(); const p0 = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'); sc0 = p0 ? p0.scrollTop : 0; } catch (e) { }
    const r = _r.apply(this, arguments);
    try {
      const pg = document.querySelector('#v83Drawer .v83-pg[data-pg="rvcp"]'), rv = v119CpRv(); if (!pg || !rv || !(rv.cps && rv.cps.length)) return r;
      const cols = pg.querySelector('.v120-cols'); if (!cols) return r;
      const wide = pg.clientWidth >= V121_NARROW, w = wide ? V121_CW : Math.max(240, Math.min(560, pg.clientWidth - 24));
      const box = document.createElement('details'); box.className = 'v121-ch'; box.open = wide || V121.chart;
      box.innerHTML = `<summary>e（m）－樁號折線圖（點選圖上點跳到該列）</summary>`;
      box.addEventListener('toggle', () => { if (!wide) V121.chart = box.open; });
      if (wide) { const wr = document.createElement('div'); wr.className = 'v121-wrap'; cols.parentNode.insertBefore(wr, cols); wr.appendChild(cols); wr.appendChild(box); }
      else { box.style.position = 'static'; box.style.marginBottom = '4px'; cols.parentNode.insertBefore(box, cols); }
      const cw = wide ? Math.max(V121_CW, Math.min(620, pg.clientWidth - cols.offsetWidth - 40)) : w;   // 寬時吃掉表格右邊剩下的空間
      box.insertAdjacentHTML('beforeend', v121ChartSvg(rv, cw, wide ? V121_CH : 110));
      if (!first) pg.scrollTop = sc0;   // 重畫時先不含圖、捲動被截短 → 還原
      else if (!wide) { const tr = pg.querySelector('tr.v120-near'); if (tr) { const pr = pg.getBoundingClientRect(), q = tr.getBoundingClientRect(), z = pr.height / (pg.offsetHeight || pr.height) || 1; pg.scrollTop += (q.top - pr.top + q.height / 2) / z - pg.clientHeight / 2; } }   // 圖插在表上方 → 重新捲到目前樁號附近（抽屜有 zoom：畫面 px ÷ z＝捲動 px）
    } catch (e) { console.warn('v121 chart', e); }
    return r;
  }; }
