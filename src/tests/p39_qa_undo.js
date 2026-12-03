// v10.1 再檢查 undo.js 併入：橫斷面／縱斷面實際拖曳把手→Ctrl+Z，資料與土方要完全還原
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1920,height:1080}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.2.html');await pg.waitForTimeout(1200);
await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),fs.readFileSync('/home/claude/u.tcproj','utf8'));await pg.waitForTimeout(2500);
const tot=()=>pg.evaluate(()=>({txt:(document.querySelector('.status-bar, #statusBar, footer')||document.body).innerText.match(/挖方[^填]*填方[^E]*/)?.[0],data:JSON.stringify(collectProject().data)}));
let bad=[];for(const view of ['CROSS','PROFILE']){
const t0=await tot();
await pg.evaluate(v=>{const st=state.structs[0];setViewMode(v);if(v==='CROSS'){state.crossDisplayMode='SINGLE';const k=state.sections.findIndex(s=>Math.abs(s.sta-st.sta)<0.05);selectStationIndex(k>=0?k:0);}state.structSel=0;try{stRenderUI()}catch(e){};requestRedraw();},view);await pg.waitForTimeout(800);
if(view==='PROFILE'){await pg.evaluate(()=>{v101FitProf(false);requestRedraw()});await pg.waitForTimeout(700);}
const d=await pg.evaluate(v=>{const hs=V92.H.filter(x=>x.view===v);const r=cadCanvas.getBoundingClientRect();const o=camInv(0,0),ex=camInv(100,0),ey=camInv(0,100);const ax=(ex.x-o.x)/100,ay=(ex.y-o.y)/100,bx=(ey.x-o.x)/100,by=(ey.y-o.y)/100,det=ax*by-bx*ay;const toS=(x,y)=>{const dx=x-o.x,dy=y-o.y;return [(dx*by-bx*dy)/det,(ax*dy-dx*ay)/det];};const p=hs.find(x=>{const [sx,sy]=toS(x.x,x.y);return sx>20&&sy>20&&sx<r.width-20&&sy<r.height-20});const [sx,sy]=toS(p.x,p.y);return {sx:sx+r.left,sy:sy+r.top,nm:p.q&&p.q.nm};},view);
await pg.mouse.move(d.sx,d.sy);await pg.waitForTimeout(100);await pg.mouse.down();await pg.mouse.move(d.sx+25,d.sy-20,{steps:6});await pg.mouse.up();await pg.waitForTimeout(800);
const t1=await tot();await pg.keyboard.press('Control+z');await pg.waitForTimeout(1200);const t2=await tot();
const A=JSON.parse(t0.data),C=JSON.parse(t2.data);const diff=[];const walk=(a,c,p)=>{if(JSON.stringify(a)===JSON.stringify(c))return;if(a&&c&&typeof a==='object'&&typeof c==='object'){Object.keys(Object.assign({},a,c)).forEach(k=>walk(a[k],c[k],p+'.'+k));}else diff.push(p+': '+JSON.stringify(a)+' → '+JSON.stringify(c));};walk(A,C,'');const diffD=diff.filter(x=>!/^.(selectedStaIdx|crossDisplayMode|viewMode|structSel|rvSel|cam)/.test(x));
console.log(view,'handle',d.nm,'|',t0.txt,'|',t1.txt,'|',t2.txt);if(t1.data===t0.data)bad.push(view+' 拖曳沒改到資料');if(diffD.length)bad.push(view+' 復原後資料不同 '+diffD.slice(0,5).join('; '));if(t2.txt!==t0.txt)bad.push(view+' 復原後土方不同');}
if(errs.length)bad.push('errs '+errs.slice(0,3).join(' | '));bad.forEach(x=>console.log('FAIL',x));if(!bad.length)console.log('noerr');await b.close();})();
