// v10.0：雪山坑型階梯式固床工（fit 後）、工項清單 74 項與自訂、排水溝型式下拉、壩附掛工掛點、重力式／半重力式擋土牆、左側面板寬度與三欄、DXF 補讀與平面指認既有物
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1600,height:950}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());
pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text().slice(0,200));});
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));localStorage.removeItem('dz_cat_cfg2');}catch(e){}});
const fail=m=>errs.push('FAIL '+m);
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.0.html');await pg.waitForTimeout(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync('/home/claude/u.tcproj','utf8'));await pg.waitForTimeout(2500);
// 1. stf：新增後 fit，基準高不抓到基礎底、趾寬跟著縮、跌水在下游趾
let r=await pg.evaluate(()=>{const a=state.alignment.startSta;state.structs=[];stAdd(a+220,'sill');state.structSel=0;sltSetType('stf');rebuildAlignmentAndSections();
 const st=state.structs[0],o=TCO_S.stf.run(st.sp,{draw:true}),g=o.P.__g,P=TCO_S.stf.getParams(st.sp),bed=sltBedW(st);
 const top=(+P.w1||0),toe=Math.max(+P.bL||0,+P.bR||0);
 return {zRef:g.zRef,yc:g.yc,flip:!!g.flip,bed,dr:(state.profile.drops||[]).map(d=>d.sta),sta:st.sta,bad:o.checks.filter(c=>!c.ok).length,lx:o.L.S.filter(s=>s.t==='lx').length,top,toe,label:catItems().find(x=>x.id==='sl:stf').name};});
if(!(r.zRef>200&&r.zRef<300))fail('stf zRef '+r.zRef);if(!r.flip)fail('stf flip');if(!r.lx)fail('stf loft');
if(!r.dr.some(s=>s<r.sta-0.5&&s>r.sta-10))fail('stf drop at toe '+JSON.stringify(r.dr)+' '+r.sta);
if(r.label!=='階梯式固床工（分段寬度與階數）')fail('stf label '+r.label);
// 2. 工項清單 74 項、分類、自訂與我的型式
r=await pg.evaluate(()=>{const A=catItems().filter(x=>!x.pend),by={};A.forEach(x=>by[x.g]=(by[x.g]||0)+1);const f=id=>(A.find(x=>x.id===id)||{}).g;
 const o={n:A.length,pend:catItems().filter(x=>x.pend).length,bcul:f('dn:bcul')||f('st:bcul'),still:A.filter(x=>/靜水池/.test(x.name)).map(x=>x.g),nj:A.filter(x=>/紐澤西/.test(x.name)).map(x=>x.g),pile:f('att:pile'),rip:f('att:rip'),gab:f('att:gab'),rwg:f('rv:rwg'),rwsg:f('rv:rwsg'),n1:(A.find(x=>x.id==='sl:n1')||{}).name};
 v100CatSet('sl:gen','name','我的固床工');v100CatSet('sl:gen','hide',true);const B=catItems();o.ren=B.find(x=>x.id==='sl:gen').name;o.hid=B.find(x=>x.id==='sl:gen')._hid;v100CatReset&&v100CatReset(true);o.back=catItems().find(x=>x.id==='sl:gen').name;return o;});
if(r.n!==74)fail('cat n '+r.n);if(r.pend)fail('pend '+r.pend);
if(r.still.some(g=>g!=='17'))fail('still '+r.still);if(r.nj.some(g=>g!=='29'))fail('nj '+r.nj);
if(r.pile!=='11'||r.rip!=='9'||r.gab!=='6')fail('att grp '+[r.pile,r.rip,r.gab]);if(r.rwg!=='11'||r.rwsg!=='11')fail('rw grp '+[r.rwg,r.rwsg]);
if(r.n1!=='固床工（溢流口型）')fail('n1 '+r.n1);if(r.ren!=='我的固床工'||!r.hid)fail('cat custom '+JSON.stringify(r));
// 3. 排水溝型式下拉
r=await pg.evaluate(()=>{dnPanelUI();const s=document.getElementById('v100DnType');return {n:s?s.options.length:0,txt:(document.getElementById('tab-dn')||{}).textContent||''};});
if(r.n<15)fail('dn types '+r.n);if(/矩形溝、U 型溝、梯形溝/.test(r.txt))fail('old dn text');
// 4. 壩附掛工：翼端、側牆、副壩
r=await pg.evaluate(()=>{state.structs=[];state.att=[];stAdd(state.alignment.startSta+150,'dam');state.structSel=0;const d=state.structs[0];d.a.wall.on=true;d.a.apron.on=true;ST_SIG='';rebuildAlignmentAndSections();stRenderUI();
 const btn=!!document.querySelector('.st-att-btn');const o={btn};['wing','wall','sub'].forEach(at=>{const a=v99Norm({host:'st',hid:d.id,at,side:'LR',kind:'rip'});o[at]=v99Ranges(a).length;});
 const g=stGeo(d),dd=d.dir<0?-1:1,R=v99Ranges(v99Norm({host:'st',hid:d.id,at:'dn',side:'LR',kind:'rip',L:10}));o.dn=R[0];o.face=d.sta+dd*g.uDnB;return o;});
// 59 號第 13 項（使用者選定）：自壩下游面起算
if(!r.dn||Math.abs((dd=>Math.min(...r.dn.map(x=>Math.abs(x-r.face))))()) >0.01||Math.abs(r.dn[1]-r.dn[0]-10)>0.01)fail('dam dn from face '+JSON.stringify(r));
if(!r.btn)fail('dam att btn');if(!r.wing||!r.wall)fail('att ranges '+JSON.stringify(r));
// 5. 重力式／半重力式擋土牆
r=await pg.evaluate(()=>({g:!!TC_TYPES.rwg,sg:!!TC_TYPES.rwsg,rb:TC_TYPES.rwsg&&JSON.stringify(TC_TYPES.rwsg).includes('rbk')}));
if(!r.g||!r.sg||!r.rb)fail('rw types '+JSON.stringify(r));
// 6. 左側面板：橫斷預設約 1/4、參數三欄
await pg.evaluate(()=>{try{localStorage.removeItem('tc_uim_pw_v')}catch(e){};setViewMode('CROSS');});await pg.waitForTimeout(600);
r=await pg.evaluate(()=>{const p=document.querySelector('.side-panel');return p?p.getBoundingClientRect().width/innerWidth:0;});
if(!(r>0.18&&r<0.32))fail('panel ratio '+r);
await pg.evaluate(()=>setViewMode('2D'));await pg.waitForTimeout(300);
// 7. DXF 補讀（弧、雲形線、圖塊、填滿外框）與平面指認／依圖層
r=await pg.evaluate(()=>{const al=state.alignment,P=(s,o)=>{const g=getPointAndNormalAtStation(s);return [g.x-g.nx*o,g.y-g.ny*o];},s0=al.startSta+20,E=[];
 const ent=(t,kv)=>{E.push('0',t);kv.forEach(([c,v])=>E.push(String(c),String(v)));};
 {const c=P(s0+10,20);ent('ARC',[[8,'ARCL'],[10,c[0]],[20,c[1]],[30,0],[40,3],[50,0],[51,180]]);}
 {const kv=[[8,'SPL'],[70,8],[71,3],[74,4]];for(let k=0;k<4;k++){const p=P(s0+k*5,-20+k);kv.push([11,p[0]],[21,p[1]],[31,0]);}ent('SPLINE',kv);}
 {const c=P(s0+5,25);ent('INSERT',[[8,'TREES'],[2,'TREE'],[10,c[0]],[20,c[1]],[30,0],[41,1],[42,1],[50,30]]);}
 {const q=[P(s0,30),P(s0+5,30),P(s0+5,33),P(s0,33)];const kv=[[8,'HAT'],[2,'SOLID'],[70,1],[91,1],[92,2],[72,0],[73,1],[93,4]];q.forEach(p=>kv.push([10,p[0]],[20,p[1]]));kv.push([97,0]);ent('HATCH',kv);}
 const blk=['0','SECTION','2','BLOCKS','0','BLOCK','8','0','2','TREE','70','0','10','0','20','0','30','0','0','CIRCLE','8','0','10','0','20','0','30','0','40','2','0','ENDBLK','0','ENDSEC'];
 const X=v100DxfExtra([...blk,'0','SECTION','2','ENTITIES',...E,'0','ENDSEC','0','EOF'].join('\n'));
 const C=state.rawCadPolys=[],mk=(l,a)=>C.push({pts:a.map(p=>({x:p[0],y:p[1],z:0})),layer:l,color:'#888',z:0});
 {const a=[];for(let k=0;k<=20;k++)a.push(P(s0+k*2,6));mk('EX_WALL',a);}[-2.5,2.5].forEach(o=>{const a=[];for(let k=0;k<=20;k++)a.push(P(s0+k*2,o));mk('ROAD_EDGE',a);});mk('既有壩',[P(s0+30,-15),P(s0+30,15)]);
 state.exo=[];const n=v100XLayerRun({EX_WALL:'wall',ROAD_EDGE:'road','既有壩':'dam'});const ex=state.exo.map(q=>({k:q.kind,side:q.side,d:q.d,wL:q.wL,wR:q.wR}));
 V100X.kind='ditch';setTool('V100_PICK');const pw=P(s0+11,6);dzClick({x:pw[0],y:pw[1]});setTool('PAN');
 v90Reverse();const rv=state.exo.find(q=>q.kind==='road');const ok=rv&&rv.pr&&rv.pr.every(x=>Math.abs(x[1]+2.5)<0.05&&Math.abs(x[2]-2.5)<0.05);v90Reverse();
 return {xn:X.n,n,ex,last:state.exo[state.exo.length-1].kind,rev:ok};});
const xn=r.xn;if(xn.arc!==1||xn.spline!==1||xn.insert!==1||xn.hatch!==1)fail('dxf extra '+JSON.stringify(xn));
if(r.n!==3)fail('layer run '+r.n);const w=r.ex.find(q=>q.k==='wall');if(!w||w.side!=='R'||Math.abs(w.d-6)>0.05)fail('exo wall '+JSON.stringify(r.ex));
if(r.last!=='ditch')fail('pick ditch');if(!r.rev)fail('reverse exo pr');
await pg.waitForTimeout(500);
console.log(errs.length?errs.join('\n'):'noerr');await b.close();})();
