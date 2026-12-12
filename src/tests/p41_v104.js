// v10.4 新標準圖 10 項回歸：預設數量對原圖、名冊加入、標準圖、3D、件數取整、岸側構造不產生落差；全部 OK 印 noerr
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:950}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('dialog',d=>d.accept());
await pg.addInitScript(()=>{try{localStorage.setItem('dizhu.demNet',JSON.stringify({on:false}))}catch(e){}});
await pg.goto('file:///home/claude/tcv4/DiZhu_v11.6.html');await pg.waitForTimeout(1200);
const T=fs.readFileSync('/home/claude/u.tcproj','utf8');await pg.evaluate(t=>applyProject(JSON.parse(t),'u.tcproj'),T);await pg.waitForTimeout(2000);
const res=[];const rep=(n,ok,msg)=>{res.push(ok);console.log((ok?'OK   ':'FAIL ')+n+'　'+msg);};
// 1 預設參數數量＝原圖（差異項見 84 號對照表）
let r=await pg.evaluate(()=>{const E={tro:[['210',96.42],['鋼筋',8364.78],['挖方',303.89]],tzs:[['混凝土砌塊石',162.4],['挖方',342.3]],scd:[['壩體底版',192.96],['場鑄基樁混凝土',56.3],['基樁主筋',5683.44],['基樁內外箍筋',4292.87]],tdr:[['截水溝',5.62],['TGB',4]],fst:[['防汛階梯',31.6],['A 筋',169.62]],sgs2:[['280',83.87],['植筋',640]]},bad=[];
 for(const k in E){const T=TCO_S[k],o=T.run(Object.assign({},T.DEF),{draw:false});E[k].forEach(([n,v])=>{const x=o.rows.find(q=>q.name.includes(n));if(!x||Math.abs(+x.qty-v)>0.02*Math.max(1,v)/2)bad.push(k+':'+n+'='+(x?(+x.qty).toFixed(2):'無')+'≠'+v);});}return bad;});
rep('1 預設數量對原圖',!r.length,r.join('；')||'全部相符');
// 2 名冊加入＋標準圖＋3D
r=await pg.evaluate(()=>{const bad=[],o={};['gro','tro','tzs','scd','tdr','sst','fst','sgs2'].forEach(k=>{state.structs=[];catOpen('add');catPick('sl:'+k);const i=document.getElementById('stSta');if(i)i.value='150';stAddFromInputs();const st=state.structs.find(s=>s.sty===k);if(!st){bad.push(k+' 未加入');return;}
  const P=stStdPrims(st).P.length,O=V3D.mesh&&V3D.mesh.O||[0,0,0],M=v3dMesh(),E=v3dMesh();v3dStruct(st,O,M,E,v3dMesh());const n=M.p.length/9;o[k]=P+'/'+n;if(P<50||n<12)bad.push(k+' 圖 '+P+' 3D '+n);});return {bad,o};});
rep('2 名冊加入／標準圖／3D',!r.bad.length,r.bad.join('；')||JSON.stringify(r.o));
// 3 岸側構造不改縱斷面
r=await pg.evaluate(()=>{const a=state.alignment.startSta;state.structs=[];rebuildAlignmentAndSections();const z0=getDesignZBefore(a+170);const o=[];['gro','sst','fst'].forEach(k=>{state.structs=[];stAdd(a+150,'sill');state.structSel=0;sltSetType(k);rebuildAlignmentAndSections();o.push(k+':'+(getDesignZBefore(a+170)-z0).toFixed(3));});return o;});
rep('3 岸側構造無落差',r.every(x=>/:-?0\.000$/.test(x)),r.join(' '));
// 4 塊狀護欄、土袋溝件數取整
r=await pg.evaluate(()=>{const a=state.alignment.startSta,U=/^(支|塊|片|個|座|只)$/,bad=[],o=[];['blk','peb'].forEach(k=>{state.dns=[];dnAdd('A',k);const d=state.dns[0];d.s0=a+10;d.s1=a+73.7;d._k=null;rebuildAlignmentAndSections();dnRows(d).forEach(q=>{if(U.test(q.u)&&Math.abs(q.v-Math.round(q.v))>1e-6)bad.push(k+':'+q.it+'='+q.v);});o.push(k+':'+dnRows(d).length+'列');});return {bad,o};});
rep('4 件數取整',!r.bad.length,r.bad.join('；')||r.o.join(' '));
console.log(res.every(x=>x)&&!errs.length?'noerr':'ERR '+errs.slice(0,5).join(' | '));await b.close();})();
