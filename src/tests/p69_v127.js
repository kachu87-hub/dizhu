// v12.7：137 號不合理等高線過濾、135 號新卡收合＋左側面板鑽入式、136 號縮放後設定面板留在畫面內（demo.tcproj）
const ENV=require('./env.cjs');const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const errs=[];const fail=m=>errs.push('FAIL '+m);
const open=async(W,H,init)=>{const pg=await b.newPage({viewport:{width:W,height:H}});pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
  await pg.addInitScript(s=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));localStorage.removeItem('dizhu.v127dd');if(s)localStorage.setItem('tc_ui2',String(s));else localStorage.removeItem('tc_ui2');}catch(e){}},init||0);
  await pg.goto(ENV.URL);await pg.waitForTimeout(1800);return pg;};
const pg=await open(1600,950);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'demo.tcproj')},fs.readFileSync(path.join(__dirname,'fixtures','demo.tcproj'),'utf8'));await pg.waitForTimeout(2500);
// ---- 77 等高線過濾
const g=await pg.evaluate(()=>{const o={};
  const L=(z,x0,y0,x1,y1,ly)=>({layer:ly||'AC',closed:false,pts:[{x:x0,y:y0,z},{x:x1,y:y1,z}]});
  const P=[];for(let i=0;i<25;i++)P.push(L(100+i,i*10,0,i*10,50));
  P.push({layer:'隱藏線',closed:true,pts:[[0,0],[300,0],[300,80],[0,80],[0,0]].map(([x,y])=>({x,y,z:-1618}))});
  P.push({layer:'X',closed:true,pts:[[5,5],[25,5],[25,25],[5,25],[5,5]].map(([x,y])=>({x,y,z:110}))});
  P.push(L(5000,0,0,10,10,'AC'));
  const sv=state.points;state.points=[];const F=v127GmFilter(P);state.points=sv;o.keep=F.keep.length;o.skip=F.skip.map(s=>s.why).sort().join(',');
  // 整合：中心線上加 30 條假等高線（Z＝各處地面）＋一個 Z=-1618 的隱藏線外框，切到等高線內插
  const raw=state.rawCadPolys;const S=state.sections,al=state.alignment,polys=[];
  for(let s=al.startSta+5;s<al.endSta-5;s+=(al.endSta-al.startSta)/32){const q=getPointAndNormalAtStation(s);const z=Math.round(sampleTINElevationRobust(q.x,q.y));const q2=getPointAndNormalAtStation(s);polys.push({layer:'AC',closed:false,pts:[{x:q2.x+q2.nx*40,y:q2.y+q2.ny*40,z},{x:q2.x-q2.nx*40,y:q2.y-q2.ny*40,z}]});}
  const m=getPointAndNormalAtStation((al.startSta+al.endSta)/2);
  polys.push({layer:'隱藏線',closed:true,pts:[[-30,-200],[30,-200],[30,200],[-30,200],[-30,-200]].map(([a,c])=>({x:m.x+m.tx*a+m.nx*c,y:m.y+m.ty*a+m.ny*c,z:-1618}))});
  state.rawCadPolys=raw.concat(polys);const mode=document.getElementById('gmMode'),src=document.getElementById('gmSource');const mv=mode.value,sv2=src.value;mode.value='contour';src.value='dxf';
  buildGroundContours();rebuildAlignmentAndSections();
  o.gm=gmActive();o.neg=state.sections.filter(s=>s.groundCenter<0).length;o.n=state.sections.length;o.info=/已略過 1 條/.test(document.getElementById('gmInfo').textContent);
  o.chk=chkCollect().some(x=>/略過/.test(x.msg));
  // gmEval 範圍外：遠離端點 >20 m 用三角網
  V127.inSta=true;o.ev=[gmEval([{p:0,z:100},{p:10,z:101}],-30,1,()=>90),gmEval([{p:0,z:100},{p:10,z:101}],-2,1,()=>90),gmEval([{p:0,z:100},{p:10,z:101}],-30,1,()=>99.5)];V127.inSta=false;o.ev2=gmEval([{p:0,z:100},{p:10,z:101}],-30,1,()=>90);
  state.rawCadPolys=raw;mode.value=mv;src.value=sv2;buildGroundContours();rebuildAlignmentAndSections();return o;});
console.log('gm',JSON.stringify(g));
if(g.keep!==25||g.skip!=='圖層,矩形框,高程超出測點範圍')fail('77 過濾 '+g.keep+' '+g.skip);
if(!g.gm||g.neg||!g.info||!g.chk)fail('77 整合 '+JSON.stringify(g));
if(Math.abs(g.ev[0]-90)>1e-9||Math.abs(g.ev[1]-99)>1e-9||Math.abs(g.ev[2]-99.5)>1e-9)fail('77 gmEval '+g.ev);if(Math.abs(g.ev2-99)>1e-9)fail('77 橫斷方向不應改 '+g.ev2);
// ---- 74／75 卡片收合與鑽入式
const st=()=>pg.evaluate(()=>{const t=v127Tab();const C=v127Cards(t).filter(c=>c.getClientRects().length);return {tab:t.id,open:v127Cards(t).filter(v127IsOpen).map(v127Title),vis:C.length,nav:document.getElementById('v127Nav')?getComputedStyle(document.getElementById('v127Nav')).display!=='none':false};});
const tabs=['tab-data','tab-align','tab-tin','tab-dz','tab-dn','tab-hy'];
for(const id of tabs){await pg.evaluate(id=>{switchSideTab(id,document.querySelector(`.panel-tab[data-tab="${id}"]`));uimRail();},id);await pg.waitForTimeout(120);const s=await st();if(s.open.length||s.nav)fail('75 開檔應先收 '+JSON.stringify(s));}
const eg=await pg.evaluate(()=>document.querySelectorAll('.uim-eg').length);
for(let i=0;i<eg;i++){await pg.evaluate(i=>document.querySelectorAll('.uim-eg')[i].click(),i);await pg.waitForTimeout(120);const s=await st();if(s.open.length)fail('75 結構物群組應先收 '+i+' '+JSON.stringify(s));}
await pg.evaluate(()=>{switchSideTab('tab-tin',document.querySelector('.panel-tab[data-tab="tab-tin"]'));uimRail();});await pg.waitForTimeout(150);
for(const id of ['v111slp','v123card','v126card']){const h=await pg.evaluate(id=>{const c=document.getElementById(id);return c&&c.classList.contains('acc')&&c.classList.contains('folded');},id);if(!h)fail('74 '+id+' 未收合');}
await pg.click('#v123card > .sec-title');await pg.waitForTimeout(200);let s=await st();
if(s.vis!==1||!s.nav||!/特徵線/.test(s.open.join()))fail('75 點標題 '+JSON.stringify(s));
if(!(await pg.evaluate(()=>V123.open)))fail('74 V123.open 未同步');
await pg.click('#v127Back');await pg.waitForTimeout(200);s=await st();if(s.open.length||s.nav||s.vis<8)fail('75 回上層 '+JSON.stringify(s));
await pg.click('#v126card > .sec-title');await pg.waitForTimeout(200);await pg.mouse.move(150,450);await pg.keyboard.press('Escape');await pg.waitForTimeout(200);s=await st();if(s.open.length)fail('75 Esc '+JSON.stringify(s));
await pg.evaluate(()=>{v127Cards(v127Tab())[2].querySelector('.sec-title').click();});await pg.waitForTimeout(150);
await pg.evaluate(()=>{document.querySelector('#dzMapBox .sec-card .sec-title').click();});await pg.waitForTimeout(200);s=await st();if(s.open.length!==1)fail('75 只留一張 '+JSON.stringify(s));
await pg.click('.panel-tab.active');await pg.waitForTimeout(200);s=await st();const col=await pg.evaluate(()=>UIM.col);if(s.open.length||col)fail('75 再點圖示回上層 '+JSON.stringify(s)+col);
await pg.click('.panel-tab.active');await pg.waitForTimeout(200);if(!(await pg.evaluate(()=>UIM.col)))fail('75 第 1 層再點應收合面板');await pg.click('.panel-tab.active');await pg.waitForTimeout(200);
await pg.evaluate(()=>v127SetDD(false));await pg.click('#v123card > .sec-title');await pg.waitForTimeout(200);s=await st();if(s.vis<8||s.nav)fail('75 傳統手風琴 '+JSON.stringify(s));await pg.evaluate(()=>v127SetDD(true));
const sr=await pg.evaluate(()=>v91Search('重設介面')[0]);if(!sr||!/重設介面大小/.test(sr.t))fail('76 Ctrl+K 重設');
await pg.close();
// ---- 76 設定面板縮放
for(const [W,H] of [[1912,893],[1280,700]])for(const sc of [1.0,1.4,2.0]){
  const p=await open(W,H,sc);await p.waitForTimeout(800);
  const gg=()=>p.evaluate(()=>{const a=document.getElementById('uimSetPop').getBoundingClientRect(),c=document.getElementById('uimSetBtn').getBoundingClientRect();return {ts:state.uiScale,a:[a.left,a.top,a.right,a.bottom],c:[c.left,c.right],W:innerWidth,H:innerHeight};});
  const bad=[];const chk=o=>{if(o.a[0]<-1||o.a[1]<-1||o.a[2]>o.W+1||o.a[3]>o.H+1||o.c[1]>o.W+1)bad.push(o);};
  chk(await p.evaluate(()=>{const c=document.getElementById('uimSetBtn').getBoundingClientRect();return {a:[0,0,0,0],c:[c.left,c.right],W:innerWidth,H:innerHeight};}));
  if(W===1280&&sc===2.0){const v=await p.evaluate(()=>[localStorage.getItem('tc_ui2'),state.uiScale]);if(v[0]!=='2'||!(v[1]<2))fail('76 自動縮回（只本次） '+v);}
  await p.evaluate(()=>document.getElementById('uimSetBtn').click());await p.waitForTimeout(200);chk(await gg());
  if(!(await p.evaluate(()=>{const a=document.getElementById('v127Reset'),c=document.getElementById('v127DDcb');return !!(a&&a.offsetWidth&&c&&c.offsetWidth);})))fail('76 設定面板缺重設鈕／鑽入式開關');
  for(const d of [0.1,0.1,-0.1,-0.1,-0.1]){await p.evaluate(d=>changeUIScale(d),d);await p.waitForTimeout(250);chk(await gg());}
  if(bad.length)fail(`76 ${W} ${sc}× 面板出界 `+JSON.stringify(bad[0]));
  if(W===1912&&sc===1.4){await p.keyboard.press('Control+Alt+0');await p.waitForTimeout(200);const v=await p.evaluate(()=>[state.uiScale,state.textScale,localStorage.getItem('tc_ui2')]);if(v[0]!==1.4||v[1]!==1.3||v[2]!=='1.4')fail('76 Ctrl+Alt+0 '+v);}
  await p.close();}
console.log(errs.join('\n')||'noerr');await b.close();})();
