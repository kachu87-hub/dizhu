const L=require('./lib.js');const fs=require('fs');
(async()=>{const {b,pg,errs}=await L.open(1600,900);await L.load(pg);
// v12.7：附錄要一次展開全部卡片，暫時切回傳統手風琴
await pg.evaluate(()=>{if(typeof v127SetDD==='function')v127SetDD(false);});
// 顯示全部工項分頁
await pg.evaluate(()=>{V91W.forEach(w=>V91.work.add(w.k));uimRail();});await pg.waitForTimeout(400);
await pg.setViewportSize({width:1600,height:4000});await pg.waitForTimeout(500);
const seen={};const out=[];let k=0;
for(const m of ['2D','PROFILE','CROSS','3D']){await pg.evaluate(m=>setViewMode(m),m);await pg.waitForTimeout(1200);
 const rails=await pg.evaluate(()=>[...document.querySelectorAll('.panel-tab')].filter(e=>e.offsetWidth).map(e=>e.textContent.trim()));
 for(const r of rails){await pg.evaluate(l=>{const t=[...document.querySelectorAll('.panel-tab')].find(e=>e.offsetWidth&&e.textContent.trim()===l);if(t&&!t.classList.contains('active'))t.click();},r);await pg.waitForTimeout(600);
  await pg.evaluate(()=>{document.querySelectorAll('.sec-card.folded').forEach(c=>{if(c.offsetWidth)c.classList.remove('folded')});document.querySelectorAll('.sec-card details').forEach(d=>{if(d.offsetWidth)d.open=true})});await pg.waitForTimeout(800);
  const cards=await pg.evaluate(()=>{const R=[];document.querySelectorAll('.sec-card').forEach((c,i)=>{if(!c.offsetWidth||!c.offsetHeight)return;const r=c.getBoundingClientRect();if(r.left>700)return;
   const h=c.querySelector('.sec-title,h3,h4,summary,.card-title');const title=(h?h.innerText:c.innerText).split('\n')[0].trim().slice(0,60);c.setAttribute('data-inv',i);
   const ctl=[...c.querySelectorAll('button,input,select,textarea')].filter(e=>e.offsetWidth||e.type==='checkbox'&&e.parentElement.offsetWidth).map(e=>{
     let lab='';if(e.tagName==='BUTTON')lab=e.innerText.trim();
     else{lab=(e.labels&&e.labels[0]&&e.labels[0].innerText)||'';if(!lab){let p=e.previousSibling;while(p&&!lab){lab=(p.textContent||'').trim();p=p.previousSibling;}}
       if(!lab&&e.parentElement)lab=e.parentElement.innerText.trim();}
     lab=lab.replace(/\s+/g,' ').slice(0,40);
     const opts=e.tagName==='SELECT'?[...e.options].map(o=>o.text.trim()).slice(0,12):null;
     return {tag:e.tagName,type:e.type||'',lab,title:(e.title||'').replace(/\s+/g,' ').slice(0,200),ph:e.placeholder||'',opts,val:e.tagName==='SELECT'?'':(e.value||'').slice(0,20)}});
   R.push({i,title,h:r.height,ctl})});return R});
  for(const c of cards){const key=c.title;if(seen[key])continue;seen[key]=1;k++;
   const f='/tmp/man/scr/card'+String(k).padStart(3,'0')+'.png';
   const el=pg.locator(`[data-inv="${c.i}"]`);
   try{const bx=await el.boundingBox();if(bx&&bx.height>3900){c.cut=1}await el.screenshot({path:f,timeout:8000});c.img=f}catch(e){console.log('shot fail',key,e.message.slice(0,80))}
   c.view=m;c.rail=r;out.push(c);console.log(m,r,'|',key,c.ctl.length,Math.round(c.h));}
 }}
fs.writeFileSync('/tmp/man/inv.json',JSON.stringify(out,null,1));console.log(errs.slice(0,5));await b.close();})();
