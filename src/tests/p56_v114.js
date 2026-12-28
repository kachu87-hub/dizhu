// v11.4：原圖型式壩翼改由防砂壩引擎（105 號方案 C）。交接縫／重疊、預設關型式零差異、卡片操作、左右、右翼＝左翼、依地面、把手、h1、存檔重開、復原、DXF、切回原工具。全部 OK 印 noerr
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');
const WT=['cdam','comb','steel','scd','n1','gsp','gcg','s0603'],OFF=['dsr','r0607','e606','a0608','g604','f0605','tro','tzs','cst','rockc','bcul','stepgs'];
const fails=[];const fail=m=>{fails.push(m);console.log('FAIL',m)};
async function open(v){const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:1000}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
 await pg.goto(v);await pg.waitForTimeout(2000);await pg.evaluate(()=>{try{localStorage.setItem("dizhu.v129fit","0");localStorage.setItem("dizhu.v143","0")}catch(e){}});/* v14.3：兩端貼護岸關掉再比 *//* v12.9：與舊版比對時新放結構物不依溪床寬自動調寬 */
 await pg.evaluate(t=>{window.confirm=()=>true;applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(2500);await pg.evaluate(ENV.G05);await pg.waitForTimeout(1500);/* v11.9：背填坡改回舊預設再比 */return {b,pg,errs};}
const snap=(pg,T)=>pg.evaluate(T=>{const o={};for(const k of T){state.structSel=-1;stAdd(100,'sill');sltSetType(k);const st=state.structs[state.structSel];o[k]=JSON.stringify([(st._q&&st._q.rows||[]).map(r=>[r.it,+(+r.v).toFixed(4)]),st.p.h2,st.p.h3]);undoLastAction();undoLastAction();}return o},T);
(async()=>{
 const A=await open(require('url').pathToFileURL(ENV.REF+'DiZhu_v11.3.html').href);const s0=await snap(A.pg,OFF);await A.b.close();
 const {b,pg,errs}=await open(ENV.URL);const E=(f,a)=>pg.evaluate(f,a);
 const s1=await snap(pg,OFF);OFF.forEach(k=>{if(k==='rockc'||k==='f0605'||k==='stepgs')return;/*v13.9 103c fit 進位、stepgs 頂牆*//*v13.0 85*/if(s0[k]!==s1[k])fail('預設關型式有差異 '+k)});console.log('預設關型式零差異',OFF.length);
 // ---- 交接：縫、錯位、重疊 ----
 const seam=await E(T=>{const o={};for(const k of T.concat(['dsr','g604','cst'])){state.structSel=-1;stAdd(100,'sill');sltSetType(k);let st=state.structs[state.structSel];if(!v114On(st))v114SetWg(true);st=state.structs[state.structSel];
   const g=stGeo(st),J=v114J(st),V=sltViews(st),sB=v114Segs(V.elev,true);let bx0=0,bx1=0;sB.forEach(([p,q])=>{bx0=Math.min(bx0,p[0],q[0]);bx1=Math.max(bx1,p[0],q[0])});
   const r={on:v114On(st),over:Math.max(-bx0-J.side.L.x,bx1-J.side.R.x),gapTop:0,face:0,wingMin:Infinity};
   [['L',-1],['R',1]].forEach(([sd,sg])=>{const xj=J.side[sd].x,bt=v114Top(sB,sg*(xj-0.005)),wt=g.topZ(sg*(xj+0.005)),wt0=st.p.s1>0?0:st.p.h1;if(Number.isFinite(bt)&&bt>=-0.05)r.gapTop=Math.max(r.gapTop,Math.abs(Math.max(0,bt)-wt0));
     (g.v114[sd==='L'?'WL':'WR']).forEach(([x])=>{r.wingMin=Math.min(r.wingMin,sg*x-xj)});});
   if(J.top&&!J.top.def)r.face=Math.max(Math.abs(g.uU(J.top.z)-J.top.a),Math.abs(g.uD(J.top.z)-J.top.b));if(st._v141w&&st._v141w.B&&st._v141w.B.bot){/* v14.1 110：翼根改接壩身端部底寬（翼牆可比溢流段厚、曲型壩拱端在下游），改比翼底 */r.face=Math.max(Math.abs(g.uUpB-st._v141w.B.bot[0]),Math.abs(g.uDnB-st._v141w.B.bot[1]));}
   const q=st._q;r.wing=q&&q.rows.some(x=>/^壩翼 .*混凝土/.test(x.it)&&x.v>0);o[k]=r;undoLastAction();undoLastAction();undoLastAction();}return o},WT);
 for(const k in seam){const r=seam[k];console.log('seam',k,JSON.stringify(r));if(!r.on)fail('壩翼未開 '+k);if(r.over>0.002)fail('壩身超出交接面（重疊）'+k+' '+r.over);if(r.wingMin<-0.002)fail('壩翼伸入壩身（重疊）'+k);if(r.gapTop>0.06)fail('交接頂高錯位 '+k+' '+r.gapTop);if(r.face>0.07)fail('交接斷面錯位 '+k+' '+r.face);if(!r.wing)fail('缺壩翼數量列 '+k);}
 // ---- 卡片操作：左翼 r2、右翼＝左翼、h1、依地面、把手 ----
 let r=await E(()=>{state.structSel=-1;stAdd(100,'sill');sltSetType('comb');const st=state.structs[state.structSel];stRenderUI();const C=document.querySelector('input[data-path="w.L.r2"]');const has=!!C,val=C&&C.value;const g0=stGeo(st),xL=g0.L.x4,xR=g0.R.x4;
   C.value='8';C.dispatchEvent(new Event('input'));C.dispatchEvent(new Event('change'));const s2=state.structs[state.structSel],g1=stGeo(s2);return {has,val,dL:g1.L.x4-xL,dR:g1.R.x4-xR,title:/左右壩翼（同防砂壩）/.test(document.body.textContent)}});
 console.log('card',JSON.stringify(r));if(!r.has||r.val!=='5'||Math.abs(r.dL-3)>1e-6||Math.abs(r.dR)>1e-6||!r.title)fail('卡片改左翼 r2 '+JSON.stringify(r));
 r=await E(()=>{stSetFlag('eq',true);const st=state.structs[state.structSel],g=stGeo(st);return [g.L.x4-g.v114.J.side.L.x,g.R.x4-g.v114.J.side.R.x,g.L.zW,g.R.zW]});console.log('eq',r);if(Math.abs(r[0]-r[1])>1e-6||Math.abs(r[2]-r[3])>1e-6)fail('右翼＝左翼');
 r=await E(()=>{const st=state.structs[state.structSel];const el=document.createElement('input');el.value='3';v114SetHS('h1',el);const s=state.structs[state.structSel];return [s.p.h1,stGeo(s).topZ(stGeo(s).R.x2)]});console.log('h1',r);if(Math.abs(r[0]-3)>1e-9||Math.abs(r[1]-3)>1e-6)fail('h1 '+r);
 r=await E(()=>{stSetFlag('eq',false);stSetFlag('w.L.auto',true);const st=state.structs[state.structSel];return [st._auto&&st._auto.L,stEff(st,'L').r1]});console.log('auto',r);if(!(r[0]>0)||Math.abs(r[0]-r[1])>1e-9)fail('依地面 '+r);
 r=await E(()=>{const st=state.structs[state.structSel];stSetFlag('w.L.auto',false);const pl=stPlace(st);stApplyDrag({st,kind:'wR'},pl.zWR+0.5);const s=state.structs[state.structSel];return stPlace(s).zWR-pl.zWR});console.log('drag',r);if(Math.abs(r-0.5)>0.02)fail('翼頂把手 '+r);
 r=await E(()=>{const st=state.structs[state.structSel];const i=state.sections.findIndex(x=>stAtSec(x).includes(st));selectStationIndex(i);setViewMode('CROSS');setCrossDisplayMode('SINGLE');renderFullScreenCrossSections();return 1});await pg.waitForTimeout(800);
 r=await E(()=>ST_H.filter(h=>h.st===state.structs[state.structSel]).map(h=>h.kind).join(','));console.log('handles',r);if(!/wL/.test(r)||!/wR/.test(r)||/h1/.test(r)||/v113/.test(r))fail('把手 '+r);await E(()=>setViewMode('2D'));
 // ---- 存檔重開、復原、DXF、切回原工具 ----
 r=await E(()=>{const a=JSON.stringify(state.structs.map(s=>[s.sp,s.w,s.p,s._q&&s._q.rows.length]));applyProject(JSON.parse(JSON.stringify(collectProject())),'re.tcproj');const b2=JSON.stringify(state.structs.map(s=>[s.sp,s.w,s.p,s._q&&s._q.rows.length]));return [a===b2,a.length]});if(!r[0])fail('存檔重開不一致');
 r=await E(()=>{const st=state.structs.find(s=>s.sty==='comb');state.structSel=state.structs.indexOf(st);const a=st.w.R.r3;pushUndoSnapshot();st.w.R.r3=2.5;ST_SIG='';rebuildAlignmentAndSections();undoLastAction();const s2=state.structs.find(s=>s.sty==='comb');return [a,s2.w.R.r3]});console.log('undo',r);if(r[0]!==r[1])fail('復原 '+r);
 r=await E(()=>{const d=buildFullDXF();return [d.length,(d.match(/STRUCT_ELEV/g)||[]).length]});console.log('dxf',r);if(!(r[0]>1e6))fail('DXF');
 r=await E(()=>{state.structSel=-1;stAdd(100,'sill');sltSetType('comb');let st=state.structs[state.structSel];st.w.L.r2=8;ST_SIG='';v114SetWg(false);const s=state.structs[state.structSel];s.sp=Object.assign({},s.sp,{p_wdn_on:'0',p_key_pos:'0'});s._it=0;ST_SIG='';rebuildAlignmentAndSections();/*v13.8 101：翼牆段加厚、齒牆下游改回原工具再比*/const on0=v114On(s);const q=JSON.stringify(s._q.rows.map(x=>[x.it,+(+x.v).toFixed(4)]));v114SetWg(true);const s2=state.structs[state.structSel];return [on0,q,s2.w.L.r2,v114On(s2)]});
 const B=await open(require('url').pathToFileURL(ENV.REF+'DiZhu_v11.3.html').href);const q3=await B.pg.evaluate(()=>{state.structSel=-1;stAdd(100,'sill');sltSetType('comb');const s=state.structs[state.structSel];return JSON.stringify(s._q.rows.map(x=>[x.it,+(+x.v).toFixed(4)]))});await B.b.close();
 console.log('toggle',r[0],r[2],r[3]);if(r[1]!==q3)console.log(r[1]+'\n'+q3);if(r[0]||r[1]!==q3)fail('切回原工具數量≠v11.3');if(r[2]!==8||!r[3])fail('切回防砂壩式後翼參數沒保留 '+r[2]);
 r=await E(()=>{state.structSel=-1;stAdd(160,'sill');sltSetType('comb');const st=state.structs[state.structSel];const n=sltStdPrims(st).P.length;st.sp.__mir=1;const m=sltStdPrims(st);delete st.sp.__mir;const pan=m.P.filter(o=>o.t==='t'&&/壩翼（防砂壩式）正視圖/.test(o.s)).length;undoLastAction();undoLastAction();return [n,m.P.length,pan]});console.log('mir',r);if(Math.abs(r[1]-r[0])>1||r[2]!==1)fail('標準圖下游視鏡射 '+r);
 // ---- 舊檔（v11.3 存的原圖型式）開啟＝防砂壩式 ----
 r=await E(()=>{const st=state.structs.find(s=>s.sty==='comb');const j=collectProject();((j.data||j).structs||[]).forEach(o=>{if(o.sty==='comb'){delete o.sp.__wg;delete o.sp.__wgw;o.w={L:{r1:0,r2:0,r3:0,r4:0,r5:0,rs:10,ns:0,wh:4},R:{r1:0,r2:0,r3:0,r4:0,r5:0,rs:10,ns:0,wh:4}};}});applyProject(j,'old.tcproj');const s=state.structs.find(s=>s.sty==='comb');return [v114On(s),s.w.L.r1,s.w.R.r5,s.p.s4]});console.log('old',r);if(!r[0]||r[1]!==10||r[2]!==5||r[3]!==0.5/* v14.1 110：翼下游坡改由壩身推算（梳子壩 S_wdn） */)fail('舊檔開啟 '+r);
 console.log(errs.slice(0,5));if(errs.length)fail('page errors');await b.close();console.log(fails.length?'FAIL':'noerr');})();
