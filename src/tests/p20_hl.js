const {chromium}=require('playwright');
// v8.9：參數亮點不再漏 ctx.save（橫斷面放大失控、線過粗）；橫斷面不寫 DEM 來源橘字
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1700,height:950}});
const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}
  window.__dep=0;window.__txt=[];const P=CanvasRenderingContext2D.prototype,S=P.save,R=P.restore,F=P.fillText;
  P.save=function(){if(this.canvas.id==='cadCanvas')__dep++;return S.apply(this,arguments)};
  P.restore=function(){if(this.canvas.id==='cadCanvas')__dep--;return R.apply(this,arguments)};
  P.fillText=function(t){if(this.canvas.id==='cadCanvas'&&/無實測處/.test(t))__txt.push(t);return F.apply(this,arguments)};});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.2.html');await pg.waitForTimeout(1500);
await pg.evaluate(()=>{loadDemoTerrain()});await pg.waitForTimeout(800);
await pg.evaluate(()=>{rvAdd('L',0,167,'rcbox');});await pg.waitForTimeout(2500);
await pg.evaluate(()=>{selectStationIndex(3);setViewMode('CROSS');setCrossDisplayMode('SINGLE');});await pg.waitForTimeout(1200);
await pg.getByText('護岸',{exact:true}).first().click();await pg.waitForTimeout(600);
await pg.getByText('護岸（左右岸各自設定）').first().click();await pg.waitForTimeout(600);
// v10.2：護岸細部參數搬到專頁（77 號第九節）
await pg.evaluate(()=>{const i=state.sections.findIndex((x,k)=>k===state.selectedStaIdx);pgOpen('rv',Math.max(0,state.rvSel),'CROSS');});await pg.waitForTimeout(900);
const sel='[data-rv="p.W_box"]';
await pg.evaluate(s=>{const e=document.querySelector(s);let d=e;while(d){if(d.tagName==='DETAILS')d.open=true;d=d.parentElement;}e.scrollIntoView({block:'center'});},sel);await pg.waitForTimeout(500);
const st=()=>pg.evaluate(()=>{const m=ctx.getTransform(),c=state.cams.CROSS;return {dep:__dep,m:[m.a,m.b,m.c,m.d,m.e,m.f],k:c.k}});
const ok=(s,tag)=>{if(s.dep!==0)fail(tag+' save leak '+s.dep);if(s.m.join()!=='1,0,0,1,0,0')fail(tag+' transform '+s.m.join());};
const s0=await st();ok(s0,'init');
await pg.hover(sel);await pg.waitForTimeout(500);const s1=await st();ok(s1,'hover');
const hl=await pg.evaluate(()=>!!tcHLTag());if(!hl)fail('hl not active');
await pg.click(sel);await pg.waitForTimeout(400);ok(await st(),'focus');
for(let i=0;i<4;i++){await pg.keyboard.press('ArrowUp');await pg.waitForTimeout(400);}
await pg.fill(sel,'100');await pg.keyboard.press('Enter');await pg.waitForTimeout(800);
const s2=await st();ok(s2,'change');
const k0=s2.k;for(let i=0;i<5;i++){await pg.evaluate(()=>requestRedraw());await pg.waitForTimeout(150);}
const s3=await st();ok(s3,'redraw');if(Math.abs(s3.k-k0)>1e-9)fail('cam drift '+k0+'→'+s3.k);
// 排水溝亮點走同一個 tcHLDraw：直接畫一次確認 save/restore 配對
const d=await pg.evaluate(()=>{const a=__dep;tcHLDraw(ctx,{segs:[[[0,0],[1,1]]],pts:[[0,0],[1,1]]},x=>x,y=>y,'t');return __dep-a});if(d!==0)fail('tcHLDraw unbalanced '+d);
// 橫斷面不寫 DEM 來源橘字；出圖包橫斷面圖不加註
if((await pg.evaluate(()=>__txt.length)))fail('dem note drawn');
const src=await pg.evaluate(()=>String(drawSingleCrossSectionBox)+String(typeof lySecSheets==='function'?lySecSheets:''));if(/無實測處取自/.test(src))fail('dem note in source');
console.log(errs.join('\n')||'noerr');await b.close();})();
