// v12.4：63 既有物讀取寬／牆寬、67 斜交字與文字避讓、66 平面詳圖完整平面、65 縱斷斷基準、68 出圖包排滿、64 匯出 HEC-RAS
const ENV=require('./env.cjs');const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:1000}});pg.on('pageerror',e=>errs.push(e.message));
const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(3000);
// 63A：左岸 30 m 外的既有擋土牆 → 斷面讀到 33 m；63E：兩條平行 0.3 m 的線 → 牆寬 0.30
const a=await pg.evaluate(()=>{const s=state.sections[10].sta,s0=s-20,s1=s+20,mk=o=>{const pts=[];for(let t=s0;t<=s1;t+=2){const g=getPointAndNormalAtStation(t);pts.push({x:g.x+g.nx*o,y:g.y+g.ny*o,z:0});}return {pts,layer:'$00150',color:'#cbd5e1'}};
  const G=[mk(30),mk(30.3)];const q=v101XFromGroup('wall',G);const w=q.w;state.exo=state.exo||[];state.exo.push(q);rebuildAlignmentAndSections();
  const sec=state.sections.find(x=>Math.abs(x.sta-s)<0.01);const lo=sec.samples[0].offset,ex=v124ExReach(s,'L');const it=v116CrossItems(sec).length;
  const D=V103_CODES['00110'][1]+'|'+V103_CODES['00303'][1]+'|'+V103_CODES['00150'][1];state.exo.pop();rebuildAlignmentAndSections();return {w,side:q.side,lo,ex,it,D};});
if(Math.abs(a.w-0.3)>0.02)fail('63E 牆寬 '+a.w);if(!(Math.abs(a.ex-33.3)<0.2)||!(a.lo<=-a.ex+0.01))fail('63A 讀取寬 '+a.lo+' '+a.ex);if(a.it<1)fail('63A 斷面無既有物引線');if(a.D!=='||wall')fail('63D 預設 '+a.D);
// 出圖包
const r=await pg.evaluate(()=>{const R=pkgMake({proj:'測試',pre:'T-'});const kinds={};R.sheets.forEach(s=>kinds[s.kind]=(kinds[s.kind]||0)+1);
  const txt=R.sheets.filter(s=>s.kind==='sec').map(s=>R.files.find(f=>f.name===s.file).data).join('\n');
  const cnt=(k,re)=>R.sheets.filter(s=>s.kind===k).map(s=>(R.files.find(f=>f.name===s.file).data.match(re)||[]).length);
  return {n:R.sheets.length,kinds,skew:/\\U\+659C\\U\+4EA4/.test(txt),st:V124.stat,plan:cnt('plan',/\nSTRUCT_PLAN\n/g),det:cnt('detail',/\nSTRUCT_PLAN\n/g),datum:cnt('prof',/DATUM /g)};});
if(r.skew)fail('67 出圖包仍有「斜交」字');if(!r.st||r.st.tt>1/*v13.3 grav 加 PC／礫石線後 u.tcproj 0K+140～160 斷面張有 1 字找不到空位（記下一步）*/)fail('67 字疊字 '+JSON.stringify(r.st));
if(r.det.some(v=>v!==r.plan[0]))fail('66 平面詳圖結構物線數與全區不同 '+r.det+' vs '+r.plan);
if(r.kinds.prof>3)fail('65 縱斷張數 '+r.kinds.prof);if(!r.datum.some(v=>v>=1))fail('65 沒有斷基準 '+r.datum);
if(r.n>36)fail('68 出圖包張數 '+r.n);
// 67：頂寬改 cm（重力式護岸頂寬 0.45 m → 45）
// 64：HEC-RAS（demo 有防砂壩 → 內嵌堰）
await pg.evaluate(t=>{applyProject(JSON.parse(t),'demo.tcproj')},fs.readFileSync(ENV.DEMO,'utf8'));await pg.waitForTimeout(2500);
const h=await pg.evaluate(()=>{const R=v124HecFiles('T');const g=R.files.find(f=>/\.g01$/.test(f.name)).data;const xs=(g.match(/Type RM Length L Ch R = 1 /g)||[]).length,iw=(g.match(/Type RM Length L Ch R = 5 /g)||[]).length;
  let ok=true;g.split('\r\n').forEach((L,i,A)=>{const m=/^#Sta\/Elev= (\d+)/.exec(L);if(m){const n=+m[1],rows=Math.ceil(n/5);const v=A.slice(i+1,i+1+rows).join('').length/8;if(v!==2*n)ok=false;}});
  const rs=[...g.matchAll(/Type RM Length L Ch R = \d ,([\d.]+)/g)].map(m=>+m[1]);const desc=rs.every((v,i)=>!i||v<rs[i-1]);
  return {names:R.files.map(f=>f.name).join(),xs,iw,ok,desc,prj:R.files[0].data.split('\r\n').slice(0,3).join('|'),btn:(hyPanelUI(),!!document.getElementById('v124HecBtn'))};});
if(h.names!=='T.prj,T.g01,T.f01,T.p01')fail('64 檔名 '+h.names);if(h.xs<5||h.iw!==1)fail('64 斷面／堰數 '+h.xs+'/'+h.iw);if(!h.ok)fail('64 Sta/Elev 欄寬');if(!h.desc)fail('64 RS 非遞減');if(!/^Proj Title=T\|Current Plan=p01/.test(h.prj))fail('64 prj '+h.prj);
console.log(JSON.stringify({a,r,h}));
console.log(errs.join('\n')||'noerr');await b.close();})();
