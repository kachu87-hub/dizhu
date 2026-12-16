// v12.2：截圖／列印腳本，跑完且頁面無錯誤即印 noerr（原本不印，runall 會誤判失敗）
const ENV=require('./env.cjs');
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage();const _pe=[];pg.on('pageerror',e=>_pe.push(e.message));await pg.goto(ENV.URL);await pg.waitForTimeout(1000);
console.log(JSON.stringify(await pg.evaluate(()=>TC_ORDER.filter(id=>tcType(id).cat==='rev').map(id=>{const d=tcDefaults(id);return [id,tcType(id).label,Object.keys(d).filter(k=>/b|top|t_|wt|B/i.test(k)).map(k=>k+'='+d[k]).join(' ')]})),null,0));await b.close();console.log(_pe.length?'FAIL '+_pe.join(';'):'noerr');})();
