// v11.5（107 號 A～E）：圖例移出格線、不作用欄位灰掉＋原因、邊打邊更新＋單次復原、反亮提示、v113 卡反亮、層數件數反亮、存檔不變。全部 OK 印 noerr
const {chromium}=require('playwright');const fs=require('fs');
const fails=[];const fail=m=>{fails.push(m);console.log('FAIL',m)};
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:1000}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){};window.alert=()=>{};window.confirm=()=>true;});
 await pg.goto('file:///home/claude/tcv4/DiZhu_v11.6.html');await pg.waitForTimeout(2000);const E=(f,a)=>pg.evaluate(f,a);
 await E(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync('/home/claude/u.tcproj','utf8'));await pg.waitForTimeout(2500);
 const j0=await E(()=>JSON.stringify(collectProject()));
 await E(()=>{const st=state.structs.find(s=>s.sty==='cdam');state.structSel=state.structs.indexOf(st);const k=state.sections.findIndex(x=>stAtSec(x).includes(st));selectStationIndex(k);setViewMode('CROSS');setCrossDisplayMode('SINGLE');renderFullScreenCrossSections();pgOpen('st',state.structSel,'CROSS');
   const sc=document.querySelector('#stBox input[onchange^="sltSet(\'p_Btop\'"]').closest('.stsec');stSetSec(sc.dataset.sec,true);});
 await pg.waitForTimeout(3500);
 // D 圖例
 let r=await E(()=>{const lg=document.getElementById('v102Lg');return lg?[getComputedStyle(lg.parentElement).display,/灰色＝目前不作用/.test(lg.textContent)]:null});console.log('legend',r);if(!r||/grid/.test(r[0])||!r[1])fail('圖例仍在格線內 '+r);
 // C 不作用
 r=await E(()=>[...document.querySelectorAll('#stBox .v115-off input')].filter(i=>i.disabled).map(i=>/sltSet\('p_(\w+)'/.exec(i.getAttribute('onchange'))[1]+'='+(i.closest('label').querySelector('.v115-why')||{}).textContent).sort());console.log('dead',r.join(' '));
 const EXP=['HuL=由 ③ 壩翼控制','HuR=由 ③ 壩翼控制','NL=改「手動指定左右座數」才可改','NR=改「手動指定左右座數」才可改','WeR=改「左右分開」才可改','WtL=由 ③ 壩翼控制','WtR=由 ③ 壩翼控制','htR=改「左右分開」才可改','mwR=改「左右分開」才可改'];
 if(JSON.stringify(r)!==JSON.stringify(EXP.sort()))fail('cdam 不作用欄位 '+r);
 // A2 提示
 r=await E(()=>{const st=state.structs[state.structSel];return [v115HintText(st,'p_Btop','elev'),v115HintText(st,'p_sld','elev'),v115HintText(st,'p_WtL','elev')]});console.log('hint',r);
 if(!/本圖不變，改的是平面圖/.test(r[0])||!/只影響數量/.test(r[1])||!/目前不作用/.test(r[2]))fail('提示文字 '+r);
 // B 邊打邊更新＋單次復原
 const sel='#stBox input[onchange^="sltSet(\'p_Btop\'"]';const el=await pg.$(sel);await el.scrollIntoViewIfNeeded();
 const q0=await E(()=>state.structs[state.structSel]._q.rows.map(x=>x.v).join());
 await el.click({clickCount:3});await pg.keyboard.type('550',{delay:60});await pg.waitForTimeout(500);
 r=await E(q0=>{const s=state.structs[state.structSel];return [s.sp.p_Btop,s._q.rows.map(x=>x.v).join()!==q0]},q0);console.log('live',r);if(r[0]!==550||!r[1])fail('邊打邊更新 '+r);
 await pg.keyboard.press('Enter');await pg.waitForTimeout(600);await E(()=>undoLastAction());await pg.waitForTimeout(600);
 r=await E(q0=>{const s=state.structs.find(s=>s.sty==='cdam');return [s.sp.p_Btop,s._q.rows.map(x=>x.v).join()===q0]},q0);console.log('undo',r);if(r[0]!==undefined&&r[0]!==480||!r[1])fail('單次復原 '+r);
 // 存檔不受停用影響
 r=await E(j0=>{const a=JSON.parse(j0),b2=collectProject(),o=[];const walk=(x,y,p)=>{if(o.length>8)return;if(typeof x!=='object'||x===null||typeof y!=='object'||y===null){if(JSON.stringify(x)!==JSON.stringify(y))o.push(p+':'+JSON.stringify(x).slice(0,60)+'→'+JSON.stringify(y).slice(0,60));return}new Set([...Object.keys(x),...Object.keys(y)]).forEach(k=>walk(x[k],y[k],p+'.'+k))};['savedAt','ui'].forEach(k=>{delete a[k];delete b2[k]});['selectedStaIdx','crossDisplayMode','viewMode','structSel'].forEach(k=>{delete a.data[k];delete b2.data[k]});walk(a,b2,'');return o},j0);console.log('save diff',r);if(r.length)fail('存檔內容改變');
 // A1 v113 卡（關翼）
 r=await E(()=>{v114SetWg(false);const st=state.structs[state.structSel];return ['v113:W:r1:L','v113:W:rs:L','v113:X:0:L'].map(k=>{const D=v102SltDiff(st,k,'elev');return D.segs.length+(D.box?1:0)})});console.log('v113',r);if(r.some(x=>!x))fail('v113 卡無反亮 '+r);
 await E(()=>undoLastAction());
 // E 護岸層數
 r=await E(()=>['b403.N_layer','g404.N_layer','crib.N_tiers','coir.N_rolls'].map(s=>{const [id,k]=s.split('.');const T=TC_TYPES[id];const D=tcHLDiff(T,tcDefaults(id,3),100,k);return D.segs.length}));console.log('E rv',r);if(r.some(x=>!x))fail('護岸層數反亮 '+r);
 // E 排水溝件數
 r=await E(()=>{const o=[];for(const [ty,k] of [['lgs','N_cob'],['gab','W_cm']]){dnAdd('A',ty);const d=state.dns[state.dnSel];const sec=state.sections.find(s=>dnSecItems(s).some(x=>x.d===d));let n=0;const _p=v102Paint;v102Paint=function(){n++;return _p.apply(this,arguments)};TC_DNHL.hover={k,nm:k,el:{value:d.p[k]}};try{dnDrawCross(sec,x=>x,y=>y,true)}finally{TC_DNHL.hover=null;v102Paint=_p}o.push(n);undoLastAction();}return o});console.log('E dn',r);if(r.some(x=>!x))fail('排水溝件數反亮 '+r);
 // 慢型式不判斷
 r=await E(()=>{state.structSel=-1;stAdd(100,'sill');sltSetType('cst');const st=state.structs[state.structSel];const t=performance.now();const d=TCO_S.cst.PR.filter(q=>!q.opt).some(q=>v115IsDead(st,q.k));const ms=performance.now()-t;undoLastAction();undoLastAction();return [d,ms<3000]});console.log('slow',r);if(r[0]||!r[1])fail('慢型式 '+r);
 console.log(errs.slice(0,5));if(errs.length)fail('page errors');await b.close();console.log(fails.length?'FAIL':'noerr');})();
