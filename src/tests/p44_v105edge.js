// v10.5 85 號：兩路邊線多線（Shift 串接、Enter 換側、缺口補接／單側推算、方向不反轉）；全部 OK 印 noerr
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1500,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('DIALOG '+d.message());d.accept()});
const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v11.5.html');await pg.waitForTimeout(1500);
const run=async(gapR,name)=>{
 await pg.evaluate(gapR=>{const X0=243000,Y0=2687000;const C=x=>({x:X0+x,y:Y0+20*Math.sin(x/60)});const N=x=>{const d=20/60*Math.cos(x/60),l=Math.hypot(1,d);return {x:-d/l,y:1/l}};
  const edge=(o,a,b)=>{const pts=[];for(let x=a;x<=b+1e-9;x+=2){const c=C(x),n=N(x);pts.push({x:c.x+n.x*o,y:c.y+n.y*o});}return pts;};
  state.rawCadPolys=[{pts:edge(3,0,60),layer:'ROAD'},{pts:edge(3,65,130),layer:'ROAD'},{pts:edge(3,135,200),layer:'ROAD'},{pts:edge(-3,0,100),layer:'ROAD'},{pts:edge(-3,100+gapR,200),layer:'ROAD'},{pts:edge(9,0,200),layer:'OTHER'}];
  if(state.viewMode!=='2D')setViewMode('2D');const c=state.cam2D;c.cx=X0+100;c.cy=Y0;c.scale=5;render2DCAD();},gapR);
 await pg.waitForTimeout(300);
 const sp=(i,k)=>pg.evaluate(([i,k])=>{const p=state.rawCadPolys[i].pts[k];const q=worldToScreen2D(p.x,p.y),r=cadCanvas.getBoundingClientRect();return {x:r.left+q.x,y:r.top+q.y};},[i,k]);
 await pg.evaluate(()=>v93EdgeStart());await pg.waitForTimeout(300);
 let p=await sp(0,10);await pg.keyboard.down('Shift');await pg.mouse.click(p.x,p.y);await pg.keyboard.up('Shift');await pg.waitForTimeout(200);
 const n1=await pg.evaluate(()=>V105E.S[0].length);
 await pg.keyboard.press('Enter');await pg.waitForTimeout(200);
 p=await sp(3,20);await pg.mouse.click(p.x,p.y);p=await sp(4,10);await pg.mouse.click(p.x,p.y);await pg.waitForTimeout(200);
 const n2=await pg.evaluate(()=>V105E.S[1].length);
 await pg.screenshot({path:`/home/claude/out/t24_${name}_pick.png`});
 await pg.keyboard.press('Enter');await pg.waitForTimeout(500);
 const r=await pg.evaluate(()=>{const R=ACL.res;return R?{len:+R.len.toFixed(1),ips:R.ips.length,bp:[+(R.path[0].x-243000).toFixed(1)],ep:+(R.path[R.path.length-1].x-243000).toFixed(1),w:+R.edge.wAvg.toFixed(2),gaps:V105E.res.gaps.map(g=>+g.len.toFixed(1)+(g.big?'B':'')),single:V105E.res.nSingle,tool:state.activeTool,box:(document.getElementById('v93EdgeBox')||{}).innerText}:null;});
 console.log(name,n1,n2,JSON.stringify(r));
 await pg.screenshot({path:`/home/claude/out/t24_${name}_res.png`});
 return r;};
let r=await run(0,'a');if(!r||r.len<190||r.bp[0]>5||Math.abs(r.w-6)>0.2)fail('a '+JSON.stringify(r));
await pg.evaluate(()=>aclCancel());
r=await run(20,'b');if(!r||r.len<190||r.single<5)fail('b '+JSON.stringify(r));
await pg.evaluate(()=>aclApply());await pg.waitForTimeout(800);
const al=await pg.evaluate(()=>[state.alignment.totalLength,state.axisNodes.length]);console.log('applied',al);if(!(al[0]>190))fail('apply');
await pg.keyboard.press('Control+z');await pg.waitForTimeout(800);console.log('undo',await pg.evaluate(()=>(state.axisNodes||[]).length));
// 舊式單條（同方向）也不反轉：模擬 V93E.A/B
await pg.evaluate(()=>{ACL.mode='edge';V105E.S=[[],[]];V93E.A=state.rawCadPolys[5];V93E.B=state.rawCadPolys[3];v93EdgeRun();});
console.log('single',await pg.evaluate(()=>ACL.res?[(ACL.res.path[0].x-243000).toFixed(1),(ACL.res.path[ACL.res.path.length-1].x-243000).toFixed(1)]:null));
console.log(errs.length?errs:'noerr');await b.close();})();
