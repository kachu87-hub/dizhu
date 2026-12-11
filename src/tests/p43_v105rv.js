// v10.5 86 號／下一步 25、26：護岸列刪除、專頁鈕去重、操作列、重疊換選、Delete 鍵、自動截開、側欄置中鈕、調 e 提示、復原後分組不跳；全部 OK 印 noerr
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1500,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>{errs.push('DIALOG '+d.message());d.accept()});
const log=(...a)=>console.log(...a);const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v11.5.html');await pg.waitForTimeout(1500);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync('/home/claude/u.tcproj','utf8'));await pg.waitForTimeout(3000);
// 開護岸分頁
await pg.evaluate(t=>{const b=[...document.querySelectorAll('button,div,a')].filter(x=>x.offsetParent&&x.children.length<4&&x.innerText&&x.innerText.trim()===t);const e=b[b.length-1];if(e)e.click();},'護岸');await pg.waitForTimeout(500);await pg.evaluate(()=>{const c=document.getElementById('rvCard');c&&c.classList.remove('folded');});await pg.waitForTimeout(600);
// 加一段重疊的左岸
await pg.evaluate(()=>{const c=rvNorm(JSON.parse(JSON.stringify(Object.assign({},state.revs[0],{id:null}))));c.s0=37.16;c.s1=null;state.revs.push(c);RV_SIG='';rebuildAlignmentAndSections();rvSel(0);});await pg.waitForTimeout(800);
const ui=await pg.evaluate(()=>{const rows=[...document.querySelectorAll('#rvBox div[onclick^="rvSel("]')];return {rows:rows.length,vis:rows.map(r=>!!r.offsetParent),del:rows.map(r=>r.querySelectorAll('.v105-del').length),pg:rows.map(r=>[...r.querySelectorAll('button')].filter(b=>/pgOpen\('rv'/.test(b.getAttribute('onclick')||'')&&!b.closest('.v105-ops')).length),ops:rows.map(r=>!!r.querySelector('.v105-ops')),cut:rows.map(r=>!!r.querySelector('.v105-cut')),cen:!!document.getElementById('v105CenBtn'),cenDis:document.getElementById('v105CenBtn')&&document.getElementById('v105CenBtn').disabled,cenVis:!!(document.getElementById('v105CenBtn')||{}).offsetParent};});
log('UI',JSON.stringify(ui));
if(ui.del.some(n=>n!==1))fail('del btn');if(ui.pg.some(n=>n!==1))fail('pg dup');if(ui.ops.filter(Boolean).length!==1)fail('ops');if(!ui.cen||ui.cenDis||!ui.cenVis)fail('cen btn');if(ui.cut.filter(Boolean).length<1)fail('cut btn');
await pg.screenshot({path:'/home/claude/out/t25_side.png',clip:{x:0,y:50,width:475,height:800}});
// 平面重疊處循環點選
const pt=await pg.evaluate(()=>{const s=100,g=getPointAndNormalAtStation(s),rv=state.revs[0],R=rvAt(rv,s,rvEDefAt(s)),o=(R.e+rvGeo(R,0).a0b)/2,w={x:g.x-g.nx*rvSg(rv)*o,y:g.y-g.ny*rvSg(rv)*o};const c=state.cam2D;c.cx=w.x;c.cy=w.y;c.scale=8;render2DCAD();const q=worldToScreen2D(w.x,w.y),r=cadCanvas.getBoundingClientRect();return {x:r.left+q.x,y:r.top+q.y};});
await pg.evaluate(()=>{state.rvSel=-1;});
const seq=[];for(let k=0;k<3;k++){await pg.mouse.click(pt.x,pt.y);await pg.waitForTimeout(400);seq.push(await pg.evaluate(()=>state.rvSel));}
log('cycle',seq);if(!(seq[0]!==seq[1]&&seq[0]===seq[2]))fail('cycle '+seq);
// Delete 鍵
const n0=await pg.evaluate(()=>state.revs.length);await pg.keyboard.press('Delete');await pg.waitForTimeout(800);const n1=await pg.evaluate(()=>state.revs.length);log('del key',n0,n1);if(n1!==n0-1)fail('delete key');
await pg.keyboard.press('Control+z');await pg.waitForTimeout(1200);const n2=await pg.evaluate(()=>state.revs.length);log('undo',n2);if(n2!==n0)fail('undo');
// 輸入框內 Delete 不刪
await pg.evaluate(()=>{rvSel(0)});await pg.waitForTimeout(500);await pg.evaluate(()=>{const i=[...document.querySelectorAll('input')].find(x=>x.offsetParent&&(x.type==='text'||x.type==='number'||x.type==='search'));i.focus();});await pg.waitForTimeout(200);await pg.keyboard.press('Delete');await pg.waitForTimeout(400);log('n after input del',await pg.evaluate(()=>state.revs.length));if(await pg.evaluate(()=>state.revs.length)!==n0)fail('delete in input');
// 點空白後 Delete 不刪
await pg.evaluate(()=>{state.rvSel=0;});const far=await pg.evaluate(()=>{const r=cadCanvas.getBoundingClientRect();return {x:r.left+r.width/2+250,y:r.top+80}});await pg.evaluate(()=>{rvSel(0)});await pg.mouse.click(far.x,far.y);log('n before del',await pg.evaluate(()=>state.revs.length));log('blank hits',await pg.evaluate(()=>JSON.stringify([V105.lastHits,V105.pick,document.elementFromPoint(0,0)&&1])));await pg.waitForTimeout(300);await pg.keyboard.press('Delete');await pg.waitForTimeout(400);
log('after blank click delete',await pg.evaluate(()=>state.revs.length));if(await pg.evaluate(()=>state.revs.length)!==n0)fail('delete after blank');
// 自動截開
await pg.evaluate(()=>{RV_SIG='';rvRenderUI();});const ci=await pg.evaluate(()=>{const b=document.querySelector('.v105-cut');return b?b.getAttribute('onclick'):null});log('cut',ci);
await pg.evaluate(()=>{document.querySelector('.v105-cut').click();});await pg.waitForTimeout(1200);
log('after cut',await pg.evaluate(()=>JSON.stringify(state.revs.map(r=>[r.side,rvLim(r).a.toFixed(2),rvLim(r).b.toFixed(2)]))),await pg.evaluate(()=>state.revs.filter(r=>rvOverlaps(r).length).length));
if(await pg.evaluate(()=>state.revs.filter(r=>rvOverlaps(r).length).length))fail('still overlap');
// 列上 🗑
const n3=await pg.evaluate(()=>state.revs.length);await pg.evaluate(()=>{RV_SIG='';rvRenderUI();});log('panel',await pg.evaluate(()=>{const c=document.getElementById('rvCard');let e=c,h=[];while(e&&e.tagName!=='BODY'){if(getComputedStyle(e).display==='none')h.push(e.id+'.'+e.className);e=e.parentElement;}return c.className+' hidden:'+h.join(',')}));if(!/grp-on/.test(await pg.evaluate(()=>document.getElementById('rvCard').className)))fail('復原後護岸分組不見');await pg.click('#rvBox .v105-del >> nth=0');await pg.waitForTimeout(800);if(await pg.evaluate(()=>state.revs.length)!==n3-1)fail('row del');
await pg.keyboard.press('Control+z');await pg.waitForTimeout(1000);
// 調 e 提示
await pg.evaluate(()=>{rvSel(0);rvCpSet(0,'e','21.0');});await pg.waitForTimeout(400);const hint=await pg.evaluate(()=>!!document.getElementById('v105CenHint'));log('hint',hint);if(!hint)fail('hint');
await pg.screenshot({path:'/home/claude/out/t25_hint.png'});
console.log(errs.length?errs:'noerr');await b.close();})();
