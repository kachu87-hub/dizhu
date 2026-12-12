// v11.6：既有物預設改引線；本測試驗舊畫法（顯示外形），故 shp:true
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const errs=[];const pg=await b.newPage({viewport:{width:1500,height:1000}});pg.on('pageerror',e=>errs.push(e.message+' '+(e.stack||'').split('\n')[1]));pg.on('dialog',d=>d.accept());pg.on('console',m=>{if(m.type()==='error')errs.push('console '+m.text())});
const fail=m=>errs.push('FAIL '+m);const W=t=>pg.waitForTimeout(t);
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}));}catch(e){}});await pg.goto('file:///home/claude/tcv4/DiZhu_v11.6.html');await W(1200);
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync('/home/claude/u.tcproj','utf8'));await W(3000);
const n0=await pg.evaluate(()=>state.sections.length);
await pg.evaluate(()=>{state.paves=[v90PvNorm({s0:20,s1:104,cls:'RC',t:20,wL:2,wR:3}),v90PvNorm({s0:104,s1:170,cls:'GRAVEL',t:15,wL:1.5,wR:1.5})];state.exo=[v90ExNorm({shp:true,kind:'wall',s0:40,s1:90,side:'L',d:4}),v90ExNorm({shp:true,kind:'ditch',s0:40,s1:90,side:'R',d:3}),v90ExNorm({shp:true,kind:'culv',s0:60,s1:60,side:'R',d:0})];rebuildAlignmentAndSections();v90PvUI(true);});await W(1500);
const r=await pg.evaluate(()=>{const n=state.sections.length;const has=s=>state.sections.some(x=>Math.abs(x.sta-s)<0.01);
 const sec=state.sections.find(s=>Math.abs(s.sta-60)<0.6)||state.sections[5];const it=v90CrossItems(sec).map(k=>k.kind+':'+(k.lab));
 const Wk=ttWorks(false).filter(w=>w.cat==='路面鋪面').map(w=>w.rows.map(r=>r.it+'='+r.v.toFixed(1)).join('|'));
 const lw=lyWorksAuto().filter(t=>/鋪面/.test(t));const bk=stQtyBook().sheets.map(s=>s.name);const ck=chkCollect().filter(c=>c.cat==='鋪面區間').length;
 return{n,has20:has(20),has104:has(104),has170:has(170),it,Wk,lw,bk:bk.includes('鋪面區間'),ck,ui:!!document.getElementById('v90Pv')&&document.getElementById('v90Pv').innerText.length}});
console.log(JSON.stringify(r));
if(!(r.n>n0))fail('起迄沒加斷面');if(!r.has20||!r.has104||!r.has170)fail('起迄樁號');if(!r.it.some(s=>/^pave/.test(s)))fail('橫斷面沒有鋪面');
if(r.Wk.length!==2)fail('總表鋪面 '+r.Wk.length);if(!r.lw.length)fail('工程內容沒帶鋪面');if(!r.bk)fail('沒有鋪面工作表');
// DXF 圖層
const dx=await pg.evaluate(()=>buildFullDXF());for(const L of ['SEC_PAVE','SEC_PAVE_HATCH','SEC_EXIST','SEC_EXIST_HATCH','PAVE_PLAN'])if(!dx.includes(L))fail('DXF 缺圖層 '+L);
// 存檔往返
const rt=await pg.evaluate(()=>{const o=collectProject();const s=JSON.stringify(o);applyProject(JSON.parse(s),'x.tcproj');return[state.paves.length,state.exo.length,state.paves[0].wR]});
if(rt[0]!==2||rt[1]!==3||rt[2]!==3)fail('存檔往返 '+rt);
// 復原
const u=await pg.evaluate(()=>{pushUndoSnapshot();state.paves.pop();undoLastAction();return state.paves.length});if(u!==2)fail('復原 '+u);
// 反轉往返
const rv=await pg.evaluate(()=>{const a=JSON.stringify(v90PvClean().map(p=>[p.s0,p.s1,p.wL,p.wR]));v90Reverse();const m=JSON.stringify(v90PvClean().map(p=>[p.s0,p.s1,p.wL,p.wR]));v90Reverse();const c=JSON.stringify(v90PvClean().map(p=>[p.s0,p.s1,p.wL,p.wR]));return{a,m,c,ex:state.exo.map(e=>e.side)}});
if(rv.a!==rv.c||rv.a===rv.m)fail('反轉往返 '+JSON.stringify(rv));
// 重疊檢核
const ov=await pg.evaluate(()=>{state.paves[1].s0=90;return v90PvChecks().filter(c=>/重疊/.test(c.msg)).length});if(ov!==1)fail('重疊檢核 '+ov);
console.log(errs.length?errs.join('\n'):'noerr');await b.close()})();
