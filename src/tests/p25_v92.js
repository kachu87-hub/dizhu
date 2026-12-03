const {chromium}=require('playwright');
// v9.2：開挖 hill 修正、向量式放大、自動放大到結構物、拖曳把手（護岸／防砂壩／排水溝）、點一下輸入、Esc、復原
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1700,height:950}});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.2.html');await pg.waitForTimeout(1500);
await pg.evaluate(()=>{loadDemoTerrain()});await pg.waitForTimeout(800);
await pg.evaluate(()=>{rvAdd('L',0,167,'rcbox');});await pg.waitForTimeout(2500);
await pg.evaluate(()=>{selectStationIndex(3);setViewMode('CROSS');setCrossDisplayMode('SINGLE');});await pg.waitForTimeout(1200);
// 1. 開挖：W 90→92 單樁挖方不暴增
const ex=await pg.evaluate(()=>[90,92,120].map(W=>{state.revs[0].p.W_box=W;RV_SIG='';rebuildAlignmentAndSections();return state.sections[state.selectedStaIdx].cutArea}));
if(!(ex[1]<ex[0]*1.5&&ex[2]<ex[0]*2))fail('cut jump '+ex.join());
await pg.evaluate(()=>{state.revs[0].p.W_box=90;RV_SIG='';rebuildAlignmentAndSections();});await pg.waitForTimeout(600);
// 2. 向量式放大：倍率 >1 時畫布不帶縮放（線寬不放大），camInv 回傳畫面座標
await pg.evaluate(()=>{Object.assign(state.cams.CROSS,{k:4,tx:-1500,ty:-900});requestRedraw();});await pg.waitForTimeout(500);
const vz=await pg.evaluate(()=>{let mx=0;const P=CanvasRenderingContext2D.prototype,S=P.stroke;P.stroke=function(){if(this.canvas.id==='cadCanvas'){const m=this.getTransform();mx=Math.max(mx,Math.hypot(m.a,m.b)/(window.devicePixelRatio*state.textScale))}return S.apply(this,arguments)};renderFullScreenCrossSections();P.stroke=S;const c=camInv(100,50);return {mx,c,lv:!!V92.lastVec,T:state.textScale}});
if(!vz.lv||vz.mx>1.01)fail('vector zoom '+JSON.stringify(vz));if(Math.abs(vz.c.x-100/vz.T)>1e-6)fail('camInv '+JSON.stringify(vz.c));
await pg.evaluate(()=>{Object.assign(state.cams.CROSS,{k:1,tx:0,ty:0});requestRedraw();});await pg.waitForTimeout(400);
// 3. 聚焦欄位 → 自動放大、出現把手
await pg.getByText('護岸',{exact:true}).first().click();await pg.waitForTimeout(600);
await pg.getByText('護岸（左右岸各自設定）').first().click();await pg.waitForTimeout(600);
// v10.2：護岸細部參數搬到專頁（77 號第九節）
await pg.evaluate(()=>{const i=state.sections.findIndex((x,k)=>k===state.selectedStaIdx);pgOpen('rv',Math.max(0,state.rvSel),'CROSS');});await pg.waitForTimeout(900);
const sel='[data-rv="p.W_box"]';
await pg.evaluate(s=>{const e=document.querySelector(s);let d=e;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement;}e.scrollIntoView({block:'center'});},sel);await pg.waitForTimeout(400);
await pg.click(sel);await pg.waitForTimeout(800);
const k1=await pg.evaluate(()=>state.cams.CROSS.k);if(!(k1>1.5))fail('auto zoom k='+k1);
const pos=k=>pg.evaluate(k=>{const h=V92.H.find(h=>h.q.k===k);if(!h)return null;const r=cadCanvas.getBoundingClientRect(),T=state.textScale,c=state.cams.CROSS,K=V92.lastVec?1:c.k,X=V92.lastVec?0:c.tx,Y=V92.lastVec?0:c.ty;const vx=h.j.v[0]*h.dsx*K,vy=h.j.v[1]*h.dsy*K,n=Math.hypot(vx,vy);return {x:r.left+T*(X+K*h.x),y:r.top+T*(Y+K*h.y),ux:vx/n,uy:vy/n}},k);
const drag=async(p,d)=>{await pg.mouse.move(p.x,p.y);await pg.mouse.down();for(let i=1;i<=8;i++){await pg.mouse.move(p.x+p.ux*d*i/8,p.y+p.uy*d*i/8);await pg.waitForTimeout(30);}};
let p=await pos('W_box');if(!p)fail('no W_box handle');else{
  const u0=await pg.evaluate(()=>state.undoStack.length);await drag(p,40);
  const lv=await pg.evaluate(()=>({v:V92.drag&&V92.drag.val,f:document.querySelector('[data-rv="p.W_box"]').value}));if(!(lv.v>90)||String(lv.f)!==String(lv.v))fail('live '+JSON.stringify(lv));
  await pg.mouse.up();await pg.waitForTimeout(1200);
  const a=await pg.evaluate(()=>({W:state.revs[0].p.W_box,g:V92.ghost&&V92.ghost.lab,u:state.undoStack.length}));
  if(!(a.W>90)||a.W!==Math.round(a.W)||!/→/.test(a.g||'')||a.u!==u0+1)fail('rv commit '+JSON.stringify(a));
  await pg.evaluate(()=>undoLastAction());await pg.waitForTimeout(1000);if(await pg.evaluate(()=>state.revs[0].p.W_box)!==90)fail('rv undo');
  p=await pos('W_box');await drag(p,30);await pg.keyboard.press('Escape');await pg.mouse.up();await pg.waitForTimeout(500);if(await pg.evaluate(()=>state.revs[0].p.W_box)!==90)fail('esc');
  p=await pos('H_box');await pg.mouse.click(p.x,p.y);await pg.waitForTimeout(300);if(!(await pg.evaluate(()=>!!document.getElementById('v92Edit'))))fail('no inline edit');
  await pg.keyboard.press('Control+a');await pg.keyboard.type('75');await pg.keyboard.press('Enter');await pg.waitForTimeout(1200);if(await pg.evaluate(()=>state.revs[0].p.H_box)!==75)fail('inline edit');
}
// 4. 防砂壩、排水溝
await pg.evaluate(()=>{stAdd(80,'dam');dnAdd('A','rect');const d=state.dns[state.dns.length-1];Object.assign(d,{s0:20,s1:150,side:'R',e:9});d._k=null;rebuildAlignmentAndSections();});await pg.waitForTimeout(1500);
await pg.evaluate(()=>{const i=state.sections.findIndex(s=>Math.abs(s.sta-80)<0.03);selectStationIndex(i);Object.assign(state.cams.CROSS,{k:1,tx:0,ty:0});V92.kind='st';requestRedraw();});await pg.waitForTimeout(800);
const sk=await pg.evaluate(()=>V92.H.map(h=>h.q.k));['p.w','p.h2','p.h3','w.L.r1'].forEach(k=>{if(!sk.includes(k))fail('st handle '+k)});
p=await pos('p.w');if(p){await drag(p,30);await pg.mouse.up();await pg.waitForTimeout(1500);const w=await pg.evaluate(()=>state.structs[0].p.w);if(!(w>8)||Math.abs(w*100-Math.round(w*100))>1e-6)fail('st w '+w);
  await pg.evaluate(()=>undoLastAction());await pg.waitForTimeout(800);if(await pg.evaluate(()=>state.structs[0].p.w)!==8)fail('st undo');}
await pg.evaluate(()=>{const i=state.sections.findIndex(s=>s.sta>100);selectStationIndex(i);Object.assign(state.cams.CROSS,{k:1,tx:0,ty:0});requestRedraw();});await pg.waitForTimeout(600);
await pg.evaluate(()=>{const e=[...document.querySelectorAll('#dnPanel input')].find(e=>/dnSet\('p\.B'/.test(e.getAttribute('onchange')||''));e.dispatchEvent(new FocusEvent('focusin',{bubbles:true}));});await pg.waitForTimeout(800);
if(!(await pg.evaluate(()=>state.cams.CROSS.k))>1.5)fail('dn auto zoom');
p=await pos('B');if(!p)fail('dn handle');else{await drag(p,30);await pg.mouse.up();await pg.waitForTimeout(1000);const B=await pg.evaluate(()=>state.dns[0].p.B);if(!(B>0.6)||Math.abs(B*100-Math.round(B*100))>1e-6)fail('dn B '+B);}
console.log(errs.join('\n')||'noerr');await b.close();})();
