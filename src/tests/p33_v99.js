// v10.1：鋪面區間移到「路面」分頁 #v101PvHost、既有物移到平面分頁 #v101ExHost
const ENV=require('./env.cjs');
// v9.9：鋪面區間欄位可點入輸入、既有路面「中」、結構物左右偏移按鈕、附掛工（試用）
const {chromium}=require('playwright');const fs=require('fs');const OUT=ENV.OUT+'prev/shots/';try{fs.mkdirSync(OUT,{recursive:true});}catch(e){}
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:950}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());
pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text().slice(0,200));});
const fail=m=>errs.push('FAIL '+m);
await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(2500);
// 1. 鋪面：真的點進欄位打字
await pg.evaluate(()=>{state.paves=[];v90PvAdd();V90P_OPEN.pv=true;v90PvUI(true);let e=document.getElementById('v101PvHost');while(e){if(e.style)e.style.display='block';e=e.parentElement;}});
const I=()=>pg.locator('#v101PvHost input');
await I().nth(0).click();await pg.waitForTimeout(150);
if(!(await pg.evaluate(()=>document.getElementById('v101PvHost').contains(document.activeElement))))fail('pave focus lost');
await pg.keyboard.press('Control+A');await pg.keyboard.type('0K+050');await pg.keyboard.press('Tab');await pg.waitForTimeout(200);
await I().nth(3).click();await pg.keyboard.press('Control+A');await pg.keyboard.type('2.5');await pg.keyboard.press('Tab');await pg.waitForTimeout(200);
const pv=await pg.evaluate(()=>state.paves[0]);if(Math.abs(Math.min(pv.s0,pv.s1)-50)>0.01||pv.wL!==2.5)fail('pave typed '+JSON.stringify(pv));
// 2. 既有路面中
const ex=await pg.evaluate(()=>{state.exo=[];v90ExAdd();const q=state.exo[0];v90ExSet(0,'kind',{value:'road'});v90ExSet(0,'side',{value:'C'});v90ExSet(0,'wL',{value:'2'});v90ExSet(0,'wR',{value:'3.5'});
 const sec=state.sections.find(s=>s.sta>=q.s0+1&&s.sta<=q.s1);const g=v90ExPoly(sec,q);const xs=g.poly.map(p=>p[0]);
 const ui=['v90Pv','v101PvHost','v101ExHost'].map(id=>(document.getElementById(id)||{}).innerHTML||'').join('');V90X_SEL=0;v90PvUI(true);const ui2=['v90Pv','v101PvHost','v101ExHost'].map(id=>(document.getElementById(id)||{}).innerHTML||'').join('');
 const pl=v93ExPlan(q);const J=JSON.parse(JSON.stringify(collectProject()));
 v90ExSet(0,'kind',{value:'ditch'});const sd2=q.side;
 return {side:'C',mn:Math.min(...xs),mx:Math.max(...xs),opt:/value="C"/.test(ui2),pl:!!pl,sv:J.data.v90.exo[0].side,sd2};});
if(Math.abs(ex.mn+2)>1e-6||Math.abs(ex.mx-3.5)>1e-6||!ex.opt||!ex.pl||ex.sv!=='C'||ex.sd2!=='R')fail('exo C '+JSON.stringify(ex));
// 3. 結構物偏移按鈕
const of=await pg.evaluate(()=>{localStorage.setItem('dizhu.v129fit','0');/*v12.9 新放結構物依溪床寬置中，本段驗 off 步進*/const a=state.alignment.startSta,o={};state.structs=[];stAdd(a+60,'sill');sltSetType('cst');stRenderUI();
 o.fld=document.querySelectorAll('input[data-path="p.off"]').length;const st=state.structs[0],w0=stWorld(st,0,0);stOffStep(0.5);stOffStep(0.5);o.off=st.p.off;const w1=stWorld(st,0,0);o.mv=+Math.hypot(w1[0]-w0[0],w1[1]-w0[1]).toFixed(3);stOffStep(0);o.off0=st.p.off;
 stAdd(a+120,'dam');stRenderUI();o.fld2=document.querySelectorAll('input[data-path="p.off"]').length;localStorage.removeItem('dizhu.v129fit');return o;});
if(of.fld!==1||of.off!==1||Math.abs(of.mv-1)>0.01||of.off0!==0||of.fld2!==1)fail('off '+JSON.stringify(of));
// 4. 附掛工
const at=await pg.evaluate(()=>{const o={};state.att=[];const rv=state.revs[0];const L=rvLim(rv);
 const add=x=>{state.att.push(v99Norm(x));};
 add({host:'rv',hid:rv.id,at:'toe',kind:'rip',s0:L.a,s1:L.a+30});add({host:'rv',hid:rv.id,at:'top',kind:'bag',s0:L.a,s1:L.a+30});
 add({host:'st',hid:state.structs[1].id,at:'both',side:'LR',kind:'gab',L:10});add({host:'cl',side:'R',e:6,kind:'pile',s0:L.a,s1:L.a+20});
 rebuildAlignmentAndSections();
 o.q=state.att.map(a=>v99Qty(a).rows.map(r=>[r.u,+(+r.v).toFixed(3)]));
 o.int=state.att.every(a=>v99Qty(a).rows.every(r=>!['支','籠','袋'].includes(r.u)||Number.isInteger(r.v)));
 o.sec=state.att.map(a=>state.sections.filter(s=>v99SecPolys(s,a).length).length);
 o.tt=ttWorks(true).filter(w=>w.cat==='附掛工').length;
 const J=JSON.parse(JSON.stringify(collectProject()));o.sv=J.data.v99.att.length;
 // top 在牆頂、toe 在牆趾
 const s=state.sections.find(x=>v99SecPolys(x,state.att[0]).length&&v99SecPolys(x,state.att[1]).length);const G=rvGeomSec(s,rv.side);
 const zT=Math.max(...G.polys.flatMap(p=>p.pts).map(q=>q[1]));o.top=+(Math.min(...v99SecPolys(s,state.att[1])[0].polys.flat().map(q=>q[1]))-zT).toFixed(3);
 o.ui=(v99UI(true),document.getElementById('v99Att').innerHTML.length>0);
 return o;});
if(!at.int||at.sec.some(n=>n<1)||at.tt!==4||at.sv!==4||Math.abs(at.top)>1e-6||at.q[1][0][0]!=='袋'||at.q[3][0][1]!==41)fail('att '+JSON.stringify(at));
// 復原
const un=await pg.evaluate(()=>{const n=state.att.length;pushUndoSnapshot();state.att.push(v99Norm({host:'cl'}));undoLastAction();return [n,state.att.length];});if(un[0]!==un[1])fail('undo '+un);
// 3D／DXF／畫面
const z=await pg.evaluate(()=>{const o={};try{V3D.x95=null;const m=v3dBuild();o.ex=m&&m.stat&&m.stat.x95?m.stat.x95.ex:null;}catch(e){o.e3=e.message}
 try{const d=buildFullDXF();o.dxf=d.length;o.lay=/SEC_ATTACH/.test(d)&&/ATTACH_PLAN/.test(d);}catch(e){o.ed=e.message}return o;});
if(!(z.ex>=4)||!z.lay)fail('3d/dxf '+JSON.stringify(z));
for(const v of ['2D','CROSS']){await pg.evaluate(v=>{state.viewMode=v;if(v==='CROSS'){state.crossDisplayMode='SINGLE';state.selectedStaIdx=state.sections.findIndex(s=>v99SecPolys(s,state.att[0]).length);}requestRedraw();},v);await pg.waitForTimeout(500);await pg.screenshot({path:OUT+'p33_'+v+'.png'});}
console.log(JSON.stringify({ex,of,at,z}));
console.log(errs.length?errs.join('\n'):'noerr');await b.close();})();
