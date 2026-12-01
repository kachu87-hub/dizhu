/* ============================================================================
   v101wc.js（v10.1）安定檢核第 1 期（61 號）
   一、全專案「設計條件」卡 state.dc（共用材料、背填土、基礎土質、地震、判定標準表；各構造物可覆寫）
   二、懸臂式擋土牆型式 rwc（倒 T 形，重力式護岸引擎介面）
   三、擋土牆穩定檢核（重力式 rwg／半重力式 rwsg／懸臂式 rwc／重力式護岸 grav）：
       斷面多邊形法（不限型式）；假想背面＝踵板末端鉛直面；常時 Rankine、地震 Mononobe-Okabe；
       傾倒、滑動、偏心、承載；路邊（載重 q）、溪邊（殘留水位差）都支援；只做穩定，不含配筋與加勁式
   四、防砂壩安定檢核（sbmod）改讀設計條件卡
   ============================================================================ */
state.dc = {}; state.wc = {};
const DC_DEF = {
  gc: 2.3, gcr: 2.45, gw: 1.0,                 // 無筋／鋼筋混凝土、水單位重 t/m³
  gt: 1.8, gsat: 2.0, phi: 30, q: 1.0,          // 背填土濕／飽和單位重、內摩擦角、路邊載重 t/m²
  beta: 0, hwr: 0.33,                           // 背填坡 1:n（0＝水平）、溪邊殘留水位＝牆高×比例
  fd: 7, kh: 0.165,                             // 基礎土質（SB_FOUND 索引）、水平地震係數
  sGsub: 1.04, sPhi: 30, sDl: 20,               // 防砂壩：淤砂浸水單位重、淤砂 φ、壩與土壤摩擦角 δ
  crit: { wOn: 2.0, wOe: 1.5, wSn: 1.5, wSe: 1.2, wEn: 6, wEe: 3, wBn: 3.0, wBe: 2.0, dO: 1.2, dS1: 1.1, dS2: 1.15 }
};
const DC_CRIT = [   // [鍵, 構造物, 項目, 常時鍵, 地震鍵, 說明]
  ['w', '擋土牆', '抗傾倒安全係數', 'wOn', 'wOe', '水土保持技術規範：常時 ≥2.0、地震時 ≥1.5'],
  ['w', '擋土牆', '抗滑動安全係數', 'wSn', 'wSe', '水土保持技術規範：常時 ≥1.5、地震時 ≥1.2'],
  ['w', '擋土牆', '偏心距 e ≤ B／', 'wEn', 'wEe', '合力作用點：常時在中央 1/3（B/6）、地震時在中央 2/3（B/3）'],
  ['w', '擋土牆', '承載力安全係數', 'wBn', 'wBe', '極限承載力／最大基礎反力：常時 ≥3.0、地震時 ≥2.0（極限＝容許承載力×3）'],
  ['d', '防砂壩', '抗傾倒安全係數', 'dO', null, '叢書01 式3-79：1.1～1.3，預設 1.2（四種情況共用）'],
  ['d', '防砂壩', '抗滑動 壩高 ≤10 m／>10 m', 'dS1', 'dS2', '叢書01 式3-83：預設 1.1／1.15（此列兩格分別為 ≤10 m、>10 m）']
];
const DC_F = [   // [鍵, 名稱, 單位, 說明, 組]
  ['gc', '無筋混凝土 γc', 't/m³', '重力式擋土牆、防砂壩', 'mat'], ['gcr', '鋼筋混凝土 γc', 't/m³', '半重力式、懸臂式擋土牆', 'mat'], ['gw', '水 γw', 't/m³', '擋土牆用 1.0；防砂壩含砂水另在壩卡（預設 1.1）', 'mat'],
  ['gt', '背填土濕單位重 γt', 't/m³', '一般 1.8～1.9', 'soil'], ['gsat', '背填土飽和單位重 γsat', 't/m³', '殘留水位以下', 'soil'], ['phi', '背填土內摩擦角 φ', '°', '砂質土 30～35、礫質土 35～40', 'soil'],
  ['beta', '背填坡 1:n（0＝水平）', '', '牆頂以上的背填斜坡；0 或空白＝水平', 'soil'], ['q', '路邊載重 q', 't/m²', '路邊擋土牆常時計入（地震時不計）；一般 1.0', 'soil'], ['hwr', '溪邊殘留水位（牆高比例）', '', '牆背水位高出河床＝牆高×比例；預設 1/3', 'soil'],
  ['kh', '水平地震係數 Kh', '', '甲區 0.165、乙區 0.115；Kv＝2Kh/3', 'eq'],
  ['sGsub', '淤砂浸水單位重 γsub', 't/m³', '防砂壩用，設計例 1.04', 'dam'], ['sPhi', '淤砂內摩擦角 φ', '°', '防砂壩用', 'dam'], ['sDl', '壩與土壤摩擦角 δ', '°', '防砂壩用，0～2φ/3', 'dam']
];
function dcV(k) { const o = state.dc || {}; return (o[k] !== undefined && o[k] !== null && o[k] !== '') ? o[k] : DC_DEF[k]; }
function dcC(k) { const c = (state.dc && state.dc.crit) || {}; return Number.isFinite(+c[k]) && c[k] !== null && c[k] !== '' ? +c[k] : DC_DEF.crit[k]; }
function dcSet(k, v) {
  pushUndoSnapshot(); const o = state.dc = state.dc || {};
  if (k.startsWith('crit.')) { o.crit = o.crit || {}; const x = parseFloat(v); o.crit[k.slice(5)] = Number.isFinite(x) ? x : null; }
  else if (k === 'fd') o.fd = +v;
  else { const x = parseFloat(v); o[k] = Number.isFinite(x) ? x : null; }
  dcAfter();
}
function dcAfter() { try { dcRender(); } catch (e) { } try { sbRender(); } catch (e) { } try { wcRender(); } catch (e) { } }
function dcMissing() {   // 尚未在設計條件卡確認（仍是預設值）的條件
  const o = state.dc || {}, m = [];
  if (o.fd === undefined || o.fd === null) m.push(['fd', '基礎土質']);
  if (!['gt', 'phi'].some(k => Number.isFinite(+o[k]) && o[k] !== null)) m.push(['soil', '背填土']);
  if (!Number.isFinite(+o.kh) || o.kh === null) m.push(['kh', '地震係數']);
  return m;
}
function dcTags(extra) {
  const m = dcMissing().concat(extra || []); if (!m.length) return '';
  return `<div style="margin-top:3px;display:flex;flex-wrap:wrap;gap:4px;align-items:center;"><span style="color:var(--text-muted);font-size:10.5px;">使用預設值：</span>${m.map(([k, t]) => `<button class="btn" style="padding:0 6px;font-size:10.5px;border-color:#f59e0b;color:#b45309;" onclick="dcOpen('${k}')" title="到設計條件卡確認">⚠ ${t}</button>`).join('')}</div>`;
}
function dcHTML() {
  const o = state.dc || {}, inp = (k, ph, w) => `<input type="number" class="input-num" step="any" style="width:${w || 64}px;" data-dc="${k}" value="${o[k] ?? ''}" placeholder="${ph}" onchange="dcSet('${k}',this.value)">`;
  const ci = (k) => { const c = o.crit || {}; return k ? `<input type="number" class="input-num" step="any" style="width:52px;" data-dc="crit.${k}" value="${c[k] ?? ''}" placeholder="${DC_DEF.crit[k]}" onchange="dcSet('crit.${k}',this.value)">` : '—'; };
  const grp = (g, t) => `<div class="v101dc-g"><b>${t}</b><div class="v101dc-grid">${DC_F.filter(f => f[4] === g).map(f => `<label title="${escAttr(f[3])}"><span>${f[1]}${f[2] ? `<small> ${f[2]}</small>` : ''}</span>${inp(f[0], DC_DEF[f[0]])}</label>`).join('')}</div></div>`;
  const fd = dcV('fd'), F = SB_FOUND[fd] || SB_FOUND[7];
  const fsel = `<select class="input-select" data-dc="fd" style="width:170px;" onchange="dcSet('fd',this.value)">${SB_FOUND.map((q, i) => `<option value="${i}"${i === fd ? ' selected' : ''}>${q[0]}</option>`).join('')}</select>`;
  const khsel = `<select class="input-select" style="width:150px;" onchange="dcSet('kh',this.value)"><option value="">${o.kh === undefined || o.kh === null ? '（未選，預設甲區）' : '自訂'}</option><option value="0.165"${o.kh === 0.165 ? ' selected' : ''}>甲區 0.165</option><option value="0.115"${o.kh === 0.115 ? ' selected' : ''}>乙區 0.115</option></select>`;
  const Q = (() => { try { const st = (state.structs || []).find(s => (s.type || 'dam') === 'dam'); return st && typeof hyQAt === 'function' ? hyQAt(st.sta, 50) : 0; } catch (e) { return 0; } })();
  const crit = `<table class="pt-table v101dc-t"><thead><tr><th>構造物</th><th>項目</th><th>常時</th><th>地震時</th></tr></thead><tbody>${DC_CRIT.map(r => `<tr title="${escAttr(r[5])}"><td>${r[1]}</td><td style="text-align:left;">${r[2]}</td><td>${ci(r[3])}</td><td>${ci(r[4])}</td></tr>`).join('')}</tbody></table>`;
  return `<div class="v101dc-hd"><b>⚙ 設計條件（全專案）</b><span style="flex:1"></span><button class="btn" onclick="dcClose()">✕</button></div>
  <div class="v101dc-bd">
    <div style="color:var(--text-muted);font-size:10.5px;">各構造物的安定檢核都先讀這裡；個別擋土牆、防砂壩可在自己的卡片覆寫。空白＝灰字預設值。</div>
    <div class="v101dc-g"><b>基礎與地震</b><div class="v101dc-grid"><label title="帶入摩擦係數、浮力係數、容許承載力（叢書01 表3-8、3-11、3-13）"><span>基礎土質</span>${fsel}</label><label><span>摩擦係數 f／容許承載力</span><span style="font-size:11px;">${F[1]}／${F[3]} t/m²</span></label><label><span>地震分區</span>${khsel}</label>${DC_F.filter(f => f[4] === 'eq').map(f => `<label title="${escAttr(f[3])}"><span>${f[1]}</span>${inp(f[0], DC_DEF[f[0]])}</label>`).join('')}</div></div>
    ${grp('mat', '材料')}${grp('soil', '擋土牆背填土與水位')}${grp('dam', '防砂壩淤砂')}
    <div class="v101dc-g"><b>水理</b><div style="font-size:11px;">設計洪峰 Qd：取「水力」頁籤各樁號 Q50（含含砂率）${Q > 0 ? `，目前第一座壩 ${sbF(Q)} m³/s` : '（尚未計算水力，壩卡可直接輸入 Qd）'}；個別壩可在壩卡覆寫。</div></div>
    <div class="v101dc-g"><b>判定標準（可編輯；預設＝水土保持技術規範、叢書01）</b>${crit}</div>
  </div>`;
}
function dcOpen(focus) {
  let el = document.getElementById('v101DcPop');
  if (!el) { el = document.createElement('div'); el.id = 'v101DcPop'; document.body.appendChild(el); }
  el.style.display = 'block'; dcRender(true);
  if (focus) { const k = focus === 'soil' ? 'gt' : focus; const t = el.querySelector(`[data-dc="${k}"]`); if (t) { t.focus(); t.style.outline = '2px solid #f59e0b'; } }
}
function dcClose() { const el = document.getElementById('v101DcPop'); if (el) el.style.display = 'none'; }
function dcRender(force) {
  const el = document.getElementById('v101DcPop'); if (!el || el.style.display === 'none') return;
  if (!force && el.contains(document.activeElement) && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;
  el.innerHTML = dcHTML();
}
(function () {
  const s = document.createElement('style'); s.textContent = `
  #v101DcPop{position:fixed;right:70px;top:70px;width:min(560px,92vw);max-height:80vh;overflow:auto;z-index:9500;background:#ffffff;color:#0f172a;border:1px solid #aab4c4;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:12px;display:none}
  .v101dc-hd{display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border-dim,#ddd);position:sticky;top:0;background:inherit}
  .v101dc-bd{padding:6px 10px 10px}
  .v101dc-g{margin-top:8px}.v101dc-g>b{display:block;font-size:11.5px;color:#0e7490;margin-bottom:3px}
  .v101dc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:3px 10px}
  .v101dc-grid label{display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:11px}
  .v101dc-grid small{color:var(--text-muted)}
  .v101dc-t{font-size:11px;width:100%}.v101dc-t td{padding:1px 4px}
  .v101wc{margin:6px 0;padding:6px 8px;border-radius:4px;font-size:11px;line-height:1.5}
  .v101wc table{font-size:10.5px;width:100%;table-layout:fixed}
  .v101wc td small{color:var(--text-muted);margin-left:2px;font-size:9.5px}
  `; document.head.appendChild(s);
})();

/* ---------------- 二、懸臂式擋土牆 rwc ---------------- */
if (typeof TC_TYPES !== 'undefined' && TC_TYPES.grav && !TC_TYPES.rwc) {
  const G0 = TC_TYPES.grav, pipeP = G0.params.filter(q => q.g === 'pipe');
  tcReg(Object.assign({}, G0, {
    id: 'rwc', cat: 'wall', label: '懸臂式擋土牆', code: '自訂', template: false, prim: 'conc',
    note: '懸臂式（倒 T 形）鋼筋混凝土擋土牆：豎壁＋趾板＋踵板；無標準圖，鋼筋以 kg/m³ 估算並在圖上註明',
    groups: [{ k: 'main', t: '豎壁' }, { k: 'found', t: '底版與開挖' }, { k: 'pipe', t: '排水管' }],
    params: [
      { k: 'H', nm: '牆高 H (設計河床以上)', u: 'm', st: 0.1, def: 4, g: 'main', tip: '設計河床（地面）以上豎壁高' },
      { k: 'b', nm: '豎壁頂寬 b', u: 'm', st: 0.05, def: 0.3, g: 'main' },
      { k: 't', nm: '豎壁底寬 t', u: 'm', st: 0.05, def: H => tcR2(Math.max(0.35, 0.1 * H)), g: 'main', tip: '豎壁與底版交接處厚度（背面斜）' },
      { k: 'n', nm: '豎壁前面坡 1:n', u: '', st: 0.01, def: 0.02, g: 'main', tip: '豎壁前面（水側／路側）斜率，0＝直立' },
      { k: 'Bt', nm: '趾板長 Bt', u: 'm', st: 0.05, def: H => tcR2(Math.max(0.5, 0.2 * H)), g: 'found', tip: '豎壁前面到底版前緣' },
      { k: 'Bh', nm: '踵板長 Bh', u: 'm', st: 0.05, def: H => tcR2(Math.max(0.8, 0.5 * H)), g: 'found', tip: '豎壁背面到底版後緣（上方土重壓住）' },
      { k: 'tb', nm: '底版厚 tb', u: 'm', st: 0.05, def: H => tcR2(Math.max(0.4, 0.1 * H)), g: 'found' },
      { k: 'D', nm: '根入深 D (底版底到河床)', u: 'm', st: 0.1, def: H => tcR2(Math.max(1.0, 0.2 * H)), g: 'found', tip: '須 ≥ 底版厚' },
      { k: 'ww', nm: '開挖工作寬', u: 'm', st: 0.05, def: 0.5, g: 'found' },
      { k: 'rbk', nm: '鋼筋估算量', u: 'kg/m³', st: 5, def: 80, g: 'main', tip: '無配筋表：以每立方公尺混凝土鋼筋量估算（kg/m³），圖上與數量表註明' }
    ].concat(pipeP),
    items: [{ k: 'conc', it: '鋼筋混凝土 (280 kgf/cm²)', u: 'm³', fx: () => '平均斷面法 Σ(A1+A2)/2×L；A＝豎壁＋底版' }, { k: 'form', it: '模板', u: 'm²', fx: () => '豎壁前後面＋底版前後端' },
      { k: 'rebar', it: '鋼筋（kg/m³ 估算，無配筋表）', u: 'kg', fx: R => `混凝土量 × ${rvF(R && R.rbk !== undefined ? R.rbk : 80, 0)} kg/m³` }],
    geo(R, zc) {
      const e = R.e, H = R.H, n = Math.max(0, R.n || 0), tb = Math.max(0.2, R.tb), D = Math.max(tb, R.D), zf = zc - D, zb = zf + tb, zTop = zc + H;
      const asf = e - n * (zc - zb), a0 = e + n * H, a0b = a0 + Math.max(0.1, R.b), asb = asf + Math.max(R.b, R.t), aT = asf - Math.max(0, R.Bt), aH = asb + Math.max(0, R.Bh);
      const pts = [[aT, zf], [aH, zf], [aH, zb], [asb, zb], [a0b, zTop], [a0, zTop], [asf, zb], [aT, zb]];
      const G = { face: [[e, zc], [a0, zTop], [a0b, zTop]], a0, a0b, zTop, zf, zb, aT, aH, asf, asb, aF0: aT - R.ww, aB0: aH + R.ww, th: R.b, run: a0 - e,
        polys: [{ m: 'conc', pts }], form: Math.hypot(a0 - asf, zTop - zb) + Math.hypot(a0b - asb, zTop - zb) + 2 * tb, pipe: null };
      if (R.pon) { const zp = zc + R.pz; if (zp > zb && zp < zTop) { const k = (zp - zb) / (zTop - zb), ab = asb + (a0b - asb) * k, af = asf + (a0 - asf) * k, t = ab - af; if (t > 0) G.pipe = { a0: ab, z0: zp, a1: af, z1: zp - R.psl * t, w: Math.max(R.pdia, 0.035 * H), len: Math.hypot(t, R.psl * t), sp: R.psp, dia: R.pdia }; } }
      return G;
    },
    qty(G, R) { const conc = tcPolyArea(G.polys[0].pts); return { conc, form: G.form, rebar: conc * ((R && Number.isFinite(+R.rbk)) ? +R.rbk : 80) }; },
    stdDims(K) {
      const { dm, X, G, R, zc, T } = K;
      dm(X(G.a0), G.zTop + 0.8, X(G.a0b), G.zTop + 0.8, `b=${rvF(R.b)}`);
      dm(X(G.aH + 1.0), zc, X(G.aH + 1.0), G.zTop, `H=${rvF(R.H)}`, { dx: 0.25 });
      dm(X(G.aH + 1.0), G.zf, X(G.aH + 1.0), G.zb, `tb=${rvF(R.tb)}`, { dx: 0.25 });
      dm(X(G.aT), G.zf - 0.8, X(G.asf), G.zf - 0.8, `Bt=${rvF(R.Bt)}`);
      dm(X(G.asb), G.zf - 0.8, X(G.aH), G.zf - 0.8, `Bh=${rvF(R.Bh)}`);
      dm(X(G.aT), G.zf - 1.6, X(G.aH), G.zf - 1.6, `B=${rvF(G.aH - G.aT)}`);
      try { T(X(G.aH + 2.2), G.zf - 0.2, 0.22, `鋼筋以 ${rvF(R.rbk, 0)} kg/m³ 估算（無配筋表）`, '#fbbf24', 4, 'STD_DIM', { al: 'l', va: 'm' }); } catch (e) { }
    },
    dims(G, R, zc) { return { H: [[G.aH + 0.6, zc], [G.aH + 0.6, G.zTop]], b: [[G.a0, G.zTop + 0.4], [G.a0b, G.zTop + 0.4]], t: [[G.asf, G.zb + 0.3], [G.asb, G.zb + 0.3]], Bt: [[G.aT, G.zf - 0.3], [G.asf, G.zf - 0.3]], Bh: [[G.asb, G.zf - 0.3], [G.aH, G.zf - 0.3]], tb: [[G.aH + 0.3, G.zf], [G.aH + 0.3, G.zb]], D: [[G.aT - 0.3, G.zf], [G.aT - 0.3, zc]], ww: [[G.aF0, G.zf - 0.6], [G.aT, G.zf - 0.6]], pz: G.pipe ? [[G.pipe.a0, zc], [G.pipe.a0, G.pipe.z0]] : null }; },
    checks(R) { return [{ ok: R.b >= 0.25, text: `豎壁頂寬 b=${rvF(R.b)} m ${R.b >= 0.25 ? '≥ 0.25 m' : '< 0.25 m（偏薄）'}` }, { ok: R.D >= R.tb, text: `根入深 D=${rvF(R.D)} m ${R.D >= R.tb ? '≥ 底版厚' : '< 底版厚（已以底版厚計）'}` }]; }
  }));
}

/* ---------------- 三、擋土牆穩定檢核 ---------------- */
const WC_TYPES = ['rwg', 'rwsg', 'rwc', 'grav'];
function wcIs(rv) { return !!rv && WC_TYPES.includes(rv.type) && TC_TYPES[rv.type]; }
function wcEnvDef() { try { return (state.dns || []).some(d => v101DnIsPv(d)) ? 'road' : 'stream'; } catch (e) { return 'stream'; } }
function wcP(rv) {   // 有效條件：設計條件卡 ← 個別覆寫
  const o = (state.wc || {})[rv.id] || {}, g = k => (o[k] !== undefined && o[k] !== null && o[k] !== '') ? +o[k] : dcV(k);
  const fd = o.fd ?? dcV('fd'), F = SB_FOUND[fd] || SB_FOUND[7], env = o.env || wcEnvDef(), rc = rv.type === 'rwsg' || rv.type === 'rwc';
  return { env, fd, fdN: F[0], f: o.f ?? F[1], qa: o.qa ?? F[3], gc: rc ? g('gcr') : g('gc'), gw: dcV('gw'), gt: g('gt'), gsat: g('gsat'), phi: g('phi'), beta: g('beta') || 0,
    q: env === 'road' ? g('q') : 0, hwr: env === 'stream' ? g('hwr') : 0, kh: g('kh'), rc, ov: o };
}
function wcPoly(pts) { let A = 0, cx = 0, cz = 0; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], c = x1 * y2 - x2 * y1; A += c; cx += (x1 + x2) * c; cz += (y1 + y2) * c; } A /= 2; return A ? { A: Math.abs(A), cx: cx / (6 * A), cz: cz / (6 * A) } : { A: 0, cx: 0, cz: 0 }; }
function wcBackAt(polys, z) {   // 高程 z 處牆體最背側 a（水平切線與多邊形交點最大值）
  let m = -Infinity; polys.forEach(P => { for (let i = 0; i < P.length; i++) { const [x1, y1] = P[i], [x2, y2] = P[(i + 1) % P.length]; if ((y1 - z) * (y2 - z) <= 0 && y1 !== y2) m = Math.max(m, x1 + (x2 - x1) * (z - y1) / (y2 - y1)); else if (y1 === z && y2 === z) m = Math.max(m, x1, x2); } }); return m;
}
function wcCalc(rv) {
  const P = wcP(rv), T = TC_TYPES[rv.type], p = rv.p, zc = 0;
  const R = Object.assign({}, p, { e: 0, run: Math.max((p.n || 0) * p.H, 0.001), rv, T }), G = T.geo(R, zc);
  const polys = G.polys.filter(q => q.m !== 'gravel' && q.pts && q.pts.length > 2).map(q => q.pts);
  let zf = Infinity, aT = Infinity, aH = -Infinity; polys.forEach(Q => Q.forEach(([a, z]) => { zf = Math.min(zf, z); aH = Math.max(aH, a); }));
  polys.forEach(Q => Q.forEach(([a, z]) => { if (Math.abs(z - zf) < 1e-6) aT = Math.min(aT, a); }));
  const B = aH - aT, zTop = G.zTop, Hw = zTop - zf, tb = Math.tan(P.beta > 0 ? Math.atan(1 / P.beta) : 0), bt = Math.atan(tb), aBt = wcBackAt(polys, zTop - 1e-6);
  const Hp = Hw + Math.max(0, aH - aBt) * tb;   // 假想背面高（含牆頂以上背填斜坡）
  const phi = sbD2R(P.phi), Kh = P.kh, Kv = 2 * Kh / 3, th = Math.atan(Kh / (1 - Kv));
  const Ka = sbKar(bt, phi), Kae = sbKae(phi, 0, th, bt, bt);
  const zwB = P.hwr > 0 ? zc + P.hwr * p.H : null, zwF = P.hwr > 0 ? zc : null;   // 牆背殘留水位、牆前水位（河床）
  // 牆體自重
  const W = polys.map(Q => wcPoly(Q)).reduce((s, c) => ({ A: s.A + c.A, M: s.M + c.A * (c.cx - aT), Mz: s.Mz + c.A * (c.cz - zf) }), { A: 0, M: 0, Mz: 0 });
  const Ww = P.gc * W.A, xw = W.M / (W.A || 1), yw = W.Mz / (W.A || 1);
  // 踵板上方土重（牆背到假想背面之間），切片積分
  const N = 200, dz = Hw / N; let Ws = 0, Ms = 0, Mzs = 0, As = 0;
  for (let i = 0; i < N; i++) { const z = zf + (i + 0.5) * dz, ab = wcBackAt(polys, z), w = Math.max(0, aH - Math.max(ab, aT)); if (w <= 1e-9) continue; const g = zwB !== null && z < zwB ? P.gsat : P.gt; Ws += g * w * dz; As += w * dz; Ms += g * w * dz * ((Math.max(ab, aT) + aH) / 2 - aT); Mzs += g * w * dz * (z - zf); }
  if (aH > aBt + 1e-6 && tb > 0) { const w = aH - aBt, h = w * tb, ws = 0.5 * w * h * P.gt; Ws += ws; Ms += ws * (aBt + 2 * w / 3 - aT); Mzs += ws * (Hw + h / 3); }
  const xs = Ws ? Ms / Ws : 0, ys = Ws ? Mzs / Ws : 0;
  // 假想背面土壓（切片：有效垂直應力 × K）
  const press = (K, q) => { let F = 0, M = 0; const n = 200, d = Hp / n; let sv = q; for (let i = 0; i < n; i++) { const zt = zf + Hp - i * d, zm = zt - d / 2, g = zwB !== null && zm < zwB ? P.gsat - P.gw : P.gt; const s0 = sv; sv += g * d; const f = K * (s0 + sv) / 2 * d; F += f; M += f * (zm - zf); } return { F, y: F ? M / F : 0 }; };
  const Vf = (nm, Rv, x) => ({ nm, Rv, Rh: 0, x, M: Rv * x }), Hf = (nm, Rh, y) => ({ nm, Rv: 0, Rh, x: y, M: -Rh * y });
  const water = () => {
    if (zwB === null) return [];
    const hb = zwB - zf, hf = Math.max(0, zwF - zf), a = [];
    a.push(Hf('Pw1 牆背水壓', 0.5 * P.gw * hb * hb, hb / 3)); if (hf > 0) a.push(Hf('Pw2 牆前水壓（抵抗）', -0.5 * P.gw * hf * hf, hf / 3));
    const U = P.gw * B * (hf + hb) / 2, xu = (hf + hb) > 0 ? B * (hf + 2 * hb) / (3 * (hf + hb)) : B / 2;
    a.push(Vf('U 揚壓力', -U, xu)); return a;
  };
  const body = () => [Vf('W 牆體自重', Ww, xw)].concat(Ws > 0 ? [Vf('Ws 踵板上土重', Ws, xs)] : []);
  const cs = [];
  { const pr = press(Ka, P.q), F = body(); F.push(Hf(`Pah 主動土壓（水平）Ka=${Ka.toFixed(3)}${P.q ? `、q=${P.q}` : ''}`, pr.F * Math.cos(bt), pr.y)); if (bt > 0) F.push(Vf('Pav 主動土壓（垂直）', pr.F * Math.sin(bt), B));
    F.push(...water()); cs.push({ k: 'n', nm: '常時', F }); }
  { const pr = press(Kae * (1 - Kv), 0), F = body(); F.push(Hf('Hw 牆體地震力 Kh·W', Kh * Ww, yw)); if (Ws > 0) F.push(Hf('Hs 土體地震力 Kh·Ws', Kh * Ws, ys));
    F.push(Hf(`Paeh 地震時土壓（水平）Kae=${Kae.toFixed(3)}`, pr.F * Math.cos(bt), pr.y)); if (bt > 0) F.push(Vf('Paev 地震時土壓（垂直）', pr.F * Math.sin(bt), B));
    F.push(...water()); cs.push({ k: 'e', nm: '地震時', F }); }
  cs.forEach(c => {
    const s = c.k, cO = dcC(s === 'n' ? 'wOn' : 'wOe'), cS = dcC(s === 'n' ? 'wSn' : 'wSe'), cE = dcC(s === 'n' ? 'wEn' : 'wEe'), cB = dcC(s === 'n' ? 'wBn' : 'wBe');
    let V = 0, Hh = 0, Mr = 0, Mo = 0; c.F.forEach(q => { V += q.Rv; Hh += q.Rh; if (q.M >= 0) Mr += q.M; else Mo -= q.M; });
    const x = (Mr - Mo) / V, e = B / 2 - x, qmax = Math.abs(e) <= B / 6 ? V / B * (1 + 6 * Math.abs(e) / B) : (x > 0 && x < B ? 2 * V / (3 * Math.min(x, B - x)) : Infinity), qmin = Math.abs(e) <= B / 6 ? V / B * (1 - 6 * Math.abs(e) / B) : 0;
    const FSo = Mo > 0 ? Mr / Mo : Infinity, FSs = Hh > 0 ? P.f * V / Hh : Infinity, FSb = qmax > 0 ? 3 * P.qa / qmax : Infinity;
    Object.assign(c, { V, H: Hh, Mr, Mo, x, e, qmax, qmin, FSo, FSs, FSb, crit: { o: cO, s: cS, e: cE, b: cB },
      ok: { o: FSo >= cO - 1e-9, s: FSs >= cS - 1e-9, e: Math.abs(e) <= B / cE + 1e-9 && V > 0, b: FSb >= cB - 1e-9 } });
    c.pass = c.ok.o && c.ok.s && c.ok.e && c.ok.b;
  });
  return { P, G, B, Hw, Hp, aT, aH, Ka, Kae, Kv, Ww, Ws, xw, xs, cs, pass: cs.every(c => c.pass) };
}
function wcSet(id, k, v) {
  pushUndoSnapshot(); const o = (state.wc = state.wc || {})[id] = (state.wc[id] || {});
  if (k === 'env') o.env = v || null; else if (k === 'fd') { o.fd = v === '' ? null : +v; delete o.f; delete o.qa; }
  else { const x = parseFloat(v); o[k] = Number.isFinite(x) ? x : null; }
  wcRender();
}
function wcHTML(rv) {
  let R; try { R = wcCalc(rv); } catch (e) { console.error('wcCalc', e); return ''; }
  const P = R.P, id = rv.id, o = P.ov, ok = b => `<b style="color:${b ? '#16a34a' : '#dc2626'};">${b ? '✓' : '✗'}</b>`;
  const cell = (b, v) => `<td title="${b ? '符合' : '不符合'}">${ok(b)} ${v}</td>`;
  const rows = R.cs.map(c => `<tr><td>${c.nm}</td>${cell(c.ok.o, `${sbF(c.FSo)}<small>≥${c.crit.o}</small>`)}${cell(c.ok.s, `${sbF(c.FSs)}<small>≥${c.crit.s}</small>`)}${cell(c.ok.e, `${sbF(Math.abs(c.e))}<small>≤${sbF(R.B / c.crit.e)}</small>`)}${cell(c.ok.b, Number.isFinite(c.qmax) ? `${sbF(c.qmax, 1)}<small>t/m²</small>` : '<small>合力出底</small>')}</tr>`).join('');
  const inp = (k, ph) => `<input type="number" class="input-num" style="width:58px;" step="any" value="${o[k] ?? ''}" placeholder="${ph}" onchange="wcSet('${id}','${k}',this.value)">`;
  const env = `<select class="input-select" style="width:92px;" onchange="wcSet('${id}','env',this.value)"><option value=""${!o.env ? ' selected' : ''}>自動（${wcEnvDef() === 'road' ? '路邊' : '溪邊'}）</option><option value="road"${o.env === 'road' ? ' selected' : ''}>路邊</option><option value="stream"${o.env === 'stream' ? ' selected' : ''}>溪邊</option></select>`;
  const fsel = `<select class="input-select" style="width:150px;" onchange="wcSet('${id}','fd',this.value)"><option value=""${o.fd === undefined || o.fd === null ? ' selected' : ''}>同設計條件（${(SB_FOUND[dcV('fd')] || SB_FOUND[7])[0]}）</option>${SB_FOUND.map((q, i) => `<option value="${i}"${i === o.fd ? ' selected' : ''}>${q[0]}</option>`).join('')}</select>`;
  const lab = (t, h, tip) => `<label style="display:flex;justify-content:space-between;align-items:center;gap:6px;" title="${escAttr(tip || '')}"><span>${t}</span>${h}</label>`;
  const det = R.cs.map(c => `<details style="margin-top:2px;"><summary style="cursor:pointer;">${c.nm} 荷重表</summary><div class="pt-table-wrap"><table class="pt-table" style="font-size:10.5px;"><thead><tr><th style="width:45%;">作用力</th><th>V t</th><th>H t</th><th>力臂 m</th><th>力矩 t·m</th></tr></thead><tbody>${c.F.map(q => `<tr><td style="text-align:left;">${q.nm}</td><td>${q.Rv ? sbF(q.Rv) : ''}</td><td>${q.Rh ? sbF(q.Rh) : ''}</td><td>${sbF(q.x)}</td><td>${sbF(q.M)}</td></tr>`).join('')}<tr><td>合計</td><td>${sbF(c.V)}</td><td>${sbF(c.H)}</td><td></td><td>+${sbF(c.Mr)}／−${sbF(c.Mo)}</td></tr></tbody></table></div></details>`).join('');
  return `<div class="v101wc" style="border:1px solid ${R.pass ? '#16a34a' : '#dc2626'};background:${R.pass ? 'rgba(22,163,74,.06)' : 'rgba(220,38,38,.06)'};">
    <div style="display:flex;align-items:center;gap:6px;"><b style="color:${R.pass ? '#16a34a' : '#dc2626'};">${R.pass ? '✔' : '✗'} 穩定檢核（${P.env === 'road' ? '路邊' : '溪邊'}）</b><span style="flex:1"></span><button class="btn" style="padding:0 6px;" onclick="dcOpen()" title="全專案設計條件">⚙ 設計條件</button></div>
    <div style="color:var(--text-muted);">每公尺、典型斷面（起點參數）：底寬 B＝${sbF(R.B)} m、牆高（含根入）${sbF(R.Hw)} m；基礎 ${P.fdN}（f＝${P.f}、qa＝${P.qa}）</div>
    <div class="pt-table-wrap" style="margin-top:3px;"><table class="pt-table"><thead><tr><th style="width:16%;"></th><th>傾倒</th><th>滑動</th><th>偏心 e (m)</th><th>qmax</th></tr></thead><tbody>${rows}</tbody></table></div>
    ${dcTags()}
    <details style="margin-top:3px;"><summary style="cursor:pointer;">本牆覆寫（空白＝設計條件）</summary><div style="display:grid;gap:2px;margin-top:3px;">
      ${lab('位置', env, '路邊：計路面載重 q；溪邊：計殘留水位差與揚壓力')}${lab('基礎土質', fsel)}${lab('摩擦係數 f', inp('f', P.f))}${lab('容許承載力 qa (t/m²)', inp('qa', P.qa))}
      ${lab('背填土 φ (°)', inp('phi', dcV('phi')))}${lab('背填土 γt (t/m³)', inp('gt', dcV('gt')))}${lab('背填坡 1:n', inp('beta', dcV('beta')), '0＝水平')}${lab('路邊載重 q (t/m²)', inp('q', dcV('q')))}${lab('殘留水位（牆高比例）', inp('hwr', dcV('hwr')))}${lab('Kh', inp('kh', dcV('kh')))}
    </div></details>${det}
    <div style="font-size:10px;color:var(--text-muted);margin-top:2px;">假想背面＝踵板末端鉛直面（Rankine／Mononobe-Okabe）；不計前方被動土壓（偏安全）；地震時不計路面載重；只做穩定，配筋另案。</div></div>`;
}
function wcRender() {
  const box = document.getElementById('rvBox'); if (!box) return;
  let el = document.getElementById('v101WcBox');
  const rv = state.revs && state.revs[state.rvSel];
  if (!wcIs(rv)) { if (el) el.innerHTML = ''; return; }
  if (!el) { el = document.createElement('div'); el.id = 'v101WcBox'; }
  if (el.parentNode !== box.parentNode || el.previousSibling !== box) box.parentNode.insertBefore(el, box.nextSibling);
  if (el.contains(document.activeElement) && ['INPUT', 'SELECT'].includes(document.activeElement.tagName)) return;
  const op = [...el.querySelectorAll('details')].map(d => d.open);
  el.innerHTML = wcHTML(rv);
  [...el.querySelectorAll('details')].forEach((d, i) => { d.open = !!op[i]; });
}
function wcSheet() {
  const L = (state.revs || []).filter(wcIs); if (!L.length) return null;
  const rows = [[{ v: '擋土牆穩定檢核（每公尺、典型斷面；判定標準依設計條件卡）', s: 5 }], []], r = v => (Number.isFinite(v) ? Math.round(v * 1000) / 1000 : (v === Infinity ? '∞' : ''));
  L.forEach(rv => {
    const R = wcCalc(rv), P = R.P;
    rows.push([{ v: `${rvName(rv)}　${TC_TYPES[rv.type].label}　${P.env === 'road' ? '路邊' : '溪邊'}　${R.pass ? '全部 O.K.' : '有 N.G.'}`, s: 1 }]);
    rows.push([`B=${r(R.B)} 牆高(含根入)=${r(R.Hw)} 假想背面高=${r(R.Hp)}；γc=${P.gc} γt=${P.gt} γsat=${P.gsat} φ=${P.phi}° 背填坡1:${P.beta || '∞'} q=${P.q} 殘留水位比=${P.hwr} Kh=${P.kh}；基礎=${P.fdN} f=${P.f} qa=${P.qa}；Ka=${r(R.Ka)} Kae=${r(R.Kae)}`]);
    R.cs.forEach(c => {
      rows.push([{ v: c.nm, s: 1 }]); rows.push(['作用力', 'V (t)', 'H (t)', '力臂 (m)', '力矩 (t·m)'].map(v => ({ v, s: 1 })));
      c.F.forEach(q => rows.push([q.nm, q.Rv ? r(q.Rv) : '', q.Rh ? r(q.Rh) : '', r(q.x), r(q.M)]));
      rows.push(['合計', r(c.V), r(c.H), '', `+${r(c.Mr)} / −${r(c.Mo)}`]);
      rows.push([`傾倒 F.S.=${r(c.FSo)}（≥${c.crit.o}）${c.ok.o ? 'O.K.' : 'N.G.'}；滑動 F.S.=${r(c.FSs)}（≥${c.crit.s}）${c.ok.s ? 'O.K.' : 'N.G.'}；e=${r(c.e)}（≤B/${c.crit.e}=${r(R.B / c.crit.e)}）${c.ok.e ? 'O.K.' : 'N.G.'}；qmax=${r(c.qmax)} 承載 F.S.=${r(c.FSb)}（≥${c.crit.b}）${c.ok.b ? 'O.K.' : 'N.G.'}`]);
      rows.push([]);
    });
  });
  return { name: '擋土牆穩定', cols: [44, 12, 12, 12, 18], rows, freeze: 1, merges: ['A1:E1'] };
}
(function () {
  const _cp = collectProject; collectProject = function () { const o = _cp(); o.data.dc = JSON.parse(JSON.stringify(state.dc || {})); o.data.wc = JSON.parse(JSON.stringify(state.wc || {})); return o; };
  const _ap = applyProject; applyProject = function (obj, fname) { state.dc = (obj && obj.data && obj.data.dc) || {}; state.wc = (obj && obj.data && obj.data.wc) || {}; _ap(obj, fname); try { wcRender(); } catch (e) { } };
  const _pu = pushUndoSnapshot; pushUndoSnapshot = function () { _pu(); try { const n = state.undoStack.length - 1, o = JSON.parse(state.undoStack[n]); o.dc = JSON.parse(JSON.stringify(state.dc || {})); o.wc = JSON.parse(JSON.stringify(state.wc || {})); state.undoStack[n] = JSON.stringify(o); } catch (e) { } };
  const _un = undoLastAction; undoLastAction = function () { let s = null; try { const t = state.undoStack[state.undoStack.length - 1]; s = t ? JSON.parse(t) : null; } catch (e) { } _un(); if (s) { if (s.dc) state.dc = s.dc; if (s.wc) state.wc = s.wc; dcAfter(); } };
  const _bk = stQtyBook; stQtyBook = function () { const B = _bk(); let s = null; try { s = wcSheet(); } catch (e) { console.error('wcSheet', e); } if (s) { B.sheets.push(s); B.n += 1; } return B; };
  const _ui = rvRenderUI; rvRenderUI = function () { const x = _ui.apply(this, arguments); try { wcRender(); } catch (e) { console.error('wcRender', e); } return x; };
  if (typeof rvRecalc === 'function') { const _rc = rvRecalc; rvRecalc = function () { const x = _rc.apply(this, arguments); try { wcRender(); } catch (e) { } return x; }; }
  if (typeof chkCollect === 'function') { const _ck = chkCollect; chkCollect = function () { const out = _ck.apply(this, arguments); try {
    (state.revs || []).forEach((rv, i) => { if (!wcIs(rv)) return; const R = wcCalc(rv); if (R.pass) return; const bad = R.cs.filter(c => !c.pass).map(c => `${c.nm}${['o', 's', 'e', 'b'].filter(k => !c.ok[k]).map(k => ({ o: '傾倒', s: '滑動', e: '偏心', b: '承載' })[k]).join('、')}`).join('；'), L = rvLim(rv);
      out.push({ sev: 'warn', cat: '護岸', obj: rvName(rv), msg: `擋土牆穩定檢核不符合：${bad}（未計前方被動土壓，偏保守）`, go: { tab: 'tab-earth', card: 'rvCard', sel: () => rvSel(i), sta: (L.a + L.b) / 2, view: '2D' } }); });
  } catch (e) { } return out; }; }
  if (typeof chkRender === 'function') { const _cr = chkRender; chkRender = function () { const x = _cr.apply(this, arguments); try { const hd = document.querySelector('#chkPanel .chk-hd'); if (hd && !hd.querySelector('.v101dc-b')) { const b = document.createElement('button'); b.className = 'btn v101dc-b'; b.textContent = '⚙ 設計條件'; b.title = '全專案設計條件（安定檢核共用）'; b.onclick = () => dcOpen(); hd.insertBefore(b, hd.querySelector('.btn')); } } catch (e) { } return x; }; }
  if (typeof sbRender === 'function') { const _sr = sbRender; sbRender = function () { const x = _sr.apply(this, arguments); try { const el = document.getElementById('sbBox'); const b = el && el.firstElementChild; if (b && !b.querySelector('.v101dc-b')) { b.insertAdjacentHTML('afterbegin', `<button class="btn v101dc-b" style="float:right;padding:0 6px;" onclick="dcOpen()">⚙ 設計條件</button>`); b.insertAdjacentHTML('beforeend', dcTags()); } } catch (e) { } return x; }; }
})();

/* ---------------- 四、防砂壩安定檢核改讀設計條件卡（個別壩卡空白欄位＝設計條件） ---------------- */
sbP = function (st) {
  const own = {}; Object.entries(state.sb[st.id] || {}).forEach(([k, v]) => { if (v !== null && v !== undefined && v !== '') own[k] = v; });
  const dc = { gc: dcV('gc'), phi: dcV('sPhi'), dl: dcV('sDl'), gsub: dcV('sGsub'), kh: dcV('kh'), fd: dcV('fd'), fso: dcC('dO'), fssA: dcC('dS1'), fssB: dcC('dS2') };
  if (Number.isFinite(+(state.dc || {}).gw) && state.dc.gw !== null) dc.gw = Math.max(+state.dc.gw, 1.0);
  const o = Object.assign({}, SB_DEF, dc, own); const F = SB_FOUND[o.fd] || SB_FOUND[7]; o.fdN = F[0]; o.fE = o.f ?? F[1]; o.cbE = o.cb ?? F[2]; o.qaE = o.qa ?? F[3]; return o;
};
/* 名冊縮圖：重力式（梯形＋矩形根入）改正、新增懸臂式（倒 T） */
window.addEventListener('load', () => setTimeout(() => { try {
  if (typeof CAT_TH === 'undefined') return; const C = '#475569', F = 'rgba(71,85,105,0.14)', E = '#a16207';
  CAT_TH.set('rv:rwg', v101ThumbOf([{ p: [[0, 0], [1.2, 4], [1.9, 4], [1.9, -0.9], [0, -0.9]], cl: 1, c: C, f: F }, { p: [[-1.2, 0], [0, 0]], c: E }, { p: [[1.9, 4], [3.6, 4.4]], c: E, d: 1 }]));
  CAT_TH.set('rv:rwc', v101ThumbOf([{ p: [[-0.9, -1], [2.6, -1], [2.6, -0.5], [0.45, -0.5], [0.3, 4], [0, 4], [0, -0.5], [-0.9, -0.5]], cl: 1, c: C, f: F }, { p: [[-1.6, 0], [0, 0]], c: E }, { p: [[0.3, 4], [3.2, 4.3]], c: E, d: 1 }, { p: [[2.6, -1], [2.6, 4.2]], c: '#dc2626', d: 1 }]));
} catch (e) { } }, 80));
