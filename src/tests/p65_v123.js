// v12.3 特徵線約束三角網＋地形編輯＋最小化平坦區域（126／127 號）：人工林道（路兩側測點交錯、路面中間無點）
const ENV=require('./env.cjs');const L=require('./lib109.cjs');
(async()=>{const {b,pg,errs,fail}=await L.open({proj:ENV.PROJ});
 // 舊專案：最小化平坦預設關、無特徵線
 const o0=await pg.evaluate(()=>[V123.opt.minFlat,V123.brk.length,state.points.filter(p=>p.brk||p.n2).length]);console.log('舊專案',o0);if(o0[0]!==false||o0[1]||o0[2])fail('舊專案預設 '+o0);
 const r=await pg.evaluate(()=>{
  const P=[];let id=1;const X0=250000,Y0=2680000;
  for(let x=0;x<=100;x+=20)P.push({id:'P'+id++,x:X0+x,y:Y0+3,z:100+0.05*x,code:'EP'});
  for(let x=10;x<=100;x+=20)P.push({id:'P'+id++,x:X0+x,y:Y0-3,z:100+0.05*x,code:'EP'});
  for(let x=0;x<=100;x+=5)for(const y of [6,10,15])P.push({id:'P'+id++,x:X0+x,y:Y0+y,z:100+0.05*x+(y-3)*0.6,code:'10'});
  for(let x=0;x<=100;x+=5)for(const y of [-6,-10,-15])P.push({id:'P'+id++,x:X0+x,y:Y0+y,z:100+0.05*x+(y+3)*0.8,code:'10'});
  state.points=P;V123.brk=[];V123.ed=[];onPointsUpdated();
  const dev=()=>{let mx=0;for(let x=15;x<=85;x+=5){for(let y=-2.7;y<=2.71;y+=0.3){const z=sampleTINElevationRobust(X0+x,Y0+y);mx=Math.max(mx,Math.abs(z-(100+0.05*x)))}}return mx};
  const d0=dev();
  const mk=yy=>v123NewLine([0,25,50,75,100].map(x=>({x:X0+x,y:Y0+yy,z:100+0.05*x})),{});
  V123.brk.push(mk(3),mk(-3));onPointsUpdated();
  const d1=dev();const zs=V123.brk.flatMap(L=>L.pts.map(q=>q.zs));
  const miss=V123.stat.warn.length+V123.stat.skip.length;
  // 代碼連線
  V123.brk=[];onPointsUpdated();v123AddCode('EP');const nCode=V123.brk.length;const d2=dev();
  return {d0,d1,d2,zs,miss,segs:V123.segs.length,ok:V123.stat.ok,nCode,codes:v123Codes().map(c=>c[0])};});
 console.log('林道',r);
 if(!(r.d0>0.3))fail('現況應有斜面 '+r.d0);if(!(r.d1<0.02))fail('特徵線後路面應平 '+r.d1);if(r.miss)fail('約束邊缺 '+r.miss);if(r.zs.some(z=>z!=='pt'&&z!=='own'))fail('高程來源 '+r.zs);if(!(r.d2<0.02))fail('代碼連線後路面應平 '+r.d2);
 if(r.nCode<1)fail('代碼連線');
 // 存讀、復原
 await L.defSig(pg);const rt=await pg.evaluate(()=>{const j=collectProject();const bad=j.data.points.filter(p=>p.brk||p.n2).length;applyProject(JSON.parse(JSON.stringify(j)),'r.tcproj');return [bad,j.data.v123.brk.length]});await pg.waitForTimeout(2500);
 const rt2=await pg.evaluate(()=>[V123.brk.length,V123.stat.ok]);console.log('存讀',rt,rt2);if(rt[0]||rt2[0]!==rt[1]||rt2[1]!==rt[1])fail('存讀 '+rt+' '+rt2);
 const u=await pg.evaluate(()=>{const n=V123.brk.length;pushUndoSnapshot();V123.brk.push(v123NewLine([{x:250000,y:2680000},{x:250050,y:2680000}],{}));onPointsUpdated();const n1=V123.brk.length;undoLastAction();return [n,n1,V123.brk.length]});console.log('復原',u);if(u[2]!==u[0])fail('復原 '+u);
 // 十字特徵線：交點高差警告；關閉允許則略過
 const x=await pg.evaluate(()=>{V123.brk.push(v123NewLine([{x:250040,y:2679990,z:120},{x:250040,y:2680010,z:120}],{}));onPointsUpdated();const w=V138.xl.filter(e=>e.dz>0.05).length;/*v13.8 100：高差改列交叉清單*/V123.opt.cross=false;onPointsUpdated();const sk=V138.xl.filter(e=>e.skip).length;/*v13.8 F5：只略過交叉段*/V123.opt.cross=true;V123.brk.pop();onPointsUpdated();return [w,sk]});console.log('十字',x);if(!x[0]||!x[1])fail('十字特徵線 '+x);
 // 地形編輯：交換邊（記錄＋重放）、特徵線邊不可換、刪三角形
 const e=await pg.evaluate(()=>{V123.ed=[];const P=state.points;let ok=null;
   for(const t of state.triangles){for(const [u,v] of [[t.a,t.b],[t.b,t.c],[t.c,t.a]]){if(V123.cons.has(v123EdgeKey(u,v)))continue;const E=findNearestSharedEdge((P[u].x+P[v].x)/2,(P[u].y+P[v].y)/2,0.01);if(!E)continue;const a=state.points[E.opp1],b=state.points[E.opp2],U=state.points[E.u],V=state.points[E.v];if(v123Orient(a.x,a.y,b.x,b.y,U.x,U.y)*v123Orient(a.x,a.y,b.x,b.y,V.x,V.y)>=0)continue;flipSharedEdge(E);ok=V123.ed.length;break}if(ok)break}
   onPointsUpdated();const re=V123.stat.ed;
   const c=[...V123.cons][0].split('_').map(Number);const E2=findNearestSharedEdge((P[c[0]].x+P[c[1]].x)/2,(P[c[0]].y+P[c[1]].y)/2,0.01);const n0=V123.ed.length;if(E2)flipSharedEdge(E2);const blocked=V123.ed.length===n0;
   const t=state.triangles.find(t=>!t.hidden);V123.ed.push({t:'hide',x:(P[t.a].x+P[t.b].x+P[t.c].x)/3,y:(P[t.a].y+P[t.b].y+P[t.c].y)/3,on:true});onPointsUpdated();
   return {flip:ok,re,blocked,hid:state.triangles.filter(t=>t.ed).length}});console.log('地形編輯',e);if(e.flip!==1||e.re<1||!e.blocked||e.hid!==1)fail('地形編輯 '+JSON.stringify(e));
 // 最小化平坦：V 形溪谷的等高線點
 const m=await pg.evaluate(()=>{const P=[];for(const z of [100,101,102,103])for(let x=0;x<=60;x+=6){const w=(z-99)*6;P.push({id:'',x:250000+x,y:2680000+w+x*0.2,z,code:'CONT'},{id:'',x:250000+x,y:2680000-w+x*0.2,z,code:'CONT'});}
   state.points=P;V123.brk=[];V123.ed=[];V123.opt.minFlat=false;onPointsUpdated();const fl=()=>{const Q=state.points;return state.triangles.filter(t=>!t.hidden&&Math.abs(Q[t.a].z-Q[t.b].z)<1e-6&&Math.abs(Q[t.a].z-Q[t.c].z)<1e-6).length};const f0=fl();const z0=sampleTINElevationRobust(250030,2680006);
   V123.opt.minFlat=true;onPointsUpdated();return {f0,f1:fl(),z0,z1:sampleTINElevationRobust(250030,2680006),n2:V123.stat.n2,n2f:V123.stat.n2f}});
 console.log('最小化平坦',m);if(!(m.f1<m.f0))fail('平三角形沒減少 '+JSON.stringify(m));
 // 畫面三視圖無錯、卡片
 for(const v of ['2D','PROFILE','CROSS','3D','2D']){await pg.evaluate(v=>setViewMode(v),v);await pg.waitForTimeout(500);}
 const card=await pg.evaluate(()=>{switchSideTab('tab-tin',document.querySelector('.panel-tab[data-tab=tab-tin]'));const c=document.getElementById('v123card');return !!c&&c.classList.contains('folded')});if(!card)fail('卡片應存在且預設摺疊');
 console.log(errs);console.log(errs.length?'FAIL':'noerr');await b.close();})();
