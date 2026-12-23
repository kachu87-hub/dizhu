// v13.5：工項型式圖卡縮圖預先畫好 → src/tcv4/v135thumbs.js（const V135_TH = {id: dataURL}）
// 用法：python3 src/tcv4/build.py && NODE_PATH=$(npm root -g) node src/tests/tools/gen_thumbs135.cjs && python3 src/tcv4/build.py
// 改了任何型式的預設參數或縮圖畫法後要重跑；沒重跑也不會錯（表裡沒有或對不上的由執行時再畫）
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..', '..'), HTML = process.env.DIZHU_HTML || path.join(ROOT, 'dist', 'index.html'), OUT = path.join(ROOT, 'src', 'tcv4', 'v135thumbs.js');
(async () => {
  const b = await chromium.launch(), pg = await b.newPage();
  await pg.goto('file://' + HTML); await pg.waitForTimeout(1500);
  const T = await pg.evaluate(() => {
    V135.TH = {}; if (typeof V132 !== 'undefined' && V132.TH) V132.TH.clear();
    const o = {}; catItems().forEach(it => { if (!it || it.pend || !['st', 'rv', 'dn'].includes(it.kind)) return; try { const u = catThumb(it); if (u && /^data:image/.test(u)) o[it.id] = u; } catch (e) { } });
    return o;
  });
  await b.close();
  const keys = Object.keys(T).sort();
  fs.writeFileSync(OUT, '/* v13.5 工項型式圖卡縮圖（建置前預先畫好；src/tests/tools/gen_thumbs135.cjs 產生，勿手改） */\nconst V135_TH = {\n' + keys.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(T[k])}`).join(',\n') + '\n};\n');
  console.log('寫出', OUT, keys.length, '張', (fs.statSync(OUT).size / 1024).toFixed(0), 'KB');
})();
