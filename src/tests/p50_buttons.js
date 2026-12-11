// v10.9 ③逐顆按鈕／輸入框：每個側欄分頁與護岸、結構物專頁，按下每顆看得到的按鈕、改每個數字框，
// 看狀態列、資料、畫面、工具、DOM、重畫任何一項有沒有變；都沒變＝「按了沒反應」。危險鈕（刪除、匯出、存檔、載入…）略過。
// 會列出清單；名單外出現新的無反應項目才算 FAIL；全部 OK 印 noerr
const L=require('./lib109.cjs');const fs=require('fs');
const SKIP=/刪除|🗑|清除|清空|移除|匯出|下載|另存|存檔|載入|開啟|匯入|重設|全部清|✕|×|列印|PDF|DXF|PNG|說明|關閉|取消|登出/;
// 已知「看起來沒反應」但屬正常的（例如已在該狀態的切換鈕）：名稱片段
const OKLIST=(process.env.OKLIST||'').split('|').filter(Boolean);
(async()=>{const {b,pg,errs,fail}=await L.open({proj:'/home/claude/u.tcproj'});await L.defSig(pg);
 const orig=fs.readFileSync('/home/claude/u.tcproj','utf8');
 await pg.evaluate(()=>{window.__rd=0;const _r=requestRedraw;requestRedraw=function(){window.__rd++;return _r.apply(this,arguments)};window.__dl=0;});
 pg.on('dialog',()=>pg.evaluate(()=>window.__dl++).catch(()=>{}));
 const snap=()=>pg.evaluate(()=>{const st=(document.getElementById('statusMsg')||{}).textContent||'';const hud=(document.getElementById('hudToolTip')||{}).innerHTML||'';
  return [st,__sig().length+':'+__sig().slice(-200),state.activeTool,state.viewMode,document.body.innerHTML.length,window.__rd,window.__dl,hud.length,document.activeElement&&document.activeElement.id,window.scrollY,(document.querySelector('#leftPanel,.left-panel')||{scrollTop:0}).scrollTop].join('¦')});
 const reset=async()=>{await pg.evaluate(t=>{try{applyProject(JSON.parse(t),'u.tcproj')}catch(e){}},orig);await pg.waitForTimeout(2200);};
 const dead=[],tested={n:0};
 const tag=sel=>pg.evaluate(sel=>{const R=[...document.querySelectorAll(sel)];R.forEach((e,i)=>e.setAttribute('data-p50',i));
   return R.map((e,i)=>({i,t:(e.textContent||e.title||e.value||'').trim().replace(/\s+/g,' ').slice(0,24),tag:e.tagName,type:e.type||'',vis:!!(e.offsetWidth||e.offsetHeight)&&getComputedStyle(e).visibility!=='hidden'&&!e.disabled}))},sel);
 const ONLY=process.env.P50FULL?null:new RegExp(process.env.SCOPE||"專頁|tab-align");  // 全掃：P50FULL=1（約 30 分，可用 SCOPE 分組平行）
 const scope=async(label,prep,sel)=>{if(ONLY&&!ONLY.test(label))return;console.log('▶',label);
  await prep();await pg.waitForTimeout(400);let items=await tag(sel);const n=items.length;const sig0=await pg.evaluate(()=>__sig());
  for(let j=0;j<n;j++){let it=items[j];if(!it||!it.vis||SKIP.test(it.t))continue;
   const loc=`[data-p50="${it.i}"]`;const ex=await pg.$(loc);if(!ex)continue;const vis=await ex.isVisible().catch(()=>false);if(!vis)continue;
   const s0=await snap();
   try{ if(it.tag==='BUTTON'||it.tag==='A'||it.tag==='SUMMARY'){await ex.click({timeout:1500});}
        else if(it.tag==='SELECT'){const k=await ex.evaluate(e=>e.options.length);if(k<2)continue;await ex.evaluate(e=>{e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});}
        else if(it.tag==='INPUT'&&it.type==='checkbox'){await ex.click({timeout:1500});}
        else if(it.tag==='INPUT'&&(it.type==='number'||it.type==='text')){const v=await ex.inputValue();if(v==='')continue;const nv=/K\+/.test(v)?v.replace(/(\d+)(\.\d+)?$/,m=>String((+m+1).toFixed(2))):(Number.isFinite(+v)?String(+v+(Math.abs(+v)<1?0.05:1)):null);if(nv===null)continue;
          await ex.fill(nv,{timeout:1500});await ex.press('Enter');await ex.evaluate(e=>e.dispatchEvent(new Event('change',{bubbles:true})));}
        else continue;}catch(e){continue;}
   tested.n++;await pg.waitForTimeout(220);const s1=await snap();
   if(s0===s1&&!OKLIST.some(o=>it.t.includes(o))){const m=`${label}：${it.tag==='INPUT'?'欄位':it.tag==='SELECT'?'下拉':'按鈕'}「${it.t||'(無字)'}」`;dead.push(m);console.log('  ✗',m);}
   await pg.keyboard.press('Escape').catch(()=>{});
   await pg.evaluate(()=>{['v103CenDlg','v105RDlg','catDlg'].forEach(i=>{const d=document.getElementById(i);if(d)d.remove()});try{dcClose()}catch(e){}try{if(state.activeTool!=='PAN')setTool('PAN')}catch(e){}});
   const changed=await pg.evaluate(s=>__sig()!==s,sig0);
   if(changed)await reset();
   await prep();await pg.waitForTimeout(150);const it2=await tag(sel);if(it2.length===n)items=it2;else{items=it2;}
  }
  await reset();};
 const tabs=await pg.evaluate(()=>[...document.querySelectorAll('.panel-tab[data-tab]')].map(t=>t.dataset.tab));
const groups=await pg.evaluate(()=>typeof EARTH_GROUPS!=='undefined'?EARTH_GROUPS.map(g=>g.name):[]);
 for(const t of tabs){if(t==='tab-earth'){for(let gi=0;gi<groups.length;gi++){await scope('結構物分頁 '+groups[gi],()=>pg.evaluate(gi=>{const el=document.querySelector('.panel-tab[data-tab="tab-earth"]');switchSideTab('tab-earth',el);earthShowGroup(gi);try{rvSel(0);state.structSel=0}catch(e){}document.querySelectorAll('#tab-earth .folded').forEach(c=>c.classList.remove('folded'));document.querySelectorAll('#tab-earth details').forEach(d=>d.open=true);},gi),'#tab-earth button, #tab-earth select, #tab-earth input[type=number], #tab-earth input[type=text], #tab-earth input[type=checkbox]');}continue;}
  await scope('分頁 '+t,()=>pg.evaluate(t=>{const el=document.querySelector(`.panel-tab[data-tab="${t}"]`);switchSideTab(t,el);if(t==='tab-earth'||t==='tab-rv'){try{rvSel(0)}catch(e){}}document.querySelectorAll('#'+t+' .folded').forEach(c=>c.classList.remove('folded'));document.querySelectorAll('#'+t+' details').forEach(d=>d.open=true);},t),`#${t} button, #${t} select, #${t} input[type=number], #${t} input[type=text], #${t} input[type=checkbox]`);}
 await scope('護岸專頁',()=>pg.evaluate(()=>{rvSel(0);pgOpen('rv',0);document.querySelectorAll('#pgBody details, #pgLeft details').forEach(d=>d.open=true);document.querySelectorAll('#pgBody .folded').forEach(c=>c.classList.remove('folded'));}),'#pgBody button, #pgBody select, #pgBody input[type=number], #pgBody input[type=text], #pgBody input[type=checkbox], #pgHead button');
 await scope('結構物專頁',()=>pg.evaluate(()=>{pgOpen('st',0);document.querySelectorAll('#pgBody details, #pgLeft details').forEach(d=>d.open=true);document.querySelectorAll('#pgBody .folded').forEach(c=>c.classList.remove('folded'));}),'#pgBody button, #pgBody select, #pgBody input[type=number], #pgBody input[type=text], #pgBody input[type=checkbox], #pgHead button');
 console.log('測了',tested.n,'項；無反應',dead.length);dead.forEach(d=>console.log('  ✗',d));
 fs.writeFileSync('/home/claude/out/p50_dead'+(process.env.SCOPE?'_'+process.env.SCOPE.replace(/\W/g,''):'')+'.txt',dead.join('\n'));
 const base=fs.existsSync('/home/claude/tests/fixtures/p50_known.txt')?fs.readFileSync('/home/claude/tests/fixtures/p50_known.txt','utf8').split('\n'):null;
 if(base){dead.filter(d=>!base.includes(d)).forEach(d=>fail('新出現無反應 '+d));}
 console.log(errs.slice(0,10));console.log(errs.length?'FAIL':'noerr');await b.close();})();
