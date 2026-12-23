// v12.2：62 曲型副壩依護岸實際位置截斷 → u.tcproj 左岸護岸1 實長 420.733→416.561、數量 2158.361→2136.958
// v10.7：15 原圖左右（中心線＝左右分界、標準圖下游視鏡射）、1 把手（護岸卡片小圖、崩塌地剖面）、3 配筋；全部 OK 印 noerr
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1500,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto(ENV.URL);await pg.waitForTimeout(1500);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(3000);
const q0=await pg.evaluate(()=>state.revs.map(r=>[+r._q.lenB.toFixed(3),+r._q.V.toFixed(3)]));if(q0[0][0]!==416.561||q0[0][1]!==2145.374/* v13.5 曲型副壩前後斷面 */)fail('u.tcproj 數量變了 '+JSON.stringify(q0[0]));
// ---- 15：不等寬中心線
const lr=await pg.evaluate(()=>{const o={};[['r0607','p_WhL'],['a0608','p_W0'],['s0603','p_eL'],['g604','p_extL']].forEach(([k,key])=>{const q=TCO_S[k].PR.find(x=>x.k===key);const sp={p_LReq:'0',__wg:'0'};sp[key]=(+q.def)+200;SLT_VC.clear();const V=sltViews({type:'sill',sty:k,sp,p:{off:0},sta:0,dir:1,id:'x'});let a=1e9,c=-1e9;V.elev.forEach(o=>o.p.forEach(p=>{a=Math.min(a,p[0]);c=Math.max(c,p[0]);}));o[k]=[+a.toFixed(2),+c.toFixed(2),+V.e.whL.toFixed(2),+V.e.whR.toFixed(2)];});return o;});
console.log('lr',JSON.stringify(lr));Object.entries(lr).forEach(([k,v])=>{if(Math.abs(-v[0]-v[2])>0.02||Math.abs(v[1]-v[3])>0.02||!(v[2]>v[3]))fail('15 中心線 '+k+' '+v);});
// 標準圖鏡射
const mir=await pg.evaluate(()=>{state.structs.push(stNorm({type:'sill',sty:'n1',sta:150,dir:1,name:'固測',sp:{__wg:'0'}/* v11.4：驗原圖鏡射；防砂壩式壩翼面板另由 p56 */}));const st=state.structs[state.structs.length-1];state.structSel=state.structs.length-1;
  const a=sltStdPrims(st);const bx=a.bb;st.sp.__mir=1;const m=sltStdPrims(st);const t=m.P.filter(o=>o.t==='t'&&/下游視/.test(o.s)).length;const h=sltParamHTML(st);delete st.sp.__mir;state.structs.pop();state.structSel=0;
  return [bx.x0,bx.x1,m.bb.x0,m.bb.x1,t,/v107Mir/.test(h)&&/左岸／右岸/.test(h)];});
console.log('mir',mir);if(Math.abs(mir[0]+mir[3])>1e-6||Math.abs(mir[1]+mir[2])>1e-6||!mir[4]||!mir[5])fail('15 鏡射 '+mir);
// ---- 1a 護岸卡片小圖拖曳
await pg.getByText('護岸',{exact:true}).first().click();await pg.waitForTimeout(300);await pg.evaluate(()=>{state.rvSel=0;rvRenderUI();const cd=document.getElementById('rvBox').closest('.sec-card');if(cd)cd.classList.remove('folded');});await pg.getByText('專頁').first().click();await pg.waitForTimeout(800);
const cvh=await pg.evaluate(()=>{const cv=document.querySelector('canvas.v871-rvcv');if(!cv)return null;const r=cv.getBoundingClientRect();const H=v107RvHandles(cv,state.revs[0]);const h=H.find(x=>x.k==='H')||H[0];return h&&{k:h.k,v0:h.v0,x:r.left+h.x,y:r.top+h.y,ux:h.ux,uy:h.uy,n:H.length,ks:H.map(x=>x.k).join(',')};});
await pg.screenshot({path:ENV.OUT+'p46_rv.png'});console.log('rvthumb',JSON.stringify(cvh));console.log('at',await pg.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e?(e.tagName+'.'+e.className+'#'+e.id):'none';},[cvh.x,cvh.y]));
if(!cvh||cvh.n<2)fail('1a 小圖把手數');else{await pg.mouse.move(cvh.x,cvh.y);await pg.mouse.down();await pg.mouse.move(cvh.x+cvh.ux*20,cvh.y+cvh.uy*20,{steps:4});const tag=await pg.evaluate(()=>!!V107H.d);await pg.mouse.up();await pg.waitForTimeout(500);
 const v1=await pg.evaluate(k=>state.revs[0].p[k],cvh.k);console.log('drag',cvh.k,cvh.v0,'→',v1);if(!tag||!(v1>cvh.v0))fail('1a 拖曳未變大 '+v1);
 await pg.keyboard.press('Control+z');await pg.waitForTimeout(800);const v2=await pg.evaluate(k=>state.revs[0].p[k],cvh.k);if(Math.abs(v2-cvh.v0)>1e-9)fail('1a 復原 '+v2);
 // Esc 取消
 const c2=await pg.evaluate(()=>{const cv=document.querySelector('canvas.v871-rvcv');const r=cv.getBoundingClientRect();const h=v107RvHandles(cv,state.revs[0])[0];return {k:h.k,v0:h.v0,x:r.left+h.x,y:r.top+h.y};});
 await pg.mouse.move(c2.x,c2.y);await pg.mouse.down();await pg.mouse.move(c2.x+15,c2.y-15,{steps:3});await pg.keyboard.press('Escape');await pg.mouse.up();const v3=await pg.evaluate(k=>state.revs[0].p[k],c2.k);if(Math.abs(v3-c2.v0)>1e-9)fail('1a Esc '+v3);}
await pg.evaluate(()=>{try{pgClose()}catch(e){}});
// ---- 3 配筋設計
const rc=await pg.evaluate(()=>{const o={};['rwc','rwsg'].forEach(t=>{rvAdd('L',20,60,t);const rv=state.revs[state.revs.length-1];state.rvSel=state.revs.length-1;rebuildAlignmentAndSections();const D=v107Rc(rv),q=rv._q,qr=k=>(rv._q.rows.find(r=>r.k===k)||{}).v;
  wcRender();const box=document.getElementById('v107Rc');const kg0=qr('rebar');wcSet(rv.id,'rbm','kgm3');const kg1=qr('rebar'),cv=qr('conc');wcSet(rv.id,'rbm','design');
  let std='';try{const S=rvStdPrims(rv);std=S.P.filter(x=>x.t==='t').map(x=>x.s).join('|');}catch(e){std='ERR '+e.message;}
  o[t]={kgm:D.kgm,ok:D.ok,n:D.secs.length,len:q.lenB,kg0,kg1,conc:cv,rbk:rv.p.rbk,box:!!box&&/配筋設計/.test(box.textContent),std:/配筋（容許應力法/.test(std)&&/@12.5cm|@15cm|@20cm|@25cm|@30cm/.test(std)&&!/@1250/.test(std),secs:D.secs.map(s=>s.lab+' '+s.pick.bar+'@'+s.pick.s)};});return o;});
console.log('rc',JSON.stringify(rc,null,1));
Object.entries(rc).forEach(([t,x])=>{if(!x.box)fail('3 '+t+' 卡片');if(!x.std)fail('3 '+t+' 標準圖註記');if(x.n<2)fail('3 '+t+' 斷面數');if(Math.abs(x.kg1-x.conc*x.rbk)>1e-6*x.kg1)fail('3 '+t+' kg/m³ 模式 '+x.kg1);if(Math.abs(x.kg0/x.len-x.kgm)/x.kgm>0.05)fail('3 '+t+' 配筋表數量 '+x.kg0+' '+x.len+' '+x.kgm);});
if(!rc.rwc.ok)fail('3 rwc 預設尺寸配筋不過');
// v10.8：半重力式切到根入段＋被動土壓開關、鋼筋等級選單
const r8=await pg.evaluate(()=>{rvAdd('L',20,60,'rwsg');rebuildAlignmentAndSections();const rv=state.revs[state.revs.length-1];state.wc=state.wc||{};delete state.wc[rv.id];V107RC.clear();const A=v107Rc(rv);
 const P1=wcCalc(rv).cs[0].F.some(f=>/^Pp/.test(f.nm));state.wc[rv.id]={pp:0};V107RC.clear();const B=v107Rc(rv);const P0=wcCalc(rv).cs[0].F.some(f=>/^Pp/.test(f.nm));delete state.wc[rv.id];V107RC.clear();
 const h=v107RcHTML(rv),sel=/SD420/.test(h)&&/dcSet\('fsR'/.test(h);dcSet('fsR',1700);V107RC.clear();const fs=v107RcP(rv).fs;dcSet('fsR',1400);V107RC.clear();
 return {s1:A.secs.map(s=>s.lab),root:A.secs.some(s=>/根入/.test(s.lab)),ppA:A.pp,ppB:B.pp,P1,P0,sel,fs};});
console.log('v108',JSON.stringify(r8));if(!r8.root)fail('8 根入切面');if(!r8.ppA||r8.ppB)fail('8 配筋被動土壓開關');if(!r8.P1||r8.P0)fail('8 穩定被動土壓開關');if(!r8.sel||r8.fs!==1700)fail('8 鋼筋等級');
await pg.waitForTimeout(300);
// ---- 1b 崩塌地剖面
const dz=await pg.evaluate(()=>{dzAddCase();const c=state.dzCases[state.dzCases.length-1],s=state.sections[30],nx=(s.rx-s.cx),ny=(s.ry-s.cy),ln=Math.hypot(nx,ny),ux=nx/ln,uy=ny/ln,g=getPointAndNormalAtStation(s.sta);
  const P=(q,t)=>[s.cx+ux*q+g.tx*t,s.cy+uy*q+g.ty*t];c.zone=[P(18,-12),P(18,6),P(40,6),P(40,-12)];c.frb=frbNorm({on:true,src:'zone'});c.swalls=[{name:'坡牆1',H:2,pts:[P(20,-10),P(20,4)]}];c.secs=[{name:'A',pts:[P(10,-3),P(46,-3)]}];c.secSel=0;
  if(typeof switchSideTab==='function')switchSideTab('tab-dz',document.querySelector('[onclick*="tab-dz"]'));dzPanelUI();document.querySelectorAll('#dzPanel .sec-card').forEach(x=>x.classList.remove('folded'));
  const cv=document.getElementById('dzProfCv');if(!cv)return 'nocv';cv.scrollIntoView({block:'center'});const r=cv.getBoundingClientRect();const I=cv._v107;const M=v107DzMap(cv,c,c.secs[0],false),It=v107DzItems(c,c.secs[0],M);
  return {n:It.H.length,prot:It.prot.length,H:It.H.map(h=>({t:h.t,x:r.left+h.x/M.cs,y:r.top+h.y/M.cs,v0:h.v0}))};});
console.log('dz',JSON.stringify(dz));await pg.waitForTimeout(300);
const dzH=()=>pg.evaluate(()=>{const c=dzCase(),cv=document.getElementById('dzProfCv');document.querySelectorAll('.sec-card').forEach(x=>{if(x.contains(cv))x.classList.remove('folded');});cv.scrollIntoView({block:'center'});const r=cv.getBoundingClientRect(),M=v107DzMap(cv,c,c.secs[0],false);return v107DzItems(c,c.secs[0],M).H.map(h=>({t:h.t,x:r.left+h.x/M.cs,y:r.top+h.y/M.cs,v0:h.v0}));});
if(!dz.H||!dz.H.find(h=>h.t==='s')||!dz.H.find(h=>h.t==='p')||!dz.prot)fail('1b 把手 '+JSON.stringify(dz));else{
 const w=(await dzH()).find(h=>h.t==='s');await pg.screenshot({path:ENV.OUT+'p46_dz0.png'});console.log('atdz',await pg.evaluate(([x,y])=>{const e=document.elementFromPoint(x,y);return e?(e.tagName+'#'+e.id):'none';},[w.x,w.y]));await pg.mouse.move(w.x,w.y);await pg.mouse.down();console.log('d',await pg.evaluate(()=>!!V107H.d));await pg.mouse.move(w.x,w.y-25,{steps:4});await pg.mouse.up();await pg.waitForTimeout(400);
 const H1=await pg.evaluate(()=>dzCase().swalls[0].H);console.log('wallH',H1);if(!(H1>2))fail('1b 牆高未變 '+H1);
 const p=await pg.evaluate(()=>{const c=dzCase(),cv=document.getElementById('dzProfCv'),r=cv.getBoundingClientRect(),M=v107DzMap(cv,c,c.secs[0],false),h=v107DzItems(c,c.secs[0],M).H.find(h=>h.t==='p');return {x:r.left+h.x/M.cs,y:r.top+h.y/M.cs,v0:h.v0};});
 await pg.mouse.move(p.x,p.y);await pg.mouse.down();await pg.mouse.move(p.x+30,p.y,{steps:4});await pg.mouse.up();await pg.waitForTimeout(400);
 const B2=await pg.evaluate(()=>dzCase().frb.p.B2_cm);console.log('B2',p.v0,'→',B2);if(!(B2>p.v0))fail('1b 淨距未變 '+B2);
 await pg.keyboard.press('Control+z');await pg.waitForTimeout(500);const B3=await pg.evaluate(()=>dzCase().frb.p.B2_cm);if(B3!==p.v0)fail('1b 復原 '+B3);
 await pg.screenshot({path:ENV.OUT+'p46_dz.png'});}
console.log(errs.length?errs:'noerr');await b.close();})();
