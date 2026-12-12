// v10.9 ②隨機操作序列：新增／刪除結構物、護岸、控制點、排水、拖曳護岸控制點、Ctrl+Z、存檔重開，
const ENV=require('./env.cjs');
// 每次 Ctrl+Z 後的存檔內容必須等於該動作之前；存檔重開必須一致；全部 OK 印 noerr（SEEDS 可指定種子）
const L=require('./lib109.cjs');
const SEEDS=(process.env.SEEDS||'11,23,37').split(',').map(Number),N=+(process.env.NOPS||30);
(async()=>{const all=[];
for(const seed of SEEDS){
 const {b,pg,errs,fail}=await L.open({proj:ENV.PROJ});await L.defSig(pg);
 let r=seed;const rnd=()=>{r=(r*1103515245+12345)%2147483648;return r/2147483648};const pick=a=>a[Math.floor(rnd()*a.length)];
 const model=[];const log=[];
 const ops=['stAdd','stDel','rvAdd','rvDel','cpAdd','cpDrag','dnAdd','dnDel','undo','undo','reopen'];
 for(let k=0;k<N;k++){const op=pick(ops),u=rnd(),v=rnd();
  const before=await pg.evaluate(()=>({sig:__sig(),n:state.undoStack.length,ns:state.structs.length,nr:state.revs.length,nd:(state.dns||[]).length}));
  if(op==='undo'){if(!model.length)continue;await pg.evaluate(()=>undoLastAction());await pg.waitForTimeout(250);const want=model.pop();const now=await pg.evaluate(()=>__sig());
   const d=await pg.evaluate(([a,b])=>__diff(a,b),[want.sig,now]);log.push('undo('+want.op+')'+(d.length?' ✗'+d:''));if(d.length)fail(`seed ${seed} 第 ${k} 步 復原「${want.op}」後不一致：${d}`);continue;}
  if(op==='reopen'){await pg.evaluate(()=>{applyProject(JSON.parse(JSON.stringify(collectProject())),'re.tcproj')});await pg.waitForTimeout(2200);const now=await pg.evaluate(()=>__sig());const d=await pg.evaluate(([a,b])=>__diff(a,b),[before.sig,now]);
   log.push('reopen'+(d.length?' ✗'+d:''));if(d.length)fail(`seed ${seed} 第 ${k} 步 存檔重開不一致：${d}`);model.length=0;continue;}
  const ok=await pg.evaluate(([op,u,v])=>{const al=state.alignment,a=al.startSta,len=al.endSta-al.startSta;
   if(op==='stAdd'){stAdd(+(a+len*(0.05+0.9*u)).toFixed(2),'dam');return 1}
   if(op==='stDel'){const L=state.structs.map((s,i)=>[s,i]).filter(x=>!x[0].par);if(!L.length)return 0;stDel(L[Math.floor(u*L.length)][1]);return 1}
   if(op==='rvAdd'){const s0=a+len*0.8*u;rvAdd(u<0.5?'L':'R',+s0.toFixed(2),+(s0+10+30*v).toFixed(2),'grav');return 1}
   if(op==='rvDel'){if(!state.revs.length)return 0;rvSel(Math.floor(u*state.revs.length));rvDel();return 1}
   if(op==='cpAdd'){if(!state.revs.length)return 0;const rv=state.revs[Math.floor(u*state.revs.length)];const Lm=rvLim(rv),s=Lm.a+(Lm.b-Lm.a)*(0.2+0.6*v);v109CpInsert(rv,{s,e:rvAt(rv,s,rvEDefAt(s)).e+1});return 1}
   if(op==='dnAdd'){dnAdd('A',u<0.5?'rect':'wcf');return 1}
   if(op==='dnDel'){if(!(state.dns||[]).length)return 0;dnDel(Math.floor(u*state.dns.length));return 1}
   return 0},[op,u,v]).catch(e=>{fail(`seed ${seed} ${op} 例外 ${e.message.slice(0,120)}`);return 0});
  if(op==='cpDrag'){// 實際用滑鼠拖護岸控制點（平面圖，平移工具）
   const p=await pg.evaluate(u=>{const L=state.revs.map((rv,i)=>[rv,i]).filter(x=>(x[0].cps||[]).length);if(!L.length)return null;const [rv,i]=L[Math.floor(u*L.length)];rvSel(i);setViewMode('2D');setTool('PAN');
    const hp=rvCpPt(rv,rv.cps[0]);state.cam2D.cx=hp.x;state.cam2D.cy=hp.y;state.cam2D.scale=8;requestRedraw();return 1},u);
   if(p){await pg.waitForTimeout(300);const q=await pg.evaluate(()=>{const rv=state.revs[state.rvSel];const hp=rvCpPt(rv,rv.cps[0]);const s=worldToScreen2D(hp.x,hp.y);const r=document.getElementById('cadCanvas').getBoundingClientRect();return {x:r.left+s.x,y:r.top+s.y}});
    await pg.mouse.move(q.x,q.y);await pg.mouse.down();await pg.mouse.move(q.x+15,q.y+12,{steps:4});await pg.mouse.up();await pg.waitForTimeout(400);}
  }
  await pg.waitForTimeout(150);
  const n1=await pg.evaluate(()=>state.undoStack.length);
  if(n1===before.n+1||(before.n>=40&&n1===40)){model.push({op,sig:before.sig});if(model.length>40)model.shift();log.push(op);}
  else if(n1>before.n+1){log.push(op+'(+'+(n1-before.n)+'快照)');model.length=0;console.log(`ℹ seed ${seed} ${op} 一次推 ${n1-before.n} 個復原快照`);}
  else if(op!=='cpDrag'||n1!==before.n)log.push(op+'(無)');
 }
 console.log('seed',seed,log.join(' → '));all.push(...errs);await b.close();}
console.log(all);console.log(all.length?'FAIL':'noerr');})();
