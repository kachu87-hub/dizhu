// v10.1 再檢查 num.js 併入：u.tcproj 在 v10.1（手動改名後）與 v10.2 的斷面、結構物、護岸、排水、報表、總表、DXF 必須完全相同
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const out={};
for(const [k,f] of [['a','/home/claude/tcv4/ref/DiZhu_v10.1.html'],['b','/home/claude/tcv4/DiZhu_v10.2.html']]){
const pg=await b.newPage({viewport:{width:1600,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file://'+f);await pg.waitForTimeout(1200);
await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),fs.readFileSync('/home/claude/u.tcproj','utf8'));await pg.waitForTimeout(2500);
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
const N=x=>(x||'').replace(/匯出：[^"]*?(AM|PM)/g,'').replace(/曲1/g,'固1');Object.keys(A.sheets).forEach(n=>{A.sheets[n]=N(A.sheets[n]);B.sheets[n]=N(B.sheets[n]);if(A.sheets[n]!==B.sheets[n]){D.push('sheet '+n);const a=JSON.parse(A.sheets[n]),bb=JSON.parse(B.sheets[n]||'[]');for(let i=0;i<Math.max(a.length,bb.length);i++){if(JSON.stringify(a[i])!==JSON.stringify(bb[i])){console.log('  ['+n+' row '+i+']\n   A '+JSON.stringify(a[i]).slice(0,300)+'\n   B '+JSON.stringify(bb[i]).slice(0,300));}}}});
console.log('new sheets',Object.keys(B.sheets).filter(n=>!(n in A.sheets)));
if(A.tt!==B.tt){D.push('tt');const a=JSON.parse(A.tt),bb=JSON.parse(B.tt);console.log('tt keys',Object.keys(a));for(const key of Object.keys(a)){if(JSON.stringify(a[key])!==JSON.stringify(bb[key]))console.log(' tt.'+key+'\n  A '+JSON.stringify(a[key]).slice(0,600)+'\n  B '+JSON.stringify(bb[key]).slice(0,600));}}
console.log('dxf',A.dxf,B.dxf,B.dxf-A.dxf);console.log('diff',D);console.log('errs',A.errs,B.errs);
if(D.length)console.log('FAIL 數量與 v10.1 不同 '+D.join(','));if(A.dxf!==B.dxf)console.log('FAIL DXF 長度不同');if(B.errs.length)console.log('FAIL 頁面錯誤');if(!D.length&&A.dxf===B.dxf&&!B.errs.length)console.log('noerr');await b.close();})();
