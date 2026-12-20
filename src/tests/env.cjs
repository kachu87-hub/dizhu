// 測試共用路徑：全部可用環境變數覆寫，預設以 repo 為準（不再寫死 /home/claude）
//   DIZHU_HTML  受測 HTML（預設 dist/index.html，沒有就用 repo 根目錄 index.html）
//   DIZHU_PROJ  參考專案（預設 tests/fixtures/u.tcproj；案場資料不在 repo，請自行放入或用環境變數指定）
//   DIZHU_OUT   截圖與輸出資料夾（預設 系統暫存/dizhu-test/）
//   DIZHU_REF   舊版 HTML 參考檔資料夾（p40／p55／p56 用，預設 src/tcv4/ref/）
const path = require('path'), fs = require('fs'), os = require('os'), { pathToFileURL } = require('url');
const T = __dirname, ROOT = path.resolve(T, '..', '..');
const slash = p => p.endsWith(path.sep) ? p : p + path.sep;
const HTML_FILE = process.env.DIZHU_HTML || [path.join(ROOT, 'dist', 'index.html'), path.join(ROOT, 'index.html')].find(f => fs.existsSync(f));
exports.HTML_FILE = HTML_FILE;
exports.URL = pathToFileURL(path.resolve(HTML_FILE)).href;
exports.PROJ = process.env.DIZHU_PROJ || path.join(T, 'fixtures', 'u.tcproj');
exports.DEMO = path.join(T, 'fixtures', 'demo.tcproj');
exports.FX = slash(path.join(T, 'fixtures'));
exports.REF = slash(process.env.DIZHU_REF || path.join(ROOT, 'src', 'tcv4', 'ref'));
exports.OUT = slash(process.env.DIZHU_OUT || path.join(os.tmpdir(), 'dizhu-test'));
['', 'p2', 'p3', 'man63', 's57', 'prev/shots'].forEach(d => fs.mkdirSync(path.join(exports.OUT, d), { recursive: true }));
// v11.9：背填面坡度預設改 0（57 號）。與舊版比對的測試在新版載入後執行此段，改回舊預設 0.05 再比（g 的差異由 p61 檢查）
exports.G05 = `if (typeof V119 !== 'undefined') { TC_COMMON_DEF.g = 0.05; RV_DEF.g = 0.05; (state.revs || []).forEach(r => { r.p.g = 0.05; }); RV_SIG = ''; RV_ZDIRTY = true; rebuildAlignmentAndSections(); }`;
// v13.3：護岸橫斷照標準圖、C 類 PC 打底／背填礫石改回 v13.2（關閉）再與舊版比
exports.V133 = `if (typeof V133 !== 'undefined') { V133_CW.forEach(k => { const T = TC_TYPES[k]; if (T) T.items = T.items.filter(x => x.k !== 'pc' && x.k !== 'gbf'); }); try { localStorage.setItem('dizhu.v133x', '0'); } catch (e) {} (state.revs || []).forEach(r => { if (V133_CW.includes(r.type)) { r.p.tpc = 0; r.p.tgv = 0; } }); RV_SIG = ''; RV_ZDIRTY = true; rebuildAlignmentAndSections(); try { rvRecalc(); } catch (e) {} }`;
