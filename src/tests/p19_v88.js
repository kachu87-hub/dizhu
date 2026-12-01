const {chromium}=require('playwright');
// v8.8：首次體驗與版面遮擋
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1366,height:768}});pg.on('dialog',d=>d.accept());
const errs=[];pg.on('pageerror',e=>errs.push(e.message));const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
// A3：字型延遲 3 秒，工具列高度從第一個畫面起就不變
await pg.route(/fonts\.(googleapis|gstatic)\.com/,async r=>{await new Promise(z=>setTimeout(z,3000));try{await r.continue()}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.1.html',{waitUntil:'commit'});
const hs=[];for(let i=0;i<14;i++){hs.push(await pg.evaluate(()=>{const r=document.querySelector('.top-ribbon');return r?Math.round(r.getBoundingClientRect().height):0}).catch(()=>0));await pg.waitForTimeout(250);}
const hv=hs.filter(h=>h>0);if(!hv.length||Math.max(...hv)-Math.min(...hv)>2)fail('ribbon jump '+hs.join(','));
await pg.waitForTimeout(1500);
// A1：提示框有按鈕；載入示範後立即隱藏
const h1=await pg.evaluate(()=>{const e=document.getElementById('dzStartHint');return {d:getComputedStyle(e).display,n:e.querySelectorAll('button').length,t:e.textContent}});
if(h1.d!=='block'||h1.n!==3||/圖層\/等高線/.test(h1.t))fail('hint '+JSON.stringify(h1));
const h2=await pg.evaluate(()=>{document.getElementById('v88Demo').click();return getComputedStyle(document.getElementById('dzStartHint')).display});
if(h2!=='none')fail('hint not hidden '+h2);
await pg.waitForTimeout(1200);
// B1：IP 表預設收合成小標籤
const ip=await pg.evaluate(()=>{const c=document.getElementById('v88IpChip');return {chip:c&&getComputedStyle(c).display,rect:state.ipTableScreenRect}});
if(ip.chip!=='flex'||ip.rect)fail('ip dock '+JSON.stringify(ip));
await pg.click('#v88IpChip');await pg.waitForTimeout(500);
const ip2=await pg.evaluate(()=>{const r=state.ipTableScreenRect,s=v88Safe(),c=document.getElementById('v88IpChip').getBoundingClientRect(),cv=cadCanvas.getBoundingClientRect();return {r,t:s.t,cb:c.bottom-cv.top}});
if(!ip2.r||ip2.r.y<ip2.t||ip2.r.y<ip2.cb-1||ip2.r.x>40)fail('ip open '+JSON.stringify(ip2));
await pg.click('#v88IpChip');await pg.waitForTimeout(300);if(await pg.evaluate(()=>!!state.ipTableScreenRect))fail('ip collapse');
// 縱斷：第一次進入自動全圖，EP 不在右側按鈕欄下；前後標籤合併
await pg.evaluate(()=>stAdd(80));await pg.waitForTimeout(600);
await pg.evaluate(()=>setViewMode('PROFILE'));await pg.waitForTimeout(1200);
const pf=await pg.evaluate(()=>{const P=state.profileView,c=state.cams.PROFILE,T=state.textScale,s=v88Safe(),cw=cadCanvas.getBoundingClientRect().width;const ep=((P.padL+P.graphW)*c.k+c.tx)*T;const i=state.sections.findIndex(x=>x.side==='pre');return {k:c.k,ep,lim:cw-s.r,pair:i>=0?[v88Pair(state.sections,i),v88Pair(state.sections,i+1),v88PairLab(state.sections[i])]:null}});
if(!(pf.k<1)||pf.ep>pf.lim)fail('profile fit '+JSON.stringify(pf));
if(!pf.pair||pf.pair[0]!=='pre'||pf.pair[1]!=='post'||/[前後]/.test(pf.pair[2])||!/0K\+080/.test(pf.pair[2]))fail('pair '+JSON.stringify(pf.pair));
// 橫斷矩陣：最右格不進右側按鈕欄
await pg.evaluate(()=>{setViewMode('CROSS');setCrossDisplayMode('GRID');});await pg.waitForTimeout(800);
const gx=await pg.evaluate(()=>{const C=state._xcells||[],T=state.textScale,s=v88Safe(),cw=cadCanvas.getBoundingClientRect().width,k=state.cams.CROSS;return {r:Math.max(...C.map(c=>((c.x+c.w)*k.k+k.tx)*T)),lim:cw-s.r,n:C.length}});
if(!gx.n||gx.r>gx.lim+1)fail('grid '+JSON.stringify(gx));
// 橫斷單樁（防砂壩）：整張圖在安全區內
await pg.evaluate(()=>{setCrossDisplayMode('SINGLE');selectStationIndex(state.sections.findIndex(s=>Math.abs(s.sta-80)<0.05));});await pg.waitForTimeout(1200);
const sx=await pg.evaluate(()=>{const b=state.v88XBox,c=state.cams.CROSS,T=state.textScale,s=v88Safe(),r=cadCanvas.getBoundingClientRect();if(!b)return null;const X=v=>(v*c.k+c.tx)*T,Y=v=>(v*c.k+c.ty)*T;return {l:X(b.x),r:X(b.x+b.w),t:Y(b.y),b:Y(b.y+b.h),W:r.width-s.r,H:r.height-s.b,T0:s.t,k:c.k}});
if(!sx||sx.l<0||sx.r>sx.W+1||sx.t<sx.T0-1||sx.b>sx.H+1)fail('single '+JSON.stringify(sx));
// 檢核清單：SVG 圖示、跳縱斷置中
await pg.evaluate(()=>{setViewMode('2D');chkToggle(true);});await pg.waitForTimeout(600);
const ck=await pg.evaluate(()=>{const p=document.getElementById('chkPanel');return {txt:/[✕↻➜✗ℹ]/.test(p.textContent),ic:p.querySelectorAll('.v88-i').length,vw:p.querySelectorAll('.chk-vw button').length,i:CHK.items.findIndex(x=>x.go&&Number.isFinite(x.go.sta))}});
if(ck.txt||ck.ic<4||ck.vw<3||ck.i<0)fail('chk '+JSON.stringify(ck));
if(ck.i>=0){await pg.evaluate(i=>v88ChkView(i,'PROFILE'),ck.i);await pg.waitForTimeout(900);
 const cc=await pg.evaluate(i=>{const x=CHK.items[i],P=state.profileView,c=state.cams.PROFILE,T=state.textScale,s=v88Safe(),cw=cadCanvas.getBoundingClientRect().width;const bx=P.padL+(x.go.sta-P.minSta)/(P.maxSta-P.minSta)*P.graphW;return {v:state.viewMode,x:(bx*c.k+c.tx)*T,mid:(cw-s.r)/2}},ck.i);
 if(cc.v!=='PROFILE'||Math.abs(cc.x-cc.mid)>3)fail('chk profile '+JSON.stringify(cc));
 await pg.evaluate(i=>v88ChkView(i,'CROSS'),ck.i);await pg.waitForTimeout(600);
 const xc=await pg.evaluate(i=>({v:state.viewMode,m:state.crossDisplayMode,s:state.sections[state.selectedStaIdx].sta,t:CHK.items[i].go.sta}),ck.i);
 if(xc.v!=='CROSS'||xc.m!=='SINGLE'||Math.abs(xc.s-xc.t)>0.05)fail('chk cross '+JSON.stringify(xc));}
// 水力刪除鈕
await pg.evaluate(()=>{setViewMode('2D');const t=document.querySelector('.panel-tab[data-tab="tab-hy"]');t&&t.click();});await pg.waitForTimeout(600);
const hy=await pg.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>/hyDel/.test(b.getAttribute('onclick')||'')).map(b=>[b.textContent.trim(),!!b.querySelector('.v88-i')]));
if(!hy.length||hy.some(h=>h[0]!==''||!h[1]))fail('hy del '+JSON.stringify(hy));
console.log(JSON.stringify({hs,pf,gx,sx}));
console.log(errs.length?errs.join('\n'):'noerr');await b.close();})();
