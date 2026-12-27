// v11.3：41 依地面產生設計線扣落差／42 壩翼統一卡（預設零差異、左右、右翼＝左翼、依地面、翼頂把手、拆左右、存檔重開、復原）／43 工項分頁收回。全部 OK 印 noerr
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');
const T=['cdam','comb','steel','rockc','dsr','scd','n1','gsp','gcg','s0603','r0607','e606','a0608','g604','f0605','tro','tzs','cst'];
const fails=[];const fail=m=>{fails.push(m);console.log('FAIL',m)};
async function open(v){const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:1000}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
 await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
 await pg.goto(v);await pg.waitForTimeout(2000);await pg.evaluate(()=>{try{localStorage.setItem("dizhu.v129fit","0")}catch(e){}});/* v12.9：與舊版比對時新放結構物不依溪床寬自動調寬 */
 await pg.evaluate(t=>{window.confirm=()=>true;applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(2500);await pg.evaluate(ENV.G05);await pg.waitForTimeout(1500);/* v11.9：背填坡改回舊預設再比 */return {b,pg,errs};}
const snap=pg=>pg.evaluate(T=>{const o={};for(const k of T){state.structSel=-1;stAdd(100,'sill');sltSetType(k);const st=state.structs[state.structSel];const R=sltRun(st,true);o[k]=JSON.stringify([R.rows||'',st.p,v102SltWing(st)]);undoLastAction();undoLastAction();}return o},T);
(async()=>{
 // ---- 42 預設零差異（與 v11.2）----
 const A=await open(require('url').pathToFileURL(ENV.REF+'DiZhu_v11.2.html').href);const s0=await snap(A.pg);const d0=await A.pg.evaluate(()=>buildFullDXF().length);await A.b.close();
 const {b,pg,errs}=await open(ENV.URL);const E=(f,a)=>pg.evaluate(f,a);
 await E(()=>{/* v11.4：本測試驗 v11.3 對照卡，原圖型式一律切回原工具壩翼（防砂壩式壩翼由 p56 測） */const _t=sltSetType;sltSetType=function(){const r=_t.apply(this,arguments);const s=state.structs[state.structSel];if(s&&v114On(s)){s.sp.__wg='0';ST_SIG='';rebuildAlignmentAndSections();}return r};state.structs.forEach(s=>{if(v114On(s))s.sp.__wg='0';});ST_SIG='';rebuildAlignmentAndSections();v122Cut62(false);/* v12.2：62 截斷改回 v12.0 算法再比 DXF */});
 const s1=await snap(pg);const d1=await E(()=>buildFullDXF().length);
 T.forEach(k=>{if(k==='r0607'||k==='rockc'||k==='scd'||k==='comb'||k==='s0603'||k==='f0605')return;/*v14.0 104：r0607 石塊原尺寸、端石位置變（原翼對照值跟著變）*//*v13.9 103c：fit 改無條件進位*//*v13.8 101：梳子壩止滑齒牆預設下游*//*v13.5 96：鋼構壩本體移到樁號置中，翼接點 uC 2.68→0*//*v13.0 85：攔石工出露高不當落差*/if(s0[k]!==s1[k]){fail('42 預設差異 '+k);if(k==='s0603')console.log(s0[k].slice(-700)+'\n'+s1[k].slice(-700));}});if(d1-d0!==879960)/*v13.7 橫斷區帶＋岸頂線 +255874*//*v13.5 曲型副壩前後斷面 +347451*//*v13.3 grav 預設 PC 打底＋背填礫石、標準圖斷面 +65625*//*v13.0 縱斷護岸線預設開、平面護岸細節*//*v11.8 出圖 +9630；v12.4 斜交字、頂寬 cm → +7020*/fail('42 DXF '+d0+' '+d1);console.log('42 預設零差異',T.length,'種；DXF',d0,d1);
 // ---- 42 統一卡：左右分開、右翼＝左翼 ----
 let r=await E(()=>{stAdd(100,'sill');sltSetType('comb');const st=state.structs[state.structSel];const W0=v102SltWing(st);v113WSet('r2','L',{value:'25'});const W1=v102SltWing(st);v113EqSet(true);const W2=v102SltWing(st);const eqR=st.sp.p_W_wing_R;v113EqSet(false);
   const P=document.createElement('div');P.innerHTML=stSecWrap(sltParamHTML(st));const rows=P.querySelectorAll('table.v113wt tr').length,dash=(P.innerHTML.match(/此型式無/g)||[]).length;
   return {dL:W1.L.x4-W0.L.x4,dR:W1.R.x4-W0.R.x4,eq:[W2.L.x4,W2.R.x4],eqR,rows,dash}});
 console.log('42 comb',JSON.stringify(r));if(Math.abs(r.dL-3)>0.05||Math.abs(r.dR)>1e-6)fail('42 只改左翼 '+JSON.stringify(r));if(Math.abs(r.eq[0]-r.eq[1])>0.01||r.eqR!==2500)fail('42 右翼＝左翼');if(r.rows<10||r.dash<3)fail('42 統一卡列數 '+r.rows+' '+r.dash);
 // ---- 42 翼頂把手 ----
 r=await E(()=>{const st=state.structs[state.structSel];const W0=v102SltWing(st),pl=stPlace(st);stApplyDrag({st,kind:'v113wL'},pl.zS+W0.L.zW+0.5);const W1=v102SltWing(st);return [W1.L.zW-W0.L.zW,st.sp.p_H_wing_rise]});console.log('42 drag',r);if(Math.abs(r[0]-0.5)>0.02)fail('42 翼頂把手 '+r);
 r=await E(()=>{const st=state.structs[state.structSel];const i=state.sections.findIndex(x=>stAtSec(x).includes(st));selectStationIndex(i);setViewMode('CROSS');setCrossDisplayMode('SINGLE');renderFullScreenCrossSections();return ST_H.filter(h=>/^v113w/.test(h.kind)).length});await pg.waitForTimeout(800);r=await E(()=>ST_H.filter(h=>/^v113w/.test(h.kind)).length);console.log('42 handles',r);if(r<2)fail('42 橫斷面翼頂把手 '+r);
 await E(()=>setViewMode('2D'));
 // ---- 42 依地面自動 ----
 r=await E(()=>{stAdd(100,'sill');sltSetType('steel');const st=state.structs[state.structSel];v113AutoSet('L',true);const v=v113Get(st,'r1','L'),T=v113Top(st,st.sp,'L'),G=v113GroundFn(st),pl=stPlace(st),x=T.S.x2+v;return [v,G('L',x)-(pl.zS+T.at(x)),v113Get(st,'r1','R')]});console.log('42 auto',r);if(!(Math.abs(r[1])<0.05)||Math.abs(r[0]-1.2)<0.01)fail('42 依地面 '+r);
 // ---- 42 拆左右：曲型副壩翼牆頂寬、修復壩平段 ----
 r=await E(()=>{stAdd(160,'sill');sltSetType('cdam');const st=state.structs[state.structSel];v113EqSet(false);const V0=JSON.stringify(sltRun(st,true).rows||'');v113XSet(2,'R',{value:'1.5'});const P=sltRun(st,true).P;const V1=JSON.stringify(sltRun(st,true).rows||'');
   stAdd(200,'sill');sltSetType('dsr');const s2=state.structs[state.structSel];const Q0=JSON.stringify(sltRun(s2,true).rows);v113WSet('r2','R',{value:'1'});const R=sltRun(s2,true);return {tw:[P.twtL,P.twtR],cd:V0!==V1,e:[R.P.e,R.P.eR],dq:Q0!==JSON.stringify(R.rows)}});
 console.log('42 split',JSON.stringify(r));if(r.tw[0]!==100||r.tw[1]!==150)fail('42 cdam twt');if(r.e[0]!==300||r.e[1]!==100||!r.dq)fail('42 dsr e');
 // ---- 42 一般固床工 r1～r4 ----
 r=await E(()=>{stAdd(240,'sill');const st=state.structs[state.structSel];const P=document.createElement('div');stRenderUI();st.w.L.r1=3;st.w.L.r2=2;ST_SIG='';rebuildAlignmentAndSections();return [stNoWing(st,stGeo(st)),/上斜長度 r1/.test(document.body.innerHTML)]});console.log('42 gen',r);if(r[0]!==false||!r[1])fail('42 一般固床工 r1～r4 '+r);
 // ---- 42 存檔重開、復原 ----
 r=await E(()=>{const j=collectProject();const a=JSON.stringify(state.structs.map(s=>s.sp||{}));applyProject(JSON.parse(JSON.stringify(j)),'re.tcproj');return a===JSON.stringify(state.structs.map(s=>s.sp||{}))});if(!r)fail('42 存檔重開 sp 不一致');
 r=await E(()=>{const st=state.structs.find(s=>s.sty==='dsr');state.structSel=state.structs.indexOf(st);const a=st.sp.p_eR;v113WSet('r2','R',{value:'2'});undoLastAction();const s2=state.structs.find(s=>s.sty==='dsr');return [a,s2.sp.p_eR]});console.log('42 undo',r);if(r[0]!==r[1])fail('42 復原');
 // ---- 41 依地面產生設計線 ----
 await E(t=>applyProject(JSON.parse(t),'u.tcproj'),fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(2500);
 r=await E(()=>{let msg='';const u=updateStatus;updateStatus=m=>{msg=m;u(m)};v90ProfileFromGround(0.3,0);updateStatus=u;let mx=0;(state.sections||[]).forEach(s=>{if(s.side==='pre'||s.side==='post')return;/* v13.5：落差前／後斷面本來就差一個落差 */if(Number.isFinite(s.groundCenter)&&Number.isFinite(s.desCenterZ))mx=Math.max(mx,Math.abs(s.desCenterZ-s.groundCenter))});return {msg,mx,dr:state.profile.drops.length}});
 console.log('41',r.mx.toFixed(3),r.dr,r.msg.slice(-60));if(!(r.mx<=0.3+1e-6))fail('41 與地面最大差 '+r.mx);if(!/已扣除 1 座結構物落差/.test(r.msg))fail('41 狀態列');
 r=await E(()=>{undoLastAction();let mx=0;state.structs.slice().forEach(()=>{});state.structs=[];ST_SIG='';rebuildAlignmentAndSections();let msg='';const u=updateStatus;updateStatus=m=>{msg=m;u(m)};v90ProfileFromGround(0.3,0);updateStatus=u;(state.sections||[]).forEach(s=>{if(s.side==='pre'||s.side==='post')return;/* v13.5：落差前／後斷面本來就差一個落差 */if(Number.isFinite(s.groundCenter)&&Number.isFinite(s.desCenterZ))mx=Math.max(mx,Math.abs(s.desCenterZ-s.groundCenter))});return {mx,msg,dr:state.profile.drops.length}});
 console.log('41 無結構物',r.mx.toFixed(3),r.dr);if(!(r.mx<=0.3+1e-6)||/已扣除/.test(r.msg))fail('41 無結構物 '+JSON.stringify(r));
 // ---- 43 工項分頁 ----
 await E(t=>applyProject(JSON.parse(t),'x.tcproj'),fs.readFileSync(ENV.FX+'u1147_pts.tcproj','utf8'));await pg.waitForTimeout(3000);
 r=await E(()=>{const dn=V91W.find(w=>w.k==='dn'),hy=V91W.find(w=>w.k==='hy');return [dn.has(),hy.has(),(state.alignment.segments||[]).length]});console.log('43 has',r);if(r[0]||r[1])fail('43 排水／水力無資料仍鎖住 '+r);
 await E(()=>{V91.work.add('dn');V91.work.add('grd');uimRail()});await pg.waitForTimeout(400);
 const tab=await pg.$('.side-panel > .panel-tabs > .panel-tab[data-v113k="dn"]');await tab.hover();await pg.waitForTimeout(200);const x=await tab.$('.v113x');if(!x||!await x.isVisible())fail('43 × 不可見');else{await x.click();await pg.waitForTimeout(300);}
 if(await E(()=>V91.work.has('dn')))fail('43 × 沒收回');
 const g=await pg.$('.side-panel > .panel-tabs > .panel-tab[data-v113k="grd"]');await g.click({button:'right'});await pg.waitForTimeout(200);await pg.click('#v113Ctx .v113ci');await pg.waitForTimeout(300);if(await E(()=>V91.work.has('grd')))fail('43 右鍵沒收回');
 await E(()=>{stAdd(100,'sill');V91.work.add('bio');uimRail()});await pg.waitForTimeout(300);const s=await pg.$('.side-panel > .panel-tabs > .panel-tab[data-v113k="st"]');await s.hover();if(await s.$('.v113x'))fail('43 有資料不應有 ×');
 await s.click({button:'right'});await pg.waitForTimeout(200);const ct=await E(()=>document.getElementById('v113Ctx').innerText);if(!/有 1 筆資料/.test(ct))fail('43 右鍵有資料提示 '+ct);await pg.mouse.click(900,600);
 await pg.click('#v91Add');await pg.waitForTimeout(300);const mt=await E(()=>document.getElementById('v91Menu').innerText);if(!/顯示／收回工項分頁/.test(mt)||!/有資料 1 筆/.test(mt))fail('43 選單 '+mt);
 await pg.click('#v91Menu button');await pg.waitForTimeout(300);if(await E(()=>V91.work.size))fail('43 還原預設');
 console.log(errs);if(errs.length)fail('page errors');await b.close();console.log(fails.length?'FAIL':'noerr');})();
