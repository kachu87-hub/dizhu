// v11.8（116 號）：每座數量格線表、工程數量總表、文字避讓、橫斷面 m²／EL／材料、縱斷點名、詳圖範圍框、文字張／匯入 DXF
const ENV=require('./env.cjs');const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:1000}});pg.on('pageerror',e=>errs.push(e.message));
const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'demo.tcproj')},fs.readFileSync(ENV.DEMO,'utf8'));await pg.waitForTimeout(2500);
const r=await pg.evaluate(()=>{const o={};
  // P1 標準圖格線表
  const st=state.structs[0],S=stStdPrims(st).P;o.hdr=S.some(p=>p.t==='t'&&p.s==='計　算　式'&&p.ly==='STD_QTY');o.grid=S.filter(p=>p.t==='l'&&p.ly==='STD_QTY').length;
  const rv=(state.revs||[])[0];if(rv){const R=rvStdPrims(rv).P;o.rvHdr=R.some(p=>p.t==='t'&&p.s==='計　算　式');}
  // 出圖包
  state.pkg.xs=[{type:'text',title:'施工規範',text:'一、一般規定\n1. 測試文字',on:true},{type:'dxf',title:'匯入圖',prims:v118DxfPrims('0\nSECTION\n2\nENTITIES\n0\nLINE\n8\n0\n10\n0\n20\n0\n11\n100\n21\n50\n0\nTEXT\n8\n0\n10\n5\n20\n5\n40\n2.5\n1\nABC\n0\nLWPOLYLINE\n8\n0\n90\n3\n70\n1\n10\n0\n20\n0\n10\n10\n20\n0\n10\n10\n20\n10\n0\nENDSEC\n0\nEOF\n'),on:true}];
  o.nPr=state.pkg.xs[1].prims.length;
  const R=pkgMake({proj:'測試',pre:'T-'});o.kinds=R.sheets.map(s=>s.kind);o.titles=R.sheets.map(s=>s.title);
  const txt=k=>R.files.filter(f=>R.sheets.some(s=>s.kind===k&&f.name===s.file)).map(f=>f.data).join('\n');
  o.secM2=/挖方：[\d.]+ m²/.test(txt('sec'))||/m\\U\+00B2|m²/.test(txt('sec'));o.secM3=/挖方：[\d.]+m3/.test(txt('sec'));
  o.qty=R.sheets.filter(s=>s.kind==='qty').map(s=>s.title);
  o.note=R.sheets.filter(s=>s.kind==='note').map(s=>s.title);
  o.full=buildFullDXF().length;
  // P3：出圖包各張文字互疊數（同 v118Box 模型）
  window.DXF_PKG=true;let n=0;try{const P=pkgNorm(state.pkg);['sec'].forEach(()=>{lySecSheets(P).forEach(s=>{const T=s.ents.filter(e=>e.t==='TEXT');});});}finally{window.DXF_PKG=false;}
  return o;});
if(!r.hdr||r.grid<6)fail('防砂壩標準圖無格線數量表 '+JSON.stringify([r.hdr,r.grid]));
if(r.rvHdr===false)fail('護岸標準圖無格線數量表');
if(!r.qty.length||!/^工程數量總表/.test(r.qty[0]))fail('最後一張應為工程數量總表 '+r.qty);
if(r.kinds[r.kinds.length-1]!=='qty')fail('總表應在最後');
if(r.nPr!==3)fail('匯入 DXF 圖元數 '+r.nPr);
if(r.note.join()!=='施工規範,匯入圖')fail('文字張／匯入圖 '+r.note);
if(r.kinds[1]!=='note'||r.kinds[2]!=='note')fail('文字張應在圖目錄之後 '+r.kinds.slice(0,4));
if(r.secM3)fail('橫斷面仍標 m3');
// 文字互疊（用 DXF 實際輸出、與避讓相同的字框模型）
const ov=await pg.evaluate(()=>{state.pkg.xs=[];const R=pkgMake({proj:'測試',pre:'T-'});const out={};
  R.sheets.filter(s=>/plan|detail|sec/.test(s.kind)).forEach(s=>{const f=R.files.find(f=>f.name===s.file);const L=f.data.split('\n');const T=[];
    for(let i=0;i+1<L.length;i+=2){if(L[i].trim()==='0'&&L[i+1]==='TEXT'){const g={};let j=i+2;for(;j+1<L.length&&L[j].trim()!=='0';j+=2)(g[L[j].trim()]=g[L[j].trim()]||[]).push(L[j+1]);
      if(/^PKG|^QTY/.test(g['8'][0]))continue;const al=+(g['72']||[0])[0],va=+(g['73']||[0])[0],x=+((al||va)?g['11']:g['10'])[0],y=+((al||va)?g['21']:g['20'])[0];
      T.push(v118Box(x,y,+g['40'][0],g['1'][0].replace(/\\U\+([0-9A-Fa-f]{4})/g,(m,h)=>String.fromCharCode(parseInt(h,16))),{align:['l','c','r'][al],valign:{0:'b',2:'m',3:'t'}[va]||'b',rot:+(g['50']||[0])[0]}));i=j-2;}}
    let n=0;for(let a=0;a<T.length;a++)for(let c=a+1;c<T.length;c++)if(v118Hit(T[a],T[c]))n++;out[s.title]=n;});return out;});
const bad=Object.entries(ov).filter(([k,v])=>v>0);if(bad.length)fail('出圖包文字互疊 '+JSON.stringify(bad));
// 對話框：文字張面板
if(await pg.$('#uimExportBtn'))await pg.click('#uimExportBtn');await pg.click('#btnPkg');await pg.waitForTimeout(300);
const ui=await pg.evaluate(()=>{const d=document.querySelector('#v118Xs');if(!d)return 'none';d.closest('details').open=true;d.querySelector('[data-v118add="eco"]').click();return state.pkg.xs.map(x=>x.title).join()+'|'+document.querySelectorAll('#v118Xs textarea').length;});
if(ui!=='生態友善措施|1')fail('文字張面板 '+ui);
await pg.screenshot({path:ENV.OUT+'p60_pkgdlg.png'});
const sv=await pg.evaluate(()=>{const o=collectProject();state.pkg.xs=[];applyProject(o,'re.tcproj');return (state.pkg.xs||[]).length;});if(sv!==1)fail('文字張未存入專案 '+sv);
console.log(JSON.stringify({qty:r.qty,note:r.note,full:r.full,ov}));
console.log(errs.join('\n')||'noerr');await b.close();})();
