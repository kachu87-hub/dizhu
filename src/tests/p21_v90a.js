const {chromium}=require('playwright');const fs=require('fs');
// v9.0 A：設計寬 0、樁號抽稀、圖例依內容、IP 表限制在畫面內、DXF 視圖、樁號反轉
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1366,height:768}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.2.html');await pg.waitForTimeout(1500);
await pg.evaluate(()=>document.getElementById('v88Demo').click());await pg.waitForTimeout(1500);
// 設計寬 0
const w0=await pg.evaluate(()=>{const e=document.getElementById('desWidth');e.value=0;e.onchange();return new Promise(r=>setTimeout(()=>r({W:state.sections[3].params.W,cw:document.getElementById('corridorWidth').value}),500))});
if(w0.W!==0||w0.cw!=='0')fail('W0 '+JSON.stringify(w0));
await pg.evaluate(()=>{const e=document.getElementById('desWidth');e.value=14;e.onchange();});await pg.waitForTimeout(400);
// 圖例：無護岸時不列護岸
const lg=await pg.evaluate(()=>{v90Legend();return [...document.querySelectorAll('#hudLegend .legend-row')].filter(r=>r.style.display!=='none').map(r=>r.textContent.trim())});
if(lg.some(t=>/護岸/.test(t)))fail('legend rv '+JSON.stringify(lg));
await pg.evaluate(()=>{state.revs.length||rvAdd('L',0,167,'grav');});await pg.waitForTimeout(500);
// 樁號抽稀：5 m 一樁，縮小後標籤數減少
const th=await pg.evaluate(()=>{document.getElementById('regularStaInterval').value=5;rebuildAlignmentAndSections();const items=state.sections.map((s,i)=>({sec:s,pc:worldToScreen2D(s.cx,s.cy),isSel:i===0,prio:s.ptName?2:1}));
 const a=v90Thin(items).length;state.cam2D.scale*=0.2;const items2=state.sections.map((s,i)=>({sec:s,pc:worldToScreen2D(s.cx,s.cy),isSel:i===0,prio:s.ptName?2:1}));const c=v90Thin(items2).length;return {n:items.length,a,c}});
if(!(th.c<th.a&&th.c>=2))fail('thin '+JSON.stringify(th));
// DXF 視圖
const dx=await pg.evaluate(()=>buildFullDXF());if(!/\n2\nVPORT\n[\s\S]*\*ACTIVE/.test(dx)||!/\n0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nVPORT/.test(dx))fail('vport');
fs.writeFileSync('/tmp/v90a.dxf',dx);
// IP 表拖到畫面外 → 自動拉回
await pg.evaluate(()=>{state.cam2D.scale=5;focusMainCluster();});await pg.waitForTimeout(400);
await pg.click('#v88IpChip');await pg.waitForTimeout(400);
const ip=await pg.evaluate(()=>{state.draggingIPTable=true;const p=screenToWorld2D(300,2000);state.ipTableWorldPos={x:p.x,y:p.y};requestRedraw();return new Promise(r=>setTimeout(()=>{state.draggingIPTable=false;requestRedraw();setTimeout(()=>{const R=state.ipTableScreenRect,h=cadCanvas.height/devicePixelRatio;r({y:R&&R.y,h,ip:V88.ip})},600)},400))});
if(!ip.y||ip.y>ip.h-30)fail('ip clamp '+JSON.stringify(ip));
// 樁號反轉
await pg.evaluate(()=>{stAdd(120);});await pg.waitForTimeout(500);
const rv0=await pg.evaluate(()=>({st:state.structs[0].sta,dir:state.structs[0].dir,L:state.alignment.totalLength,s0:state.alignment.startSta,e:state.alignment.endSta,side:state.revs[0]&&state.revs[0].side,sec:state.sections.length}));
await pg.evaluate(()=>dzAxisReverse());await pg.waitForTimeout(800);
const rv1=await pg.evaluate(()=>({st:state.structs[0].sta,dir:state.structs[0].dir,L:state.alignment.totalLength,side:state.revs[0]&&state.revs[0].side,sec:state.sections.length}));
const S=rv0.s0+rv0.e;if(Math.abs(rv1.st-(S-rv0.st))>0.02||rv1.dir!==-rv0.dir||Math.abs(rv1.L-rv0.L)>0.01||rv0.side===rv1.side&&rv0.side)fail('rev '+JSON.stringify([rv0,rv1]));
await pg.evaluate(()=>dzAxisReverse());await pg.waitForTimeout(800);
const rv2=await pg.evaluate(()=>({st:state.structs[0].sta,dir:state.structs[0].dir,side:state.revs[0]&&state.revs[0].side}));
if(Math.abs(rv2.st-rv0.st)>0.02||rv2.dir!==rv0.dir||rv2.side!==rv0.side)fail('rev2 '+JSON.stringify([rv0,rv2]));
// Ctrl+Z 復原
await pg.evaluate(()=>undoLastAction());await pg.waitForTimeout(800);
const rv3=await pg.evaluate(()=>({st:state.structs[0].sta,dir:state.structs[0].dir}));if(Math.abs(rv3.st-rv0.st)>0.02&&Math.abs(rv3.st-(rv0.s0+rv0.e-rv0.st))>0.02)fail('undo '+JSON.stringify(rv3));
console.log(errs.length?errs.join('\n'):'noerr');await b.close();})();
