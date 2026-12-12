// v10.1 再檢查 ui.js 併入（實際點擊；預設 1920×1080，p38 跑 1366×768）
const {chromium}=require('playwright');const fs=require('fs');
const W=+process.argv[2]||1920,H=+process.argv[3]||1080,SHOT='/tmp/qa_ui'+W;require('fs').mkdirSync(SHOT,{recursive:true});
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:W,height:H}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v11.6.html');await pg.waitForTimeout(1200);
await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),fs.readFileSync('/home/claude/u.tcproj','utf8'));await pg.waitForTimeout(2500);
const R=[];const rep=(n,ok,m)=>{R.push([ok?'OK  ':'FAIL',n,m]);};
const vis=async sel=>pg.evaluate(s=>{const e=typeof s==='string'?document.querySelector(s):s;if(!e)return 'none';const r=e.getBoundingClientRect();if(!r.width||!r.height)return 'zero';if(r.right>innerWidth+1||r.bottom>innerHeight+1||r.left<-1||r.top<-1)return 'out '+[r.left,r.top,r.right,r.bottom].map(Math.round);const t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return (t===e||e.contains(t)||(t&&t.contains&&t.contains(e)&&t.tagName==='LABEL'))?'ok':'covered by '+(t?(t.id||t.className||t.tagName):'null');},sel);
const S=t=>pg.waitForTimeout(t||300);
const rail=async t=>{const ok=await pg.evaluate(t=>{const b=[...document.querySelectorAll('button,div,a')].filter(x=>x.offsetParent&&x.children.length<4&&x.innerText&&x.innerText.trim()===t);const e=b[b.length-1];if(e){e.click();return true}return false},t);await S(500);return ok;};

// 1 ＋工項
await pg.click('#v91Add').catch(e=>{});await S();rep('1 ＋工項選單',(await vis('#v91Menu'))==='ok',await vis('#v91Menu'));await pg.keyboard.press('Escape');await pg.evaluate(()=>{try{v91MenuClose()}catch(e){}});
// 2 既有物按鈕
await pg.evaluate(()=>setViewMode('2D'));await S(500);let v=await vis('#v101XBtn');rep('2 平面工具列「既有物」鈕',v==='ok',v);
if(v==='ok'){await pg.click('#v101XBtn');await S();const p=await pg.evaluate(()=>{const e=[...document.querySelectorAll('.uim-pop,#v101XPop,[id^=v101X]')].find(x=>x.offsetParent&&x.id!=='v101XBtn');return e?e.id||e.className:'none'});rep('2 既有物選單打開',p!=='none',p);await pg.keyboard.press('Escape');}
// 3 設定選單把手勾選
await pg.click('#uimSetBtn');await S();v=await vis('#uimSetPop .v101-hdck');rep('3 設定選單把手勾選框',v==='ok',v);
if(v==='ok'){const a=await pg.evaluate(()=>V101H.on);await pg.click('#uimSetPop .v101-hdck');const c=await pg.evaluate(()=>V101H.on);await pg.click('#uimSetPop .v101-hdck');rep('3 點勾選框會切換',a!==c,a+'→'+c);}
await pg.click('#uimSetBtn');await S();
// 9 橫斷面把手：選壩址斷面，實際拖曳
await pg.evaluate(()=>{const st=state.structs[0];setViewMode('CROSS');state.crossDisplayMode='SINGLE';const k=state.sections.findIndex(s=>Math.abs(s.sta-st.sta)<0.05);selectStationIndex(k>=0?k:0);state.structSel=0;try{stRenderUI()}catch(e){};requestRedraw();});await S(900);
v=await vis('#crossFloatingBar .v101-hdck');rep('3 橫斷面工具列「把手」',v==='ok',v);
let h=await pg.evaluate(()=>({n:V92.H.filter(x=>x.view==='CROSS').length,kinds:[...new Set(V92.H.map(x=>x.kind||x.k||''))].join(',')}));rep('9 橫斷面把手數',h.n>0,JSON.stringify(h));
const dragTest=async(view)=>pg.evaluate(async(view)=>{const hs=V92.H.filter(x=>x.view===view);if(!hs.length)return {err:'no handle'};
 const r=cadCanvas.getBoundingClientRect();const o=camInv(0,0),ex=camInv(100,0),ey=camInv(0,100);const ax=(ex.x-o.x)/100,ay=(ex.y-o.y)/100,bx=(ey.x-o.x)/100,by=(ey.y-o.y)/100,det=ax*by-bx*ay;
 const toS=(x,y)=>{const dx=x-o.x,dy=y-o.y;return [(dx*by-bx*dy)/det,(ax*dy-dx*ay)/det];};
 const pick=hs.find(x=>{const [sx,sy]=toS(x.x,x.y);return sx>20&&sy>20&&sx<r.width-20&&sy<r.height-20;});if(!pick)return {err:'offscreen',n:hs.length};
 const [sx,sy]=toS(pick.x,pick.y);return {sx:sx+r.left,sy:sy+r.top,key:pick.key||pick.k||pick.path||JSON.stringify(Object.keys(pick)),n:hs.length};},view);
const snap=()=>pg.evaluate(()=>JSON.stringify({st:state.structs.map(s=>[s.p,s.sp]),rv:state.revs.map(r=>r.p)}));
let d=await dragTest('CROSS');
if(d.err)rep('9 橫斷面實際拖曳',false,JSON.stringify(d));else{const s0=await snap();await pg.mouse.move(d.sx,d.sy);await S(100);await pg.mouse.down();await pg.mouse.move(d.sx+25,d.sy-20,{steps:6});await pg.mouse.up();await S(500);const s1=await snap();
 await pg.keyboard.press('Control+z');await S(500);const s2=await snap();rep('9 橫斷面拖曳改參數',s1!==s0,d.key);rep('9 拖曳後 Ctrl+Z 復原',s2===s0,s2===s0?'還原':'未還原');}
await pg.screenshot({path:SHOT+'_cross.png'});
// 縱斷面
await pg.evaluate(()=>{setViewMode('PROFILE');state.structSel=0;try{stRenderUI()}catch(e){};requestRedraw();});await S(700);R.push(['INFO','縱斷面預設縮放把手數',await pg.evaluate(()=>V92.H.filter(x=>x.view==='PROFILE').length+' k='+state.cams.PROFILE.k.toFixed(2))]);await pg.evaluate(()=>{v101FitProf(false);requestRedraw();});await S(700);
h=await pg.evaluate(()=>V92.H.filter(x=>x.view==='PROFILE').length);rep('9 縱斷面把手數',h>0,h+' '+JSON.stringify(await pg.evaluate(()=>({kind:V92.kind,drag:!!V92.drag,on:V101H.on,sel:state.structSel,vm:state.viewMode,k:state.cams.PROFILE.k}))));
d=await dragTest('PROFILE');if(d.err)rep('9 縱斷面實際拖曳',false,JSON.stringify(d));else{const s0=await snap();await pg.mouse.move(d.sx,d.sy);await S(100);await pg.mouse.down();await pg.mouse.move(d.sx+20,d.sy-15,{steps:6});await pg.mouse.up();await S(500);const s1=await snap();await pg.keyboard.press('Control+z');await S(500);const s2=await snap();rep('9 縱斷面拖曳改參數',s1!==s0,d.key);rep('9 縱斷面 Ctrl+Z',s2===s0,'');}
// 6 分頁：路面
await pg.evaluate(()=>setViewMode('2D'));await S(500);
v=await vis('.panel-tab[data-tab="tab-pv"]');rep('6 路面分頁鈕',v==='ok'||v==='zero',v+(v==='zero'?'（無路面時隱藏屬正常）':''));
await pg.evaluate(()=>{try{v91WSet('pv',true)}catch(e){}});await S(300);v=await vis('.panel-tab[data-tab="tab-pv"]');
if(v==='ok'){await pg.click('.panel-tab[data-tab="tab-pv"]');await S(400);const t=await pg.evaluate(()=>({pvp:!!document.querySelector('#pvPanel #dnPanel'),txt:(document.getElementById('tab-pv')||{}).innerText.slice(0,80)}));rep('6 路面分頁內容',t.pvp,JSON.stringify(t));}
else rep('6 開啟路面分頁',false,v);
// 5 型式卡片選單（排水溝）
await pg.evaluate(()=>{V91.work.add('dn');uimRail();});await S(300);R.push(['INFO','點排水',String(await rail('排水'))]);await pg.evaluate(()=>{document.querySelectorAll('#tab-dn .sec-card.folded').forEach(c=>c.classList.remove('folded'));});await S(400);
const pk=await pg.evaluate(()=>[...document.querySelectorAll('.v101-pkb')].filter(x=>x.offsetParent).length);rep('5 排水分頁型式卡片鈕',pk>0,pk);
if(pk){const before=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.v101-pkb')].find(x=>x.offsetParent);const s=b.previousElementSibling&&b.previousElementSibling.tagName==='SELECT'?b.previousElementSibling:b.parentElement.querySelector('select');return s?s.value:'?';});
 await pg.click('.v101-pkb >> visible=true');await S(300);v=await vis('#v101PkPop');rep('5 卡片選單打開且可見',v==='ok',v);
 const cards=await pg.$$('#v101PkPop .v101-pkk:not(.dis)');if(cards.length>2){await cards[2].click();await S(400);}
 const after=await pg.evaluate(()=>{const b=[...document.querySelectorAll('.v101-pkb')].find(x=>x.offsetParent);const s=b.previousElementSibling&&b.previousElementSibling.tagName==='SELECT'?b.previousElementSibling:b.parentElement.querySelector('select');return s?s.value:'?';});
 rep('5 點卡片後型式改變',before!==after,before+'→'+after+'（卡片 '+cards.length+'）');}
await pg.screenshot({path:SHOT+'_dn.png'});
// 4 手風琴（平面分頁）
await pg.evaluate(()=>switchSideTab('tab-align'));await S(300);
const acc=await pg.evaluate(()=>{const A=[...document.querySelectorAll('#tab-align > .sec-card.acc')].filter(c=>c.offsetParent);if(A.length<3)return {n:A.length};A[1].querySelector('.sec-title').click();A[2].querySelector('.sec-title').click();return {n:A.length,one:A[1].classList.contains('folded'),two:!A[2].classList.contains('folded')};});
rep('4 手風琴：開第二張收第一張',acc.one&&acc.two,JSON.stringify(acc));
// 4 欄名截斷（結構物卡）
R.push(['INFO','點結構物',String(await rail('結構物'))]);await pg.evaluate(()=>{state.structSel=0;stRenderUI();const c=document.getElementById('stCard');c&&c.classList.remove('folded');document.querySelectorAll('#stBox details').forEach(d=>d.open=true);});await S(400);
const lab=await pg.evaluate(()=>{const L=[...document.querySelectorAll('#stBox label span, #stBox .v101-lab, #stBox .stf-l')].filter(e=>e.offsetParent);const cut=L.filter(e=>e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+3).map(e=>e.textContent.trim().slice(0,12));const inp=[...document.querySelectorAll('#stBox input.input-num')].filter(e=>e.offsetParent);const narrow=inp.filter(e=>e.clientWidth<40).length;return {n:L.length,cut:cut.slice(0,8),ncut:cut.length,inp:inp.length,narrow};});
rep('4 結構物欄名沒被截斷',lab.ncut===0,JSON.stringify(lab));
await pg.screenshot({path:SHOT+'_st.png'});
// 8 換型式（實際用選單）
const cls=await pg.evaluate(()=>{const st=state.structs[0];return {name:st.name,abbr:stAbbr(st),cls:stCls(st),sty:st.sty};});rep('8 既有專案「固床工1」實為曲型副壩',cls.name.indexOf('固床工')<0||cls.cls==='sill',JSON.stringify(cls));
// 7 擋土牆：用護岸型式選單改懸臂式
R.push(['INFO','點護岸',String(await rail('護岸'))]);await pg.evaluate(()=>{rvSel(0);const c=document.getElementById('rvCard');c&&c.classList.remove('folded');});await S(400);
const wcv=await pg.evaluate(()=>{const c=document.getElementById('rvCard');return {card:c?c.className:'none',grp:(document.querySelector('.uim-rail .on, .eg-on')||{}).textContent||''}});R.push(['INFO','rvCard',JSON.stringify(wcv)]);
const rvt=await pg.evaluate(()=>{const s=document.querySelector('#rvBox select[data-rv="type"]');if(!s)return 'nosel';s.value='rwc';s.dispatchEvent(new Event('change',{bubbles:true}));return state.revs[0].type;});await S(500);
rep('7 護岸型式改懸臂式',rvt==='rwc',rvt);v=await vis('#v101WcBox .v101wc');rep('7 穩定檢核卡可見',v==='ok'||v.startsWith('out'),v);
const before=await pg.evaluate(()=>document.querySelector('#v101WcBox table').innerText);
await pg.evaluate(()=>{const b=document.querySelector('#v101WcBox .v101dc-b, #v101WcBox button');b&&b.scrollIntoView();});await pg.evaluate(()=>document.querySelector('#v101WcBox button').click());await S(300);v=await vis('#v101DcPop');rep('7 設計條件卡打開',v==='ok',v);
await pg.selectOption('#v101DcPop select:not([data-dc])','0.115');await S(400);
const after=await pg.evaluate(()=>{wcRender();return document.querySelector('#v101WcBox table').innerText});rep('7 改地震分區後檢核數字跟著變',before!==after,'');
await pg.evaluate(()=>{document.activeElement.blur();dcClose()});await pg.mouse.click(5,H-5);await pg.keyboard.press('Control+z');await S(400);const undo=await pg.evaluate(()=>(state.dc||{}).kh);rep('7 設計條件 Ctrl+Z',undo===undefined||undo===null,String(undo));
await pg.screenshot({path:SHOT+'_wc.png'});
// 連帶影響：存檔→載入、出圖、3D、檢核
const rt=await pg.evaluate(()=>{const a=JSON.stringify(collectProject().data);applyProject(JSON.parse(JSON.stringify(collectProject())),'x.tcproj');const c=JSON.stringify(collectProject().data);return {same:a===c,len:[a.length,c.length]};});
rep('存檔→載入一致',rt.same,JSON.stringify(rt));
const ex=await pg.evaluate(()=>{const o={};try{o.dxf=buildFullDXF().length}catch(e){o.dxf='ERR '+e.message}try{o.chk=chkCollect().length}catch(e){o.chk='ERR'}try{setViewMode('3D')}catch(e){o.v3='ERR '+e.message}return o;});await S(1200);
rep('出圖／檢核／3D 不報錯',typeof ex.dxf==='number'&&typeof ex.chk==='number'&&!ex.v3,JSON.stringify(ex));
rep('整段沒有頁面錯誤',!errs.length,errs.slice(0,4).join(' | '));
R.forEach(r=>console.log(r.join('　')));if(!R.some(r=>r[0]==='FAIL'))console.log('noerr');await b.close();})();
