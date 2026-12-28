// v12.2：62 曲型副壩依護岸實際位置截斷 → u.tcproj 左岸護岸1 實長 420.733→416.561、數量 2158.361→2136.958
// v10.9 固定測試（使用者回報與 92 號 BUG 各一條）：B1 截開不跳、B2 點壩後 Delete 不刪護岸、B4 改鋼筋等級數量更新、B5 路邊／坡面存檔與復原、
const ENV=require('./env.cjs');
// B6 重疊路邊線不折返、B7 復原關預覽、B8 水力分段換算、B9 參數 0 不出 NaN、U4 第二次置中不再加點、U7 新增設施展開卡片、
// 29 匯入 DXF 保留中心線、30 既有壩只標位置、31 鎖樁號、32 專頁 ◀▶、33 專頁拖樁號線上控制點＋雙擊加點＋右鍵刪點；全部 OK 印 noerr
const L=require('./lib109.cjs');const fs=require('fs');
(async()=>{const {b,pg,errs,fail}=await L.open({proj:ENV.PROJ});
const q0=await pg.evaluate(()=>state.revs.map(r=>[+r._q.lenB.toFixed(3),+r._q.V.toFixed(3)]));if(q0[0][0]!==416.561||q0[0][1]!==2145.374/* v13.5 曲型副壩前後斷面 */)fail('u.tcproj 數量變了 '+q0[0]);
// B1
const b1=await pg.evaluate(()=>{const rv0=state.revs[0],eAt=(rv,s)=>rvAt(rv,s,rvEDefAt(s)).e,ss=[20,60,99,201,260,350,420],bf=ss.map(s=>eAt(rv0,s));
 const c=rvNorm(JSON.parse(JSON.stringify(Object.assign({},rv0,{id:null}))));c.s0=100;c.s1=200;c.cps=[];state.revs.push(c);RV_SIG='';rebuildAlignmentAndSections();v105RvCut(state.revs.length-1);
 let m=0;state.revs.filter(r=>r.side==='L'&&r!==c).forEach(r=>{const l=rvLim(r);ss.forEach((s,k)=>{if(s>=l.a&&s<=l.b)m=Math.max(m,Math.abs(eAt(r,s)-bf[k]))})});return m});
console.log('B1 截開後最大 e 變化',b1.toFixed(3));if(b1>0.03)fail('B1 截開後牆線跳 '+b1);
await pg.evaluate(()=>undoLastAction());await pg.waitForTimeout(800);
// B2
await pg.evaluate(()=>{setViewMode('2D');setTool('PAN');state.structSel=-1;rvSel(0)});await pg.waitForTimeout(300);
const pt=await pg.evaluate(()=>{const s=state.structs[0],g=getPointAndNormalAtStation(+s.sta);const c=state.cam2D;c.cx=g.x;c.cy=g.y;c.scale=6;render2DCAD();const q=worldToScreen2D(g.x,g.y),r=cadCanvas.getBoundingClientRect();return {x:r.left+q.x,y:r.top+q.y};});
const nr=await pg.evaluate(()=>state.revs.length);await pg.mouse.click(pt.x,pt.y);await pg.waitForTimeout(400);await pg.keyboard.press('Delete');await pg.waitForTimeout(500);
if(await pg.evaluate(()=>state.revs.length)!==nr)fail('B2 點壩後 Delete 刪到護岸');await pg.evaluate(()=>{if(state.undoStack.length)undoLastAction()});await pg.waitForTimeout(600);
// B4
const b4=await pg.evaluate(()=>{const rv=state.revs.find(r=>r.type==='rwc')||(rvAdd('L',20,60,'rwc'),state.revs[state.revs.length-1]);rebuildAlignmentAndSections();const k=()=>{const q=rv._q||{};return JSON.stringify(q.rb||q.rebar||q.R||q)};const a=k();dcSet('fsR',2800);dcAfter&&dcAfter();const b=k();dcSet('fsR',4200);dcAfter&&dcAfter();const c=k();return [a===b&&b===c]}).catch(e=>['ERR '+e.message]);
console.log('B4',b4);if(b4[0]!==false)fail('B4 改鋼筋等級數量沒變 '+b4);
// B5
const b5=await pg.evaluate(()=>{dnAdd('A','wcf');const d=state.dns[state.dns.length-1];d.v106env='road';const j=JSON.parse(JSON.stringify(collectProject()));applyProject(j,'r.tcproj');const d2=state.dns[state.dns.length-1];const e1=d2.v106env;pushUndoSnapshot();undoLastAction();return [e1,state.dns[state.dns.length-1].v106env]});
await pg.waitForTimeout(1500);console.log('B5',b5);if(b5[0]!=='road'||b5[1]!=='road')fail('B5 路邊／坡面遺失 '+b5);
// B6
const b6=await pg.evaluate(()=>{const X0=243000,Y0=2687000,C=x=>({x:X0+x,y:Y0+20*Math.sin(x/60)}),N=x=>{const d=20/60*Math.cos(x/60),l=Math.hypot(1,d);return {x:-d/l,y:1/l}};
 const edge=(o,a,b)=>{const p=[];for(let x=a;x<=b+1e-9;x+=2){const c=C(x),n=N(x);p.push({x:c.x+n.x*o,y:c.y+n.y*o})}return p};
 const run=(A,B)=>{state.rawCadPolys=A.concat(B).map(p=>({pts:p,layer:'R'}));ACL.mode='edge';V105E.S=[state.rawCadPolys.slice(0,A.length),state.rawCadPolys.slice(A.length)];V105E.ph=1;v93EdgeRun();const xs=ACL.res.path.map(p=>p.x);let bk=0;for(let i=1;i<xs.length;i++)if(xs[i]<xs[i-1]-0.01)bk+=xs[i-1]-xs[i];return [+bk.toFixed(2),ACL.res.ips.length]};
 const r=[run([edge(3,0,200)],[edge(-3,0,200),edge(-3,0,200)]),run([edge(3,0,110),edge(3,90,200)],[edge(-3,0,200)])];v109EdgeRev();const bp=ACL.res.path[0].x-X0;ACL.mode=null;ACL.res=null;return r.concat([+bp.toFixed(1)])});
console.log('B6',JSON.stringify(b6));if(b6[0][0]>0||b6[0][1]<5||b6[1][0]>0)fail('B6 重疊路邊線折返 '+JSON.stringify(b6));if(b6[2]<150)fail('U6 反向沒換 BP');
await pg.evaluate(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync(ENV.PROJ,'utf8'));await pg.waitForTimeout(2500);
// B7、B8、U4
const b7=await pg.evaluate(()=>{state.hy=state.hy||{};state.hy.Q=[{s0:100,s1:200,q:50}];v103CenterOpen();pushUndoSnapshot();undoLastAction();const open=!!document.getElementById('v103CenDlg')||!!V103C.pre;v103CenterOpen();v103CenterApply();const q=state.hy.Q[0];const n=state.axisNodes.length;v103CenterOpen();const again=!!V103C.pre;if(again)v103CenterCancel&&v103CenterCancel();return [open,q.s0,q.s1,n,again]});
console.log('B7/B8/U4',b7);if(b7[0])fail('B7 復原後預覽還開著');if(b7[1]===100&&b7[2]===200)fail('B8 水力分段沒換算');if(b7[4])fail('U4 第二次置中又開預覽');
// B9
const b9=await pg.evaluate(()=>{dnAdd('A','lwp');const d=state.dns[state.dns.length-1];d.p=d.p||{};d.p.hp=0;const c=v97Checks(d);return [c.some(x=>/參數無效/.test(x.t)),c.every(x=>!/NaN|Infinity/.test(x.t))]});
console.log('B9',b9);if(!b9[0]||!b9[1])fail('B9 '+b9);
// U7
await pg.evaluate(()=>{switchSideTab('tab-dn',document.querySelector('.panel-tab[data-tab="tab-dn"]'));dnAdd('A','wcf')});await pg.waitForTimeout(800);
if(await pg.evaluate(()=>!!document.querySelector('#dnPanel .sec-card.folded')))fail('U7 新增設施後卡片仍摺疊');
// 30
const m30=await pg.evaluate(()=>{state.exo=state.exo||[];state.exo.push({id:'x1',kind:'dam',name:'既有防砂壩',s0:120,s1:121,w:2,side:''},{id:'x2',kind:'dam',name:'既有防砂壩',s0:250,s1:262,w:2,side:''});rebuildAlignmentAndSections();const o=v102ExProf(-1e9,1e9);const r=[o.dam.length,(o.mark||[]).map(m=>m.n).join(',')];state.exo.splice(-2,2);rebuildAlignmentAndSections();return r});
console.log('30',m30);if(m30[0]!==0||m30[1]!=='1,2')fail('30 既有壩只標位置 '+m30);
// 31
await pg.evaluate(()=>{switchSideTab('tab-align',document.querySelector('.panel-tab[data-tab="tab-align"]'));setViewMode('2D');setTool('ADD_STRUCT');});await pg.waitForTimeout(300);
const sp=await pg.evaluate(()=>{const k=state.sections.find(s=>s.sta>60);const g=getPointAndNormalAtStation(k.sta+0.6);state.cam2D.cx=g.x;state.cam2D.cy=g.y;state.cam2D.scale=6;render2DCAD();const q=worldToScreen2D(g.x+g.nx*2,g.y+g.ny*2);const r=cadCanvas.getBoundingClientRect();return {x:r.left+q.x,y:r.top+q.y,sta:k.sta}});
await pg.mouse.move(sp.x,sp.y);await pg.mouse.move(sp.x+1,sp.y);await pg.waitForTimeout(400);
const s31=await pg.evaluate(()=>V109.snap&&V109.snap.sta);console.log('31',s31,sp.sta);if(!(Math.abs(s31-sp.sta)<0.01))fail('31 沒鎖到樁號');await pg.evaluate(()=>setTool('PAN'));
// 32
await pg.evaluate(()=>{rvSel(0);rvAdd('L',4.5,4.5,'grav');pgOpen('rv',state.revs.length-1)});await pg.waitForTimeout(1200);
const sel='#pgBody input[data-rv="s1"]';await pg.fill(sel,'30');await pg.press(sel,'Enter');await pg.waitForTimeout(800);
await pg.evaluate(()=>{const s=document.querySelector('#pgBody input[data-rv="s1"]').closest('.rvsta')||document.querySelector('#pgBody input[data-rv="s1"]').parentNode;[...s.querySelectorAll('button')].find(x=>/▶/.test(x.textContent)).click()});await pg.waitForTimeout(800);
const s32=await pg.evaluate(()=>state.revs[state.rvSel].s1);console.log('32',s32);if(!(s32>30))fail('32 專頁 ▶ 沒反應 '+s32);
// 33
await pg.evaluate(()=>{const a=state.alignment.startSta;const rv=state.revs[state.rvSel];rv.s0=a;rv.s1=a+32.87;rv.cps=[{s:a,e:13},{s:a+18,e:11.1},{s:a+32.87,e:7}];RV_SIG='';rebuildAlignmentAndSections();pgOpen('rv',state.rvSel);pgView('2D');setTool('PAN')});await pg.waitForTimeout(900);
await pg.evaluate(()=>{const rv=state.revs[state.rvSel];const hp=rvCpPt(rv,rv.cps[0]);state.cam2D.cx=hp.x;state.cam2D.cy=hp.y;state.cam2D.scale=8;requestRedraw()});await pg.waitForTimeout(600);
const h=await pg.evaluate(()=>{const rv=state.revs[state.rvSel];const hp=rvCpPt(rv,rv.cps[0]);const q=worldToScreen2D(hp.x,hp.y);const r=cadCanvas.getBoundingClientRect();return {x:r.left+q.x,y:r.top+q.y}});
await pg.mouse.move(h.x,h.y);await pg.mouse.down();await pg.mouse.move(h.x+25,h.y+25,{steps:5});await pg.mouse.up();await pg.waitForTimeout(800);
const c33=await pg.evaluate(()=>state.revs[state.rvSel].cps[0]);console.log('33 drag',c33);if(c33.e===13)fail('33 專頁樁號線上控制點拖不動');
const n33=await pg.evaluate(()=>state.revs[state.rvSel].cps.length);const h2=await pg.evaluate(()=>{const rv=state.revs[state.rvSel];const hp=rvCpPt(rv,rv.cps[1]);const q=worldToScreen2D(hp.x,hp.y);const r=cadCanvas.getBoundingClientRect();return {x:r.left+q.x,y:r.top+q.y}});
await pg.mouse.click(h2.x,h2.y,{button:'right'});await pg.waitForTimeout(600);const n33b=await pg.evaluate(()=>state.revs[state.rvSel].cps.length);if(n33b!==n33-1)fail('33 右鍵沒刪控制點 '+n33+'→'+n33b);
await pg.mouse.dblclick(h2.x,h2.y);let n33c=n33b;for(let i=0;i<12&&n33c===n33b;i++){await pg.waitForTimeout(500);n33c=await pg.evaluate(()=>state.revs[state.rvSel].cps.length);}/* v14.2：機器忙時重畫較慢，最多等 6 秒 */if(n33c!==n33b+1)fail('33 雙擊沒加控制點 '+n33b+'→'+n33c);
console.log(errs);console.log(errs.length?'FAIL':'noerr');await b.close();})();
