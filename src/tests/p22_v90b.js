// v11.3（41 號）：依地面產生後比對設計高 getDesignZ（已扣落差），不比 VIP 折線
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1500,height:1000}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());
const fail=m=>errs.push('FAIL '+m);const W=t=>pg.waitForTimeout(t);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});await pg.goto(ENV.URL);await W(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await W(3000);
if(!await pg.evaluate(()=>!!document.getElementById('v90GzBtn')))fail('沒有依地面按鈕');
const r=await pg.evaluate(()=>{state.profile.drops=[];rebuildAlignmentAndSections();const n0=state.profile.vips.length;const ok=v90ProfileFromGround(0.3,0);const V=state.profile.vips;let md=0;state.sections.forEach(s=>{if(Number.isFinite(s.groundCenter)){md=Math.max(md,Math.abs(s.groundCenter-getDesignZ(s.sta)));}});return{ok,n0,n:V.length,md,first:V[0].sta,last:V[V.length-1].sta,al:[state.alignment.startSta,state.alignment.endSta]}});
if(!r.ok||r.n<2)fail('產生設計線 '+JSON.stringify(r));if(r.md>1.0)fail('設計線與地面差 '+r.md);
// 上下邊坡（v12.9 起只用在擋土牆類）
const q=await pg.evaluate(()=>{rvAdd('L',0,100,'rwg');const k=state.revs.length-1,rv=state.revs[k];state.rvSel=k;const up=v90UpSide(rv);rv.pos='up';v90ApplyRvPos(rv);const a=rv.side;rv.pos='dn';v90ApplyRvPos(rv);const d=rv.side;rebuildAlignmentAndSections();const cl=rvClean()[k];return{up,a,d,pos:cl.pos}});
if(!q.up||q.a===q.d||q.a!==q.up||q.pos!=='dn')fail('上下邊坡 '+JSON.stringify(q));
await pg.evaluate(()=>{state.rvSel=state.revs.length-1;rvRenderUI();});await W(300);
if(!await pg.evaluate(()=>!!document.querySelector('#rvBox .v90pos')))fail('護岸卡片沒有位置選單');
console.log(errs.length?errs.join('\n'):'noerr');await b.close()})();
