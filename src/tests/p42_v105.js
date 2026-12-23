// v12.2：62 曲型副壩依護岸實際位置截斷 → u.tcproj 左岸護岸1 實長 420.733→416.561、數量 2158.361→2136.958
// v10.5 87 號：護岸偏移自交裁切＋圓角、實長／數量、建議 R、平滑化、中心線置中保持護岸位置；塊狀護欄轉彎檢核；全部 OK 印 noerr
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1500,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto(ENV.URL);await pg.waitForTimeout(1500);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(3000);
const rev=()=>pg.evaluate(()=>state.revs.map(rv=>{const P=rvPlanLines(rv,1);let n=0;P.pieces.forEach(pc=>['toe','top','back'].forEach(k=>{const L=pc[k];for(let j=0;j+1<L.length;j++){const pr=projectWorldPointToAlignment((L[j][0]+L[j+1][0])/2,(L[j][1]+L[j+1][1])/2);const g=getPointAndNormalAtStation(pr.sta);if((L[j+1][0]-L[j][0])*g.tx+(L[j+1][1]-L[j][1])*g.ty<-1e-6)n++;}}));return n;}));
const q0=await pg.evaluate(()=>state.revs.map(r=>[+r._q.lenB.toFixed(3),+r._q.V.toFixed(3),r._warn,(r._v105cut||[]).map(c=>c.map(v=>+v.toFixed(1)))]));console.log('q0',JSON.stringify(q0));
if(q0[0][0]!==416.561||q0[0][1]!==2145.374/* v13.5 曲型副壩前後斷面 */||q0[0][2])fail('左護岸實長／數量 '+JSON.stringify(q0[0]));if(!q0[0][3].length)fail('沒有裁切區');
const r0=await rev();console.log('reversed',r0);if(r0.some(n=>n>0))fail('平面仍有折回 '+r0);
const ex=await pg.evaluate(()=>{const s=286,R=rvAt(state.revs[0],s,rvEDefAt(s));return [R.e,R.eOrig];});console.log('e@286',ex);if(!(ex[1]>0&&Math.abs(ex[0]-ex[1])>0.01))fail('裁切區 e 未修正 '+ex);
const dxf=await pg.evaluate(()=>{const D=makeDXFWriter();rvDxfPlan(D);return 1;}).catch(e=>'ERR '+e.message);if(dxf!==1)fail('護岸 DXF '+dxf);
// 建議 R
const rn=await pg.evaluate(()=>v105RNeed().map(q=>[q.node,+q.r.toFixed(2),q.need]));console.log('needR',JSON.stringify(rn));if(!rn.length)fail('建議 R 沒有列出');
await pg.evaluate(()=>v105ROpen());await pg.waitForTimeout(300);const dlg=await pg.evaluate(()=>!!document.getElementById('v105RDlg'));if(!dlg)fail('建議 R 對話框');
const L0=await pg.evaluate(()=>state.alignment.totalLength);await pg.evaluate(()=>v105RApply());await pg.waitForTimeout(1500);
const ar=await pg.evaluate(()=>[state.alignment.totalLength,state.revs.map(r=>r._warn||''),(state.revs[0]._v105cut||[]).length,state.structs.map(s=>+s.sta.toFixed(2))]);console.log('afterR',JSON.stringify(ar));
await pg.keyboard.press('Control+z');await pg.waitForTimeout(1500);const L1=await pg.evaluate(()=>state.alignment.totalLength);if(Math.abs(L1-L0)>1e-6)fail('建議 R 復原 '+L0+' '+L1);
// 中心線置中：IP 不爆增、控制點精簡、無尖角
await pg.evaluate(()=>{state.rvSel=0;v103CenterOpen();v103CenterApply();});await pg.waitForTimeout(2500);
const c=await pg.evaluate(()=>({ip:state.axisNodes.length,cps:state.revs.map(r=>(r.cps||[]).length),gap:Math.min(...state.revs.flatMap(r=>(r.cps||[]).map((q,i,a)=>i?q.s-a[i-1].s:99)))}));console.log('center',JSON.stringify(c));
if(c.ip>14||c.cps.some(n=>n>40)||c.gap<0.99)/*v10.9：誤差>5cm 處補點，第二輪間距下限 1 m*/fail('置中後 IP／控制點過多 '+JSON.stringify(c));
const r1=await rev();console.log('reversed after center',r1);if(r1.reduce((a,b)=>a+b,0)>3)fail('置中後仍有折回 '+r1);
// 平滑化
const sm=await pg.evaluate(()=>{const rv=state.revs[2],n0=rv.cps.length;v105Smooth(2);return [n0,rv.cps.length];});console.log('smooth',sm);if(sm[1]>sm[0])fail('平滑化 '+sm);
// 塊狀護欄
const bk=await pg.evaluate(()=>{const o=[];[[2,30],[30,60]].forEach(([a,c])=>{state.dns=[];dnAdd('A','blk');const d=state.dns[0];d.s0=a;d.s1=c;d._k=null;rebuildAlignmentAndSections();o.push(v97Checks(d).filter(x=>/淨距/.test(x.t)).map(x=>x.t).join());});return o;});console.log('blk',bk);
if(bk.some(x=>x))fail('塊狀護欄檢核應已取消（v11.9） '+bk);
console.log(errs.length?errs:'noerr');await b.close();})();
