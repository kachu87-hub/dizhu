/* ============================================================================
   v10.6：排水類擋土牆安定檢核（木排樁擋土牆 lwp、木構擋土柵 wcf）
   模型：自立式（懸臂）樁＋橫木擋土。土壓讀設計條件卡（γt、φ、背填坡、q、Kh）。
   - 常時：Rankine 主動 Ka（含背填坡）；前方被動 Kp＝tan²(45+φ/2)
   - 地震：Mononobe-Okabe 主動 Kae、被動 Kpe（δ＝0），不計載重 q
   - 地面以上土壓作用寬＝樁距 s；地面以下主動、被動作用寬＝min(s, 3b)（b＝樁寬）
   - 抗轉倒（繞樁尖）FS＝被動抵抗彎矩／主動彎矩；並以二分法求所需貫入深
   - 樁彎曲：由上而下積分剪力、彎矩取最大值，σ＝M/Z；橫木：最下層 w·s²/8
   - 木排樁擋土牆分階：階距＜主動楔形寬 (H+D)·tan(45−φ/2) 時，上方各階土重 γt·hp·(階數−1) 當載重；否則各階獨立
   - 不計殘留水位（排水型構造）
   ============================================================================ */
DC_DEF.zR = 69; DC_DEF.sR = 1400; DC_DEF.sW = 75;
DC_DEF.crit.pOn = 1.5; DC_DEF.crit.pOe = 1.2;
DC_F.push(['zR', '鋼軌斷面係數 Z（強軸）', 'cm³', '木排樁擋土牆檢核用；22 kg/m 鋼軌約 69', 'mat'],
  ['sR', '鋼軌容許彎曲應力', 'kgf/cm²', '木排樁擋土牆；地震時×1.5', 'mat'],
  ['sW', '木材容許彎曲應力', 'kgf/cm²', '疏伐木、圓木（國產材偏安全取 75）；地震時×1.5', 'mat']);
DC_CRIT.push(['p', '木排樁／木構柵', '抗轉倒（繞樁尖）安全係數', 'pOn', 'pOe', '自立式樁擋土：常時 ≥1.5、地震時 ≥1.2（被動／主動彎矩比）']);

function v106Kpe(phi, th) { const s = Math.sin(phi) * Math.sin(phi - th) / Math.cos(th); return Math.pow(Math.cos(phi - th), 2) / (Math.cos(th) * Math.pow(1 - Math.sqrt(Math.max(0, s)), 2)); }
/* 自立式樁：H 露出、D 貫入、s 樁距、b 樁寬（m）；K 主動、Kp 被動；q t/m²；回傳 FS、Mmax（t·m／支） */
function v106Pile(H, D, s, b, g, K, Kp, q) {
  const be = Math.min(s, 3 * b), T = H + D, n = 400, dz = T / n; let Ma = 0, Mp = 0, V = 0, M = 0, Mx = 0;
  for (let i = 0; i < n; i++) {
    const z = (i + 0.5) * dz, a = K * (g * z + q) * (z < H ? s : be) * dz, p = z > H ? Kp * g * (z - H) * be * dz : 0;
    Ma += a * (T - z); Mp += p * (T - z); M += V * dz; V += a - p; Mx = Math.max(Mx, Math.abs(M));
  }
  return { FS: Ma > 0 ? Mp / Ma : 99, Mmax: Mx, be };
}
function v106Dreq(H, s, b, g, K, Kp, q, fs) {
  let lo = 0, hi = Math.max(1, 10 * H); if (v106Pile(H, hi, s, b, g, K, Kp, q).FS < fs) return null;
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (v106Pile(H, m, s, b, g, K, Kp, q).FS >= fs) hi = m; else lo = m; }
  return hi;
}
function v106EnvDef() { try { return (state.dns || []).some(x => !v97IsFac(x) && v101DnIsPv(x)) ? 'road' : 'stream'; } catch (e) { return 'stream'; } }
function v106P(d) {
  const env = d.v106env || v106EnvDef(), g = dcV('gt'), phi = sbD2R(dcV('phi')), beta = +dcV('beta') || 0, bt = beta > 0 ? Math.atan(1 / beta) : 0;
  const kh = +dcV('kh'), Kv = 2 * kh / 3, th = Math.atan(kh / (1 - Kv));
  return { env, g, phi, phiD: +dcV('phi'), q: env === 'road' ? +dcV('q') : 0, Ka: sbKar(bt, phi), Kae: sbKae(phi, 0, th, 0, bt), Kp: Math.pow(Math.tan(Math.PI / 4 + phi / 2), 2), Kpe: v106Kpe(phi, th), kh };
}
function v106Calc(d) {
  const p = dn2P(d), P = v106P(d), lwp = d.type === 'lwp', nT = lwp ? Math.max(1, Math.round(p.nT)) : 1;
  const H = (lwp ? p.hp : Math.max(1, Math.round(p.nL)) * p.D) / 100, D = p.emb / 100, s = p.s / 100, b = (lwp ? p.rb : p.Dp) / 100;
  const dl = lwp ? p.hp / Math.max(1, Math.round(p.nL)) : p.D;   // 橫木徑 cm
  const wedge = (H + D) * Math.tan(Math.PI / 4 - P.phi / 2), up = lwp && nT > 1 && p.st / 100 < wedge, qt = up ? P.g * H * (nT - 1) : 0, qn = P.q + qt, qe = qt;
  const Z = lwp ? +dcV('zR') : Math.PI * Math.pow(p.Dp, 3) / 32, sa = lwp ? +dcV('sR') : +dcV('sW'), Zl = Math.PI * Math.pow(dl, 3) / 32, sw = +dcV('sW');
  const cs = [['n', P.Ka, P.Kp, qn, dcC('pOn'), 1], ['e', P.Kae, P.Kpe, qe, dcC('pOe'), 1.5]].map(([k, K, Kp, q, fs, f]) => {
    const r = v106Pile(H, D, s, b, P.g, K, Kp, q), Dr = v106Dreq(H, s, b, P.g, K, Kp, q, fs);
    const sig = r.Mmax * 1e5 / Z, wl = K * (P.g * H + q) * dl / 100, sl = wl * s * s / 8 * 1e5 / Zl;   // t/m → t·m → kgf·cm
    return { k, K, Kp, q, fs, FS: r.FS, Dr, sig, sa: sa * f, sl, sw: sw * f, be: r.be };
  });
  return { P, H, D, s, b, nT, dl, Z, cs, up, wedge };
}
const _v106Chk = v97Checks;
v97Checks = function (d) {
  const o = _v106Chk(d); if (!d || (d.type !== 'lwp' && d.type !== 'wcf')) return o;
  try {
    const C = v106Calc(d), f = (x, n) => dn2f(x, n ?? 2), lwp = d.type === 'lwp';
    C.cs.forEach(c => {
      const t = c.k === 'n' ? '常時' : '地震', pile = lwp ? '鋼軌' : '樁木';
      o.push({ ok: c.FS >= c.fs, t: `${t} 抗轉倒 FS＝${f(c.FS)}（≧ ${c.fs}）；所需貫入 ${c.Dr === null ? '＞10H' : f(c.Dr * 100, 0) + ' cm'}，現 ${f(C.D * 100, 0)} cm` });
      o.push({ ok: c.sig <= c.sa, t: `${t} ${pile}彎曲 σ＝${f(c.sig, 0)}（≦ ${f(c.sa, 0)} kgf/cm²）` });
      o.push({ ok: c.sl <= c.sw, t: `${t} 最下層橫木彎曲 σ＝${f(c.sl, 0)}（≦ ${f(c.sw, 0)} kgf/cm²）` });
    });
    const n = C.cs[0];
    o.push({ ok: true, info: 1, t: `條件：${lwp && C.nT > 1 ? (C.up ? `檢核最下階（階距 ${f(dn2P(d).st / 100)} m ＜ 主動楔形寬 ${f(C.wedge)} m，上 ${C.nT - 1} 階土重當載重）；` : `各階獨立檢核（階距 ${f(dn2P(d).st / 100)} m ≧ 主動楔形寬 ${f(C.wedge)} m，上階不加載）；`) : ''}露出 ${f(C.H)} m、樁距 ${f(C.s)} m、地中有效寬 ${f(n.be)} m；Ka ${f(n.K, 3)}、Kp ${f(n.Kp, 3)}、Kae ${f(C.cs[1].K, 3)}、Kpe ${f(C.cs[1].Kp, 3)}；載重 q ${f(n.q)} t/m²（${C.P.env === 'road' ? '路邊' : '坡面／溪邊，不計路面載重'}）；不計水壓` });
  } catch (e) { o.push({ ok: false, t: '安定檢核計算失敗：' + e.message }); }
  return o;
};
function v106Env(v) { const d = state.dns[state.dnSel]; if (!d) return; pushUndoSnapshot(); d.v106env = v; dnPanelUI(); }
(function () {
  const _ui = dnPanelUI; dnPanelUI = function () {
    _ui(); const d = state.dns[state.dnSel], box = document.getElementById('v97Chk'); if (!box || !d || (d.type !== 'lwp' && d.type !== 'wcf')) return;
    box.querySelectorAll('div').forEach(el => { if (/^✓ 條件：/.test(el.textContent)) { el.style.color = 'var(--text-muted)'; el.textContent = el.textContent.replace(/^✓ /, 'ⓘ '); } });
    const env = d.v106env || v106EnvDef();
    box.insertAdjacentHTML('afterbegin', `<div style="display:flex;gap:6px;align-items:center;margin-bottom:2px;"><b>安定檢核</b><select class="input-select" id="v106Env" style="font-size:11px;" onchange="v106Env(this.value)"><option value="road"${env === 'road' ? ' selected' : ''}>路邊（常時計路面載重 q）</option><option value="stream"${env !== 'road' ? ' selected' : ''}>坡面／溪邊（不計 q）</option></select><button class="btn" style="padding:0 6px;font-size:10.5px;" onclick="dcOpen('gt')" title="土壤、地震係數、容許應力、判定標準">⚙ 設計條件</button></div>`);
  };
  const _da = dcAfter; dcAfter = function () { _da(); try { const d = state.dns[state.dnSel]; if (d && (d.type === 'lwp' || d.type === 'wcf')) dnPanelUI(); } catch (e) { } };
})();
