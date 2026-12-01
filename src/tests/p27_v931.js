// v9.3.1：剛新增護岸／開專案（V92.kind 為空）時，橫斷面單樁圖仍要出現拖曳把手，且可用滑鼠拖曳改尺寸
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1700,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);const W=t=>pg.waitForTimeout(t);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.1.html');await W(1500);
await pg.evaluate(()=>{loadDemoTerrain()});await W(800);
await pg.evaluate(()=>{rvAdd('L',0,167,'grav');V92.kind=null;});await W(1500);   // 模擬開專案後類別為空
await pg.evaluate(()=>{selectStationIndex(3);setViewMode('CROSS');setCrossDisplayMode('SINGLE');});await W(1500);
const h=await pg.evaluate(()=>{V92.H=[];renderFullScreenCrossSections();return {kind:V92.kind,n:V92.H.length}});
if(h.kind!=='rv'||h.n<3)fail('把手 '+JSON.stringify(h));
// 放大到結構物後用滑鼠拖第一個把手
await pg.evaluate(()=>{try{v92Fit('rv',true)}catch(e){}});await W(800);
const p=await pg.evaluate(()=>{V92.H=[];renderFullScreenCrossSections();const H=V92.H[0];if(!H)return null;const r=cadCanvas.getBoundingClientRect(),T=state.textScale;const c=state.cams.CROSS;
  const sx=V92.lastVec?H.x*T:(H.x*c.k+c.tx)*T,sy=V92.lastVec?H.y*T:(H.y*c.k+c.ty)*T;return {x:r.left+sx,y:r.top+sy,k:H.q.k,v:state.revs[0].p[H.q.k],vx:H.j.v[0]*H.dsx,vy:H.j.v[1]*H.dsy}});
if(!p)fail('放大後沒有把手');else{
  const m=Math.hypot(p.vx,p.vy)||1;await pg.mouse.move(p.x,p.y);await W(200);await pg.mouse.down();await pg.mouse.move(p.x+p.vx/m*15,p.y+p.vy/m*15,{steps:5});await pg.mouse.move(p.x+p.vx/m*40,p.y+p.vy/m*40,{steps:8});await W(150);await pg.mouse.up();await W(800);
  const v1=await pg.evaluate(k=>state.revs[0].p[k],p.k);if(!(v1>p.v))fail(`拖曳未改尺寸 ${p.k} ${p.v}→${v1}`);
  await pg.screenshot({path:'/home/claude/work/p27_drag.png'});}
// 開專案（有結構物、無護岸）：類別自動用防砂壩，不報錯
const fs=require('fs');await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj');V92.kind=null},fs.readFileSync('/home/claude/u.tcproj','utf8'));await W(2500);
const s=await pg.evaluate(()=>{const i=state.sections.findIndex(x=>stAtSec(x).includes(state.structs[0]));if(state.structSel<0)state.structSel=0;selectStationIndex(i);setViewMode('CROSS');setCrossDisplayMode('SINGLE');V92.H=[];renderFullScreenCrossSections();return {kind:V92.kind,i}});
if(!s.kind)fail('開專案後類別 '+JSON.stringify(s));
console.log(JSON.stringify({h,p,s}));console.log(errs.length?errs.join('\n'):'noerr');await b.close();})();
