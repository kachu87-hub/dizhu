const {chromium}=require('playwright');
// v9.0 崩塌地坡面工項（slpmod）：多工項、三角網逐塊海龍公式、粗糙係數、工程內容修正
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1500,height:950}});pg.on('dialog',d=>d.accept());
const errs=[];pg.on('pageerror',e=>errs.push(e.message));const fail=m=>errs.push('FAIL '+m);
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.1.html');await pg.waitForTimeout(1200);
await pg.evaluate(()=>loadDemoTerrain());await pg.waitForTimeout(1500);
// 新案件：預設有「整治區」A 區
const r0=await pg.evaluate(()=>{dzAddCase();const c=dzCase();const g=getPointAndNormalAtStation(80);
  c.zone=[[g.x+20,g.y-15],[g.x+45,g.y-10],[g.x+50,g.y+20],[g.x+25,g.y+28]];c.bl=[[g.x+18,g.y-20],[g.x+30,g.y-22],[g.x+55,g.y-12]];c.walls.push({name:'擋土牆1',s0:5,s1:30,side:'L',off:0,H:3});c._k=null;
  const it=c.items[0],r=slpCalc(c,it),g0=dzCaseCalc(c);it.calc='tin';SLP_CACHE.clear();const rt=slpCalc(c,it),g1=dzCaseCalc(c);it.calc='grid';SLP_CACHE.clear();return {calc:'grid',qt:rt.q,cc1:g1.As,tinA3:rt.T.A3,useT1:rt.useT,n:c.items.length,code:it.code,name:it.name,ok:r.ok,q:r.q,grid:g0.As,useT:r.useT,cov:r.T.cover,nT:r.T.rows.length,A2:r.A2,A2t:r.T.A2,poly:dzPolyArea(c.zone)}});
if(r0.n!==1||r0.code!=='A'||r0.name!=='整治區'||!r0.ok)fail('default item '+JSON.stringify(r0));
if(r0.useT||Math.abs(r0.q-Math.round(r0.grid*100)/100)>1e-9)fail('default grid = v8.8 '+JSON.stringify(r0));
if(!r0.useT1||r0.nT<5||Math.abs(r0.cov-1)>0.005||Math.abs(r0.cc1-r0.tinA3)>1e-9)fail('tin cover / caseCalc '+JSON.stringify(r0));
if(Math.abs(r0.qt-r0.grid)/r0.grid>0.01)fail('tin vs grid >1% '+JSON.stringify(r0));
if(Math.abs(r0.A2t-r0.poly)/r0.poly>1e-4)fail('clip plan area '+JSON.stringify(r0));
// 海龍公式＝外積面積（逐塊）
const hx=await pg.evaluate(()=>{const c=dzCase(),r=slpCalc(c,c.items[0]);let mx=0;const P=state.points;r.T.rows.forEach(q=>{if(!q.v)return;const[a,b,d]=q.v.map(i=>P[i]),u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[d.x-a.x,d.y-a.y,d.z-a.z],cr=Math.hypot(u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0])/2;mx=Math.max(mx,Math.abs(cr-q.A3full)/cr);});return mx});
if(!(hx<1e-9))fail('heron vs cross '+hx);
// 新增工項：自畫分區 ×1.2、沿中心線線狀、點狀
const r1=await pg.evaluate(()=>{const c=dzCase(),g=getPointAndNormalAtStation(80);
  slpAdd();let it=c.items[1];it.name='噴凝土護坡';it.geo='poly';it.pts=[[g.x+25,g.y-8],[g.x+42,g.y-6],[g.x+44,g.y+12],[g.x+28,g.y+15]];it.k=1.2;
  c.items.push(slpNormItem({code:'L1',name:'消能式落石防護網',kind:'line',geo:'cl',ranges:'20-104, 122-150',measure:'both'},2));
  c.items.push(slpNormItem({code:'P',name:'警告標誌牌',kind:'point',pts:[[g.x,g.y],[g.x+5,g.y]]},3));
  c.items.push(slpNormItem({code:'P2',name:'告示牌',kind:'point',n:3},4));
  const R=c.items.map(q=>slpCalc(c,q));return {a:R[1],t:slpQtyText(c.items[1],R[1]),L:R[2].q,L3:R[2].L3,lt:slpLabel(c,c.items[2],R[2]),p:R[3].q,p2:R[4].q}});
if(!r1.a.ok||Math.abs(r1.a.q-Math.round(r1.a.base*1.2*100)/100)>1e-9||!/×1\.2=/.test(r1.t))fail('k '+r1.t);
if(Math.abs(r1.L-112)>0.5||!(r1.L3>=r1.L)||!/斜長=/.test(r1.lt)||!/0K\+020～0K\+104及0K\+122～0K\+150/.test(r1.lt))fail('line '+JSON.stringify(r1));
if(r1.p!==2||r1.p2!==3)fail('points '+r1.p+' '+r1.p2);
if(!r1.a.el||!(r1.a.el.hi>r1.a.el.lo))fail('EL');
// 工程內容：崩塌地不再寫「共 X m」，改為工項
const wk=await pg.evaluate(()=>lyWorksAuto());
if(wk.some(t=>/崩塌地整治 共/.test(t))||!wk.some(t=>/噴凝土護坡.*A=[\d.]+×1\.2=[\d.]+m2/.test(t))||!wk.some(t=>/消能式落石防護網.*L=112\.00m/.test(t))||!wk.some(t=>/警告標誌牌.*2座/.test(t))||!wk.some(t=>/擋土牆1,L=/.test(t))||!/整治區/.test(wk[0]))fail('works '+JSON.stringify(wk));
// 數量表：逐塊表、工項列
const bk=await pg.evaluate(()=>{const B=stQtyBook(),T=B.sheets.find(s=>s.name==='坡面三角網面積'),C=B.sheets.find(s=>s.name==='崩塌地整治');return {T:T&&T.rows.length,h:T&&T.rows[3]&&T.rows[3][0].v,C:C&&C.rows.filter(r=>r&&r[1]&&/區 /.test(String(r[1].v||''))).length,tt:ttBuild(false).types.filter(t=>t.cat==='崩塌地整治').map(t=>[...t.items.values()].map(i=>i.it+':'+i.u))}});
if(!bk.T||bk.T<20||!/海龍公式計算 Area＝/.test(bk.h)||bk.C!==5)fail('book '+JSON.stringify(bk));
if(!bk.tt.length||!bk.tt[0].includes('整治區斜面積:m²'))fail('tt '+JSON.stringify(bk.tt));
// 檢核：係數提醒
const ck=await pg.evaluate(()=>chkCollect().filter(x=>x.cat==='崩塌地').map(x=>x.sev+':'+x.msg));
if(!ck.some(t=>/^info:.*粗糙係數 1\.2/.test(t)))fail('chk '+JSON.stringify(ck));
// DXF
const dx=await pg.evaluate(()=>buildFullDXF());
if(!/DZ_ITEM_TEXT/.test(dx)||!/\\U\+00D71\.2=/.test(dx)||!/EL=\d+~\d+m/.test(dx))fail('dxf');
// 面板：預設摺疊，畫面繪製
const ui=await pg.evaluate(()=>{switchSideTab('tab-dz',document.querySelector('.panel-tab[data-tab="tab-dz"]'));SLP.open=false;SLP.selK=-1;dzPanelUI();const d=document.querySelector('.slp-card');return d?{open:d.open,n:d.querySelectorAll('.slp-row').length,ed:d.querySelectorAll('input.input-text[list]').length}:null});
if(!ui||ui.open||ui.n!==5||ui.ed!==0)fail('ui '+JSON.stringify(ui));   // v9.1：工項一行摘要，點了才展開
await pg.evaluate(()=>{SLP.showTin=true;requestRedraw();});await pg.waitForTimeout(500);
// 繪製工具：畫一條線
const dw=await pg.evaluate(()=>{const c=dzCase();c.items.push(slpNormItem({code:'D',name:'噴漿溝',kind:'line',geo:'poly'},5));const k=c.items.length-1;slpDraw(k);const g=getPointAndNormalAtStation(60);dzClick({x:g.x+10,y:g.y});dzClick({x:g.x+30,y:g.y+5});dzFinish();return {tool:state.activeTool,n:c.items[k].pts.length,q:slpCalc(c,c.items[k]).q}});
if(dw.tool!=='PAN'||dw.n!==2||!(dw.q>20))fail('draw '+JSON.stringify(dw));
// 存檔／載入
const rt=await pg.evaluate(()=>{const o=collectProject();const s=JSON.stringify(o);const before=dzCase().items.map(it=>slpCalc(dzCase(),it).q);applyProject(JSON.parse(s),'x.tcproj');const c=dzCase();return {n:c.items.length,same:JSON.stringify(c.items.map(it=>slpCalc(c,it).q))===JSON.stringify(before),k:c.items[1].k}});
if(rt.n!==6||!rt.same||rt.k!==1.2)fail('roundtrip '+JSON.stringify(rt));
// 復原
const ud=await pg.evaluate(()=>{const n=dzCase().items.length;slpDel(1);const a=dzCase().items.length;undoLastAction();return [n,a,dzCase().items.length]});
if(ud[0]!==6||ud[1]!==5||ud[2]!==6)fail('undo '+ud);
// 舊專案（無 items）→ 自動整治區，數字＝原值
const old=await pg.evaluate(()=>{const o=collectProject();o.data.dz.cases.forEach(c=>delete c.items);applyProject(JSON.parse(JSON.stringify(o)),'old.tcproj');const c=dzCase();return {n:c.items.length,nm:c.items[0].name,geo:c.items[0].geo,q:slpCalc(c,c.items[0]).q}});
if(old.n!==1||old.nm!=='整治區'||old.geo!=='zone'||Math.abs(old.q-r0.q)>0.01)fail('legacy '+JSON.stringify(old));
console.log(JSON.stringify({A:r0.q,tin:r0.qt,grid:+r0.grid.toFixed(2),nT:r0.nT,k12:r1.t,works:wk}));
console.log(errs.join('\n')||'noerr');await b.close()})();
