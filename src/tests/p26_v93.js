// v11.6：既有物預設改引線；本測試驗舊畫法（顯示外形），故 shp:true
// v9.3：設計寬 0（DXF 路寬邊線、樁號剖線半寬、出圖取景）、縱斷面用語依內容＋圖例、路面不標溝底、既有物平面／縱斷面、由兩條路邊線求中心線
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1500,height:1000}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const fail=m=>errs.push('FAIL '+m);const W=t=>pg.waitForTimeout(t);const out={};
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});await pg.goto('file:///home/claude/tcv4/DiZhu_v11.6.html');await W(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync('/home/claude/u.tcproj','utf8'));await W(3000);
await pg.evaluate(()=>{window.__U=s=>[...s].map(c=>c.charCodeAt(0)<128?c:'\\U+'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')).join('');
  window.__lay=(dxf,L)=>{const a=dxf.split('\n');let n=0;for(let i=0;i+1<a.length;i++)if(a[i].trim()==='8'&&a[i+1].trim()===L)n++;return n;};});
// 1. 設計寬 0
const w0=await pg.evaluate(()=>{const el=document.getElementById('corridorWidth'),v0=el.value;const n14=__lay(buildFullDXF(),'ROAD_EDGE');el.value='0';el.dispatchEvent(new Event('change',{bubbles:true}));
  const r={n14,n0:__lay(buildFullDXF(),'ROAD_EDGE'),half:staHalfRoad(),ly:lyAllAlign()[0].half,legend:v90Num('corridorWidth',14)};el.value=v0;el.dispatchEvent(new Event('change',{bubbles:true}));r.back=__lay(buildFullDXF(),'ROAD_EDGE');return r;});
out.w0=w0;if(!(w0.n14>=2))fail('W=14 應有路寬邊線 '+w0.n14);if(w0.n0!==0)fail('W=0 仍畫路寬邊線 '+w0.n0);if(w0.half!==0||w0.ly!==0)fail('W=0 半寬 '+w0.half+' '+w0.ly);if(w0.back!==w0.n14)fail('還原 W 後邊線數 '+w0.back);
// 2. 用語：有結構物＝河道用語
const t1=await pg.evaluate(()=>({ctx:v93RoadCtx(),rows:lyProfRows(state.pf,true).map(r=>r.label).join(','),dn:v93DesignName(state.pf)}));out.t1=t1;
if(t1.ctx||!/溪床坡度/.test(t1.rows)||!/計畫溪床高/.test(t1.rows)||t1.dn!=='設計溪床高')fail('河道用語 '+JSON.stringify(t1));
// 移除結構物、加路面（沿中心線）→ 道路用語
const t2=await pg.evaluate(()=>{window.__st=state.structs;window.__rv=state.revs;state.structs=[];state.revs=[];dnAdd('A','rcrd');const d=state.dns[state.dns.length-1];d.s0=20;d.s1=120;d._k=null;rebuildAlignmentAndSections();
  const dxf=buildFullDXF();const rows=lyProfRows(state.pf,false).map(r=>r.label).join(',');
  return {ctx:v93RoadCtx(),rows,dn:v93DesignName(state.pf),pfName:state.pf.designName,name:d.name,road:dnIsRoad(d),
    legend:dxf.includes(__U('計畫線（計畫高）')),prof:dxf.includes(__U('計畫高')),noBed:!dxf.includes(__U(d.name+' 溝底')),top:dxf.includes(__U(d.name+' 路面頂')),plan:dxf.includes(__U(d.name+' 計畫路面'))};});
out.t2=t2;if(!t2.ctx||!t2.road)fail('道路情境判斷 '+JSON.stringify(t2));if(!/^坡度/.test(t2.rows)||!/計畫高/.test(t2.rows)||/溪床/.test(t2.rows))fail('出圖縱斷列名 '+t2.rows);
if(t2.dn!=='計畫高'||t2.pfName!=='設計溪床高')fail('畫面列名（不得改動使用者設定）'+t2.dn+' '+t2.pfName);if(!t2.legend||!t2.prof)fail('DXF 縱斷用語／圖例');if(!t2.noBed||!t2.top||!t2.plan)fail('路面仍標溝底 '+JSON.stringify(t2));
// 自訂名稱不被覆蓋
const t3=await pg.evaluate(()=>{state.pf.designName='計畫路面高';const a=v93DesignName(state.pf),r=lyProfRows(state.pf,false).find(x=>x.key==='design').label;state.pf.designName='設計溪床高';return [a,r];});if(t3[0]!=='計畫路面高'||t3[1]!=='計畫路面高')fail('自訂名稱 '+t3);
// 縱斷面畫面：圖例（截圖）
await pg.evaluate(()=>{setViewMode('PROFILE');requestRedraw();});await W(1200);await pg.screenshot({path:'/home/claude/work/p26_prof_road.png'});
// 3. 既有物：平面與縱斷（v10.2：縱斷面改 v102ExProf：壩示意、合併、既有物帶）
const t4=await pg.evaluate(()=>{state.exo=[v90ExNorm({shp:true,kind:'ditch',s0:30,s1:90,side:'R',d:3.5}),v90ExNorm({shp:true,kind:'wall',s0:40,s1:100,side:'L',d:4}),v90ExNorm({shp:true,kind:'culv',s0:60,s1:60,side:'R',d:0,w:0.6}),v90ExNorm({shp:true,kind:'road',s0:100,s1:150,side:'L',d:0,w:3})];rebuildAlignmentAndSections();
  const dxf=buildFullDXF();return {plan:__lay(dxf,'EXIST_PLAN'),ptxt:__lay(dxf,'EXIST_TEXT'),prof:__lay(dxf,'PROF_EXIST'),g:state.exo.map(q=>!!v93ExPlan(q)),pm:(E=>E.dam.length+E.culv.length+E.band.length)(v102ExProf(state.alignment.startSta,state.alignment.endSta)),txt:dxf.includes(__U('既有水溝（右）'))};});
out.t4=t4;if(!(t4.plan>=8))fail('既有物平面線 '+t4.plan);if(t4.ptxt!==4)fail('既有物平面標註 '+t4.ptxt);if(!(t4.prof>=8))fail('既有物縱斷 '+t4.prof);if(t4.g.some(x=>!x)||t4.pm!==4||!t4.txt)fail('既有物幾何 '+JSON.stringify(t4));
await W(800);await pg.screenshot({path:'/home/claude/work/p26_prof_exo.png'});
// 平面位置：右側水溝內緣距中心 3.5 m
const t5=await pg.evaluate(()=>{const q=state.exo[0],G=v93ExPlan(q),g=getPointAndNormalAtStation(G.a);const p=G.L0[0];const d=Math.hypot(p[0]-g.x,p[1]-g.y);
  // 右側＝橫斷面正偏距；與 v90 鋪面右寬同側：右邊線 = g - n*wR
  const r=[g.x-g.nx*3.5,g.y-g.ny*3.5];return {d,same:Math.hypot(p[0]-r[0],p[1]-r[1])};});
out.t5=t5;if(Math.abs(t5.d-3.5)>0.01||t5.same>0.01)fail('既有物平面偏距 '+JSON.stringify(t5));
await pg.evaluate(()=>{setViewMode('2D');const s=state.sections.find(x=>x.sta>=60);state.cam2D.cx=s.cx;state.cam2D.cy=s.cy;state.cam2D.scale=Math.max(state.cam2D.scale,6);requestRedraw();});await W(1000);await pg.screenshot({path:'/home/claude/work/p26_plan_exo.png'});
// 出圖包縱斷面不報錯、含既有物
const t6=await pg.evaluate(()=>{try{const S=lyProfSheets({});return {n:S.length};}catch(e){return {err:e.message}}});out.t6=t6;if(t6.err)fail('出圖縱斷 '+t6.err);
// 還原結構物 → 河道用語回來
const t7=await pg.evaluate(()=>{state.structs=__st;state.revs=__rv;state.exo=[];state.dns=[];rebuildAlignmentAndSections();return [v93RoadCtx(),lyProfRows(state.pf,true)[0].label];});if(t7[0]||t7[1]!=='溪床坡度')fail('還原河道用語 '+t7);
// 4. 由兩條路邊線求中心線：L 形中心線兩側 ±3 m 的平行線（第二條反向繪製）
const t8=await pg.evaluate(()=>{const C=[{x:1000,y:1000},{x:1100,y:1000},{x:1160,y:1080}];
  const off=(P,o)=>P.map((p,i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];let nx,ny;if(i>0&&i<P.length-1){const u1=[(p.x-a.x),(p.y-a.y)],u2=[(b.x-p.x),(b.y-p.y)],l1=Math.hypot(...u1),l2=Math.hypot(...u2);const t=[u1[0]/l1+u2[0]/l2,u1[1]/l1+u2[1]/l2],lt=Math.hypot(...t);nx=-t[1]/lt;ny=t[0]/lt;const c=(-u1[1]/l1)*nx+(u1[0]/l1)*ny;return {x:p.x+nx*o/c,y:p.y+ny*o/c};}const L=Math.hypot(b.x-a.x,b.y-a.y);nx=-(b.y-a.y)/L;ny=(b.x-a.x)/L;return {x:p.x+nx*o,y:p.y+ny*o};});
  const A={pts:off(C,3),layer:'ROAD_L'},B={pts:off(C,-3).reverse(),layer:'ROAD_R'};state.rawCadPolys=(state.rawCadPolys||[]).concat([A,B]);
  v93EdgeStart();const tool=state.activeTool,ui1=!!document.getElementById('v93EdgeBox');V93E.A=A;V93E.B=B;state.activeTool='PAN';setTool('PAN');v93EdgeRun();
  const r=ACL.res;if(!r)return {err:'no res'};const ips=r.ips.map(p=>[p.x,p.y]);
  const dev=Math.max(...r.path.map(p=>{let m=Infinity;for(let i=1;i<C.length;i++){const a=C[i-1],b=C[i],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy)));m=Math.min(m,Math.hypot(p.x-a.x-dx*t,p.y-a.y-dy*t));}return m;}));
  const ui=document.getElementById('v93EdgeBox')?document.getElementById('v93EdgeBox').textContent:'';const btn=!!document.getElementById('v93EdgeBtn');
  const n0=state.undoStack.length;aclApply();const ax=state.axisNodes.map(n=>[+n.x.toFixed(2),+n.y.toFixed(2),n.r]);
  return {tool,ui1,btn,n:ips.length,ips,w:r.edge,dev,ui:/路寬/.test(ui),ax,undo:state.undoStack.length-n0,mode:ACL.mode||'',box:document.getElementById('aclBox').innerHTML.length};});
out.t8=t8;if(t8.err)fail('邊線求中心線 '+t8.err);else{
  if(t8.tool!=='PICK_EDGES2'||!t8.ui1||!t8.btn)fail('工具／面板 '+JSON.stringify([t8.tool,t8.ui1,t8.btn]));
  if(t8.n!==3)fail('IP 數應為 BP＋1＋EP，得 '+t8.n);if(Math.abs(t8.w.wAvg-6)>0.15||t8.w.wMin<5.7)fail('路寬 '+JSON.stringify(t8.w));
  if(t8.dev>0.35)fail('中點線偏離真中心線 '+t8.dev);const ip1=t8.ips[1];if(Math.hypot(ip1[0]-1100,ip1[1]-1000)>0.6)fail('IP1 位置 '+ip1);
  if(t8.ax.length!==3||Math.abs(t8.ax[0][0]-1000)>2.5||Math.abs(t8.ax[0][1]-1000)>0.3)fail('套用後中心線 '+JSON.stringify(t8.ax));if(t8.undo!==1)fail('套用只記一筆復原 '+t8.undo);if(t8.mode||t8.box)fail('套用後面板未清除');}
// 實際滑鼠：點兩條線（v10.5：每側可多條，Enter 換側／計算）
const t9=await pg.evaluate(()=>{v93EdgeStart();const A=state.rawCadPolys[state.rawCadPolys.length-2],B=state.rawCadPolys[state.rawCadPolys.length-1];state.cam2D.cx=1080;state.cam2D.cy=1020;state.cam2D.scale=4;requestRedraw();
  const s=(P)=>{const p={x:(P.pts[0].x+P.pts[1].x)/2,y:(P.pts[0].y+P.pts[1].y)/2};const q=worldToScreen2D(p.x,p.y);const rc=cadCanvas.getBoundingClientRect();return [q.x+rc.left,q.y+rc.top];};return [s(A),s(B)];});
await W(500);await pg.mouse.move(t9[0][0],t9[0][1]);await W(150);await pg.mouse.click(t9[0][0],t9[0][1]);await W(300);
const a1=await pg.evaluate(()=>V105E.S[0].length===1&&!V105E.S[1].length);await pg.keyboard.press('Enter');await W(200);await pg.mouse.move(t9[1][0],t9[1][1]);await W(150);await pg.screenshot({path:'/home/claude/work/p26_edge_pick.png'});await pg.mouse.click(t9[1][0],t9[1][1]);await W(300);await pg.keyboard.press('Enter');await W(500);
const a2=await pg.evaluate(()=>({res:!!ACL.res,n:ACL.res&&ACL.res.ips.length,tool:state.activeTool}));await pg.screenshot({path:'/home/claude/work/p26_edge_prev.png'});
out.t9={a1,a2};if(!a1||!a2.res||a2.n!==3||a2.tool!=='PAN')fail('滑鼠點選兩條線 '+JSON.stringify(out.t9));
// Esc 取消
await pg.evaluate(()=>v93EdgeStart());await pg.keyboard.press('Escape');await W(200);const t10=await pg.evaluate(()=>[state.activeTool,ACL.mode||'',!!ACL.res]);if(t10[0]!=='PAN'||t10[1]||t10[2])fail('Esc '+t10);
console.log(JSON.stringify(out).slice(0,1500));
console.log(errs.length?errs.join('\n'):'noerr');await b.close();})();
