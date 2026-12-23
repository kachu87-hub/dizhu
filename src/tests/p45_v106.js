// v12.2：62 曲型副壩依護岸實際位置截斷 → u.tcproj 左岸護岸1 實長 420.733→416.561、數量 2158.361→2136.958
// v10.6：木排樁擋土牆 lwp、木構擋土柵 wcf 安定檢核；手算比對、設計條件連動、u.tcproj 數量不變
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1500,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto(ENV.URL);await pg.waitForTimeout(1500);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(3000);
const q0=await pg.evaluate(()=>state.revs.map(r=>[+r._q.lenB.toFixed(3),+r._q.V.toFixed(3)]));if(q0[0][0]!==416.561||q0[0][1]!==2145.374/* v13.5 曲型副壩前後斷面 */)fail('u.tcproj 數量變了 '+JSON.stringify(q0[0]));
// 手算：H=1,D=1,s=b=1（be=min(1,3)=1）, Ka=1/3, Kp=3, g=1.8, q=0 → Ma=∫0..2 Ka g z(2-z)=Ka g*4/3, Mp=∫1..2 Kp g(z-1)(2-z)=Kp g/6 → FS=Kp/8/Ka=1.125
const h=await pg.evaluate(()=>{const r=v106Pile(1,1,1,1,1.8,1/3,3,0);return [r.FS,r.Mmax];});console.log('hand',h);if(Math.abs(h[0]-1.125)>0.005)fail('FS 手算 '+h);
// 彎矩：M(z) 最大在 V=0：Ka g z²/2 = Kp g (z-1)²/2 → z=1/(1-1/3)=1.5 → M=Ka g z³/6 - Kp g (z-1)³/6 =0.3375-0.1125=0.225（t·m）
if(Math.abs(h[1]-0.225)>0.003)fail('Mmax 手算 '+h);
const r=await pg.evaluate(()=>{const o={};['lwp','wcf'].forEach(t=>{state.dns=[];dnAdd('A',t);const d=state.dns[0];d.s0=10;d.s1=30;d._k=null;state.dnSel=0;dnPanelUI();
  o[t]={c:v97Checks(d).map(x=>(x.ok?'✓':'⚠')+x.t),ui:(document.getElementById('v97Chk')||{}).textContent||'',sel:!!document.getElementById('v106Env')};
  const f0=v106Calc(d).cs[0].FS;d.p=Object.assign({},d.p||{},{emb:(dn2P(d).emb)*2});d._k=null;o[t].fs2=[f0,v106Calc(d).cs[0].FS];
  dcSet('phi',35);o[t].phi=v106Calc(d).cs[0].FS;dcSet('phi','');
  v106Env('road');const qa=v106Calc(d).cs[0].q;v106Env('stream');o[t].q=[qa,v106Calc(d).cs[0].q];});return o;});
console.log(JSON.stringify(r,null,1));
['lwp','wcf'].forEach(t=>{const x=r[t];if(x.c.filter(s=>/抗轉倒|彎曲/.test(s)).length!==6)fail(t+' 檢核列數');if(!x.sel||!/安定檢核/.test(x.ui)||!/ⓘ 條件/.test(x.ui))fail(t+' 卡片');if(!(x.fs2[1]>x.fs2[0]))fail(t+' 加深貫入 FS 未增 '+x.fs2);if(!(x.phi>x.fs2[1]||x.phi>x.fs2[0]))fail(t+' φ 未連動');if(!(x.q[0]>x.q[1]))fail(t+' q 路邊／坡面 '+x.q);});
const dcm=await pg.evaluate(()=>{dcOpen();const t=document.getElementById('v101DcPop').textContent;dcClose();return /木排樁／木構柵/.test(t)&&/鋼軌斷面係數/.test(t);});if(!dcm)fail('設計條件卡未列新項');
await pg.screenshot({path:ENV.OUT+'p45.png'});
console.log(errs.length?errs:'noerr');await b.close();})();
