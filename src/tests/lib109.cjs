// v10.9 起共用：開頁、載專案、狀態簽章（存檔內容去掉時間與鏡頭）
const {chromium}=require('playwright');const fs=require('fs');
exports.HTML=process.env.H||'file:///home/claude/tcv4/DiZhu_v11.5.html';
exports.FX='/home/claude/tests/fixtures/';
exports.open=async(opt={})=>{const b=await chromium.launch();const pg=await b.newPage({viewport:opt.vp||{width:1500,height:950}});const errs=[];
 pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('dialog',d=>{(opt.dlg||[]).push(d.message().slice(0,120));opt.dismiss?d.dismiss():d.accept()});
 await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
 await pg.goto(exports.HTML);await pg.waitForTimeout(1500);
 if(opt.proj){await pg.evaluate(([t,n])=>{applyProject(JSON.parse(t),n)},[fs.readFileSync(opt.proj,'utf8'),opt.proj.split('/').pop()]);await pg.waitForTimeout(opt.wait||3000);}
 return {b,pg,errs,fail:m=>errs.push('FAIL '+m)};};
// 頁內定義簽章函式：存檔資料（不含 savedAt、cam2D、selectedStaIdx），數字取 3 位
exports.defSig=pg=>pg.evaluate(()=>{window.__sig=()=>{const d=collectProject().data;delete d.cam2D;delete d.selectedStaIdx;delete d.ipTableWorldPos;
 return JSON.stringify(d,(k,v)=>typeof v==='number'?+v.toFixed(3):(k&&k[0]==='_'?undefined:v));};
 window.__diff=(a,b)=>{const A=JSON.parse(a),B=JSON.parse(b),o=[];Object.keys(Object.assign({},A,B)).forEach(k=>{const x=JSON.stringify(A[k]),y=JSON.stringify(B[k]);if(x!==y)o.push(k+(Array.isArray(A[k])?`[${(A[k]||[]).length}→${(B[k]||[]).length}]`:''));});return o;};});
