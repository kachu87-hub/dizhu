// v11.0 回歸：A 階梯式固床工鋼筋依配置、B 擋土牆（被動土壓只擋土牆、平面淺綠、說明）、C 農路、D 鋪面類別、F 面板、I 既有壩高程；全部 OK 印 noerr
const ENV=require('./env.cjs');
const L=require('./lib109.cjs');
(async()=>{const {b,pg,errs,fail}=await L.open({proj:ENV.PROJ});
 const A=await pg.evaluate(()=>{const o={};for(const t of ['stepgs','sgs2'])for(const [k,R] of [['s',{}],['2',{p_N_tiers:2}],['4',{p_N_tiers:4}],['k',{p_rbmode:'KGM3'}]]){const r=TCO_S[t].run(Object.assign({p_top_ovf:'0'}/* v14.2：驗原胸牆高 */,R));o[t+k]=r.rows.find(x=>/鋼筋/.test(x.name)).qty;}return o;});
 console.log('A',A);
 for(const t of ['stepgs','sgs2']){const e0=t==='stepgs'?2595.37:2586.48/*v13.9 stepgs 頂牆貼背坡*/;if(Math.abs(A[t+'s']-e0)>1)fail('A 預設 '+t+' '+A[t+'s']);if(t==='sgs2'&&Math.abs(A[t+'k']-2478.24)>1)fail('A kg/m³ '+t+' '+A[t+'k']);if(!(A[t+'2']<A[t+'s']&&A[t+'s']<A[t+'4']))fail('A 層數單調 '+t);if(A[t+'4']/A[t+'s']>1.15)fail('A 4 層不應等比例 '+t);}
 const B=await pg.evaluate(()=>{const g=state.revs.filter(r=>r.type==='grav').map(r=>[v107PP(r),wcCalc(r).Pp||0]);rvAdd('L',20,60,'rwc');const w=state.revs[state.revs.length-1];const R=wcCalc(w);
  state.wc=state.wc||{};const gr=state.revs.find(r=>r.type==='grav');state.wc[gr.id]=Object.assign({},state.wc[gr.id],{pp:1});const g1=wcCalc(gr).Pp||0;delete state.wc[gr.id].pp;
  return {g,w:[v107PP(w),R.Pp||0],g1,col:[v110RvCol(w),v110RvAci(w),v110RvCol(gr),v110RvAci(gr)],note:TC_TYPES.rwc.note,lg:(V101LG.find(x=>x.k==='wall')||{}).aci};});
 console.log('B',JSON.stringify(B));
 if(B.g.some(x=>x[0]||x[1]>0))fail('B 護岸預設不計被動土壓');if(!(B.w[0]&&B.w[1]>0))fail('B 擋土牆預設計入');if(!(B.g1>0))fail('B 護岸勾選後計入');
 if(B.col[1]!==91||B.col[3]!==7||B.lg!==91)fail('B 顏色');if(/kg\/m³ 估算並/.test(B.note))fail('B 說明文字');
 const dx=await pg.evaluate(()=>{const t=buildFullDXF();return (String(t).match(/REV_TOE\r?\n\s*62\r?\n\s*91\r?\n/g)||[]).length});if(dx<1)fail('B DXF 擋土牆色 '+dx);
 const C=await pg.evaluate(()=>{const o={};['F1','F2','F3','F4'].forEach(k=>{state.roadRule=k;state.paves=[v90PvNorm({s0:0,s1:300,cls:'CRS',wL:2,wR:2})];const c=v90PvChecks();o[k]=[c.length,c.some(x=>/第 22 點/.test(x.msg)),c.some(x=>/加寬/.test(x.msg))];});
  o.t=[v110Widen(V110F.F3,25),v110Super(V110F.F1,25),v110LenMax(V110F.F2,7.5),v110CurveG(V110F.F4,12),v110Widen(V110F.F1,120)];state.roadRule='';state.paves=[];return o;});
 console.log('C',JSON.stringify(C));if(JSON.stringify(C.t)!=='[1.1,5.2,350,7,0]')fail('C 查表 '+C.t);['F2','F3','F4'].forEach(k=>{if(!C[k][1])fail('C 第22點 '+k);});
 const D=await pg.evaluate(()=>{state.v110cls=[{k:'U1',name:'透水鋪面',t:12}];v110ClsReg();state.paves=[v90PvNorm({s0:0,s1:50,cls:'U1',wL:2,wR:2}),v90PvNorm({s0:50,s1:80,cls:'AC',wL:2,wR:2})];const j=JSON.parse(JSON.stringify(collectProject()));return [state.paves[1].t,j.data.v110&&j.data.v110.pvCls.length,JSON.stringify(j)];});
 if(D[0]!==7.5||D[1]!==1)fail('D AC 厚／自訂類別存檔 '+D.slice(0,2));
 await pg.evaluate(t=>applyProject(JSON.parse(t),'y.tcproj'),D[2]);await pg.waitForTimeout(2500);
 const D2=await pg.evaluate(()=>[state.paves.map(p=>p.cls).join(','),(V90P.cls.U1||{}).name]);if(D2[0]!=='U1,AC'||D2[1]!=='透水鋪面')fail('D 重開 '+D2);
 const F=await pg.evaluate(()=>{const gi=EARTH_GROUPS.findIndex(g=>g.name==='樁號表');return [VIEW_GROUPS.PROFILE.includes(gi),VIEW_GROUPS.CROSS.includes(gi),!!document.querySelector('#crossFloatingBar .v110sta'),!!document.querySelector('#profileFloatingBar .v110sta'),(document.getElementById('v110old')||{querySelectorAll:()=>[]}).querySelectorAll('input,select').length]});
 console.log('F',F);if(F[0]||F[1]||!F[2]||!F[3]||F[4]<4)fail('F 面板 '+F);
 await b.close();
 // I 既有壩高程（真實 DXF 專案）
 const o2=await L.open({proj:L.FX+'u1147_pts.tcproj',wait:5000});const I=await o2.pg.evaluate(()=>{const n0=state.exo.length;v100XLayerRun({'$00370':'dam'});const E=state.exo.slice(n0);return [E.length,E.filter(q=>Number.isFinite(q.zt)).length,v109ExMarkList((v102ExProf(-1e9,1e9).mark||[]))];});
 console.log('I',I[0],I[1],I[2].slice(0,120));if(I[0]<20||I[1]<I[0]*0.8||!/頂 EL/.test(I[2]))fail('I 既有壩高程');
 errs.push(...o2.errs);await o2.b.close();
 console.log(errs);console.log(errs.length?'FAIL':'noerr');})();
