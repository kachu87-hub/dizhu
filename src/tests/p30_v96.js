// v9.6：原工具彙整第 2 批（A 型護岸、堆疊式蜂巢 0413、木樁捲包 0411、木排樁護岸、L 型溝三型、固定框 0202、預鑄格框植生）＋3D
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');const OUT=ENV.OUT+'prev/shots/';try{fs.mkdirSync(OUT,{recursive:true});}catch(e){}
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:950}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());
pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text().slice(0,200));});
const fail=m=>errs.push('FAIL '+m);
await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(3000);
const R=await pg.evaluate(()=>{const o={},A=state.alignment,a=A.startSta||0,L=(A.endSta||A.totalLength)-a;
 o.reg=['arev','hc13','coir','wpr'].map(k=>!!TC_TYPES[k]);o.dn=['lgw','lgc','lgs'].map(k=>DN_ORDER.includes(k));
 // 原工具預設值：數量（本系統幾何）
 const M=k=>TCO_T[k].model({});o.m={arev:M('arev').Q,hc13:M('hc13').Q,coir:M('coir').Q,wpr:M('wpr').Q};
 // 原工具與本系統數量對照（參數改變會跟著變）
 o.m2={arev:TCO_T.arev.model({H_cm:600,b_cm:114,B_cm:260}).Q,hc13:TCO_T.hc13.model({N_up:12}).Q,coir:TCO_T.coir.model({N_rolls:4}).Q,wpr:TCO_T.wpr.model({N_tiers:4}).Q};
 state.revs=[];['arev','hc13','coir','wpr'].forEach((k,i)=>rvAdd('R',a+L*(0.05+i*0.22),a+L*(0.22+i*0.22),k));
 ['lgw','lgc','lgs'].forEach((k,i)=>{dnAdd('A',k);const d=state.dns[state.dns.length-1];Object.assign(d,{s0:a+5+i*25,s1:a+25+i*25,side:'L',e:3});d._k=null;});
 dzAddCase();const c=state.dzCases[state.dzCases.length-1],s=state.sections[30],nx=(s.rx-s.cx),ny=(s.ry-s.cy),ln=Math.hypot(nx,ny),ux=nx/ln,uy=ny/ln,g=getPointAndNormalAtStation(s.sta);
 const P=(q,t)=>[s.cx+ux*q+g.tx*t,s.cy+uy*q+g.ty*t];c.zone=[P(22,-12),P(22,0),P(34,0),P(34,-12)];c.fix=slp6Norm('fix',{on:true,src:'zone'});
 dzAddCase();const c2=state.dzCases[state.dzCases.length-1];c2.zone=[P(22,1),P(22,12),P(34,12),P(34,1)];c2.pcf=slp6Norm('pcf',{on:true,src:'zone'});
 rebuildAlignmentAndSections();rvRecalc();
 o.rows=state.revs.map(rv=>({t:rv.type,warn:rv._warn,rows:(rv._q?rv._q.rows:[]).map(r=>[r.k,r.u,+(+r.v).toFixed(3)])}));
 o.sec=state.revs.map(rv=>{const L2=rvLim(rv),sc=state.sections.find(x=>x.sta>(L2.a+L2.b)/2),q=rvSecQ(sc,rv);return {n:q.G.polys.length,mats:[...new Set(q.G.polys.map(p=>p.m))].join(),face:q.G.face.length,ok:q.G.polys.every(p=>p.pts.every(v=>Number.isFinite(v[0])&&Number.isFinite(v[1]))),H:+(q.zTop-q.zf).toFixed(2)};});
 o.std=state.revs.map((rv,i)=>{const r=rvStdPrims(rv);return r.P.length;});
 o.chk=state.revs.map(rv=>{const T=tcType(rv.type);return T.checks(rv.p).length;});
 o.dnq=state.dns.slice(-3).map(d=>({t:d.type,rows:dnRows(d).map(r=>[r.it.slice(0,12),+(+r.v).toFixed(3)]),std:dn2StdPrims(d).P.length,sec:dnSec(d).polys.length}));
 o.slp=['fix','pcf'].map((k,i)=>{const cc=state.dzCases[state.dzCases.length-2+i];return {k,rows:slp6Rows(cc,k).map(r=>[r.u,+(+r.v).toFixed(3)]),std:slp6StdPrims(cc,k).P.length,A:+slp6Calc(cc,k).A.toFixed(2)};});
 // 存檔往返
 const J=JSON.parse(JSON.stringify(state.dzCases.map(dzCaseClean)));o.rt=J.slice(-2).map(x=>[!!(x.fix&&x.fix.on),!!(x.pcf&&x.pcf.on)]);
 return o;});
console.log(JSON.stringify(R));
if(!R.reg.every(x=>x))fail('reg');if(!R.dn.every(x=>x))fail('dn reg');
const near=(a,b,t)=>Math.abs(a-b)<=(t||0.005);
// A 型：石面＝(5−2)×√1.25、模板＝4.4×√1.04、鋼筋＝原圖配筋表 57.12＋9.94
const A=R.m.arev;if(!near(A.stone,3*Math.hypot(1,0.5)))fail('arev stone '+A.stone);if(!near(A.form,4.4*Math.hypot(1,0.2)))fail('arev form '+A.form);if(!near(A.r1,57.12,0.01)||!near(A.r2,9.94,0.01))fail('arev rebar');if(!(A.conc>3&&A.conc<3.4))fail('arev conc '+A.conc);
if(!(R.m2.arev.conc>A.conc))fail('arev H600');
// 0413：網格 20.8、加勁 3 層×2.2＝6.6、鉤釘 3×5＝15
const H=R.m.hc13;if(!near(H.geo,20.8))fail('hc geo');if(!near(H.reinf,6.6))fail('hc reinf '+H.reinf);if(H.pin!==15)fail('hc pin '+H.pin);if(!near(H.conc+H.grav,20.8*0.2))fail('hc vol');if(!(R.m2.hc13.geo>H.geo))fail('hc N_up');
// 0411：捲包體積＝3×π×0.5×0.25、不織布＝(0.5+2×0.44)+1.0
const C=R.m.coir;if(!near(C.rollV,3*Math.PI*0.5*0.25))fail('coir roll');if(!near(C.geo,0.5+2*0.44+1.0))fail('coir geo '+C.geo);if(!near(C.rip,0.5*0.95*0.3))fail('coir rip');if(!near(R.m2.coir.rollV,4*Math.PI*0.5*0.25))fail('coir N');
// 木排樁：樁 3 階×3/2 m、拋石 0.9×1×0.8
const W=R.m.wpr;if(!near(W.pn,4.5))fail('wpr pn');if(!near(W.rip,0.72))fail('wpr rip');if(!(W.cob>0.4&&W.cob<0.5))fail('wpr cob '+W.cob);if(!(R.m2.wpr.pn>W.pn))fail('wpr N');
R.rows.forEach(r=>{if(r.warn)fail('warn '+r.t+' '+r.warn);if(r.rows.length<5)fail('rows '+r.t);r.rows.forEach(x=>{if(x[1]==='支'&&!Number.isInteger(x[2]))fail('int '+r.t+' '+x[0]+' '+x[2]);});});
R.sec.forEach((s,i)=>{if(!s.ok||s.n<2||s.face<2)fail('sec '+i+' '+JSON.stringify(s));});
if(!R.sec[2].mats.includes('wood')||!R.sec[2].mats.includes('roll'))fail('coir mats');if(!R.sec[3].mats.includes('soil'))fail('wpr mats');
R.std.forEach((n,i)=>{if(n<200)fail('std '+i+' '+n);});R.chk.forEach((n,i)=>{if(n<2)fail('chk '+i);});
R.dnq.forEach(d=>{if(d.std<200)fail('dn std '+d.t);if(d.rows.length<3)fail('dn rows '+d.t);});
if(!near(R.dnq[0].rows[1][1]/20,0.312,0.002))fail('lgw conc '+R.dnq[0].rows[1][1]);if(R.dnq[2].sec!==8)fail('lgs stones '+R.dnq[2].sec);
R.slp.forEach(s=>{if(!(s.A>50))fail('slp A '+s.k);if(s.std<200)fail('slp std '+s.k);s.rows.forEach(x=>{if(['支','袋'].includes(x[0])&&!Number.isInteger(x[1]))fail('slp int '+s.k);});});
if(!R.rt[0][0]||!R.rt[1][1])fail('roundtrip');
// 3D
await pg.evaluate(()=>setViewMode('3D'));await pg.waitForTimeout(2500);
const T3=await pg.evaluate(()=>{const m=V3D.mesh;return {mode:V3D.mode,rv:m.stat.rv,bad:m.stat.rvBad,x:m.stat.x95,txt:document.getElementById('v3dStat').textContent};});
console.log(JSON.stringify(T3));
if(T3.mode!=='gl')fail('mode');if(T3.bad.length)fail('rvBad '+T3.bad);if(!(T3.rv>=4))fail('3d rv '+T3.rv);if(T3.x.dn<3)fail('3d dn');if(T3.x.frb!==2)fail('3d slp '+T3.x.frb);if(!/崩塌地護坡 2 處/.test(T3.txt))fail('stat '+T3.txt);
const focus=async(name,fn,z)=>{await pg.evaluate(([f,z])=>{const w=eval(f);state.cam3D.t=w;state.cam3D.zoom=z;state.cam3D.yaw=2.3;state.cam3D.pitch=0.6;requestRedraw();},[fn,z]);await pg.waitForTimeout(800);await pg.screenshot({path:OUT+name});};
for (let i=0;i<4;i++) await focus('v96_rv'+i+'.png',`(()=>{const rv=state.revs[${i}],L=rvLim(rv),s=(L.a+L.b)/2,g=getPointAndNormalAtStation(s),sg=rv.side==='L'?1:-1;return [g.x-g.nx*sg*12,g.y-g.ny*sg*12,getDesignZ(s)+1];})()`,16);
await focus('v96_slp.png',`(()=>{const c=state.dzCases[state.dzCases.length-1],P=c.zone,x=P.reduce((a,q)=>a+q[0],0)/4,y=P.reduce((a,q)=>a+q[1],0)/4;return [x,y-6,dzZn(x,y)];})()`,7);
// 回 2D：DXF 含新物件且穩定
await pg.evaluate(()=>setViewMode('PLAN'));await pg.waitForTimeout(500);
const d1=await pg.evaluate(()=>{const s=buildFullDXF();return [s.length,/REV_WOOD|REV_LINE/.test(s)/*v13.4 木樁類有原圖斷面線時不畫計算外形（REV_WOOD），改看原圖樁圖層*/,/DZ_FIX/.test(s),/DZ_PCF/.test(s)];}),d2=await pg.evaluate(()=>buildFullDXF().length);
console.log('dxf',JSON.stringify(d1),d2);if(d1[0]!==d2)fail('dxf stable');if(!d1[1]||!d1[2]||!d1[3])fail('dxf layers');
if(errs.length)console.log(errs.join('\n'));else console.log('noerr');
await b.close();})();
