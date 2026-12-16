// v12.6：N3 快速剖面、N4 特徵線投影到縱斷、N5 橫斷設計後地形線、N6 水滴路徑、N7 依特徵線放坡（demo.tcproj）
const ENV=require('./env.cjs');const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:1000}});pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error'&&/v126/.test(m.text()))errs.push(m.text());});
const fail=m=>errs.push('FAIL '+m);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});await pg.goto(ENV.URL);await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'demo.tcproj')},fs.readFileSync(path.join(__dirname,'fixtures','demo.tcproj'),'utf8'));await pg.waitForTimeout(2500);
const a=await pg.evaluate(()=>{const out={};const g=s=>getPointAndNormalAtStation(s);
  // 投影
  const q=g(50);const p=v126Proj(q.x-q.nx*4,q.y-q.ny*4);out.proj=p&&{s:+p.s.toFixed(2),o:+p.o.toFixed(2)};
  const sec=state.sections.find(s=>Math.abs(s.sta-40)<0.6);const L0=Math.hypot(sec.lx-sec.cx,sec.ly-sec.cy),nx=(sec.lx-sec.cx)/L0,ny=(sec.ly-sec.cy)/L0;
  const oo=2.5,fz=v126FinZ(sec.cx-nx*oo,sec.cy-ny*oo),dz=secInterp(sec,oo,'desZ');out.fin=[fz,dz];
  // N3 快速剖面
  const A=g(20),B=g(80);V126.qp={pts:[{x:A.x+A.nx*15,y:A.y+A.ny*15},{x:B.x-B.nx*15,y:B.y-B.ny*15}],done:true};const R=v126QPCalc();V126.qpR=R;v126QPShow();
  const s5=R.S[Math.floor(R.S.length/2)];out.qp={n:R.S.length,L:+R.L.toFixed(2),tinOk:Math.abs(s5.t-stTinZ(s5.x,s5.y))<1e-6,hasF:R.S.some(s=>s.f!==null),dlg:!!document.getElementById('v126QPc'),copy:v126QPCopy().split('\n').length};
  // N6 水滴
  let hi=null;for(const s of [40,50,60,30])for(const o of [15,10,-15,-10,6,-6]){const t=g(s),x=t.x+t.nx*o,y=t.y+t.ny*o,z=v126Tin(x,y);if(z!==null&&(!hi||z>hi.z))hi={x,y,z};}const W=v126WDAdd(hi.x,hi.y);
  let mono=true;for(let i=1;i<W.pts.length;i++)if(W.pts[i].z>W.pts[i-1].z+1e-6)mono=false;out.wd={n:W.pts.length,L:W.L,dz:W.dz,mono,why:W.why};
  // N4 投影到縱斷：中心線左 5 m、右 20 m 各一條
  const mk=(off,s0,s1,z)=>{const P=[];for(let s=s0;s<=s1;s+=5){const t=g(s);P.push({x:t.x+t.nx*off,y:t.y+t.ny*off,z:z+s*0.01});}return P;};
  v123AddPolys([{pts:mk(5,10,70,100)},{pts:mk(-20,10,70,100)}],'dxf:T');V126.proj={on:true,d:10};const PL=v126ProjLines(-1e9,1e9);out.pl=PL.map(c=>({n:c.pts.length,sd:c.sd,o:+c.o.toFixed(2)}));
  // N7 放坡：沿中心線右 12 m 一條線，高程＝地面＋1（填方），右側
  const P7=[];for(let s=20;s<=60;s+=4){const t=g(s),x=t.x-t.nx*12,y=t.y-t.ny*12,zg=v126GZ(x,y);P7.push({x,y,z:zg+1});}
  V123.brk.push(v123NewLine(P7,{}));const li=V123.brk.length-1;const L7=V123.brk[li];L7.pts.forEach((pt,k)=>{pt.z=P7[k].z;});
  const ga=v126GrAdd(li,'L',0,0,0.5,1.5),gb=v126GrAdd(li,'R',1,2,0.5,1.5);const ra=v126GrCalc(ga),rb=v126GrCalc(gb);
  const dayErr=Math.max(...ra.day.filter(d=>d.k!=='?').map(d=>Math.abs(d.z-v126GZ(d.x,d.y))));
  const mid=ra.tris[Math.floor(ra.tris.length/2)],cx=(mid[0].x+mid[1].x+mid[2].x)/3,cy=(mid[0].y+mid[1].y+mid[2].y)/3;
  out.gr={a:{cut:+ra.cut.toFixed(2),fill:+ra.fill.toFixed(2),area:+ra.area.toFixed(1),miss:ra.miss},b:{cut:+rb.cut.toFixed(2),fill:+rb.fill.toFixed(2),area:+rb.area.toFixed(1)},dayErr,finUsesGr:Math.abs(v126FinZ(cx,cy)-v126TrisZ(ra.tris,cx,cy))<1e-6};
  // 卡片
  const el=document.querySelector('.panel-tab[data-tab="tab-tin"]');switchSideTab('tab-tin',el);const card=document.getElementById('v126card');out.card=!!card&&card.previousElementSibling&&card.previousElementSibling.id==='v123card'&&/放坡/.test(card.innerHTML)&&card.querySelectorAll('tr').length>=3;
  // 存讀
  const J=collectProject();const before=JSON.stringify({wd:V126.wd.length,gr:V126.gr.length,proj:V126.proj});applyProject(JSON.parse(JSON.stringify(J)),'x.tcproj');
  out.rt=before===JSON.stringify({wd:V126.wd.length,gr:V126.gr.length,proj:V126.proj});
  // DXF
  V126.fin.cross=true;const dx=buildFullDXF();const txt=typeof dx==='string'?dx:(dx&&dx.text)||JSON.stringify(dx||'');out.dxf={gr:/GRADING_DAYLIGHT/.test(txt),wd:/WATER_DROP/.test(txt),pb:/PROF_BRK/.test(txt)};
  return out;});
if(!a.proj||Math.abs(a.proj.s-50)>0.3||Math.abs(Math.abs(a.proj.o)-4)>0.05)fail('投影 '+JSON.stringify(a.proj));
if(a.fin[0]===null||Math.abs(a.fin[0]-a.fin[1])>0.02)fail('N5 設計後地形 '+a.fin);
if(!a.qp.tinOk||a.qp.n<40||!a.qp.dlg||a.qp.copy<41||!a.qp.hasF)fail('N3 快速剖面 '+JSON.stringify(a.qp));
if(!a.wd.mono||a.wd.n<2||!(a.wd.dz>0))fail('N6 水滴 '+JSON.stringify(a.wd));
if(a.pl.length!==1||a.pl[0].o>5.2||a.pl[0].n<10)fail('N4 投影 '+JSON.stringify(a.pl));
if(!(a.gr.a.fill+a.gr.a.cut>1)||!(a.gr.b.fill+a.gr.b.cut>1)||a.gr.dayErr>0.05||!a.gr.finUsesGr)fail('N7 放坡 '+JSON.stringify(a.gr));
if(!a.card)fail('卡片');if(!a.rt)fail('存讀');if(!a.dxf.gr||!a.dxf.wd)fail('DXF '+JSON.stringify(a.dxf));
// 畫面：平面、縱斷、橫斷不出錯
for(const v of ['2D','PROFILE','CROSS','2D']){await pg.evaluate(v=>{try{setViewMode(v)}catch(e){}requestRedraw();},v);await pg.waitForTimeout(500);}
if(ENV.SHOT)await pg.screenshot({path:ENV.SHOT+'/p68.png'});
console.log(JSON.stringify(a));
console.log(errs.join('\n')||'noerr');await b.close();})();
