/* ============================================================================
   v11.0：1～18 項討論結果第一批（A 複式階梯式固床工鋼筋依配置、B 擋土牆四項、C 農路一～四級、
          D 鋪面類別 AC／碎石級配／自訂、F 左側面板精簡）
   ============================================================================ */
var V110 = { ver: 'v11.0' };

/* ---------- A. 階梯式固床工 stepgs／複式階梯式固床工 sgs2：鋼筋依配置由幾何計算（95 號方案 B） ----------
   主筋 D16@30：每組＝本體外框內縮保護層的閉合長＋背坡第二層＋彎鉤×4＋搭接 1 處（閉合筋超過 12 m 時）
   分布筋 D13@30：支數＝外框內縮長÷間距＋背坡第二層÷間距（各取整數），每支長＝本體淨寬−2×保護層
   植筋 D16：孔數同植筋列（間距×每斷面支數，取整數）×植筋長
   側牆：單層雙向網（D16＋D13）@間距 × 面積 × 2 側；隔牆：同上 × 隔牆道數（使用者 12-08 同意依面積雙向網）  */
function v110Inset(P, c) {
  const n = P.length; let A = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; A += a[0] * b[1] - b[0] * a[1]; }
  const s = A > 0 ? 1 : -1, nr = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [-dy / L * s, dx / L * s]; };
  const Q = []; for (let i = 0; i < n; i++) { const a = P[(i - 1 + n) % n], v = P[i], b = P[(i + 1) % n]; if (Math.hypot(v[0] - b[0], v[1] - b[1]) < 1e-6) continue;
    const n1 = nr(a, v), n2 = nr(v, b), d = 1 + n1[0] * n2[0] + n1[1] * n2[1], k = c / Math.max(d, 0.2); Q.push([v[0] + (n1[0] + n2[0]) * k, v[1] + (n1[1] + n2[1]) * k]); }
  return Q;
}
function v110Per(P, closed) { let s = 0; for (let i = 0; i < P.length - (closed ? 0 : 1); i++) { const a = P[i], b = P[(i + 1) % P.length]; s += Math.hypot(b[0] - a[0], b[1] - a[1]); } return s; }
function v110SgsRb(p, g, Lm, A_sw, A_part, nP, Vc, f, sDowelCm) {
  const num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const nd = Math.round(Lm / (num(sDowelCm, 30) / 100) * num(p.n_dowel, 16));
  if (p.rbmode === 'KGM3') { const W = Vc * num(p.rbk, 29.55); return { W, nm: '鋼筋（估算）', str: `混凝土 ${f(Vc, 3)} m³ × ${num(p.rbk, 29.55)} kg/m³（估算）`, note: '以 kg/m³ 估算（使用者切換）', det: null, nd }; }
  const wm = num(p.rb_wm, 1.56), wd = num(p.rb_wd, 0.994), sm = num(p.rb_sm, 30) / 100, sd = num(p.rb_sd, 30) / 100, cov = num(p.rb_cov, 7.5), hk = num(p.rb_hook, 30) / 100, lp = num(p.rb_lap, 64) / 100, ldw = num(p.rb_ldw, 40) / 100;
  const Q = v110Inset(g.outer, cov), Lin = v110Per(Q, true) / 100;
  // 背坡（接既有固床工斜坡）第二層：外框最後一點 → 錨點 (0,0)，扣兩端保護層
  const o = g.outer, last = o[o.length - 1], Lbk = Math.max(0, Math.hypot(last[0], last[1]) / 100 - 2 * cov / 100);
  const nSet = Math.max(1, Math.round(Lm / sm)), Lset = Lin + Lbk + 4 * hk + (Lin > 12 ? lp : 0);
  const Wm = nSet * Lset * wm;
  const nDist = Math.ceil(Lin / sd) + Math.ceil(Lbk / sd), Ld = Math.max(0, Lm - 2 * cov / 100), Wd = nDist * Ld * wd;
  const Wdw = nd * ldw * wm;
  const kNet = wm / sm + wd / sd, Wsw = kNet * A_sw * 2, Wpt = (p.rb_part === '0' || p.rb_part === 0) ? 0 : kNet * A_part * nP;
  const W = Wm + Wd + Wdw + Wsw + Wpt;
  const det = [['主筋 D16', nSet, Lset, Wm], ['分布筋 D13', nDist, Ld, Wd], ['植筋 D16', nd, ldw, Wdw], ['側牆雙向網', 2, A_sw, Wsw], ['隔牆雙向網', nP, A_part, Wpt]];
  const str = `主筋 ${nSet}組×${f(Lset)}m×${wm}＋分布筋 ${nDist}支×${f(Ld)}m×${wd}＋植筋 ${nd}支×${f(ldw)}m×${wm}＋側牆 (${wm}/${f(sm)}＋${wd}/${f(sd)})×${f(A_sw)}×2` + (Wpt ? `＋隔牆 (${wm}/${f(sm)}＋${wd}/${f(sd)})×${f(A_part)}×${nP}` : '');
  return { W, nm: '鋼筋（依配置計算）', str, note: `依配置：主筋 D16@${num(p.rb_sm, 30)}、分布筋 D13@${num(p.rb_sd, 30)}、保護層 ${cov} cm；外框長由圖面幾何計算`, det, nd };
}
/* 參數清單（p_rbmode、p_rb_*）由 build110.py 寫進兩個型式的 PR */

/* ---------- B. 擋土牆 ---------- */
/* B-c 前方被動土壓：只擋土牆預設計入；護岸（重力式護岸 grav 等）預設不計，本段可勾選計入 */
function v110PPOn(rv, o) { o = o || ((state.wc || {})[rv && rv.id]) || {}; if (o.pp === 0 || o.pp === '0' || o.pp === false) return false; if (o.pp === 1 || o.pp === '1' || o.pp === true) return true; return v110IsWall(rv); }
/* B-b 擋土牆平面獨立顏色：淺綠（螢幕 #9ae6a0、DXF ACI 91）；護岸維持白色 */
const V110_WALL = { css: '#9ae6a0', aci: 91 };
function v110IsWall(rv) { try { return !!rv && typeof TC_TYPES !== 'undefined' && TC_TYPES[rv.type] && TC_TYPES[rv.type].cat === 'wall'; } catch (e) { return false; } }
function v110RvCol(rv) { return v110IsWall(rv) ? V110_WALL.css : RV_PLAN_COL; }
function v110RvAci(rv) { return v110IsWall(rv) ? V110_WALL.aci : 7; }

/* ---------- C. 農路一～四級（農路設計規範 108-10-28；數值見 97 號） ---------- */
const V110F = {
  F1: { name: '農路一級', base: 6, lane: 4.5, sh: 0.75, grade: 12, gradeMax: 12, rmin: 20, rminX: 20,
    len: [[6, 1e9], [7, 500], [8, 400], [9, 300], [10, 200], [11, 180], [12, 150]],
    cg: [[30, 4], [40, 5], [45, 6], [50, 7], [60, 8], [70, 9], [80, 10], [100, 11], [1e9, 12]],
    wid: [[20, 2.0], [30, 1.4], [40, 1.1], [50, 0.9], [60, 0.8], [70, 0.7], [80, 0.6], [90, 0.5]], widNo: 100,
    se: [[20, 6.0], [30, 4.4], [40, 4.3], [50, 4.1], [60, 3.9], [70, 3.6], [80, 3.4], [100, 3.1], [120, 2.7], [150, 2.4]], seNo: 200 },
  F2: { name: '農路二級', base: 5, lane: 4, sh: 0.5, grade: 12, gradeMax: 12, rmin: 15, rminX: 12,
    len: [[4, 1e9], [5, 1000], [6, 700], [7, 500], [8, 350], [9, 250], [10, 200], [11, 150], [12, 100]],
    cg: [[20, 4], [30, 5], [40, 5], [45, 6], [50, 7], [60, 8], [70, 9], [80, 10], [100, 11], [1e9, 12]],
    wid: [[15, 1.8], [20, 1.4], [30, 1.0], [40, 0.8], [50, 0.6], [60, 0.6], [70, 0.5]], widNo: 80,
    se: [[15, 6.0], [20, 4.5], [30, 3.3], [40, 3.2], [50, 3.1], [60, 3.0], [70, 2.7], [80, 2.6], [100, 2.3], [150, 2.0]], seNo: 200 },
  F3: { name: '農路三級', base: 4, lane: 3, sh: 0.5, grade: 15, gradeMax: 15, rmin: 10, rminX: 8,
    len: [[5, 1e9], [6, 700], [7, 450], [8, 300], [9, 250], [10, 200], [11, 150], [13, 80], [15, 50]],
    cg: [[15, 5], [20, 6], [25, 7], [30, 8], [35, 9], [40, 10], [50, 11], [150, 12], [1e9, 15]],
    wid: [[10, 2.5], [15, 1.6], [20, 1.3], [30, 0.9], [40, 0.7], [50, 0.6], [60, 0.6], [70, 0.5]], widNo: 80,
    se: [[10, 6.0], [15, 4.0], [20, 3.0], [30, 2.2], [40, 2.2], [50, 2.1], [60, 2.0], [150, 2.0]], seNo: 200 },
  F4: { name: '農路四級', base: 2.5, lane: 2.5, sh: 0.3, grade: 20, gradeMax: 20, rmin: 10, rminX: 5, baseTxt: '3～<4（山坡地可 2.5）',
    len: [[5, 1e9], [6, 1000], [7, 700], [8, 450], [9, 300], [10, 250], [11, 200], [13, 150], [15, 80], [20, 40]],
    cg: [[8, 6], [15, 7], [20, 8], [25, 9], [30, 10], [35, 11], [50, 12], [150, 13], [1e9, 20]],
    wid: [[10, 2.5], [15, 1.6], [20, 1.3], [30, 0.9], [40, 0.7], [50, 0.6], [60, 0.6], [70, 0.5]], widNo: 80,
    se: [[10, 6.0], [14, 4.0], [15, 3.0]], seNo: 15.0001 }
};
/* 坡長限制：坡度 g% → 最大坡長（表列「a～b→L」以上限 b 取） */
function v110LenMax(R, g) { for (const [gm, L] of R.len) if (g <= gm + 1e-9) return L; return 0; }
/* 曲線段最大縱坡：半徑 r → % （表列「<a→x」） */
function v110CurveG(R, r) { for (const [rm, gx] of R.cg) if (r < rm) return gx; return R.gradeMax; }
/* 加寬、超高：表值間線性內插（表內未列值以內插）；≥ 不設門檻 → 0 */
function v110Interp(T, r, no) { if (r >= no) return 0; if (r <= T[0][0]) return T[0][1]; for (let i = 0; i + 1 < T.length; i++) { const [a, x] = T[i], [b, y] = T[i + 1]; if (r <= b) return x + (y - x) * (r - a) / (b - a); } return T[T.length - 1][1]; }
function v110Widen(R, r) { return +v110Interp(R.wid, r, R.widNo).toFixed(2); }
function v110Super(R, r) { return +v110Interp(R.se, r, R.seNo).toFixed(1); }
function v110GradeAt(s0, s1) {   // 樁號區間內設計縱坡最大絕對值（%）
  const V = (state.profile && state.profile.vips) || []; let g = 0; for (let i = 0; i + 1 < V.length; i++) { const a = V[i], b = V[i + 1]; if (b.sta < s0 - 1e-6 || a.sta > s1 + 1e-6) continue; g = Math.max(g, Math.abs((b.z - a.z) / ((b.sta - a.sta) || 1)) * 100); } return g;
}
function v110Arcs() { const al = state.alignment; return ((al && al.segments) || []).filter(s => s.type === 'ARC' && s.r > 0); }
function v110FarmChecks() {
  const out = [], R = V110F[state.roadRule]; if (!R) return out;
  const V = (state.profile && state.profile.vips) || [];
  // 坡長限制（同坡度連續區段；相鄰坡度差 < 0.5% 視為同一坡段）
  for (let i = 0; i + 1 < V.length;) { const g0 = Math.abs((V[i + 1].z - V[i].z) / ((V[i + 1].sta - V[i].sta) || 1)) * 100; let j = i + 1;
    while (j + 1 < V.length && Math.abs(Math.abs((V[j + 1].z - V[j].z) / ((V[j + 1].sta - V[j].sta) || 1)) * 100 - g0) < 0.5) j++;
    const L = V[j].sta - V[i].sta, Lm = v110LenMax(R, g0);
    if (g0 > R.gradeMax + 1e-6) { /* 已由縱坡上限檢核列出 */ } else if (Lm < 1e8 && L > Lm + 1e-6) out.push({ sev: 'warn', obj: `縱坡 ${formatStation(V[i].sta)}～${formatStation(V[j].sta)}`, msg: `${R.name}坡長限制：縱坡 ${g0.toFixed(1)}% 坡長 ${L.toFixed(1)} m 超過 ${Lm} m（應設緩和區間）` });
    i = j; }
  // 半徑：一般最小／不得已最小；曲線段最大縱坡；加寬、超高（提示）
  v110Arcs().forEach(a => { const r = a.r, nm = `IP${a.ipIndex}（R=${+r.toFixed(1)}）`;
    if (r < R.rminX - 1e-6) out.push({ sev: 'warn', obj: nm, msg: `半徑小於${R.name}不得已最小半徑 ${R.rminX} m` });
    const gx = v110CurveG(R, r), gc = v110GradeAt(a.startSta, a.endSta); if (gc > gx + 1e-6) out.push({ sev: 'warn', obj: nm, msg: `曲線段縱坡 ${gc.toFixed(1)}% 超過${R.name}曲線段上限 ${gx}%` });
    const w = v110Widen(R, r), e = v110Super(R, r); if (w > 0 || e > 0) out.push({ sev: 'info', obj: nm, msg: `${R.name}：曲線加寬 ${w} m${e > 0 ? `、超高 ${e}%` : '（此半徑不設超高）'}（表值內插；${state.roadRule === 'F4' && e > 0 ? '路寬不足 4 m 依比例縮減超高，' : ''}加寬 MC 全加、BC／EC 半加）` }); });
  // 第 22 點：四級農路、縱坡 > 10%、半徑 < 15 m 路段，路面應為混凝土
  const P = (typeof v90PvList === 'function' ? v90PvList() : []).map(q => q.p), isRC = p => p.cls === 'RC';
  const bad = (a, b) => P.filter(p => !isRC(p) && v90Hi(p) > a + 1e-6 && v90Lo(p) < b - 1e-6);
  if (state.roadRule === 'F4') P.filter(p => !isRC(p)).forEach(p => out.push({ sev: 'warn', obj: `鋪面 ${formatStation(v90Lo(p))}～${formatStation(v90Hi(p))}`, msg: '農路設計規範第 22 點：四級農路路面應為混凝土' }));
  else { for (let i = 0; i + 1 < V.length; i++) { const g = Math.abs((V[i + 1].z - V[i].z) / ((V[i + 1].sta - V[i].sta) || 1)) * 100; if (g > 10 + 1e-6) bad(V[i].sta, V[i + 1].sta).forEach(p => out.push({ sev: 'warn', obj: `鋪面 ${formatStation(v90Lo(p))}～${formatStation(v90Hi(p))}`, msg: `農路設計規範第 22 點：縱坡 ${g.toFixed(1)}% > 10% 路段路面應為混凝土` })); }
    v110Arcs().forEach(a => { if (a.r < 15) bad(a.startSta, a.endSta).forEach(p => out.push({ sev: 'warn', obj: `鋪面 ${formatStation(v90Lo(p))}～${formatStation(v90Hi(p))}`, msg: `農路設計規範第 22 點：IP${a.ipIndex} 半徑 ${+a.r.toFixed(1)} m < 15 m 路段路面應為混凝土` })); }); }
  const seen = new Set(); return out.filter(o => { const k = o.obj + o.msg; if (seen.has(k)) return false; seen.add(k); return true; });
}
function v110FarmHint(R) {
  return `${R.name}：路基寬 ${R.baseTxt || R.base} m、路面寬 ≥ ${R.lane} m、路肩每側 ${R.sh} m；縱坡 ≤ ${R.gradeMax}%（另有坡長限制）；最小半徑 ${R.rmin} m（不得已 ${R.rminX} m）；曲線段縱坡、加寬、超高依半徑查表。縱坡 >10%、半徑 <15 m${state.roadRule === 'F4' ? '、四級農路' : ''}路段路面應為混凝土（第 22 點）。只做提醒，列入檢核。`;
}

/* ---------- D. 鋪面類別：AC、碎石級配、自訂（名稱＋預設厚度，存在專案） ---------- */
state.v110cls = state.v110cls || [];
function v110ClsReg() {
  if (typeof V90P === 'undefined') return;
  if (!V90P.cls.AC) V90P.cls.AC = { name: '瀝青混凝土 AC', short: 'AC', t: 7.5, sp: 0.25, ang: 30, col: '#64748b' };
  if (!V90P.cls.CRS) V90P.cls.CRS = { name: '碎石級配', short: '碎石', t: 15, sp: 0.3, ang: 60, col: '#d6d3d1' };
  Object.keys(V90P.cls).forEach(k => { if (/^U\d+$/.test(k)) delete V90P.cls[k]; });
  const cols = ['#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#60a5fa'];
  (state.v110cls || []).forEach((c, i) => { V90P.cls[c.k] = { name: c.name, short: c.name.slice(0, 4), t: c.t, sp: 0.3, ang: 15 + 30 * (i % 5), col: cols[i % 5], cus: 1 }; });
}
function v110ClsAdd() {
  const n = document.getElementById('v110cN'), t = document.getElementById('v110cT'); const name = (n && n.value || '').trim(), tv = +(t && t.value);
  if (!name) { updateStatus('⚠ 請輸入自訂鋪面類別名稱'); return; } if (!(tv > 0)) { updateStatus('⚠ 預設厚度須大於 0 cm'); return; }
  if (Object.values(V90P.cls).some(c => c.name === name)) { updateStatus(`⚠ 已有「${name}」類別`); return; }
  pushUndoSnapshot(); let k = 1; while ((state.v110cls || []).some(c => c.k === 'U' + k)) k++;
  state.v110cls.push({ k: 'U' + k, name, t: tv }); v110ClsReg(); v90PvUI(true); updateStatus(`✅ 已加入自訂鋪面類別「${name}」（預設厚 ${tv} cm），可在鋪面區間的類別選單選用`);
}
function v110ClsDel(k) {
  if ((state.paves || []).some(p => p.cls === k)) { updateStatus('⚠ 這個類別還有鋪面區間在用，請先改成其他類別'); return; }
  pushUndoSnapshot(); state.v110cls = (state.v110cls || []).filter(c => c.k !== k); v110ClsReg(); v90PvUI(true);
}
function v110ClsUI() {
  const sel0 = document.querySelector('select[onchange^="v90RuleSet"]'), host = sel0 && sel0.closest('.rvab'); if (!host || host.querySelector('#v110cls')) return;
  const L = (state.v110cls || []).map(c => `<span style="display:inline-flex;gap:2px;align-items:center;border:1px solid var(--border-dim);border-radius:3px;padding:0 4px;margin:1px;">${escAttr(c.name)} ${c.t} cm<button class="btn" style="padding:0 4px;" title="刪除這個自訂類別" onclick="v110ClsDel('${c.k}')">×</button></span>`).join('');
  host.insertAdjacentHTML('beforeend', `<details id="v110cls" style="margin-top:6px;font-size:10.5px;"${V110.clsOpen ? ' open' : ''} ontoggle="V110.clsOpen=this.open"><summary style="cursor:pointer;">鋪面類別：自訂（${(state.v110cls || []).length}）</summary><div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin-top:3px;"><span>名稱</span><input id="v110cN" class="input-num" style="width:90px;" placeholder="名稱，例 透水鋪面"><span>預設厚</span><input id="v110cT" class="input-num" type="number" style="width:44px;" value="10" step="0.5"><span>cm</span><button class="btn" onclick="v110ClsAdd()">＋ 加入</button></div>${L ? `<div style="margin-top:2px;">${L}</div>` : ''}<div style="color:var(--text-muted);margin-top:2px;">內建：RC、級配複式、瀝青混凝土 AC（7.5 cm）、碎石級配（15 cm）；每個鋪面區間的厚度仍可個別改。</div></details>`);
}

/* ---------- 掛上（主程式載入後） ---------- */
window.addEventListener('load', () => {
  try { v110ClsReg(); } catch (e) { console.error('v110 cls', e); }
  // C：道路規範選單加農路一～四級
  try { Object.keys(V110F).forEach(k => { V90P.rules[k] = Object.assign({}, V110F[k], { farm: 1 }); }); } catch (e) { console.error('v110 rules', e); }
  try { const _c = v90PvChecks; v90PvChecks = function () { const o = _c.apply(this, arguments); try { return o.concat(v110FarmChecks()); } catch (e) { console.error('v110 farm', e); return o; } }; } catch (e) { }
  try { const _u = v90PvUI; v90PvUI = function () { const r = _u.apply(this, arguments); try { v110ClsUI(); const R = V90P.rules[state.roadRule], box = document;
      if (R && R.farm && box) { const sel = box.querySelector('select[onchange^="v90RuleSet"]'), hint = sel && sel.parentNode && sel.parentNode.nextElementSibling; if (hint) hint.textContent = v110FarmHint(R); }
      else if (box) { const sel = box.querySelector('select[onchange^="v90RuleSet"]'), hint = sel && sel.parentNode && sel.parentNode.nextElementSibling; if (hint && /預設「無」/.test(hint.textContent)) hint.textContent = '預設「無」：不做規範檢核。可選甲乙丙種林道、人工林作業道、農路一～四級（農路設計規範 108-10-28）。'; } } catch (e) { console.error('v110 pvui', e); } return r; }; } catch (e) { }
  // D：存檔／載入自訂鋪面類別（須在 v9.0 的 applyProject 正規化鋪面之前登錄）
  try { const _cp = collectProject; collectProject = function () { const o = _cp.apply(this, arguments); if ((state.v110cls || []).length) o.data.v110 = { pvCls: state.v110cls.map(c => ({ k: c.k, name: c.name, t: c.t })) }; return o; };
    const _ap = applyProject; applyProject = function (obj) { try { const Z = (obj && obj.data && obj.data.v110) || {}; state.v110cls = (Z.pvCls || []).filter(c => c && /^U\d+$/.test(c.k) && c.name).map(c => ({ k: c.k, name: String(c.name), t: +c.t > 0 ? +c.t : 10 })); v110ClsReg(); } catch (e) { } return _ap.apply(this, arguments); }; } catch (e) { console.error('v110 proj', e); }
  try { if (typeof undoLastAction === 'function') { /* 復原快照不含 v110cls：以 paves 用到的類別為準，不另處理 */ } } catch (e) { }
  // F：左側面板——拿掉「樁號表」子頁籤（開啟鈕移到縱斷、橫斷工具列）；舊樣板欄位收進「更多 ▸ 舊專案相容」；分頁改名
  try { const gi = EARTH_GROUPS.findIndex(g => g.name === '樁號表'); if (gi >= 0) ['PROFILE', 'CROSS', '2D'].forEach(v => { const a = VIEW_GROUPS[v]; if (!a) return; const k = a.indexOf(gi); if (k >= 0) a.splice(k, 1); }); } catch (e) { console.error('v110 grp', e); }
  setTimeout(v110UiFix, 50); setTimeout(v110UiFix, 1500);
});
function v110StaBtn(barId) {
  const bar = document.getElementById(barId); if (!bar || bar.querySelector('.v110sta')) return;
  const b = document.createElement('button'); b.className = 'btn v110sta'; b.textContent = '📍 樁號表'; b.title = '開啟下方抽屜的樁號表（原左側「樁號表」分頁）'; b.style.cssText = 'padding:0 6px;white-space:nowrap;';
  b.onclick = () => { try { if (V83D.open && V83D.pg === 'sta') v83DrClose(); else v83DrOpen('sta'); } catch (e) { console.error(e); } };
  const ref = bar.querySelector('button[onclick^="stepStation(1)"]') || bar.querySelector('button'); if (ref) ref.insertAdjacentElement('afterend', b); else bar.appendChild(b);
}
function v110UiFix() {
  try { v110StaBtn('crossFloatingBar'); v110StaBtn('profileFloatingBar'); } catch (e) { }
  try {   // 舊樣板／停用欄位 → 「更多 ▸ 舊專案相容」（不刪，舊專案仍讀寫）
    const ids = ['desFoundD', 'desBankSlope', 'cutSlope', 'bfDx', 'bfDz'], rows = ids.map(id => { const el = document.getElementById(id); return el && (el.closest('.form-row') || el.parentElement); }).filter(Boolean);
    if (rows.length && !document.getElementById('v110old')) { const d = document.createElement('details'); d.id = 'v110old'; d.style.cssText = 'margin-top:4px;font-size:11px;'; d.innerHTML = '<summary style="cursor:pointer;color:var(--text-muted);">更多 ▸ 舊專案相容（舊樣板、已停用欄位）</summary>'; rows[0].parentNode.insertBefore(d, rows[0]); const seen = new Set(); rows.forEach(r => { if (seen.has(r)) return; seen.add(r); d.appendChild(r); }); }
  } catch (e) { console.error('v110 old', e); }
}

/* ---------- I. 既有防砂壩（依圖層指認）高程：取壩邊測量點（DXF INSERT 匯入的測點）
   壩頂＝輪廓內及距輪廓邊 0.3 m 內測點高程的中位數；兩側河床＝壩外 2～5 m、在壩寬範圍內測點的中位數，較高的一側為上游。
   只記錄與標註，縱斷面仍只標位置（不把壩頂當地面）。 */
function v110Med(a) { if (!a.length) return null; const b = a.slice().sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
let V110SO = { k: '', v: [] };
function v110PtSO() {   // 測點 →（樁號, 偏距, z）；快取到測點或中心線改變
  const al = state.alignment || {}, k = (state.points || []).length + '|' + al.startSta + '|' + al.endSta + '|' + (al.segments || []).length + '|' + JSON.stringify((state.axisNodes || []).slice(0, 3));
  if (V110SO.k === k) return V110SO.v; const v = [];
  (state.points || []).forEach(p => { if (!(Number.isFinite(p.z) && p.z > 0)) return; const pr = projectWorldPointToAlignment(p.x, p.y); if (!pr || pr.dist > 80) return; const g = getPointAndNormalAtStation(pr.sta); if (!g) return; v.push({ s: pr.sta, o: -((p.x - g.x) * g.nx + (p.y - g.y) * g.ny), z: p.z }); });
  V110SO = { k, v }; return v;
}
function v110DamZ(q) {
  if (!q || q.kind !== 'dam' || !Array.isArray(q.ol) || !q.ol.length) return null;
  const inPoly = (x, y, L) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / ((b[1] - a[1]) || 1e-12) + a[0]) c = !c; } return c; };
  const dSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy || 1e-12, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  // 既有物輪廓 q.ol 是（樁號, 偏距）座標：測點也投影成（樁號, 偏距）比對
  const SO = v110PtSO(), xs = q.ol.flat(), s0 = Math.min(...xs.map(p => p[0])) - 6, s1 = Math.max(...xs.map(p => p[0])) + 6, o0 = Math.min(...xs.map(p => p[1])) - 6, o1 = Math.max(...xs.map(p => p[1])) + 6, crest = [];
  SO.forEach(p => { if (p.s < s0 || p.s > s1 || p.o < o0 || p.o > o1) return; const inside = q.ol.some(L => L.length > 2 && inPoly(p.s, p.o, L)); let d = Infinity; q.ol.forEach(L => { for (let i = 0; i + 1 < L.length; i++) d = Math.min(d, dSeg(p.s, p.o, L[i], L[i + 1])); }); if (inside || d <= 0.3) crest.push(p.z); });
  const lo = Math.min(...xs.map(p => p[0])), hi = Math.max(...xs.map(p => p[0])), oa = Math.min(...xs.map(p => p[1])) - 0.5, ob = Math.max(...xs.map(p => p[1])) + 0.5, A = [], B = [];
  SO.forEach(p => { if (p.o < oa || p.o > ob) return; if (p.s >= lo - 5 && p.s <= lo - 2) A.push(p.z); else if (p.s >= hi + 2 && p.s <= hi + 5) B.push(p.z); });
  const zt = v110Med(crest), za = v110Med(A), zb = v110Med(B); if (zt === null && za === null && zb === null) return null;
  // 上游側：地面線兩側高者（無地面線時用兩側河床高者；都沒有時視為樁號大側在上游）
  let upHi = true; try { const ga = groundAt(lo - 5), gb = groundAt(hi + 5); if (Number.isFinite(ga) && Number.isFinite(gb) && Math.abs(ga - gb) > 0.05) upHi = gb > ga; else if (za !== null && zb !== null) upHi = zb > za; } catch (e) { }
  const zu = upHi ? zb : za, zd = upHi ? za : zb;
  return { zt, zu, zd, n: [crest.length, A.length, B.length] };
}
function v110DamZApply(q) { const r = v110DamZ(q); if (!r) return; ['zt', 'zu', 'zd'].forEach(k => { if (r[k] !== null) q[k] = +r[k].toFixed(3); }); if (r.zt !== null && r.zd !== null && r.zt - r.zd > 0.1) q.h = +(r.zt - r.zd).toFixed(2); }
window.addEventListener('load', () => {
  try { const _n = v90ExNorm; v90ExNorm = function (o) { const r = _n.apply(this, arguments); try { ['zt', 'zu', 'zd'].forEach(k => { if (o && o[k] !== undefined && o[k] !== null && o[k] !== '' && Number.isFinite(+o[k])) r[k] = +o[k]; }); } catch (e) { } return r; }; } catch (e) { }
  try { const _p = v100XPush; v100XPush = function (arr) { try { (arr || []).forEach(q => { if (q && q.kind === 'dam') v110DamZApply(q); }); } catch (e) { console.error('v110DamZ', e); } return _p.apply(this, arguments); }; } catch (e) { }
  try { const _l = v109ExMarkList; v109ExMarkList = function (M) { return M.map(m => { let t = _l([m]); try { const E = (state.exo || []).filter(q => q.kind === 'dam' && Number.isFinite(q.zt) && Math.abs((q.s0 + q.s1) / 2 - m.s) <= Math.abs(q.s1 - q.s0) / 2 + 1); if (E.length) { const zt = v110Med(E.map(q => q.zt)), zu = v110Med(E.filter(q => Number.isFinite(q.zu)).map(q => q.zu)), zd = v110Med(E.filter(q => Number.isFinite(q.zd)).map(q => q.zd)); t += `（頂 EL ${zt.toFixed(2)}${zu !== null ? `、上游床 ${zu.toFixed(2)}` : ''}${zd !== null ? `、下游床 ${zd.toFixed(2)}` : ''}）`; } } catch (e) { } return t; }).join('；'); }; } catch (e) { }
});
