// v10.2 新功能回歸：反亮覆蓋（21 種原圖型式）、護岸自動截斷＋個別覆寫＋復原、專頁開關、gsp 樁位、壩翼頂附掛工、
// 既有物鈕可見、平面把手、Ctrl+K 關專頁、擋土牆逐樁檢核＋被動土壓、原工具預設組合、自動改名。最後印 noerr。
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const bad=[];const fail=m=>{bad.push(m);console.log('FAIL',m);};
const T=fs.readFileSync('/home/claude/u.tcproj','utf8');
for(const [W,H] of [[1920,1080],[1366,768]]){
const pg=await b.newPage({viewport:{width:W,height:H}});pg.on('pageerror',e=>errs.push(W+' '+e.message));pg.on('dialog',d=>d.accept());
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v11.5.html');await pg.waitForTimeout(1200);
await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),T);await pg.waitForTimeout(2500);
const S=t=>pg.waitForTimeout(t);
// 可見性：工具列「既有物」鈕不收進「更多」且沒被蓋住
const vx=await pg.evaluate(()=>{setViewMode('2D');const e=document.getElementById('v101XBtn');if(!e)return 'none';const r=e.getBoundingClientRect();if(!r.width)return 'hidden';const h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e.contains(h)?'ok':'covered '+(h&&h.id);});
if(vx!=='ok')fail(W+' 既有物鈕 '+vx);
if(W!==1920){await pg.close();continue;}
// 自動改名
const nm=await pg.evaluate(()=>state.structs.map(s=>s.name));if(nm.includes('固床工1')||!nm.some(n=>/^曲型副壩/.test(n)))fail('改名 '+nm);
const dirty=await pg.evaluate(()=>typeof isDirty==='function'?isDirty():(state.dirty||false));if(dirty)fail('載入後被標成已修改');
// 反亮覆蓋：21 種原圖型式，每種至少一欄在某視圖亮
const hl=await pg.evaluate(()=>{const o={};const a=state.alignment.startSta;const keys=Object.keys(TCO_S);const n0=state.structs.length;
  stAdd(a+60,'sill');const i=state.structs.length-1;state.structSel=i;
  keys.forEach(k=>{try{sltSetType(k);const st=state.structs[i];if(!TCO_S[st.sty]||st.sty!==k)return;let hit=0,tot=0;TCO_S[st.sty].PR.slice(0,14).forEach(q=>{tot++;if(['plan','sect','elev'].some(v=>{const D=v102SltDiff(st,q.k,v);return D&&(D.segs.length||D.box);}))hit++;});o[k]=hit+'/'+tot;}catch(e){o[k]='ERR '+e.message;}});
  state.structs.splice(i,1);state.structSel=-1;rebuildAlignmentAndSections();return {o,n:keys.length,back:state.structs.length===n0};});
const zero=Object.entries(hl.o).filter(([k,v])=>/^0\/|ERR/.test(v));if(Object.keys(hl.o).length<21||zero.length||!hl.back)fail('反亮覆蓋 '+JSON.stringify(hl));else console.log('反亮',JSON.stringify(hl.o));
// 護岸截斷：在第一段護岸範圍中放鋼構壩（防砂壩類）→該岸分段數增加；改「不截斷」還原；Ctrl+Z 還原
const ct=await pg.evaluate(()=>{const rv=state.revs.find(r=>{const L=rvLim(r);return L.b-L.a>60&&!rvZones().some(z=>z.a<L.b&&z.b>L.a);});if(!rv)return {err:'無單純護岸'};const L=rvLim(rv),m=(L.a+L.b)/2;
  const p0=rvPiecesInfo(rv).length;stAdd(m,'sill');const i=state.structs.length-1;state.structSel=i;sltSetType('steel');rebuildAlignmentAndSections();const st=state.structs[i];
  const p1=rvPiecesInfo(rv).length,cls=stCls(st);v102CutSet(st.id,rv.side,'no');const p2=rvPiecesInfo(rv).length;const u=state.undoStack.length;undoLastAction();
  const st2=state.structs.find(t=>t.id===st.id);const p3=rvPiecesInfo(state.revs.find(r=>r.id===rv.id)).length;
  const sh=stQtyBook().sheets.some(s=>s.name==='護岸截斷分段');const html=v102CutHTML(st2);
  return {p0,p1,p2,p3,cls,sh,cut:st2&&st2.cut,html:/與護岸銜接/.test(html),sid:st.id};});
if(ct.err||!(ct.p1>ct.p0)||ct.p2!==ct.p0||ct.p3!==ct.p1||ct.cls!=='dam'||!ct.sh||ct.cut||!ct.html)fail('截斷 '+JSON.stringify(ct));
// 存檔往返保留 st.cut
const rt=await pg.evaluate(sid=>{const st=state.structs.find(t=>t.id===sid);st.cut={L:'no'};const d=JSON.parse(JSON.stringify(collectProject()));applyProject(d,'x');const s2=state.structs.find(t=>t.id===sid);return s2&&s2.cut&&s2.cut.L;},ct.sid);await S(1500);
if(rt!=='no')fail('st.cut 存檔往返 '+rt);
// 專頁：開→看得到表頭、Ctrl+K 關專頁並聚焦搜尋
await pg.evaluate(sid=>{const i=state.structs.findIndex(t=>t.id===sid);pgOpen('st',i,'CROSS');},ct.sid);await S(900);
const pv=await pg.evaluate(()=>{const e=document.getElementById('pgBar');if(!e)return 'none';const r=e.getBoundingClientRect();const h=document.elementFromPoint(r.left+20,r.top+r.height/2);return PG.on&&e.contains(h)?'ok':'covered';});
if(pv!=='ok')fail('專頁表頭 '+pv);
await pg.evaluate(()=>document.activeElement&&document.activeElement.blur());await pg.keyboard.press('Control+k');await S(300);
const ck=await pg.evaluate(()=>({on:PG.on,f:document.activeElement&&document.activeElement.id}));if(ck.on||ck.f!=='v91FindIn')fail('Ctrl+K '+JSON.stringify(ck));
await pg.keyboard.press('Escape');
// 預設組合（鋼構壩）＋復原
const pr=await pg.evaluate(sid=>{const i=state.structs.findIndex(t=>t.id===sid);state.structSel=i;const st=state.structs[i];const a=JSON.stringify(st.sp);const ks=Object.keys(V102PRE.steel||{});v102PreApply(ks.find(k=>k!=='STD'));const b=JSON.stringify(state.structs[i].sp);undoLastAction();const c=JSON.stringify(state.structs.find(t=>t.id===sid).sp);return {n:ks.length,ch:a!==b,back:a===c};},ct.sid);
if(pr.n<4||!pr.ch||!pr.back)fail('預設組合 '+JSON.stringify(pr));
// 平面把手
const ph=await pg.evaluate(sid=>{state.structSel=state.structs.findIndex(t=>t.id===sid);setViewMode('2D');V101H.on=true;requestRedraw();return new Promise(r=>setTimeout(()=>r(V102PH.H.map(h=>h.k).join(',')),500));},ct.sid);
if(!/sta/.test(ph)||!/off/.test(ph))fail('平面把手 '+ph);
// 壩翼頂附掛工：疊在翼頂、兩岸、數量取整（v10.3 起翼頂有高差時底面平放）
const at=await pg.evaluate(sid=>{const i=state.structs.findIndex(t=>t.id===sid);v100AttAddSt(i);rebuildAlignmentAndSections();const a=state.att[state.att.length-1];const G=v102WingGeo(a);const st=state.structs[i];const g=stGeo(st),pl=stPlace(st);
  let q=null;try{q=v99Qty(a);}catch(e){q='ERR '+e.message;}const SW=v102SltWing(st);return {w:v102IsWing(a),n:G.length,z:G.map(x=>+(x.z1-pl.zS).toFixed(2)),zW:[SW.L.zOut,SW.R.zOut],len:G.map(x=>+x.len.toFixed(2)),sd:G.map(x=>x.sd).join(''),q:JSON.stringify(q).slice(0,200),nq:q.rows&&q.rows[0]&&q.rows[0].v};},ct.sid);
if(!at.w||at.n!==2||at.sd!=='LR'||Math.max(...at.z)-Math.min(...at.z)>0.01||Math.max(...at.z)>Math.max(...at.zW)+0.01||at.len.some(l=>l<3)||!Number.isInteger(at.nq)||!(at.nq>0))fail('壩翼頂附掛工 '+JSON.stringify(at));
// gsp 樁位：預設自動、全在基礎內、可加一支
const gp=await pg.evaluate(()=>{stAdd(state.alignment.startSta+40,'sill');const i=state.structs.length-1;state.structSel=i;sltSetType('gsp');rebuildAlignmentAndSections();const st=state.structs[i];const P=sltRun(st).P;const n0=P.piles.length;const md=(st.sp||{}).p_pmode||TCO_S.gsp.PR.find(q=>q.k==='p_pmode').def;
  v102PileAdd(0,'U');const n1=sltRun(state.structs[i]).P.piles.length;return {mode:md,n0,n1,drop:(P.pileDrop||0)};});
if(gp.mode!=='FIT'||!(gp.n0>0)||gp.n1!==gp.n0+1||!Number.isInteger(gp.n0))fail('gsp 樁位 '+JSON.stringify(gp));
// 擋土牆逐樁檢核＋被動土壓（v10.3 起預設計入：pp:0 關、pp:1 開比較）
const wc=await pg.evaluate(()=>{const a=state.alignment.startSta;rvAdd('L',a+20,a+90,'rwc');rebuildAlignmentAndSections();const rv=state.revs[state.revs.length-1];const S=v102WcStations(rv);state.wc=state.wc||{};state.wc[rv.id]=Object.assign({},state.wc[rv.id]||{},{pp:0});const R0=wcCalc(rv);
  state.wc=state.wc||{};state.wc[rv.id]=Object.assign({},state.wc[rv.id]||{},{pp:1});const R1=wcCalc(rv);const sh=stQtyBook().sheets.some(s=>s.name==='擋土牆逐樁檢核');
  const fs0=Math.min(...R0.cs.map(c=>c.FSs)),fs1=Math.min(...R1.cs.map(c=>c.FSs));return {n:S.length,fs0,fs1,sh};});
if(!(wc.n>3)||!(wc.fs1>wc.fs0)||!wc.sh)fail('擋土牆逐樁／被動土壓 '+JSON.stringify(wc));
// 出圖／檢核／3D 不報錯
const ex=await pg.evaluate(()=>{const o={};try{o.dxf=buildFullDXF().length}catch(e){o.dxf='ERR '+e.message}try{o.chk=chkCollect().length}catch(e){o.chk='ERR'}try{setViewMode('3D')}catch(e){o.v3='ERR '+e.message}try{setViewMode('PROFILE');setViewMode('CROSS')}catch(e){o.v='ERR'}return o;});await S(1200);
if(typeof ex.dxf!=='number'||typeof ex.chk!=='number'||ex.v3||ex.v)fail('出圖 '+JSON.stringify(ex));
await pg.close();}
if(errs.length)fail('頁面錯誤 '+errs.slice(0,4).join(' | '));
if(!bad.length)console.log('noerr');await b.close();})();
