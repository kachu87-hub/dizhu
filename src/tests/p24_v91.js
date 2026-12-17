// v11.3（43 號）：排水＝真的有排水溝、水力＝有流量或結果才算有資料；u.tcproj 兩者皆無 → 預設只顯示 st,rv,grd
const ENV=require('./env.cjs');
// v10.0：排水分頁在有中心線時一律顯示（排水溝型式下拉要看得到），隱藏分頁改用崩塌地測
// v9.1 左側面板精簡：卡片預設摺疊＋記住開合、清單一行摘要、工項分頁依內容顯示＋「＋ 工項」、搜尋框
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const ctx=await b.newContext({viewport:{width:1500,height:1000}});const pg=await ctx.newPage();
pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const fail=m=>errs.push('FAIL '+m);const W=t=>pg.waitForTimeout(t);const URL=ENV.URL;
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});
await pg.goto(URL);await W(1500);
// ---- 空專案：六個工項分頁都不顯示，「＋ 工項」在
const e0=await pg.evaluate(()=>({vis:V91W.filter(w=>v91RailBtns(w).some(x=>x.offsetParent)).map(w=>w.k),add:!!document.getElementById('v91Add')&&!!document.getElementById('v91Add').offsetParent,find:!!document.getElementById('v91FindIn')}));
if(e0.vis.length)fail('空專案仍顯示工項 '+e0.vis);if(!e0.add)fail('沒有＋工項');if(!e0.find)fail('沒有搜尋框');
// 「＋ 工項」加入排水 → 出現並切過去；取消 → 收回
const a1=await pg.evaluate(()=>{v91Menu();const n=document.querySelectorAll('#v91Menu input').length;v91WSet('dn',true);const t=document.querySelector('.panel-tab[data-tab="tab-dn"]');const r={n,vis:!!t.offsetParent,cur:uimCurTab()};v91WSet('dn',false);r.vis2=!!t.offsetParent;v91MenuClose();return r;});
// v10.1（70 號）：工項多路面、基礎補強、生物通道 → 9 項
if(a1.n!==9||!a1.vis||a1.cur!=='tab-dn'||a1.vis2)fail('＋工項 '+JSON.stringify(a1));
// ---- 載入參考專案
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await W(2500);
const v1=await pg.evaluate(()=>{setViewMode('2D');return V91W.filter(w=>v91RailBtns(w).some(x=>x.offsetParent)).map(w=>w.k).join()});
if(v1!=='st,rv,grd')fail('依內容顯示 '+v1);
// 程式切到隱藏工項（檢核前往等）→ 自動出現
const r1=await pg.evaluate(()=>{switchSideTab('tab-dz',document.querySelector('.panel-tab[data-tab="tab-dz"]'));return{cur:uimCurTab(),vis:!!document.querySelector('.panel-tab[data-tab="tab-dz"]').offsetParent,work:collectProject().data.ui.work}});
if(r1.cur!=='tab-dz'||!r1.vis||!r1.work.includes('dz'))fail('自動叫出 '+JSON.stringify(r1));
// 存檔往返：手動加入的工項記在專案；舊專案（無 ui）不藏有資料的
const rt=await pg.evaluate(()=>{const o=collectProject();applyProject(JSON.parse(JSON.stringify(o)),'x.tcproj');const a=[...V91.work].join();delete o.data.ui;applyProject(JSON.parse(JSON.stringify(o)),'y.tcproj');return{a,b:[...V91.work].join(),vis:V91W.filter(w=>v91RailBtns(w).some(x=>x.offsetParent)).map(w=>w.k).join()}});
if(rt.a!=='dz'||rt.b!==''||rt.vis!=='st,rv,grd')fail('存檔往返 '+JSON.stringify(rt));
// 切視圖不會選到隱藏的分頁
const lv=await pg.evaluate(()=>{setViewMode('2D');lastTab['2D']='tab-dz';setViewMode('PROFILE');setViewMode('2D');return{cur:uimCurTab(),dn:!!document.querySelector('.panel-tab[data-tab="tab-dz"]').offsetParent}});
if(lv.cur==='tab-dz'||lv.dn)fail('切視圖叫出隱藏分頁 '+JSON.stringify(lv));
// ---- 卡片預設摺疊（含排水、崩塌地、水力、3D）
await pg.evaluate(()=>{state.paves=[v90PvNorm({s0:20,s1:104,cls:'RC',t:20,wL:2,wR:3}),v90PvNorm({s0:104,s1:170,cls:'GRAVEL',t:15,wL:1.5,wR:1.5})];state.exo=[v90ExNorm({kind:'wall',s0:40,s1:90,side:'L',d:4})];state.dns.push(dnNorm({name:'排水溝1',mode:'A',side:'L',s0:10,s1:80,e:4}));dzAddCase();rebuildAlignmentAndSections();dnPanelUI();dzPanelUI();hyPanelUI&&hyPanelUI();v90PvUI(true);});await W(1200);
const f1=await pg.evaluate(()=>{const C=v91Cards();return{n:C.length,open:C.filter(c=>!c.classList.contains('folded')).map(c=>c.dataset.v91k),hosts:['dnPanel','dzPanel','hyPanel'].map(id=>{const c=document.querySelector('#'+id+' > .sec-card');return c?(c.classList.contains('v91f')&&c.classList.contains('folded')):null}),
  pv:[...document.querySelectorAll('#v101PvHost > details')].map(d=>d.open),bio:(()=>{const d=document.getElementById('bioCard');return d?!d.classList.contains('folded'):null})()}});
if(f1.n<25)fail('卡片數 '+f1.n);if(f1.open.length)fail('未摺疊 '+f1.open);if(f1.hosts.some(x=>x!==true))fail('排水／崩塌地／水力卡片不能摺 '+f1.hosts);
if(f1.pv.some(x=>x))fail('鋪面／既有物預設展開 '+f1.pv);if(f1.bio)fail('生物通道預設展開');
// 清單一行摘要
const s1=await pg.evaluate(()=>{V90P_SEL=-1;V90X_SEL=-1;v90PvUI(true);const Q=k=>['v101PvHost','v101ExHost'].reduce((n,id)=>n+[...document.getElementById(id).querySelectorAll(k)].filter(e=>!e.closest('#v110cls,#v111road')).length,0);const a={sum:Q('.v91-sumrow'),inp:Q('input.input-num')};v90PvSel(1);a.sum2=Q('.v91-sumrow');a.inp2=Q('input.input-num');a.open=document.querySelector('#v101PvHost details').open;
  state.dnSel=0;dnPanelUI();const tr=document.querySelector('#dnPanel tbody tr');tr&&tr.click();a.dnSel=state.dnSel;return a});
if(s1.sum!==3||s1.inp!==0||s1.sum2!==2||s1.inp2<4||!s1.open)fail('鋪面／既有物摘要 '+JSON.stringify(s1));if(s1.dnSel!==-1)fail('排水溝再點一次收合 '+s1.dnSel);
// 記住開合：重畫後保留；可同時開多張；重新整理後保留
const m1=await pg.evaluate(()=>{switchSideTab('tab-dn',document.querySelector('.panel-tab[data-tab="tab-dn"]'));const c=document.querySelector('#dnPanel > .sec-card');c.querySelector('.sec-title').click();dnPanelUI();const c2=document.querySelector('#dnPanel > .sec-card');
  switchSideTab('tab-align',document.querySelector('.panel-tab[data-tab="tab-align"]'));const A=[...document.querySelectorAll('#tab-align > .sec-card.acc')];A[1].querySelector('.sec-title').click();A[4].querySelector('.sec-title').click();const acc=A[1].classList.contains('folded')&&!A[4].classList.contains('folded');
  A[1].querySelector('.sec-title').dispatchEvent(new MouseEvent('click',{bubbles:true,shiftKey:true}));
  return{re:c2!==c&&!c2.classList.contains('folded'),acc,multi:!A[1].classList.contains('folded')&&!A[4].classList.contains('folded'),keys:Object.keys(V91.fold).length}});
// v10.1（72 號）：恢復手風琴（開一張收同層其他張），Shift 可多開
if(!m1.re)fail('排水卡片重畫後沒保留展開');if(!m1.acc)fail('手風琴沒收起其他張');if(!m1.multi)fail('Shift 不能同時開兩張');
// 縱坡規範檢查：多筆時一行
const sp=await pg.evaluate(()=>{renderSpecReport();const e=document.getElementById('specReport');return{n:checkProfileSpec().report.length,d:!!e.querySelector('details'),s:(e.querySelector('summary')||{}).textContent||''}});
if(sp.n>1&&(!sp.d||!/項/.test(sp.s)))fail('規範檢查 '+JSON.stringify(sp));
// 搜尋：平面視圖找縱斷面的欄位 → 自動切視圖、分頁、展開卡片並看得到
const q1=await pg.evaluate(()=>{setViewMode('2D');const R=v91Search('新增 VIP');const x=R.find(r=>r.kind==='按鈕');if(!x)return{n:R.length};v91Go(x);return{n:R.length,v:state.viewMode,cur:uimCurTab(),vis:!!x.el.offsetParent,card:x.card&&!x.card.classList.contains('folded')}});
if(!q1.n||q1.v!=='PROFILE'||q1.cur!=='tab-earth'||!q1.vis||!q1.card)fail('搜尋 VIP '+JSON.stringify(q1));
const q2=await pg.evaluate(()=>{const R=v91Search('封牆');const x=R[0];if(!x)return{};v91Go(x);return{n:R.length,t:x.t,vis:!!x.el.offsetParent}});
if(!q2.n||!q2.vis)fail('搜尋 封牆 '+JSON.stringify(q2));
// Ctrl+K 聚焦搜尋框；打字不觸發繪圖快捷鍵
await pg.evaluate(()=>{setViewMode('2D');setTool('PAN');document.activeElement&&document.activeElement.blur();});await pg.keyboard.press('Control+k');await W(200);
const fk=await pg.evaluate(()=>document.activeElement&&document.activeElement.id);if(fk!=='v91FindIn')fail('Ctrl+K '+fk);
await pg.keyboard.type('比例');await W(300);const fr=await pg.evaluate(()=>({n:document.querySelectorAll('#v91FindRes .v91-r').length,tool:state.activeTool}));if(!fr.n)fail('搜尋結果 '+JSON.stringify(fr));
await pg.keyboard.press('Enter');await W(400);
// 重新整理：開合狀態還在
const kept=await pg.evaluate(()=>JSON.parse(localStorage.getItem('dizhu.v91fold')||'{}'));
await pg.reload();await W(1500);
// v10.1（72 號）：手風琴後搜尋跳轉會收起其他張，改比對重新整理前存下的開合狀態
const m2=await pg.evaluate(k=>{const A=[...document.querySelectorAll('#tab-align > .sec-card.acc')];const bad=A.filter(c=>c.dataset.v91k&&(k[c.dataset.v91k]===1)!==!c.classList.contains('folded')).map(c=>c.dataset.v91k);return{bad,open:A.filter(c=>!c.classList.contains('folded')).length,n:Object.keys(k).length,k:JSON.stringify(k),ls:localStorage.getItem('dizhu.v91fold')}},kept);
// v12.7（135 號，柱：第 1 層一開始一律先收）：重新整理後全部收合，不再還原開合
if(m2.open||!m2.n)fail('重新整理後應全部先收 '+JSON.stringify(m2));
console.log(JSON.stringify({e0,a1,v1,r1,rt,f1:{n:f1.n},s1,m1,sp,q1,q2,fr,m2}));
console.log(errs.length?errs.join('\n'):'noerr');await b.close()})();
