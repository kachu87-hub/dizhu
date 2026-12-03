// v10.1（75 號）整批修改回歸：分頁、選單位置、型式類別、拖曳把手、既有物分群、型式卡片選單、圖例、設計條件卡與擋土牆穩定檢核
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.2.html');await pg.waitForTimeout(1200);
const T=fs.readFileSync('/home/claude/u.tcproj','utf8');const load=async()=>{await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),T);await pg.waitForTimeout(2000);};
const res=[];const rep=(n,ok,msg)=>{res.push(ok);console.log((ok?'OK   ':'FAIL ')+n+'　'+msg);};
await load();
// 6 分頁
let r=await pg.evaluate(()=>({pv:!!document.getElementById('tab-pv'),tfr:!!document.getElementById('tfrCard'),bio:!!document.getElementById('bioCard'),eg:EARTH_GROUPS.map(g=>g.name||g[0]||'').join(',')}));
rep('6 路面／基礎補強／生物通道分頁',r.pv&&r.tfr&&r.bio,JSON.stringify(r));
// 1 選單貼近底部時往上翻、不超出畫面
r=await pg.evaluate(()=>{const m=document.createElement('div');m.style.cssText='position:fixed;width:200px;height:600px;';document.body.appendChild(m);v101Place(m,{left:80,right:120,top:880,bottom:900,width:40,height:20},'right');const q=m.getBoundingClientRect();m.remove();return {top:q.top,bottom:q.bottom,h:innerHeight};});
rep('1 彈出選單不超出畫面',r.top>=0&&r.bottom<=r.h+1,JSON.stringify(r));
// 8 型式類別
r=await pg.evaluate(()=>{state.structs=[];const a=state.alignment.startSta+60;stAdd(a,'sill');state.structSel=0;sltSetType('comb');const st=state.structs[0];return {cls:stCls(st),name:st.name,abbr:stAbbr(st),warn:(typeof ruleStruct==='function'?ruleStruct(st):[]).length};});
rep('8 固床工換梳子壩＝防砂壩類',r.cls==='dam'&&/^梳子壩/.test(r.name)&&r.warn===0,JSON.stringify(r));
// 9 縱斷面把手（梳子壩、一般防砂壩）
r=await pg.evaluate(()=>{const o={};const st=state.structs[0];rebuildAlignmentAndSections();const c=v101ProfCtx(st);o.slt=c?c.params.length:0;state.structs=[];stAdd(state.alignment.startSta+60,'dam');rebuildAlignmentAndSections();const c2=v101ProfCtx(state.structs[0]);o.dam=c2?c2.params.length:0;return o;});
rep('9 縱斷面拖曳參數',r.slt>0&&r.dam>0,JSON.stringify(r));
// 3 把手開關
r=await pg.evaluate(()=>{v101HSet(false);const a=V101H.on;v101HSet(true);return {off:a,on:V101H.on};});
rep('3 顯示拖曳把手開關',r.off===false&&r.on===true,JSON.stringify(r));
// 2 既有物分群：同圖層相連的線為一組，不相連的另一組
r=await pg.evaluate(()=>{const sv=state.rawCadPolys;state.rawCadPolys=[{layer:'W',pts:[{x:0,y:0},{x:10,y:0}]},{layer:'W',pts:[{x:10,y:0},{x:10,y:5}]},{layer:'W',pts:[{x:50,y:50},{x:60,y:50}]},{layer:'X',pts:[{x:10,y:5},{x:0,y:5}]}];const g=v101Groups('W').map(x=>x.length);state.rawCadPolys=sv;return g;});
rep('2 既有物依圖層相連分群',JSON.stringify(r)==='[2,1]',JSON.stringify(r));
// 5 型式卡片選單、圖例
r=await pg.evaluate(()=>{switchSideTab('tab-dn');const n=document.querySelectorAll('.v101-pkb').length;const lg=v101LegOn().map(L=>L.k);return {n,lg,dxf:v101LegDxf().length};});
rep('5 型式卡片選單與共用圖例',r.n>0&&r.lg.length>0,JSON.stringify(r));
// 7 設計條件卡＋擋土牆穩定檢核
r=await pg.evaluate(()=>{const o={};const rv=rvNorm({id:'t_rwc',type:'rwc',side:'L',p:{}});let R=wcCalc(rv);o.n=R.cs.map(c=>+c.FSo.toFixed(2));o.B=+R.B.toFixed(2);
 state.dc={kh:0.115};const R2=wcCalc(rv);o.eqUp=R2.cs[1].FSo>R.cs[1].FSo;
 state.wc={t_rwc:{env:'road'}};const R3=wcCalc(rv);o.road=R3.P.q>0&&R3.P.hwr===0;
 const g=rvNorm({id:'t_g',type:'rwg',side:'L',p:{}});o.rwg=wcCalc(g).cs.length;
 const st={id:'zz',sta:state.alignment.startSta+60,p:{}};state.dc={crit:{dO:1.3},fd:2};const P=sbP(st);o.dam=[P.fso,P.fd,P.qaE];
 dcOpen('fd');o.pop=!!document.querySelector('#v101DcPop [data-dc="fd"]');dcClose();
 const j=collectProject();o.save=!!(j.data.dc&&j.data.dc.crit&&j.data.wc);
 o.sheet=typeof wcSheet==='function';return o;});
rep('7 擋土牆穩定檢核＋設計條件卡',r.B>2&&r.n.every(x=>x>0)&&r.eqUp&&r.road&&r.rwg===2&&r.dam[0]===1.3&&r.dam[1]===2&&r.pop&&r.save,JSON.stringify(r));
// 7b 擋土牆卡片顯示
r=await pg.evaluate(()=>{const rv=state.revs[0];rvSetType(rv,'rwc');rvSel(0);rvRenderUI();const el=document.getElementById('v101WcBox');return el?el.innerText.slice(0,30):'';});
rep('7b 擋土牆穩定卡',/穩定檢核/.test(r),r);
if(errs.length)console.log('ERR',errs.slice(0,5));if(res.every(x=>x)&&!errs.length)console.log('noerr');await b.close();})();
