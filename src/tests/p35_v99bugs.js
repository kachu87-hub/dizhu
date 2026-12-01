// 59 號 bug 清單第 1～7 項重現檢查：修好後應全部印 OK；最後印 noerr（全部 OK 且無頁面錯誤時）
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v10.1.html');await pg.waitForTimeout(1200);
const T=fs.readFileSync('/home/claude/u.tcproj','utf8');const load=async()=>{await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),T);await pg.waitForTimeout(2000);};
const res=[];const rep=(n,ok,msg)=>{res.push(ok);console.log((ok?'OK   ':'FAIL ')+n+'　'+msg);};
// 1 反向中心線：同一點設計高不變
await load();let r=await pg.evaluate(()=>{const z0=[50,100,300].map(s=>getDesignZBefore(s));v90Reverse();const S=+state.alignment.startSta+ +state.alignment.endSta;const z1=[50,100,300].map(s=>getDesignZBefore(S-s));v90Reverse();return z0.map((z,i)=>+(z1[i]-z).toFixed(3));});
rep('1 反向中心線設計高',r.every(d=>Math.abs(d)<0.001),'差值 '+r.join(', ')+' m');
// 2 v9.8 型式標準圖數量表數字不可截斷
r=await pg.evaluate(()=>{const a=state.alignment.startSta,o={};['cst','gcg','stf','dsr','fw'].forEach(k=>{state.structs=[];stAdd(a+80,'sill');sltSetType(k);rebuildAlignmentAndSections();o[k]=stStdPrims(state.structs[0]).P.filter(p=>p.t==='t'&&/^\d[\d.,]*…$/.test(String(p.s))).length;});return o;});
rep('2 標準圖數量表截斷',Object.values(r).every(n=>n===0),JSON.stringify(r));
// 4 件數取整
await load();r=await pg.evaluate(()=>{const U=/^(支|塊|片|個|座|孔|袋|籠|根|組|處|只)$/,bad=[];
 ['g404','rcb','coir'].forEach(k=>{state.revs=[];rvAdd('L',20,84.3,k);RV_SIG='';rebuildAlignmentAndSections();(state.revs[0]._q.rows||[]).forEach(q=>{if(U.test(q.u)&&Math.abs(q.v-Math.round(q.v))>1e-6)bad.push(k+':'+q.it.slice(0,10)+'='+(+q.v).toFixed(2));});});
 ['gab','bag','wave','pat','lgc'].forEach(k=>{state.dns=[];dnAdd('A',k);const d=state.dns[0];d.s0=10;d.s1=74.3;d._k=null;dnRows(d).forEach(q=>{if(U.test(q.u)&&Math.abs(q.v-Math.round(q.v))>1e-6)bad.push(k+':'+q.it.slice(0,10)+'='+(+q.v).toFixed(2));});});return bad;});
rep('4 件數取整',!r.length,r.slice(0,6).join('；')||'全部整數');
// 5 ◀▶ 偏移可復原
await load();r=await pg.evaluate(()=>{state.structSel=0;stRenderUI();const st=state.structs[0],o0=+st.p.off||0;stOffStep(0.5);const o1=st.p.off;undoLastAction();const st2=state.structs.find(s=>s.id===st.id)||state.structs[0];return [o0,o1,+st2.p.off||0];});
rep('5 偏移按鈕復原',r[2]===r[0]&&r[1]!==r[0],'原 '+r[0]+' → 按鈕 '+r[1]+' → 復原後 '+r[2]);
// 6 附掛工（護岸宿主）不計截斷段
await load();r=await pg.evaluate(()=>{const rv=state.revs[0],L=rvLim(rv);state.att=[v99Norm({host:'rv',hid:rv.id,at:'toe',kind:'rip',s0:L.a,s1:L.b})];rebuildAlignmentAndSections();const wall=rvPiecesInfo(rv).reduce((t,p)=>t+p.b-p.a,0);return [+v99Qty(state.att[0]).L.toFixed(2),+wall.toFixed(2)];});
rep('6 附掛工扣護岸截斷段',Math.abs(r[0]-r[1])<0.01,'附掛長 '+r[0]+' m、護岸實際 '+r[1]+' m');
// 7 超出中心線不計量
r=await pg.evaluate(()=>{const E=state.alignment.endSta;state.att=[v99Norm({host:'cl',side:'L',e:6,kind:'gab',s0:E+50,s1:E+80})];state.paves=[];v90PvAdd();Object.assign(state.paves[0],{s0:E+20,s1:E+70});rebuildAlignmentAndSections();
 const a=v99Qty(state.att[0]).rows.reduce((t,q)=>t+q.v,0),p=ttWorks().filter(w=>/鋪面/.test(w.cat)).reduce((t,w)=>t+w.rows.reduce((s,q)=>s+(+q.v||0),0),0);return [a,p];});
rep('7 超出中心線不計量',r[0]===0&&r[1]===0,'附掛工 '+r[0]+'、鋪面 '+r[1]);
// 3 下拉選單：道路／沿線設施「方向」、盲溝「開孔型式」
await load();r=await pg.evaluate(()=>{const bad=[];[['njn','flip','-1'],['njr','flip','-1'],['rff','flip','-1'],['lwp','flip','-1'],['wcf','flip','-1'],['eco','flip','-1'],['hp','flip','-1'],['bl2','perf_type','FULL']].forEach(([k,f,v])=>{state.dns=[];dnAdd('A',k);state.dnSel=0;dnSet('p.'+f,v);const got=dn2P(state.dns[0])[f];if(String(got)!==v)bad.push(k+'.'+f+' 選 '+v+' 存成 '+got);});return bad;});
rep('3 設施方向／開孔型式下拉',!r.length,r.join('；')||'都有存進去');
if(errs.length)console.log('ERR',errs.slice(0,5));if(res.every(x=>x)&&!errs.length)console.log('noerr');await b.close();})();
