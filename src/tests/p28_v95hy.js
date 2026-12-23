// v9.5：拿掉 HEC-RAS 讀檔後，保留的原生功能：多重現期剖面清單、不內插斷面、上游邊界坡降；預設結果與 v9.3.1／v9.4 相同
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');const crypto=require('crypto');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1700,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);const W=t=>pg.waitForTimeout(t);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto(ENV.URL);await W(1500);
const h=s=>crypto.createHash('md5').update(s).digest('hex').slice(0,12);
// 1 預設不變（與 v9.4 測試同一組雜湊）
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await W(2500);await pg.evaluate(ENV.G05);await pg.evaluate(()=>v122Cut62(false));await W(1500);   // v12.2：截斷用 v12.0 算法（62 新增 2 斷面另由 p63 測）；v11.9：背填坡改回舊預設再比
const r1=await pg.evaluate(()=>{state.hy.Q=[{s0:null,s1:null,q25:300,q50:400}];hyRun();const R=state.hyRes;return {n:R.nodes.length,W:[25,50].map(k=>R.runs[k].W.map(v=>+v.toFixed(6)).join(',')).join('|'),V:[25,50].map(k=>R.runs[k].V.map(v=>+(+v).toFixed(6)).join(',')).join('|'),sh:JSON.stringify(hySheet().rows),bad:hyBad().length,dxf:buildFullDXF().length,pf:state.hy.pf.map(p=>p.name).join(','),interp:state.hy.interp,src:state.hy.src,hec:typeof hecLoadFiles,h5:typeof hecReadHdf}});
const f1={n:r1.n,W:h(r1.W),V:h(r1.V),sh:h(r1.sh),bad:r1.bad};
if(JSON.stringify(f1)!==JSON.stringify({n:118,W:'c9e618373d42',V:'acfff0ce37fb',sh:'fb9bd9a4c555',bad:16}/* v13.5 曲型副壩前後斷面多一個節點 */))fail('預設結果與 v9.4 不同 '+JSON.stringify(f1));
if(r1.pf!=='Q25,Q50'||r1.interp!==true||r1.src!=='dz')fail('預設剖面／設定 '+JSON.stringify([r1.pf,r1.interp,r1.src]));
if(r1.hec!=='undefined'||r1.h5!=='undefined')fail('HEC 讀檔仍在 '+r1.hec+r1.h5);
// 舊專案（沒有 pf）與 v9.4 存的 HEC 專案（src=hec）讀入後正常
const r1b=await pg.evaluate(()=>{const o=collectProject();delete o.data.hy.pf;delete o.data.hy.interp;o.data.hy.bc={25:{m:'normal',w:null,S:null},50:{m:'normal',w:null,S:null}};applyProject(o,'old.tcproj');const a={pf:state.hy.pf.map(p=>p.k).join(','),bc:Object.keys(state.hy.bc).join(','),Su:state.hy.bc[25].Su,interp:state.hy.interp};
  const o2=collectProject();o2.data.hy.src='hec';o2.data.hec={xs:[{rs:'1'}]};applyProject(o2,'v94hec.tcproj');a.src=state.hy.src;hyRun();a.run=!!state.hyRes;return a});
if(r1b.pf!=='25,50'||r1b.bc!=='25,50'||r1b.Su!==null||r1b.interp!==true||r1b.src!=='dz'||!r1b.run)fail('舊專案正規化 '+JSON.stringify(r1b));
// 2 剖面清單增減、出水高檢核剖面
const r2=await pg.evaluate(()=>{hyAddPf();const n1=state.hy.pf.length,k=state.hy.pf.find(p=>!['25','50'].includes(p.k)).k;state.hy.Q[0]['q'+k]=500;hySet('show',0,k,true);hyRun();const has=!!state.hyRes.runs[k]&&state.hyRes.runs[k].W.some(Number.isFinite);hyDelPf(k);return {n1,n2:state.hy.pf.length,has}});
if(r2.n1!==3||r2.n2!==2||!r2.has)fail('剖面清單 '+JSON.stringify(r2));
// 3 不內插、上游坡降會改變結果；改回後恢復
const r3=await pg.evaluate(()=>{hyRun();const w0=state.hyRes.runs[50].W.slice(),n0=state.hyRes.nodes.length;hySet('g',0,'interp',false);hyRun();const n1=state.hyRes.nodes.length;hySet('g',0,'interp',true);
  hySet('bc','50','Su','0.08');hyRun();const w2=state.hyRes.runs[50].W;const d=Math.max(...w2.map((v,i)=>Math.abs(v-w0[i])).filter(Number.isFinite));hySet('bc','50','Su','');hyRun();const d0=Math.max(...state.hyRes.runs[50].W.map((v,i)=>Math.abs(v-w0[i])).filter(Number.isFinite));return {n0,n1,d,d0}});
if(!(r3.n1<r3.n0)||!(r3.d>1e-4)||!(r3.d0<1e-9))fail('不內插／上游坡降 '+JSON.stringify(r3));
// 4 水力卡片沒有 HEC 匯入區
await pg.evaluate(()=>{setViewMode('2D');const t=document.querySelector('.panel-tab[data-tab="tab-hy"]');t&&t.click();});await W(800);
const ui=await pg.evaluate(()=>({card:!!document.getElementById('hecCard'),txt:/匯入 HEC|HEC-RAS 檔/.test((document.getElementById('hyPanel')||{}).textContent||'')}));if(ui.card||ui.txt)fail('HEC 介面殘留 '+JSON.stringify(ui));
console.log(JSON.stringify({f1,r1b,r2,r3}));console.log(errs.length?errs.join('\n'):'noerr');await b.close();})();
