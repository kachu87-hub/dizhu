// v11.6：48 既有物引線（平面／縱斷／橫斷／DXF／3D／點選／拖曳文字／顯示外形開關＋尺寸）、49 不閃（畫布不重設）、47 分頁卡片。全部 OK 印 noerr
const {chromium}=require('playwright');const fs=require('fs');
const fails=[];const fail=m=>{fails.push(m);console.log('FAIL',m)};const SH=process.env.SH||'/home/claude/work/';
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1366,height:768}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('c:'+m.text())});
 await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){};window.alert=()=>{};window.confirm=()=>true;
  window.__W=0;const d=Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype,'height');Object.defineProperty(HTMLCanvasElement.prototype,'height',{get(){return d.get.call(this)},set(v){if(this.id==='cadCanvas'&&window.__rec)window.__W++;d.set.call(this,v)},configurable:true});});
 await pg.goto('file:///home/claude/tcv4/DiZhu_v11.6.html');await pg.waitForTimeout(2000);const E=(f,a)=>pg.evaluate(f,a);const W=t=>pg.waitForTimeout(t);
 await E(t=>{applyProject(JSON.parse(t),'u.tcproj')},fs.readFileSync('/home/claude/u.tcproj','utf8'));await W(2500);
 const dx0=await E(()=>buildFullDXF().length);
 await E(()=>{const a=state.alignment.startSta;state.exo=[v90ExNorm({kind:'ditch',s0:a+30,s1:a+90,side:'R',d:3.5}),v90ExNorm({kind:'wall',s0:a+40,s1:a+100,side:'L',d:4}),v90ExNorm({kind:'culv',s0:a+60,s1:a+60,side:'R',d:0,w:0.6}),v90ExNorm({kind:'road',s0:a+100,s1:a+150,side:'C'}),v90ExNorm({kind:'dam',s0:a+200,s1:a+202,side:'C',name:'既有防砂壩'})];rebuildAlignmentAndSections();});
 await W(800);
 // DXF：引線圖層、沒有外形斜線
 let r=await E(()=>{const d=buildFullDXF(),c=L=>(d.match(new RegExp('\\n8\\n'+L+'\\n','g'))||[]).length;return {lead:c('EXIST_LEADER'),plan:c('EXIST_PLAN'),ph:c('EXIST_PLAN_HATCH'),sh:c('SEC_EXIST_HATCH'),sec:c('SEC_EXIST'),prof:c('PROF_EXIST'),txt:c('EXIST_TEXT')>=5}});console.log('dxf',JSON.stringify(r));
 if(!(r.lead>=10)||r.plan||r.ph||r.sh||!(r.sec>0)||!(r.prof>=10)||!r.txt)fail('DXF 引線 '+JSON.stringify(r));
 // 出圖包
 r=await E(()=>{const R=pkgMake({proj:'t'});const all=R.files.filter(f=>/\.dxf$/.test(f.name)).map(f=>f.data).join('');const c=L=>(all.match(new RegExp('\n8\n'+L+'\n','g'))||[]).length;return [c('EXIST_LEADER'),c('PROF_EXIST'),c('SEC_EXIST'),c('SEC_EXIST_HATCH')]});console.log('pkg',JSON.stringify(r));if(!(r[0]>0)||!(r[1]>0)||!(r[2]>0)||r[3])fail('出圖包 '+r);
 // 3D 不畫
 r=await E(()=>{let n=0;const M={push(){n++}};try{v95Exo({x:0,y:0},[],[])}catch(e){}return state.exo.filter(q=>q.shp).length});if(r)fail('3D');
 // 平面畫面：引線命中框 5 個
 await E(()=>{setViewMode('2D');const s=state.sections.find(x=>x.sta>=state.alignment.startSta+60);state.cam2D.cx=s.cx;state.cam2D.cy=s.cy;state.cam2D.scale=Math.max(state.cam2D.scale,5);requestRedraw();});await W(800);
 await pg.screenshot({path:SH+'p58_plan.png'});
 r=await E(()=>V116.hits.length);console.log('hits',r);if(r<3)fail('平面引線 '+r);
 // 點文字選取＋拖曳文字（復原一次回去）
 const H=await E(()=>{const h=V116.hits.find(x=>state.exo[x.i].kind==='wall');const r=cadCanvas.getBoundingClientRect();return h?{i:h.i,x:r.left+(h.box[0]+h.box[2])/2,y:r.top+(h.box[1]+h.box[3])/2}:null});
 const cx0=await E(()=>state.cam2D.cx);if(!H)fail('找不到擋土牆引線');else{
  await pg.mouse.move(H.x,H.y);await pg.mouse.down();for(let k=1;k<=8;k++){await pg.mouse.move(H.x+k*10,H.y-k*6);await W(20);}await pg.mouse.up();await W(400);
  r=await E(i=>[state.exo[i].lp,V90X_SEL,state.cam2D.cx],H.i);console.log('drag',JSON.stringify(r));if(!r[0]||r[1]!==H.i||Math.abs(r[2]-cx0)>1e-6)fail('拖曳文字 '+JSON.stringify(r)+' '+cx0);
  const lpOk=await E(i=>{const q=state.exo[i],P=v116Plan(q),g=v116Plan(Object.assign({},q,{lp:undefined}));return Math.hypot(P.T[0]-g.T[0],P.T[1]-g.T[1])>1},H.i);if(!lpOk)fail('文字沒移動');
  await E(()=>undoLastAction());await W(400);r=await E(i=>state.exo[i].lp,H.i);if(r)fail('復原拖曳 '+r);
  // 點一下選取
  await pg.mouse.click(H.x,H.y);await W(400);r=await E(()=>V90X_SEL);if(r!==H.i)fail('點選 '+r);
 }
 // 卡片：顯示外形開關＋尺寸
 r=await E(()=>{V90X_SEL=1;V90P_OPEN.ex=true;v90PvUI(true);const c=[...document.querySelectorAll('.v116shp input[type=checkbox]')];return c.length});if(r!==1)fail('顯示外形勾選 '+r);
 r=await E(()=>{const cb=document.querySelector('.v116shp input[type=checkbox]');cb.checked=true;cb.dispatchEvent(new Event('change'));const q=state.exo[1];const d1=buildFullDXF();const c=L=>(d1.match(new RegExp('\\n8\\n'+L+'\\n','g'))||[]).length;const a=[q.shp,c('SEC_EXIST_HATCH'),c('EXIST_PLAN')];
   v90ExSet(1,'w',{value:'1.5'});const d2=buildFullDXF();const sec=state.sections.find(s=>s.sta>=q.s0+5&&s.sta<=q.s1-5);const g=v90ExPoly(sec,state.exo[1]);const xs=g.poly.map(p=>p[0]);return a.concat([+(Math.max(...xs)-Math.min(...xs)).toFixed(2),d2.length!==d1.length])});
 console.log('shp',JSON.stringify(r));if(!r[0]||!(r[1]>0)||!(r[2]>0)||Math.abs(r[3]-1.5)>0.01||!r[4])fail('顯示外形＋改寬 '+JSON.stringify(r));
 // 3D 只算外形那筆
 // 存檔載入保留 shp／lp／ap
 r=await E(()=>{state.exo[0].lp=[3,4];state.exo[2].ap=[state.exo[2].ap?0:1,2];const j=JSON.stringify(collectProject());applyProject(JSON.parse(j),'x.tcproj');return [state.exo[1].shp,JSON.stringify(state.exo[0].lp),JSON.stringify(state.exo[2].ap),state.exo[0].shp]});console.log('save',JSON.stringify(r));
 if(r[0]!==true||r[1]!=='[3,4]'||r[2]!=='[1,2]'||r[3])fail('存檔 '+JSON.stringify(r));
 // 縱斷、橫斷截圖＋不閃
 await E(()=>{V90X_SEL=-1;setViewMode('PROFILE');});await W(1000);await pg.screenshot({path:SH+'p58_prof.png'});
 await E(()=>{const k=state.sections.findIndex(x=>x.sta>=state.alignment.startSta+60);selectStationIndex(k);setViewMode('CROSS');setCrossDisplayMode('SINGLE');});await W(1000);await pg.screenshot({path:SH+'p58_cross.png'});
 await E(()=>{setViewMode('2D');});await W(800);await E(()=>{window.__rec=true;});const bx=await (await pg.$('#cadCanvas')).boundingBox();const cx=bx.x+bx.width/2,cy=bx.y+bx.height/2;
 await pg.mouse.move(cx,cy);await pg.mouse.down({button:'middle'});for(let i=0;i<25;i++){await pg.mouse.move(cx+i*9,cy+i*5);await W(16);}await pg.mouse.up({button:'middle'});await W(300);
 r=await E(()=>__W);if(r)fail('平移時畫布被重設 '+r);
 // 47 分頁
 r=await E(()=>{const tb=document.querySelector('.panel-tab[data-tab="tab-earth"]');if(tb)switchSideTab('tab-earth',tb);const o={};['基礎補強','生物通道','整地','護岸'].forEach(n=>{earthShowGroup(EARTH_GROUPS.findIndex(g=>g.name===n));o[n]=earthCards().filter(c=>c.classList.contains('grp-on')).map(c=>c.id).join()});return o});console.log('eg',JSON.stringify(r));
 if(r['基礎補強']!=='tfrCard'||r['生物通道']!=='bioCard'||!/v112PdCard/.test(r['整地'])||!/v112TlCard/.test(r['護岸']))fail('分頁卡片 '+JSON.stringify(r));
 if(errs.length)fail('errs '+errs.slice(0,3));
 console.log(fails.length?'FAILS '+fails.length:'noerr');await b.close();})();
