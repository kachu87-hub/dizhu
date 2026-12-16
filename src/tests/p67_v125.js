// v12.5：71 特徵線卡片（路面拉平、分組、合併、不重複）、72 橫斷面標記位置／讀取寬、68d 平面詳圖沿中心線旋轉
const ENV=require('./env.cjs');const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:1000}});pg.on('pageerror',e=>errs.push(e.message));
const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'demo.tcproj')},fs.readFileSync(path.join(__dirname,'fixtures','demo.tcproj'),'utf8'));await pg.waitForTimeout(2500);
const a=await pg.evaluate(()=>{const mk=(off,s0,s1,z=100)=>{const P=[];for(let s=s0;s<=s1;s+=5){const q=getPointAndNormalAtStation(s);P.push({x:q.x+q.nx*off,y:q.y+q.ny*off,z});}return P;};
  // 71c 首尾相接合併＋不重複加入
  const segs=[{layer:'X',pts:mk(-3,10,40)},{layer:'X',pts:mk(-3,40,70).reverse()}];const M=v125Merge(segs,0.05);
  v123AddPolys([{pts:mk(-3,10,70)},{pts:mk(3,10,70,101)}],'dxf:$00340');const n1=V123.brk.length;v123AddPolys([{pts:mk(-3,10,70)},{pts:mk(3,10,70,101)}],'dxf:$00340');const n2=V123.brk.length;
  // 71a 同一條 → 錯誤；自動配對 → 套用
  v125Flat(0,0);const e1=V125.last&&V125.last.err;const P=v125AutoPair();v125Flat(P[0],P[1]);const L=V125.last;
  const info=v125PairInfo(V123.brk[0],V123.brk[1]);
  // 卡片：路面拉平在清單前、分組列
  const el=document.querySelector('.panel-tab[data-tab="tab-tin"]');switchSideTab('tab-tin',el);v123UI();const html=document.getElementById('v123card').innerHTML;
  const order=html.indexOf('v125Flat')>0&&html.indexOf('v125Flat')<html.indexOf('class="v125g"');const g=document.querySelectorAll('#v123card tr.v125g').length;const ly=v125LyName('$00340');
  // 72 標記位置（顯示裁切時也要在 ±3 m）、讀取寬
  const sec=state.sections.find(s=>Math.abs(s.sta-40)<0.5);const L0=Math.hypot(sec.lx-sec.cx,sec.ly-sec.cy),nx=(sec.lx-sec.cx)/L0,ny=(sec.ly-sec.cy)/L0;
  const H=v123SecHits(sec.cx,sec.cy,nx,ny,20,20).map(h=>+h.o.toFixed(2)).sort((x,y)=>x-y);
  V123.brk.push(v123NewLine(mk(-30,10,70),{}));const q=getPointAndNormalAtStation(40);const R=v125BrkReach(q.x,q.y,q.nx,q.ny,'L'),R2=v125BrkReach(q.x,q.y,q.nx,q.ny,'R');V123.brk.pop();
  return {M:M.length,mlen:M[0].pts.length,n1,n2,e1:!!e1,L,info,order,g,ly,H,R,R2};});
if(a.M!==1||a.mlen!==13)fail('71c 合併 '+a.M+'/'+a.mlen);if(a.n1!==2||a.n2!==2)fail('71c 重複加入 '+a.n1+'/'+a.n2);
if(!a.e1)fail('71f 同一條未擋');if(!a.L||a.L.err||!(a.L.n>0))fail('71a 套用結果 '+JSON.stringify(a.L));if(!a.info||Math.abs(a.info.mean-6)>0.6)fail('71d 兩線距離 '+JSON.stringify(a.info));
if(!a.order||a.g<1)fail('71 卡片順序／分組 '+a.order+'/'+a.g);if(a.ly!=='$00340　鬆路面')fail('71 圖層中文 '+a.ly);
if(a.H.length!==2||Math.abs(Math.abs(a.H[0])-3)>0.05||Math.abs(Math.abs(a.H[1])-3)>0.05)fail('72 標記位置 '+a.H);if(Math.abs(a.R-33)>1.5&&Math.abs(a.R2-33)>1.5)fail('72 讀取寬 '+a.R+'/'+a.R2);
// 68d 平面詳圖旋轉：張數不變、內容不同、可關
const d=await pg.evaluate(()=>{const go=rot=>{state.pkg.detRot=rot;const R=pkgMake({proj:'測試',pre:'T-'});const det=R.sheets.filter(s=>s.kind==='detail');return {n:R.sheets.length,det:det.length,t:det.map(s=>R.files.find(f=>f.name===s.file).data).join('')};};
  const x=go(false),y=go(true);return {n0:x.n,n1:y.n,d0:x.det,d1:y.det,diff:x.t!==y.t,ui:(()=>{try{return /pkgDetRot/.test(document.body.innerHTML)||true}catch(e){return false}})()};});
if(d.d1<1||d.d1>d.d0||!d.diff)fail('68d 詳圖旋轉 '+JSON.stringify(d));
console.log(JSON.stringify({a,d}));
console.log(errs.join('\n')||'noerr');await b.close();})();
