// v9.8：原工具彙整第 4 批（崁石、雪山坑固床工、既有損壞防砂壩修復、靜水池、魚道＝固床工型式；生態槽框、護坡蜂巢格框乾砌石＝沿線護岸）＋3D
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');const OUT=ENV.OUT+'prev/shots/';try{fs.mkdirSync(OUT,{recursive:true});}catch(e){}
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:950}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());
pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text().slice(0,200));});
const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.v144still','0');localStorage.setItem('dizhu.v144fw','0');}catch(e){}});/* v14.4：比對原工具數字，關掉 116 靜水池不做牆、117 魚道轉附掛工 */
await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(3000);
const K=['cst','gcg','dsr','still','fw','stf'],F=['eco','hp'];
const R=await pg.evaluate(([K,F])=>{const o={},A=state.alignment,a=A.startSta||0,T=performance.now();
 o.reg=K.map(k=>SLT_ORDER.includes(k)&&!!TCO_S[k]&&!!SLT_VIEW[k]).concat(F.map(k=>DN_ORDER.includes(k)&&!!DN2[k].fac&&V97.fac.includes(k)));
 state.structs=[];K.forEach((k,i)=>{stAdd(a+40+i*45,'sill');sltSetType(k);const s=state.structs[state.structSel];o.fit=(o.fit||[]).concat(JSON.stringify(s.sp));s.sp={};sltSync(s);});rebuildAlignmentAndSections();
 o.st=state.structs.map(s=>{const q=stQty(s),V=sltViews(s),P=stStdPrims(s).P,S=sltRun(s,true).L.S;return {k:s.sty,n:s.name,rows:q.rows.map(r=>[r.it.slice(0,22),r.u,+(+r.v).toFixed(3)]),ex:+(+q.ex).toFixed(3),V:[V.plan.length,V.sect.length,V.elev.length],P:P.length,S:S.length,e:SLT[s.sty].env(sltRun(s).P,s.sp),chk:sltRun(s).checks.map(c=>c.ok)};});
 // 參數改變（河寬、牆長、斜率）
 const s0=state.structs[0];s0.sp=Object.assign({},s0.sp,{p_W:1000});sltSync(s0);o.cstW=+stQty(s0).rows[0].v.toFixed(3);o.cstEnvW=+s0.p.w.toFixed(2);
 const s3=state.structs[3];s3.sp=Object.assign({},s3.sp,{p_w16:2});o.stillR16=stQty(s3).rows.find(r=>/ø16 @/.test(r.it)).v;
 // 沿線護岸
 state.dns=[];F.forEach((k,i)=>{dnAdd('A',k);const d=state.dns[state.dns.length-1];Object.assign(d,{s0:a+20+i*40,s1:a+30+i*40,side:'L',e:8});d._k=null;});rebuildAlignmentAndSections();
 o.fac=state.dns.map(d=>({t:d.type,n:d.name,L:dnLen(d),rows:dnRows(d).map(r=>[r.it.slice(0,16),r.u,+(+r.v).toFixed(4)]),std:dn2StdPrims(d).P.length,sec:dnSec(d).polys.length,chk:v97Checks(d).length}));
 o.tt=[...new Set(ttWorks(true).map(w=>w.cat))];o.cat=catItems().filter(it=>['sl:cst','sl:gcg','sl:dsr','sl:still','sl:fw','dn:eco','dn:hp'].includes(it.id)).map(it=>it.id+':'+it.g);
 const J=JSON.parse(JSON.stringify(stClean()));o.rt=J.map(x=>x.sty);o.ms=Math.round(performance.now()-T);
 return o;},[K,F]);
console.log(JSON.stringify(R).slice(0,6000));
if(!R.reg.every(x=>x))fail('reg '+R.reg);
const row=(k,re)=>{const s=R.st.find(x=>x.k===k);const x=s&&s.rows.find(r=>re.test(r[0]));if(!x)fail('row '+k+' '+re);return x?x[2]:NaN;};
const near=(a,b,t)=>Math.abs(a-b)<=(t||0.005);
// 崁石：同原圖案例（W 800）
if(!near(row('cst',/280kg\/cm²混凝土（牆身）/),18.652,0.002))fail('cst conc');if(!near(row('cst',/逆坡段塊石/),26.381,0.002))fail('cst rock');
// 雪山坑：280 混凝土 115.275、植筋 22 孔
/* v12.2 補：v11.4 起壩翼改防砂壩引擎另列（44 號），壩身 280 混凝土 115.275→73.527（壩翼 119.363 另列） */if(!near(row('gcg',/^280混凝土/),73.527,0.002))fail('gcg conc');if(row('gcg',/^植筋/)!==22)fail('gcg dowel');
// 防砂壩修復：140.256、植筋 638
if(!near(row('dsr',/^280混凝土/),140.256,0.002))fail('dsr conc');if(row('dsr',/^植筋/)!==638)fail('dsr dowel');
// 雪山坑階梯式：417.752、植筋 282
if(!near(row('stf',/^280混凝土/),417.752,0.002))fail('stf conc');if(row('stf',/^植筋/)!==282)fail('stf dowel');
// 靜水池：同原工具
if(!near(row('still',/塊石緊密排列（面積）/),53.44))fail('still area');if(!near(row('still',/護岸混凝土/),39.66))fail('still conc');if(!near(row('still',/ø16 @/),281.08))fail('still r16');if(row('still',/ø16 支數/)!==26)fail('still n16');
if(!near(R.stillR16,26*6.93*2,0.05))fail('still w16 '+R.stillR16);
// 魚道：第二階 40.708 m³、消能檻 19 座、植筋合計 6×19
if(!near(row('fw',/第二階 280/),40.708,0.002))fail('fw conc');if(row('fw',/消能檻 座數/)!==19)fail('fw baf');if(row('fw',/消能檻 合計 植筋/)!==114)fail('fw dowel');if(R.st.find(x=>x.k==='fw').rows.some(r=>/^魚道本體/.test(r[0])))fail('fw dup');
R.st.forEach(s=>{if(s.V.some(n=>n<1))fail('views '+s.k+' '+s.V);if(s.P<200)fail('std '+s.k+' '+s.P);if(s.S<5)fail('solids '+s.k+' '+s.S);if(!(s.e.w>0&&s.e.h3>0&&s.e.d1>0))fail('env '+s.k);
 s.rows.forEach(r=>{if(/^(支|片|個|孔|座)$/.test(r[1])&&!Number.isInteger(r[2]))fail('int '+s.k+' '+r[0]);if(/^結構物開挖/.test(r[0])&&s.k!=='stf')fail('envex '+s.k);/* v14.0 105：stf 補結構物開挖 */});});
if(!(R.cstW>18.652))fail('cst W');if(!(R.cstEnvW>10.2&&R.cstEnvW<10.9&&R.st[0].e.w>8.2&&R.st[0].e.w<8.9))fail('cst envW '+R.cstEnvW+' '+R.st[0].e.w);
// 生態槽框 10 m：基礎板 4 片、魚巢 32、植生 16、蓋板 8；混凝土 1.4689 m³/m
const fr=(t,re)=>{const d=R.fac.find(x=>x.t===t);const x=d&&d.rows.find(r=>re.test(r[0]));if(!x)fail('frow '+t+' '+re);return x?x[2]:NaN;};
if(fr('eco',/基礎板/)!==4||fr('eco',/魚巢/)!==32||fr('eco',/植生預鑄/)!==16||fr('eco',/蓋板/)!==8)fail('eco cnt');if(!near(fr('eco',/混凝土/),14.689,0.005))fail('eco conc');
// 護坡 10 m：乾砌石 (2.0+0.6)×√3.25×10＝46.87、格框 54.08、錨釘 ceil(2×5.408×10)＝109
if(!near(fr('hp',/乾砌石/),46.872,0.01))fail('hp stone '+fr('hp',/乾砌石/));if(!near(fr('hp',/蜂巢格框/),54.083,0.01))fail('hp cell');if(fr('hp',/^錨釘 ø/)!==109)fail('hp anc');
R.fac.forEach(d=>{if(d.std<150)fail('fstd '+d.t);if(d.sec<2)fail('fsec '+d.t);if(d.chk!==0)fail('fchk '+d.t)/* v12.2 補：v11.9 起安定檢核只留壩與擋土牆（53 號），沿線護岸不再有檢核 */;if(!/\d$/.test(d.n)||/undefined/.test(d.n))fail('name '+d.n);});
['靜水池','魚道','防砂壩修復','護岸／護坡（沿線設施）'].forEach(c=>{if(!R.tt.includes(c))fail('tt '+c);});
if(R.cat.length!==7)fail('cat '+R.cat);/* v14.4：本測試關掉 117（dizhu.v144fw=0），名冊仍有舊 sl:fw */
if(R.rt.join()!==K.join())fail('rt '+R.rt);
// 3D
await pg.evaluate(()=>setViewMode('3D'));await pg.waitForTimeout(3000);
const T3=await pg.evaluate(()=>{const m=V3D.mesh;return {mode:V3D.mode,st:m.stat.st,txt:document.getElementById('v3dStat').textContent,dn:m.x95&&m.x95.dn?m.x95.dn.cnt:0};});
console.log(JSON.stringify(T3));if(T3.mode!=='gl')fail('mode');if(!(T3.st>=6))fail('3d st '+T3.st);if(!/沿線護岸 2 處/.test(T3.txt))fail('stat '+T3.txt);
const focus=async(name,fn,z)=>{await pg.evaluate(([f,z])=>{const w=eval(f);state.cam3D.t=w;state.cam3D.zoom=z;state.cam3D.yaw=2.3;state.cam3D.pitch=0.55;requestRedraw();},[fn,z]);await pg.waitForTimeout(900);await pg.screenshot({path:OUT+name});};
for (let i=0;i<6;i++) await focus('v98_'+K[i]+'.png',`(()=>{const s=state.structs[${i}],p=stPlace(s),w=stWorld(s,${K[i]==='fw'?12:1},${K[i]==='fw'?4.5:0});return [w[0],w[1],p.zS];})()`,K[i]==='gcg'||K[i]==='dsr'?7:10);
for (let i=0;i<2;i++) await focus('v98_'+F[i]+'.png',`(()=>{const d=state.dns[${i}],s=(d.s0+d.s1)/2,q=dnAt(d,s);return [q.x,q.y,q.zi+1];})()`,12);
// 2D：平面、標準圖、DXF
await pg.evaluate(()=>setViewMode('PLAN'));await pg.waitForTimeout(500);
const d1=await pg.evaluate(()=>{const s=buildFullDXF(),U=t=>t.split('').map(c=>'\\U+'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')).join('');return [s.length,s.includes(U('崁石')),s.includes(U('靜水池')),s.includes(U('魚道')),s.includes(U('生態槽框'))];}),d2=await pg.evaluate(()=>buildFullDXF().length);
console.log('dxf',JSON.stringify(d1),d2);if(d1[0]!==d2)fail('dxf stable');if(d1.slice(1).some(x=>!x))fail('dxf std '+d1);
if(errs.length)console.log(errs.join('\n'));else console.log('noerr');
await b.close();})();
