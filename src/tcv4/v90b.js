/* ===== v9.0 B：依地面產生設計線（第 8 項）＋沿線擋土牆位置（第 9 項） ===== */
function v90GroundPts() {
  const m = new Map();
  (state.sections || []).forEach(s => { if (Number.isFinite(s.groundCenter)) { const k = +s.sta.toFixed(2); if (!m.has(k)) m.set(k, s.groundCenter); } });
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([sta, z]) => ({ sta, z }));
}
function v90DP(P, tol) {   // Douglas–Peucker（垂直差）
  const keep = new Array(P.length).fill(false); keep[0] = keep[P.length - 1] = true;
  const rec = (a, b) => {
    let mx = -1, mi = -1;
    for (let i = a + 1; i < b; i++) { const t = (P[i].sta - P[a].sta) / ((P[b].sta - P[a].sta) || 1), z = P[a].z + (P[b].z - P[a].z) * t, d = Math.abs(P[i].z - z); if (d > mx) { mx = d; mi = i; } }
    if (mx > tol && mi > 0) { keep[mi] = true; rec(a, mi); rec(mi, b); }
  };
  if (P.length > 2) rec(0, P.length - 1);
  return P.filter((p, i) => keep[i]);
}
function v90ProfileFromGround(tol, dz) {
  if (!state.alignment || !(state.alignment.segments || []).length) { updateStatus('請先繪製中心線。'); return false; }
  const P = v90GroundPts(); if (P.length < 2) { updateStatus('沒有可用的地面高程（請先匯入地形或 DEM）。'); return false; }
  tol = Number.isFinite(tol) && tol > 0 ? tol : 0.3; dz = Number.isFinite(dz) ? dz : 0;
  const had = (state.profile.vips || []).length >= 2;
  if (had && !confirm('目前已有縱斷面 VIP，產生後會取代它們（Ctrl＋Z 可復原）。繼續？')) return false;
  const S = v90DP(P, tol);
  pushUndoSnapshot();
  state.profile.vips = S.map(p => ({ sta: p.sta, z: +(p.z + dz).toFixed(3), L: 0 }));
  state.profile.vips[0].sta = state.alignment.startSta; state.profile.vips[state.profile.vips.length - 1].sta = state.alignment.endSta;
  rebuildAlignmentAndSections();
  updateStatus('📈 已依地面產生縱斷面設計線：' + S.length + ' 個 VIP（折線，與地面最大差 ≤ ' + tol + ' m' + (dz ? '，整體 ' + (dz > 0 ? '+' : '') + dz + ' m' : '') + '）。需要結構物處再自行調整設計高程。');
  return true;
}
(function () {
  const btn = [...document.querySelectorAll('button')].find(b => /vipAllPolyline/.test(b.getAttribute('onclick') || ''));
  if (!btn || document.getElementById('v90GzBtn')) return;
  const d = document.createElement('div'); d.style.cssText = 'grid-column:1 / span 3;display:flex;gap:4px;align-items:center;font-size:11px;';
  d.innerHTML = '<button class="btn cyan-strong" id="v90GzBtn" style="flex:1;justify-content:center;" title="沿中心線取地面高程，以折線簡化成 VIP（設計線貼地）。道路設計用；有結構物處再自行改設計高程">🏞 依地面產生設計線</button><span>容許差</span><input id="v90GzTol" class="input-num" style="width:44px;" value="0.3"><span>m</span><span>整體</span><input id="v90GzDz" class="input-num" style="width:44px;" value="0"><span>m</span>';
  btn.parentNode.insertBefore(d, btn.nextSibling);
  document.getElementById('v90GzBtn').onclick = () => v90ProfileFromGround(parseFloat(document.getElementById('v90GzTol').value), parseFloat(document.getElementById('v90GzDz').value));
})();

/* 沿線擋土牆位置：上邊坡／下邊坡／自動 → 決定 side（相對前進方向 L/R） */
function v90UpSide(rv) {   // 回傳地面較高的一側 'L'|'R'；資料不足回 null
  const lo = Math.min(rv.s0 ?? -1e9, rv.s1 ?? 1e9), hi = Math.max(rv.s0 ?? -1e9, rv.s1 ?? 1e9);
  let a = 0, na = 0, b = 0, nb = 0;
  (state.sections || []).forEach(sec => {
    if (!(sec.sta >= lo - 1e-6 && sec.sta <= hi + 1e-6) || !sec.samples) return;
    sec.samples.forEach(p => { const o = p.offset; if (!Number.isFinite(p.groundZ)) return; if (o <= -2 && o >= -12) { a += p.groundZ; na++; } else if (o >= 2 && o <= 12) { b += p.groundZ; nb++; } });
  });
  if (!na || !nb) return null;
  return a / na > b / nb ? 'L' : 'R';   // offset<0 為左側
}
function v90ApplyRvPos(rv) {
  if (!rv || !rv.pos || rv.pos === 'manual') return false;
  const up = v90UpSide(rv); if (!up) return false;
  const want = rv.pos === 'dn' ? (up === 'L' ? 'R' : 'L') : up;   // 'up' 與 'auto'：預設擋土牆在上邊坡
  if (rv.side === want) return false; rv.side = want; return true;
}
if (typeof rebuildAlignmentAndSections === 'function') {
  const _rb90 = rebuildAlignmentAndSections;
  rebuildAlignmentAndSections = function () {
    let ch = false; (state.revs || []).forEach(r => { if (v90ApplyRvPos(r)) ch = true; });
    if (ch && typeof RV_SIG !== 'undefined') RV_SIG = '';
    return _rb90.apply(this, arguments);
  };
}
function v90RvPos(v) {
  const rv = state.revs[state.rvSel]; if (!rv) return;
  pushUndoSnapshot(); rv.pos = v === 'manual' ? '' : v;
  if (rv.pos) { if (!v90UpSide(rv)) updateStatus('資料不足，無法判斷上下邊坡（需要橫斷面地面資料）。'); else v90ApplyRvPos(rv); }
  RV_SIG = ''; rebuildAlignmentAndSections();
  if (rv.pos) updateStatus('🧱 位置＝' + ({ auto: '自動', up: '上邊坡', dn: '下邊坡' }[rv.pos]) + '：目前放在' + (rv.side === 'L' ? '左側' : '右側') + '（自動＝擋土牆放上邊坡；中心線或地形改了會重新判斷）。');
}
if (typeof rvRenderUI === 'function') {
  const _rvr90 = rvRenderUI;
  rvRenderUI = function () {
    const r = _rvr90.apply(this, arguments);
    try {
      const sel = document.querySelector('#rvBox select[data-rv="side"]');
      if (sel && !sel.parentNode.querySelector('.v90pos')) {
        const rv = state.revs[state.rvSel], s = document.createElement('select'); s.className = 'input-select v90pos'; s.style.width = '78px';
        s.title = '相對地形的位置：上邊坡＝擋土牆在較高的一側（擋土）；下邊坡＝較低的一側（路基填方側）；自動＝上邊坡。選了就由地形決定左右，不再手動';
        s.innerHTML = '<option value="manual">位置：手動</option><option value="auto">自動</option><option value="up">上邊坡</option><option value="dn">下邊坡</option>';
        s.value = (rv && rv.pos) || 'manual'; s.onchange = () => v90RvPos(s.value);
        sel.parentNode.insertBefore(s, sel.nextSibling);
      }
    } catch (e) { }
    return r;
  };
}
