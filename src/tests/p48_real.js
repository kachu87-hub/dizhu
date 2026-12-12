// v10.9 ①真實專案回歸：使用者上傳的專案與 DXF。載入無錯、數量有限值、存檔重開一致；無地面→由底圖重建；已有中心線再匯入 DXF 保留中心線、Ctrl+Z 一步退回；全部 OK 印 noerr
const ENV=require('./env.cjs');
const L=require('./lib109.cjs');const fs=require('fs');
(async()=>{const all=[];
for(const f of [ENV.PROJ,L.FX+'u1147.tcproj',L.FX+'u1147_pts.tcproj']){
 const {b,pg,errs,fail}=await L.open({proj:f});await L.defSig(pg);
 const r=await pg.evaluate(()=>{const q=state.revs.map(rv=>rv._q?[rv._q.lenB,rv._q.V]:null);const s1=__sig();const j=collectProject();applyProject(JSON.parse(JSON.stringify(j)),'re.tcproj');return {q,s1}});
 await pg.waitForTimeout(2500);const s2=await pg.evaluate(()=>__sig());const d=await pg.evaluate(([a,b])=>__diff(a,b),[r.s1,s2]);
 console.log(f.split('/').pop(),'revs',r.q.length,'roundtrip diff',d);
 if(r.q.some(x=>x&&x.some(v=>!Number.isFinite(v))))fail('數量非有限值 '+f);if(d.length)fail('存檔重開不一致 '+f+' '+d);
 for(const v of ['2D','PROFILE','CROSS']){await pg.evaluate(v=>setViewMode(v),v);await pg.waitForTimeout(700);}
 if(/u1147\.tcproj$/.test(f)){
  const g=await pg.evaluate(()=>{const p0=state.points.length;v90ProfileFromGround();return [p0,state.points.length,state.profile.vips.length]});await pg.waitForTimeout(1500);console.log('無地面→重建',g);
  if(g[0]!==0||g[1]<500||g[2]<3)fail('29 由底圖重建 '+g);
  const ax0=await pg.evaluate(()=>JSON.stringify(state.axisNodes));const n0=await pg.evaluate(()=>state.points.length);
  await pg.evaluate(t=>parseDXFToSurveyPoints(t,'wst.dxf'),fs.readFileSync(L.FX+'wst1121220.dxf','latin1'));await pg.waitForTimeout(3000);
  const a=await pg.evaluate(()=>[JSON.stringify(state.axisNodes),state.points.length]);
  await pg.evaluate(()=>undoLastAction());await pg.waitForTimeout(1500);const u=await pg.evaluate(()=>[JSON.stringify(state.axisNodes),state.points.length]);
  console.log('匯入 DXF',a[1],'中心線保留',a[0]===ax0,'復原後點數',u[1],'原',n0);
  if(a[0]!==ax0)fail('29 匯入後中心線被換');if(a[1]<900)fail('29 DXF 點數 '+a[1]);if(u[1]!==n0||u[0]!==ax0)fail('29 Ctrl+Z 沒有一步退回匯入前');
 }
 all.push(...errs);await b.close();}
console.log(all);console.log(all.length?'FAIL':'noerr');})();
