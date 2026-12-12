// v11.6：既有物預設改引線；本測試驗舊畫法（顯示外形），故 shp:true
// v9.5：3D 補齊（排水溝／路面、鋪面、既有物、生物通道、護坡基礎補強、自由梁護坡、石樑／嵌石／格框式、箱涵孔、攔石工／鋼格框構件）
const {chromium}=require('playwright');const fs=require('fs');const OUT='/home/claude/prev/shots/';try{fs.mkdirSync(OUT,{recursive:true});}catch(e){}
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:950}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());
pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text().slice(0,200));});
const fail=m=>errs.push('FAIL '+m);
await pg.goto('file:///home/claude/tcv4/DiZhu_v11.6.html');await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync('/home/claude/u.tcproj','utf8'));await pg.waitForTimeout(3000);
const dxf0=await pg.evaluate(()=>buildFullDXF().length);
const info=await pg.evaluate(()=>{
 const A=state.alignment,a=A.startSta||0,L=(A.endSta||A.totalLength)-a;
 // 固床工型式
 const T=['bcul','r0607','e606','f0605','rockc','steel'];T.forEach((k,i)=>{stAdd(a+L*(0.12+i*0.13),'sill');sltSetType(k);});
 // 排水溝（各型式）
 const D=DN_ORDER.slice();D.forEach((k,i)=>{dnAdd('A',k);const d=state.dns[state.dns.length-1];Object.assign(d,{s0:a+5+i*12,s1:a+15+i*12,side:i%2?'L':'R',e:1.5+(i%3)});d._k=null;});
 // 鋪面、既有物
 state.paves=[v90PvNorm({s0:a+20,s1:a+90,cls:'RC',t:20,wL:2,wR:3})];state.exo=[v90ExNorm({shp:true,kind:'wall',s0:a+40,s1:a+90,side:'L',d:16}),v90ExNorm({shp:true,kind:'ditch',s0:a+30,s1:a+70,side:'R',d:18})];
 // 生物通道：斜坡式＋開口式
 const rv=state.revs[0],lim=rvLim(rv);bioPlace(rv.side,lim.a+8,rv);bioPlace(rv.side,lim.a+30,rv);const B=bioAll();if(B[1])B[1].b.kind='gap';
 // 護坡基礎補強
 state.selectedStaIdx=20;tfrAdd('R');
 // 自由梁護坡：在中段右岸外側畫一塊整治區
 dzAddCase();const c=state.dzCases[state.dzCases.length-1],s=state.sections[30],nx=(s.rx-s.cx),ny=(s.ry-s.cy),ln=Math.hypot(nx,ny),ux=nx/ln,uy=ny/ln,g=getPointAndNormalAtStation(s.sta);
 const P=(o,t)=>[s.cx+ux*o+g.tx*t,s.cy+uy*o+g.ty*t];c.zone=[P(22,-12),P(22,12),P(34,12),P(34,-12)];c.frb=frbNorm({on:true,src:'zone'});
 rebuildAlignmentAndSections();
 return {nst:state.structs.length,ndn:state.dns.length,bio:bioAll().map(x=>x.b.kind||'ramp'),tfr:state.tfrs.length,frb:!!frbCalc(c)};});
console.log(JSON.stringify(info));
await pg.evaluate(()=>setViewMode('3D'));await pg.waitForTimeout(2500);
const r=await pg.evaluate(()=>{const m=V3D.mesh,x=m.x95||{};return {mode:V3D.mode,stat:m.stat,cnt:Object.fromEntries(Object.entries(x).map(([k,v])=>[k,v.cnt])),st:m.obj.st.cnt,stat2:document.getElementById('v3dStat').textContent,
 ck:[...document.querySelectorAll('[data-v3dk]')].map(i=>i.dataset.v3dk).join()};});
console.log(JSON.stringify(r));
if(r.mode!=='gl')fail('mode');
const X=r.stat.x95||{};
if(X.dn+(X.fac||0)!==info.ndn)fail('dn '+X.dn+'+'+X.fac+'/'+info.ndn);if(X.pv!==1)fail('pave');if(X.ex!==2)fail('exo '+X.ex);if(X.bio!==2)fail('bio '+X.bio);if(!(X.tfr>=1))fail('tfr');if(X.frb!==1)fail('frb');
['dn','bio','slp','ex'].forEach(k=>{if(!(r.cnt[k]>0))fail('cnt '+k);if(!r.ck.includes(k))fail('ck '+k);});
if(r.stat.st!==info.nst)fail('st '+r.stat.st+'/'+info.nst);
if(!/排水溝／路面 \d+ 條/.test(r.stat2))fail('stat text '+r.stat2);
// 各固床工型式：個別產生的三角形數（比外包方塊多＝有構件）
const per=await pg.evaluate(()=>{const O=V3D.mesh.O,o={};state.structs.forEach(st=>{const M=v3dMesh(),E=v3dMesh();v3dStruct(st,O,M,E,v3dMesh());o[st.sty||st.type]=M.p.length/9;});return o;});
console.log(JSON.stringify(per));
['r0607','e606','f0605'].forEach(k=>{if(!(per[k]>(k==='f0605'?40:60)))fail('prism '+k+' '+per[k]);});
// 箱涵孔：箱涵中心（孔內）射線不應碰到實體 → 檢查前面三角形數有孔（> 外包 12 面）
if(!(per.bcul>20))fail('bcul '+per.bcul);
// 開關：關掉排水溝 → 不畫
await pg.evaluate(()=>{v3dSet('dn',false);});await pg.waitForTimeout(300);
const off=await pg.evaluate(()=>v95Extra(V3D.mesh).includes(V3D.mesh.x95.dn));if(off)fail('toggle');
await pg.evaluate(()=>{v3dSet('dn',true);});
// 截圖
const shot=async(name,f)=>{await pg.evaluate(f);await pg.waitForTimeout(700);await pg.screenshot({path:OUT+name});};
await shot('v95_all.png',()=>{v3dView('iso');state.cam3D.t=null;state.cam3D.zoom=1.3;requestRedraw();});
const focus=(sel,z)=>`(()=>{const w=${sel};state.cam3D.t=w;state.cam3D.zoom=${z};state.cam3D.yaw=(window.__yaw||2.3);state.cam3D.pitch=0.6;requestRedraw();})()`;
await shot('v95_bcul.png',focus("(()=>{const st=state.structs.find(s=>s.sty==='bcul');const w=stWorld(st,0,0);return [w[0],w[1],stPlace(st).zS+1];})()",14));
await shot('v95_e606.png',focus("(()=>{const st=state.structs.find(s=>s.sty==='e606');const w=stWorld(st,0,0);return [w[0],w[1],stPlace(st).zS+1];})()",14));
await shot('v95_r0607.png',focus("(()=>{const st=state.structs.find(s=>s.sty==='r0607');const w=stWorld(st,0,0);return [w[0],w[1],stPlace(st).zS+1];})()",14));
await shot('v95_f0605.png',focus("(()=>{const st=state.structs.find(s=>s.sty==='f0605');const w=stWorld(st,0,0);return [w[0],w[1],stPlace(st).zS+1];})()",14));
await shot('v95_rockc.png',focus("(()=>{const st=state.structs.find(s=>s.sty==='rockc');const w=stWorld(st,0,0);return [w[0],w[1],stPlace(st).zS+1];})()",14));
await shot('v95_dn.png',focus("(()=>{const d=state.dns[1],q=dnAt(d,(d.s0+d.s1)/2);return [q.x,q.y,q.zi];})()",12));
await shot('v95_bio.png',focus("(()=>{const f=bioAll()[0],g=bioGeo(f.rv,f.b),q=getPointAndNormalAtStation((g.a+g.b)/2);return [q.x,q.y,getDesignZ((g.a+g.b)/2)+1];})()",14));
await shot('v95_gap.png',focus("(()=>{const f=bioAll()[1],g=bioGeo(f.rv,f.b),q=getPointAndNormalAtStation((g.a+g.b)/2);return [q.x,q.y,getDesignZ((g.a+g.b)/2)+1];})()",14));
await shot('v95_tfr.png',focus("(()=>{const t=state.tfrs[0],U=tfrUnits(t),s=U.units[0].a+2,B=tfrBase(t.side,s),p=tfrPt(t.side,s,B.e);return [p[0],p[1],getDesignZ(s)];})()",12));
await shot('v95_frb.png',focus("(()=>{const c=state.dzCases[state.dzCases.length-1],P=c.zone,x=P.reduce((a,q)=>a+q[0],0)/4,y=P.reduce((a,q)=>a+q[1],0)/4;return [x,y,dzZn(x,y)];})()",8));
// 回到 2D：DXF 長度只受新增物件影響，3D 不改 DXF（同專案重算兩次相同）
await pg.evaluate(()=>setViewMode('PLAN'));await pg.waitForTimeout(500);
const d1=await pg.evaluate(()=>buildFullDXF().length),d2=await pg.evaluate(()=>buildFullDXF().length);if(d1!==d2)fail('dxf stable');
console.log('dxf',dxf0,d1);
if(errs.length)console.log(errs.join('\n'));else console.log('noerr');
await b.close();})();
