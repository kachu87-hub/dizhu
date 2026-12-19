// v12.8：開關自動掃描——逐一切換左側面板、專頁的每個勾選框與下拉選單，三個視圖（平面、縱斷、橫斷）畫面都沒變就判失敗。
// 只影響匯出／存檔、不影響畫面的開關列在 fixtures/p70_known.txt（每行：關鍵字<TAB>原因），不判失敗。
// 用 demo.tcproj（可公開）。環境變數 P70_TAB=tab-earth 只掃某分頁（除錯用）。
const ENV = require('./env.cjs'); const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const b = await chromium.launch(); const errs = []; const fail = m => errs.push('FAIL ' + m);
  const pg = await b.newPage({ viewport: { width: 1600, height: 950 } });
  pg.on('pageerror', e => errs.push('PAGEERR ' + e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })); localStorage.setItem('dizhu.v127dd', '0'); localStorage.removeItem('dizhu.pgTopo'); } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1800);
  await pg.evaluate(t => applyProject(JSON.parse(t), 'demo.tcproj'), fs.readFileSync(ENV.DEMO, 'utf8')); await pg.waitForTimeout(3000);
  await pg.evaluate(() => { const e = document.getElementById('v128Hc'); if (e) e.remove(); if (typeof V128 !== 'undefined') V128.hcMute = true; });
  const known = fs.readFileSync(path.join(ENV.FX, 'p70_known.txt'), 'utf8').split('\n').map(l => l.split('\t')[0].trim()).filter(l => l && !l.startsWith('# '));
  // 頁內工具：畫面簽章（所有看得到的畫布取樣雜湊）、等重畫、控制項清單、切換
  await pg.evaluate(() => {
    window.__sig = () => { let h = 0; document.querySelectorAll('canvas').forEach(c => { if (!c.width || !c.height || !c.getClientRects().length) return; let d; try { d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; } catch (e) { return; } for (let i = 0; i < d.length; i += 28) h = (h * 31 + d[i] + d[i + 1] * 7 + d[i + 2] * 13) % 2147483647; });
      // 圖面上的 HTML 疊層（IP 曲線表、圖例、浮動表格）：看得到的元素與大小
      const cs = document.querySelector('main.center-stage'); if (cs) cs.querySelectorAll('*').forEach(e => { if (e.tagName === 'CANVAS' || !e.getClientRects().length) return; const r = e.getBoundingClientRect(); const t = (e.id || e.className || e.tagName) + ':' + Math.round(r.width) + 'x' + Math.round(r.height); for (let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 2147483647; });
      return h; };
    window.__lab = el => { const id = el.id ? '#' + el.id : ''; let t = ''; const l = el.closest('label'); if (l) t = l.textContent; else { const p = el.previousElementSibling; if (p && p.tagName === 'LABEL') t = p.textContent; else if (el.parentElement) t = el.parentElement.textContent; }
      const card = el.closest('.sec-card'), ct = card ? (card.querySelector('.sec-title') || {}).textContent || '' : ''; const oc = el.getAttribute('onchange') || el.getAttribute('oninput') || '';
      return { id, t: (t || '').replace(/\s+/g, ' ').trim().slice(0, 40), card: ct.replace(/\s+/g, ' ').trim().slice(0, 24), oc: oc.slice(0, 60), rv: el.dataset.rv || el.dataset.st || el.dataset.k || '' }; };
    window.__ctl = root => [...root.querySelectorAll('input[type=checkbox], select')].filter(e => !e.disabled && e.getClientRects().length && !e.closest('#v128Hc') && !(e.tagName === 'SELECT' && e.options.length < 2));
    window.__flip = (el, back) => { if (el.type === 'checkbox') { el.click(); return; }
      if (!back) { el.__old = el.selectedIndex; const ok = [...el.options].map((o, i) => i).filter(i => !el.options[i].disabled && i !== el.selectedIndex); if (!ok.length) return; el.selectedIndex = el.selectedIndex === 0 ? ok[ok.length - 1] : ok[0]; }   // 選離目前最遠的選項
      else el.selectedIndex = el.__old;
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); };
  });
  const settle = async () => { await pg.waitForTimeout(260); await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); };
  const VIEWS = ['2D', 'PROFILE', 'CROSS'];
  const setView = async v => { await pg.evaluate(v => setViewMode(v), v); await settle(); };
  // 掃一組控制項：先在目前視圖比，沒變再換另外兩個視圖比
  const scan = async (rootSel, where, prep) => {
    const n = await pg.evaluate(s => { const r = document.querySelector(s); return r ? __ctl(r).length : 0; }, rootSel);
    const res = { n, bad: [], skip: 0 };
    for (let i = 0; i < n; i++) {
      if (prep) await prep();
      const lab = await pg.evaluate(([s, i]) => { const r = document.querySelector(s); const L = r ? __ctl(r) : []; const el = L[i]; if (!el) return null; window.__el = el; return __lab(el); }, [rootSel, i]);
      if (!lab) continue;
      const key = [lab.id, lab.t, lab.card, lab.oc, lab.rv].join(' ');
      if (known.some(k => key.includes(k))) { res.skip++; continue; }
      if (process.env.P70_ONLY && !process.env.P70_ONLY.split(',').some(k => key.includes(k))) continue;
      let changed = false; const v0 = await pg.evaluate(() => state.viewMode);
      for (const [v, slow] of [v0, ...VIEWS.filter(x => x !== v0)].map(v => [v, 0]).concat(VIEWS.map(v => [v, 1]))) {   // 第二輪放慢再試一次（避免重畫還沒完成就比）
        if (slow) await pg.waitForTimeout(600);
        if (v !== (await pg.evaluate(() => state.viewMode))) await setView(v);
        const ok = await pg.evaluate(() => !!(window.__el && document.contains(window.__el)));
        if (!ok) { if (process.env.P70_DBG) console.log('  detached', key); changed = true; break; }   // 控制項被重建（介面有變）
        const s0 = await pg.evaluate(() => __sig()); await settle();
        if (s0 !== (await pg.evaluate(() => __sig()))) continue;   // 這個視圖自己會變（圖磚載入、動畫），不拿來判斷
        await pg.evaluate(() => __flip(window.__el)); await settle(); if (slow) await pg.waitForTimeout(700);
        const s1 = await pg.evaluate(() => __sig());
        await pg.evaluate(() => { if (window.__el && document.contains(window.__el)) __flip(window.__el, true); }); await settle();
        if (s1 !== s0) {   // 確認可重現：切回＝原畫面、再切＝同一個新畫面，才算有作用（排除圖磚載入等雜訊）
          const s2 = await pg.evaluate(() => __sig()); let s3 = null;
          if (s2 === s0 && await pg.evaluate(() => !!(window.__el && document.contains(window.__el)))) { await pg.evaluate(() => __flip(window.__el)); await settle(); s3 = await pg.evaluate(() => __sig()); await pg.evaluate(() => { if (window.__el && document.contains(window.__el)) __flip(window.__el, true); }); await settle(); }
          if ((s2 === s0 && s3 !== null && s3 !== s0) || (s3 === s1 && s3 !== null)) { if (process.env.P70_DBG) console.log('  changed', v, key); changed = true; break; }
        }
      }
      if ((await pg.evaluate(() => state.viewMode)) !== v0) await setView(v0);
      if (!changed) res.bad.push(`${where}｜${lab.card}｜${lab.t}｜${lab.id || lab.oc || lab.rv}`);
    }
    return res;
  };
  const out = []; let tot = 0, sk = 0;
  const only = process.env.P70_TAB;
  // 左側面板：每個分頁（結構物分頁逐群組），卡片全部展開
  const tabs = await pg.evaluate(() => [...new Set([...document.querySelectorAll('.panel-tab[data-tab]')].map(e => e.dataset.tab))]);
  for (const tab of tabs) {
    if (only && tab !== only) continue;
    const groups = tab === 'tab-earth' ? await pg.evaluate(() => document.querySelectorAll('.uim-eg').length) : 1;
    for (let g = 0; g < groups; g++) {
      const prep = async () => { await pg.evaluate(([tab, g]) => { switchSideTab(tab, document.querySelector(`.panel-tab[data-tab="${tab}"]`)); if (typeof uimRail === 'function') uimRail(); if (tab === 'tab-earth') { const e = document.querySelectorAll('.uim-eg')[g]; if (e && !e.classList.contains('on')) e.click(); }
        const t = document.getElementById(tab); if (!t) return; t.querySelectorAll('.sec-card.folded').forEach(c => c.classList.remove('folded')); t.querySelectorAll('details').forEach(d => d.open = true); }, [tab, g]); };
      await prep(); await settle();
      const r = await scan('#' + tab, tab + (groups > 1 ? '#' + g : ''), prep);
      tot += r.n; sk += r.skip; out.push(...r.bad); console.log(tab, g, 'controls', r.n, 'skip', r.skip, 'bad', r.bad.length);
    }
  }
  // 專頁：護岸、結構物（含「顯示地形線」）
  if (!only || only === 'pg') for (const kind of ['rv', 'st']) {
    const ok = await pg.evaluate(k => { const L = k === 'rv' ? state.revs : state.structs; return L.length ? pgOpen(k, 0, 'CROSS') : false; }, kind); await pg.waitForTimeout(800);
    if (!ok) { fail('專頁開不起來 ' + kind); continue; }
    const prep = async () => { await pg.evaluate(() => { document.querySelectorAll('#pgBody .sec-card.folded, #pgBody .folded').forEach(c => c.classList.remove('folded')); document.querySelectorAll('#pgBody details').forEach(d => d.open = true); }); };
    await prep();
    for (const host of ['#pgBar', '#pgBody']) { const r = await scan(host, '專頁' + kind, async () => { await prep(); if (!(await pg.evaluate(() => PG.on))) { await pg.evaluate(k => pgOpen(k, 0, 'CROSS'), kind); await pg.waitForTimeout(600); } }); tot += r.n; sk += r.skip; out.push(...r.bad); console.log('pg', kind, host, 'controls', r.n, 'skip', r.skip, 'bad', r.bad.length); }
    await pg.evaluate(() => pgClose()); await pg.waitForTimeout(300);
  }
  // 79a 專頁「顯示地形線」必須真的影響畫面（明確檢查一次）
  if (!only || only === 'pg') {
    await pg.evaluate(() => pgOpen('rv', 0, 'CROSS')); await pg.waitForTimeout(900);
    const a = await pg.evaluate(() => { pgTopo(true); return 1; }); await settle(); const s1 = await pg.evaluate(() => __sig());
    await pg.evaluate(() => pgTopo(false)); await settle(); const s2 = await pg.evaluate(() => __sig());
    await pg.evaluate(() => setViewMode('PROFILE')); await settle(); const p2 = await pg.evaluate(() => __sig()); await pg.evaluate(() => pgTopo(true)); await settle(); const p1 = await pg.evaluate(() => __sig());
    await pg.evaluate(() => pgClose()); void a;
    if (s1 === s2) fail('79a 專頁橫斷「顯示地形線」沒作用'); if (p1 === p2) fail('79a 專頁縱斷「顯示地形線」沒作用');
  }
  console.log('total controls', tot, 'known-skip', sk, 'no-effect', out.length);
  out.forEach(x => { console.log('  沒作用：' + x); fail('沒作用 ' + x); });
  console.log(errs.length ? errs.join('\n') : 'noerr'); await b.close();
})();
