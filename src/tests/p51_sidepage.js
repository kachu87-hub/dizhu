// v10.9 ④側欄與專頁功能對照：選中的護岸／結構物，側欄卡片與專頁各有哪些功能（按鈕呼叫的函式、可改欄位）。
// 列出「只有側欄有」「只有專頁有」；名單外新出現的差異才算 FAIL（fixtures/p51_known.txt）；全部 OK 印 noerr
const L=require('./lib109.cjs');const fs=require('fs');
(async()=>{const {b,pg,errs,fail}=await L.open({proj:'/home/claude/u.tcproj'});
 const feat=sel=>pg.evaluate(sel=>{const S=new Set();document.querySelectorAll(sel).forEach(root=>{root.querySelectorAll('[onclick],[onchange],[oninput]').forEach(e=>{const c=(e.getAttribute('onclick')||'')+';'+(e.getAttribute('onchange')||'')+';'+(e.getAttribute('oninput')||'');
   (c.match(/[A-Za-z_$][\w$]*(?=\()/g)||[]).filter(f=>!/^(event|stopPropagation|preventDefault|if|parseFloat|Number|String|this|confirm|setTimeout)$/.test(f)).forEach(f=>{const k=f+(e.dataset&&e.dataset.rv?'.'+e.dataset.rv:'')+(/'([a-zA-Z_]\w*)'/.exec(c)?':'+/'([a-zA-Z_]\w*)'/.exec(c)[1]:'');S.add(k)});});});return [...S].sort()},sel);
 const cmp=async(kind,sideSel,openSide,openPg)=>{await pg.evaluate(openSide);await pg.waitForTimeout(600);const A=await feat(sideSel);
  await pg.evaluate(openPg);await pg.waitForTimeout(900);const B=await feat('#pgBody, #pgHead, #pgLeft');await pg.evaluate(()=>{try{pgClose()}catch(e){}});await pg.waitForTimeout(300);
  const onlyA=A.filter(x=>!B.includes(x)),onlyB=B.filter(x=>!A.includes(x));console.log(`== ${kind}：側欄 ${A.length} 項、專頁 ${B.length} 項`);console.log('  只有側欄：',onlyA.join(' '));console.log('  只有專頁：',onlyB.join(' '));
  return onlyA.map(x=>kind+' 只有側欄 '+x).concat(onlyB.map(x=>kind+' 只有專頁 '+x));};
 const tabEarth="const el=document.querySelector('.panel-tab[data-tab=\"tab-earth\"]');switchSideTab('tab-earth',el);";
 let D=[];
 D=D.concat(await cmp('護岸','#rvBox, #rvCard',new Function(tabEarth+"v101GoEg&&0;rvSel(0);rvRenderUI();const c=document.getElementById('rvCard');c&&c.classList.remove('folded');"),()=>pgOpen('rv',0)));
 D=D.concat(await cmp('結構物','#stBox',new Function(tabEarth+"state.structSel=0;try{stRenderUI()}catch(e){};const c=document.getElementById('stCard');c&&c.classList.remove('folded');"),()=>pgOpen('st',0)));
 fs.writeFileSync('/home/claude/out/p51_diff.txt',D.join('\n'));
 const kp='/home/claude/tests/fixtures/p51_known.txt';if(fs.existsSync(kp)){const K=fs.readFileSync(kp,'utf8').split('\n');D.filter(d=>!K.includes(d)).forEach(d=>fail('新差異 '+d));}
 console.log(errs.slice(0,10));console.log(errs.length?'FAIL':'noerr');await b.close();})();
