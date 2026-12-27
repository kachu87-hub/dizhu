// v13.3：grav 預設 PC 打底＋背填礫石 → DXF 10186175→10252462、9836173→9901798
// v13.0：縱斷面護岸頂線／基礎底線預設打開（舊專案載入也打開）、平面護岸細節圖層 REV_PLAN_DET → u.tcproj 全圖 DXF 9983161→10186175（兩者都關掉時仍為 9983161；v12.0 算法 9632183→9836173）；數量不變
// v12.4：橫斷面拿掉斜交字、護岸頂寬改 cm（67）→ u.tcproj 全圖 DXF 9985995→10186175（v12.0 算法 9634793→9836173）；數量不變
// v12.2：V121.off／v122Cut62 回歸比對開關——預設開（v12.1 截斷），關掉後 u.tcproj 與 v12.0 完全相同，再打開回到 v12.1；存檔不受影響
const ENV=require('./env.cjs');const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{window.confirm=()=>true;applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(2500);
const q=()=>pg.evaluate(()=>({t:/v1(2\.[2-9]|[3-9]\.\d)/.test(document.title),off:V121.off,n:state.sections.length,rv:[+state.revs[0]._q.lenB.toFixed(3),+state.revs[0]._q.V.toFixed(3)],dxf:buildFullDXF().length,j:JSON.stringify(collectProject().revs||collectProject().rv||'')}));
const a=await q();await pg.evaluate(()=>v122Cut62(false));const c=await q();await pg.evaluate(()=>v122Cut62(true));const d=await q();
console.log(JSON.stringify([a,c,d].map(x=>[x.t,x.off,x.n,x.rv,x.dxf])));
if(!a.t)fail('標題非 v12.2');if(a.off!==0||a.n!==65||a.rv[0]!==416.561||a.dxf!==10864369/* v14.1 曲型副壩翼根 *//* v13.5 曲型副壩前後斷面 */)fail('預設應為 v12.1 截斷');
if(c.n!==63||c.rv[0]!==420.733||c.rv[1]!==2175.514||c.dxf!==10507272/* v14.1 *//* v13.7 區帶＋岸頂線 */)fail('關閉後應等於 v12.0');
if(d.n!==a.n||d.rv.join()!==a.rv.join()||d.dxf!==a.dxf)fail('再打開應回到 v12.1');if(a.j!==c.j)fail('開關不應影響存檔內容');
console.log(errs);await b.close();console.log(errs.length?'FAIL':'noerr');})();
