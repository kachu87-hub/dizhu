// v10.5：v10.5 關閉第 27 項自交裁切（V105.off）後須與 v10.4 完全相同；裁切後的差異另由 p42_v105 檢查
const ENV=require('./env.cjs');
// v10.4：改比對 v10.3（交付版）與 v10.4，u.tcproj 不含新型式，所有數字必須完全相同
// v10.1 再檢查 num.js 併入：u.tcproj 在 v10.1（手動改名後）與 v10.2 的斷面、結構物、護岸、排水、報表、總表、DXF 必須完全相同
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const out={};
for(const [k,f] of [['a',ENV.REF+'DiZhu_v10.4.html'],['b',ENV.HTML_FILE]]){
const pg=await b.newPage({viewport:{width:1600,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));localStorage.setItem('dizhu.v135','0')/* v13.5 關閉後與舊版比（前後斷面等差異由 p79、p71 測） */}catch(e){}});
await pg.goto('file://'+f);await pg.waitForTimeout(1200);if(k==='b')await pg.evaluate(()=>{V105.off=1;V121.off=1;});/* v12.2：62 截斷改回 v12.0 算法再與舊版比（差異由 p63 測） */
await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(2500);
if(k==='b'){await pg.evaluate(ENV.G05);await pg.evaluate(ENV.V133);await pg.waitForTimeout(1500);}   // v13.3：PC／礫石／標準圖斷面關閉   // v11.9：背填坡改回舊預設再比
if(k==='b')await pg.evaluate(()=>{state.structs.forEach(s=>{if(v114On(s)){state.structSel=state.structs.indexOf(s);v114SetWg(false);}});});   // v11.4：原圖型式壩翼切回原工具後與舊版比對（壩翼差異另由 p56 檢查）
if(k==='b')await pg.evaluate(()=>{state.v112={sedOff:Object.fromEntries(state.structs.map(s=>[s.id,true]))};v112SedReset();rebuildAlignmentAndSections();});   // v11.2：淤砂區關閉後與舊版比對（淤砂區差異另由 p54 檢查）
if(k==='a')await pg.evaluate(()=>{state.structs.forEach(s=>{if(s.name==='固床工1')s.name='曲型副壩1';});rebuildAlignmentAndSections();});
out[k]=await pg.evaluate(()=>{const r=v=>typeof v==='number'?Math.round(v*1000)/1000:v;const o={};
 o.secs=state.sections.map(s=>[r(s.sta),r(s.desCenterZ),r(s.cutArea||s.cut||0),r(s.fillArea||s.fill||0)]);
 o.st=state.structs.map(s=>[s.name,JSON.stringify(s._q||{},(k,v)=>r(v))]);
 o.rv=state.revs.map(v=>JSON.stringify(v._q||{},(k,x)=>r(x)));
 o.dn=(state.dns||[]).map(d=>JSON.stringify(d._q||{},(k,x)=>r(x)));
 const B=stQtyBook();o.sheets={};B.sheets.forEach(s=>{o.sheets[s.name]=JSON.stringify(s.rows,(k,v)=>r(v))});
 o.tt=(typeof ttBuild==='function')?JSON.stringify(ttBuild(),(k,v)=>r(v)):'';
 o.dxf=buildFullDXF().length;o.hud=document.getElementById('status-bar')?'' :'';
 return o;});out[k].errs=errs;await pg.close();}
const A=out.a,B=out.b,D=[];
const cmp=(n,x,y)=>{if(JSON.stringify(x)!==JSON.stringify(y))D.push(n)};
cmp('secs',A.secs,B.secs);A.st.forEach((s,i)=>{cmp('st '+s[0],s,B.st[i]);if(JSON.stringify(s)!==JSON.stringify(B.st[i])){const a=JSON.parse(s[1]),c=JSON.parse(B.st[i][1]);Object.keys(Object.assign({},a,c)).forEach(k=>{if(JSON.stringify(a[k])!==JSON.stringify(c[k]))console.log(' st.'+k,JSON.stringify(a[k]).slice(0,200),'=>',JSON.stringify(c[k]).slice(0,200))})}});A.rv.forEach((s,i)=>cmp('rv'+i,s,B.rv[i]));A.dn.forEach((s,i)=>cmp('dn'+i,s,B.dn[i]));
const N=x=>(x||'').replace(/匯出：[^"]*?(AM|PM)/g,'').replace(/曲1/g,'固1');Object.keys(A.sheets).filter(n=>!/^擋土牆(穩定|逐樁檢核)$/.test(n)/* v11.0：護岸預設不計被動土壓（使用者 12-08 決定），這兩張表與 v10.4 不同是預期 */).forEach(n=>{A.sheets[n]=N(A.sheets[n]);B.sheets[n]=N(B.sheets[n]);if(A.sheets[n]!==B.sheets[n]){D.push('sheet '+n);const a=JSON.parse(A.sheets[n]),bb=JSON.parse(B.sheets[n]||'[]');for(let i=0;i<Math.max(a.length,bb.length);i++){if(JSON.stringify(a[i])!==JSON.stringify(bb[i])){console.log('  ['+n+' row '+i+']\n   A '+String(JSON.stringify(a[i])).slice(0,300)+'\n   B '+String(JSON.stringify(bb[i])).slice(0,300));}}}});
console.log('new sheets',Object.keys(B.sheets).filter(n=>!(n in A.sheets)));
if(A.tt!==B.tt){D.push('tt');const a=JSON.parse(A.tt),bb=JSON.parse(B.tt);console.log('tt keys',Object.keys(a));for(const key of Object.keys(a)){if(JSON.stringify(a[key])!==JSON.stringify(bb[key]))console.log(' tt.'+key+'\n  A '+JSON.stringify(a[key]).slice(0,600)+'\n  B '+JSON.stringify(bb[key]).slice(0,600));}}
console.log('dxf',A.dxf,B.dxf,B.dxf-A.dxf);console.log('diff',D);console.log('errs',A.errs,B.errs);
if(D.length)console.log('FAIL 數量與 v10.1 不同 '+D.join(','));const DX=461788;/*v13.7 橫斷區帶 SEC_BAND＋縱斷岸頂線 PROF_BANK +250778*//*v13.0 縱斷護岸頂／基礎底線預設開、平面護岸細節 +204,000*//*v11.8 出圖：縱斷點名、文字避讓等 +9630；v12.4 拿掉斜交字、頂寬改 cm → +7020*/if(B.dxf-A.dxf!==DX)console.log('FAIL DXF 長度不同');if(B.errs.length)console.log('FAIL 頁面錯誤');if(!D.length&&B.dxf-A.dxf===DX&&!B.errs.length)console.log('noerr');await b.close();})();
