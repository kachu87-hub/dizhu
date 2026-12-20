// v11.2 回歸：淤砂區扣填方／貯砂量、滯洪沉砂池（容量＝理論值、規範需求、復原）、目標線（護岸貼線、內退、復原、存檔）、崩塌地版面包（施工範圍、填樣、標註拖曳、橫斷面防護網、坡面剖面 EL、展開圖、取景）
const ENV=require('./env.cjs');
const L=require('./lib109.cjs');const {chromium}=require('playwright');
(async()=>{const {b,pg,errs,fail}=await L.open({proj:ENV.PROJ,wait:5000});
 const near=(a,c,t)=>Math.abs(a-c)<=(t||0.01);
 // 一、淤砂區
 const s=await pg.evaluate(()=>{const on=dzEwTot(),I=Object.values(v112SedVol());state.structSel=0;stRenderUI();
  const j=JSON.stringify(collectProject());v112SedSet(false);const off=dzEwTot();undoLastAction();const back=dzEwTot();
  return {on:on.f,off:off.f,V:I.map(o=>o.V),a:I.map(o=>[o.a,o.b]),back:back.f,j}});
 await pg.waitForTimeout(300);const card=await pg.evaluate(()=>(document.getElementById('v112Sed')||{}).innerText||'');
 console.log('sed',s.on,s.off,s.V,s.a,s.back);
 /* v11.4：曲型副壩改防砂壩式壩翼，壩體斷面置中位移→填方 +13.636；v11.9：背填面坡度 5%→0（拉高後水平）填方 −38.201 *//* v12.2：62 曲型副壩依護岸實際位置截斷，護岸開挖回填範圍改變 → 填方 +23.788（關）／+23.560（開），貯砂量 1539.0→1539.3（截斷端點新增 2 斷面） *//* v13.3：grav 預設 PC 打底＋背填礫石，回填 −274.637 */if(!near(s.off,8561.958,0.01))fail('關閉淤砂區應等於 v11.1 填方 '+s.off);if(!near(s.on,7022.695,0.01))fail('淤砂區扣除後填方 '+s.on);
 if(!near(s.off-s.on,s.V[0],0.01))fail('差額應等於貯砂量');if(!near(s.back,s.on,0.001))fail('復原 '+s.back);if(!/貯砂量 1539\.3/.test(card))fail('壩卡片 '+card);
 const tt=await pg.evaluate(()=>{const B=ttBuild();const e=B.E.find(x=>x.k==='sd');return [e&&e.v,B.bf]});if(!tt[0]||!near(tt[0],s.V[0],0.01))fail('數量總表貯砂量 '+tt);
 const dx=await pg.evaluate(()=>{const t=buildFullDXF();return (t.match(/SED_ZONE/g)||[]).length});if(!(dx>5))fail('縱斷面 DXF 淤砂區 '+dx);
 // 二、滯洪沉砂池
 const p=await pg.evaluate(()=>{const s=state.sections[Math.floor(state.sections.length/3)];const c={x:s.cx,y:s.cy};
  const P=[[c.x+30,c.y+30],[c.x+50,c.y+30],[c.x+50,c.y+45],[c.x+30,c.y+45]];const Z=v112St();pushUndoSnapshot();Z.ponds.push(Object.assign(v112PdDef(1),{pts:P,aEx:2,aUn:1,vs:300}));
  const R=v112PdCalc(Z.ponds[0]);let an=0;const H=R.zt-R.zb,n=2000;for(let i=0;i<n;i++){const h=(i+0.5)/n*H,r=1.5*h;an+=(300+2*r*35+Math.PI*r*r)*H/n;}
  v112PdSet(0,'perm','0');const R2=v112PdCalc(Z.ponds[0]);const tt=ttBuild().E.filter(e=>/滯洪沉砂池/.test(e.it)).length;
  undoLastAction();const n1=v112St().ponds.length&&v112St().ponds[0].perm;return {V:R.Vcap,an,req:R.Vreq,req2:R2.Vreq,cut:R.cut,ok:R.ok,tt,n1}});
 console.log('pond',JSON.stringify(p));
 if(!near(p.V,p.an,0.5))fail('容量 vs 理論 '+p.V+' '+p.an);if(!near(p.req,860,1e-6))fail('永久需求 860 '+p.req);if(!near(p.req2,530*1.5+300*1.3,1e-6))fail('臨時需求 '+p.req2);
 if(!(p.cut>0)||p.ok!==false||p.tt<1||p.n1!==true)fail('沉砂池 '+JSON.stringify(p));
 // 三、目標線
 const t=await pg.evaluate(()=>{const al=state.alignment;const pts=[];for(let s=al.startSta;s<=al.endSta;s+=2){const g=getPointAndNormalAtStation(s);const o=-(9+0.01*(s-al.startSta));pts.push([g.x-g.nx*o,g.y-g.ny*o]);}
  const rv=state.revs.find(r=>r.side==='L'),s0=(rvLim(rv).a+rvLim(rv).b)/2,e0=rvAt(rv,s0,rvEDefAt(s0)).e;pushUndoSnapshot();v112St().tl.L={pts,layer:'X',inset:0,on:true};
  v112TlSet('L','inset',0.5);const e1=rvAt(rv,s0,rvEDefAt(s0)).e,ex=9+0.01*(s0-al.startSta)-0.5;const j=JSON.stringify(collectProject());undoLastAction();const e2=rvAt(rv,s0,rvEDefAt(s0)).e;undoLastAction();const e3=rvAt(rv,s0,rvEDefAt(s0)).e;return {e0,e1,ex,e2,e3,j}});
 console.log('tl',t.e0,t.e1,t.ex,t.e2,t.e3);if(!near(t.e1,t.ex,0.001))fail('目標線貼線 '+t.e1+' '+t.ex);if(!near(t.e2,t.ex+0.5,0.001))fail('復原內退 '+t.e2);if(!near(t.e3,t.e0,0.001))fail('復原目標線 '+t.e3);
 await pg.evaluate(j=>applyProject(JSON.parse(j),'z.tcproj'),t.j);await pg.waitForTimeout(3000);
 const re=await pg.evaluate(()=>{const rv=state.revs.find(r=>r.side==='L'),s0=(rvLim(rv).a+rvLim(rv).b)/2;return [rvAt(rv,s0,rvEDefAt(s0)).e,v112St().ponds.length,dzEwTot().f]});
 if(!near(re[0],t.ex,0.001)||re[1]!==1)fail('存檔重開 '+re);
 // 四、崩塌地版面包（示範地形）
 await pg.evaluate(()=>{applyProject({app:'DiZhu',data:{}},'new.tcproj')}).catch(()=>{});
 await pg.goto(L.HTML);await pg.waitForTimeout(1200);await pg.evaluate(()=>loadDemoTerrain());await pg.waitForTimeout(1500);
 const r=await pg.evaluate(()=>{dzAddCase();const c=dzCase();const g=getPointAndNormalAtStation(80);
  c.zone=[[g.x+20,g.y-15],[g.x+45,g.y-10],[g.x+50,g.y+20],[g.x+25,g.y+28]];c._k=null;
  slpAdd();let it=c.items[1];it.name='噴凝土護坡';it.geo='poly';it.kind='area';it.calc='tin';it.pts=[[g.x+25,g.y-8],[g.x+42,g.y-6],[g.x+44,g.y+10],[g.x+27,g.y+12]];
  slpAdd();it=c.items[2];it.name='消能式落石防護網';it.kind='line';it.geo='poly';it.pts=[[g.x-30,g.y-30],[g.x+60,g.y+40]];
  SLP_CACHE.clear();c.secs=[{name:'剖面1',pts:[[g.x+15,g.y-20],[g.x+55,g.y+25]]}];rebuildAlignmentAndSections();setViewMode('2D');requestRedraw();
  const t=buildFullDXF();let x=null;for(const sec of state.sections){const C=v112CenterSecS(sec),H=v112SecHits(C.S,s=>secInterp(sec,C.o(s),'groundZ'));if(H.line.length){x={sta:sec.sta,o:C.o(H.line[0].s)};break}}
  state.pkg=pkgNorm(state.pkg);state.pkg.planFrame='zone';const S=pkgSheets(state.pkg).map(s=>[s.kind,s.title,s.scale]);state.pkg.planFrame='cl';const S2=pkgSheets(state.pkg).filter(s=>s.kind==='plan').map(s=>s.scale);
  return {hatch:(t.match(/DZ_HATCH_B/g)||[]).length,range:(t.match(/DZ_RANGE/g)||[]).length,el:(t.match(/DZ_SLP_EL/g)||[]).length,net:(t.match(/DZ_SLP_TEXT/g)||[]).length,x,S,S2}});
 console.log('slp',JSON.stringify(r));
 if(!(r.hatch>10&&r.range>3&&r.el>1&&r.net>0))fail('DXF 填樣／施工範圍／EL '+JSON.stringify(r));if(!r.x)fail('橫斷面防護網');
 if(!r.S.some(q=>q[1]==='護坡數量展開圖'))fail('展開圖');const pl=r.S.find(q=>q[0]==='plan');if(!pl||!['1/400','1/500','1/1000'].includes(pl[2])||pl[2]===r.S2[0])fail('施工範圍取景 '+JSON.stringify(pl)+r.S2);
 await pg.waitForTimeout(500);const hh=await pg.evaluate(()=>{requestRedraw();return V112L.hits[0]});await pg.waitForTimeout(300);
 if(!hh)fail('標註點擊區');else{const rc=await pg.evaluate(()=>{const r=cadCanvas.getBoundingClientRect();return [r.left,r.top]});const cx=rc[0]+(hh.x0+hh.x1)/2,cy=rc[1]+(hh.y0+hh.y1)/2;
  await pg.mouse.move(cx,cy);await pg.mouse.down();await pg.mouse.move(cx+60,cy+40,{steps:5});await pg.mouse.up();
  const d=await pg.evaluate(()=>{const a=Object.keys(v112Lz().lbl).length;undoLastAction();return [a,Object.keys(v112Lz().lbl).length]});if(d[0]!==1||d[1]!==0)fail('標註拖曳／復原 '+d);}
 console.log(errs);console.log(errs.length?'FAIL':'noerr');await b.close();})();
