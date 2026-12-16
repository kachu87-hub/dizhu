// v9.7：原工具彙整第 3 批（紐澤西護欄新設／整修、消能式落石防護柵與土岩釘、木排樁擋土牆、木構擋土柵）＋3D
const ENV=require('./env.cjs');
const {chromium}=require('playwright');const fs=require('fs');const OUT=ENV.OUT+'prev/shots/';try{fs.mkdirSync(OUT,{recursive:true});}catch(e){}
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:950}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());
pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text().slice(0,200));});
const fail=m=>errs.push('FAIL '+m);
await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(3000);
const K=['njn','njr','rff','lwp','wcf'];
const R=await pg.evaluate(K=>{const o={},A=state.alignment,a=A.startSta||0;
 o.reg=K.map(k=>DN_ORDER.includes(k)&&!!TCO_D[k]&&!!DN2[k].fac);
 state.dns=[];K.forEach((k,i)=>{dnAdd('A',k);const d=state.dns[state.dns.length-1];Object.assign(d,{s0:a+10+i*30,s1:a+10+i*30+(k==='rff'?24:20),side:i%2?'R':'L',e:6});d._k=null;});
 rebuildAlignmentAndSections();
 o.names=state.dns.map(d=>[d.name,d.ref,d.dz]);
 o.rows=state.dns.map(d=>({t:d.type,L:dnLen(d),rows:dnRows(d).map(r=>[r.it.slice(0,14),r.u,+(+r.v).toFixed(4)])}));
 o.std=state.dns.map(d=>{const r=dn2StdPrims(d);return [r.P.length,r.P.filter(p=>p.t==='t'&&/本段數量表|數量計算式|工程數量/.test(p.s)).length];});
 o.sec=state.dns.map(d=>{const S=dnSec(d);return {n:S.polys.length,H:S.H,ok:S.polys.every(P=>P.every(v=>Number.isFinite(v[0])&&Number.isFinite(v[1])))};});
 o.calc=state.dns.map(d=>{const c=dnCalc(d);return [+c.ex.toFixed(3),+c.bf.toFixed(3),dnHydCheck(d)];});
 o.chk=state.dns.map(d=>v97Checks(d).length);
 // 參數改變
 const d0=state.dns[0];d0.p.S_anchor=20;d0._g=null;d0._k=null;o.anc20=dnRows(d0).find(r=>/化學植筋（/.test(r.it)).v;
 const d4=state.dns[4],xs=()=>dnSec(d4).polys.flat().map(v=>v[0]);d4._g=null;const f1=xs();d4.p.flip=-1;d4._g=null;const f2=xs();o.flip=f1.every((x,i)=>Math.abs(x+f2[i])<1e-9)&&f1.some(x=>Math.abs(x)>0.01);d4.p.flip=1;d4._g=null;
 // 原工具數量表被本系統數量覆寫
 const r1=TCO_D.njn.gen({L_run:20},{rowsCC:()=>[{name:'X',unit:'m³',perM:1,tot:20,fx:'t',val:20,valStr:'20'}]});o.ov=r1.rows.length===1&&r1.rows[0].name==='X';
 const r0=TCO_D.njn.gen({L_run:20}),r2=TCO_D.njr.gen({L_run:20}),r3=TCO_D.rff.gen({});o.orig={njn:r0.rows.map(r=>+r.perM.toFixed(4)),njr:r2.rows.map(r=>+r.perM.toFixed(4)),rff:r3.rows.map(r=>+r.val.toFixed(3))};
 o.tt=ttWorks(true).filter(w=>w.cat==='道路邊坡設施').length;
 const J=JSON.parse(JSON.stringify(state.dns.map(d=>dnClean?dnClean(d):d)));o.rt=J.map(x=>x.type);
 return o;},K);
console.log(JSON.stringify(R));
if(!R.reg.every(x=>x))fail('reg');
R.names.forEach(n=>{if(n[1]!=='ground'||n[2]!==0)fail('add '+n);});
const near=(a,b,t)=>Math.abs(a-b)<=(t||0.005);
const row=(t,re)=>{const x=R.rows.find(r=>r.t===t).rows.find(r=>re.test(r[0]));if(!x)fail('row '+t+' '+re);return x?x[2]:NaN;};
// 紐澤西新設：混凝土斷面 0.4818 m²×20、模板同原工具、植筋 ceil(20×100/30)+1＝68
if(!near(row('njn',/210/)/20,R.orig.njn[0],0.0005))fail('njn conc');if(!near(row('njn',/普通模板/)/20,R.orig.njn[1]))fail('njn wood');if(!near(row('njn',/鋼模板/)/20,R.orig.njn[2]))fail('njn steel');
if(row('njn',/化學植筋（/)!==68)fail('njn anc');if(R.anc20!==101)fail('anc20 '+R.anc20);
const kg=row('njn',/鋼筋（/)/20;if(!(kg>16&&kg<R.orig.njn[3]))fail('njn rebar '+kg);
// 紐澤西整修：混凝土、背模同原工具；植筋 2×69＝138；正面鋼模＝圖面全高
if(!near(row('njr',/210/)/20,R.orig.njr[0],0.0005))fail('njr conc');if(!near(row('njr',/普通模板/)/20,R.orig.njr[1]))fail('njr wood');if(row('njr',/化學植筋（/)!==136)fail('njr anc');if(!(row('njr',/鋼模板/)/20>1.2))fail('njr steel');
// 落石柵 24 m：3 跨×8 m、4 柱、土岩釘 4×3＋4＝16 支、試驗 1、網 76.8 m²、錨栓長同原工具
if(row('rff',/鋼管柱組/)!==4)fail('rff post');if(row('rff',/土岩釘（/)!==16)fail('rff nail');if(row('rff',/拉拔/)!==1)fail('rff pull');if(!near(row('rff',/金屬網/),76.8,0.01))fail('rff net');
if(!near(row('rff',/基礎錨栓/),R.orig.rff[3]))fail('rff base');if(!near(row('rff',/背向錨栓/),R.orig.rff[4]))fail('rff back');if(row('rff',/U 形/)!==2||row('rff',/環形/)!==4)fail('rff brake');
// 木排樁擋土牆 20 m：第一階 0～19.8 m @1.8＝12 支、第二階錯開 0.9 m＝11 支；疏伐木 ceil(2×3×20/3.6)＝34；綁紮 23×3
if(row('lwp',/鋼軌（/)!==23)fail('lwp rail '+row('lwp',/鋼軌（/));if(!near(row('lwp',/鋼軌重/),23*1.5*22,0.01))fail('lwp kg');if(row('lwp',/疏伐木/)!==34)fail('lwp log');if(row('lwp',/鐵線/)!==69)fail('lwp wire');
// 木構擋土柵 20 m：樁 26 支、樁長 26×2.6、橫木 200 m、100 支
if(row('wcf',/樁木 D/)!==26)fail('wcf post');if(!near(row('wcf',/樁木長度/),26*2.6,0.01))fail('wcf pL');if(!near(row('wcf',/橫木 D/),200,0.01))fail('wcf log');if(row('wcf',/橫木支數/)!==100)fail('wcf n');
R.rows.forEach(r=>r.rows.forEach(x=>{if(['支','處','個'].includes(x[1])&&!Number.isInteger(x[2]))fail('int '+r.t+' '+x[0]);}));
R.std.forEach((s,i)=>{if(s[0]<150)fail('std '+K[i]+' '+s[0]);if(s[1]<1)fail('std table '+K[i]);});
R.sec.forEach((s,i)=>{if(!s.ok||s.n<1||s.H!==0)fail('sec '+K[i]);});
R.calc.forEach((c,i)=>{if(c[0]!==0||c[1]!==0||c[2]!==null)fail('calc '+K[i]+' '+c);});
R.chk.forEach((n,i)=>{const w=/^(lwp|wcf)$/.test(K[i]);if(w?n<1:n>0)fail((w?'chk 擋土牆應保留 ':'chk 應已取消（v11.9 只留壩及擋土牆） ')+K[i]);});
if(!R.ov)fail('rows override');if(R.tt!==5)fail('tt '+R.tt);if(R.rt.join()!==K.join())fail('rt');
if(!R.flip)fail('flip');
// 面板
await pg.evaluate(()=>{state.dnSel=0;if(typeof setTab==='function')try{setTab('dn')}catch(e){}dnPanelUI();});
const ui=await pg.evaluate(()=>{const b=document.getElementById('dnPanel');return b?[!!b.querySelector('#v97FacAdd'),!!b.querySelector('#v97Chk'),/底面齊地面/.test(b.innerHTML)]:[0,0,0];});
console.log('ui',JSON.stringify(ui));if(!ui[0]||!ui[1]||!ui[2])fail('ui '+ui);
// 3D
await pg.evaluate(()=>setViewMode('3D'));await pg.waitForTimeout(2500);
const T3=await pg.evaluate(()=>{const m=V3D.mesh;return {mode:V3D.mode,x:m.stat.x95,cnt:m.x95&&m.x95.dn?m.x95.dn.cnt:0,txt:document.getElementById('v3dStat').textContent,ck:/道路設施/.test(document.body.innerHTML)};});
console.log(JSON.stringify(T3));
if(T3.mode!=='gl')fail('mode');if(T3.x.fac!==5)fail('3d fac '+T3.x.fac);if(!/道路邊坡設施 5 處/.test(T3.txt))fail('stat '+T3.txt);if(!(T3.cnt>1000))fail('3d cnt');if(!T3.ck)fail('ck label');
const focus=async(name,fn,z)=>{await pg.evaluate(([f,z])=>{const w=eval(f);state.cam3D.t=w;state.cam3D.zoom=z;state.cam3D.yaw=2.3;state.cam3D.pitch=0.55;requestRedraw();},[fn,z]);await pg.waitForTimeout(800);await pg.screenshot({path:OUT+name});};
for (let i=0;i<5;i++) await focus('v97_'+K[i]+'.png',`(()=>{const d=state.dns[${i}],s=(d.s0+d.s1)/2,q=dnAt(d,s);return [q.x,q.y,q.zi+1];})()`,K[i]==='rff'?14:9);
// 回 2D：DXF 穩定
await pg.evaluate(()=>setViewMode('PLAN'));await pg.waitForTimeout(500);
const d1=await pg.evaluate(()=>{const s=buildFullDXF(),U=t=>t.split('').map(c=>'\\U+'+c.charCodeAt(0).toString(16).toUpperCase().padStart(4,'0')).join('');return [s.length,s.includes(U('紐澤西')),s.includes(U('落石')),s.includes(U('木構擋土柵'))];}),d2=await pg.evaluate(()=>buildFullDXF().length);
console.log('dxf',JSON.stringify(d1),d2);if(d1[0]!==d2)fail('dxf stable');if(!d1[1]||!d1[2]||!d1[3])fail('dxf std');
if(errs.length)console.log(errs.join('\n'));else console.log('noerr');
await b.close();})();
