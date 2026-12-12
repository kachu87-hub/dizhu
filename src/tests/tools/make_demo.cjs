// 產生虛擬測試專案 tests/fixtures/demo.tcproj（純虛擬座標，不含任何案場資料）
// 地形：沿 x 方向的 V 形溪谷（溪床寬 6 m、兩岸坡 1:2、縱坡 5%）；中心線 3 個 IP、約 140 m
// 工項：防砂壩 1 座、左右岸重力式護岸、排水溝 1 段；縱斷面由地面產生
// 用法：NODE_PATH=$(npm root -g) node src/tests/tools/make_demo.cjs
const ENV = require('../env.cjs'); const fs = require('fs'); const { chromium } = require('playwright');
const X0 = 1000, Y0 = 2000, pts = []; let id = 1;
for (let x = -10; x <= 160; x += 5) for (let y = -40; y <= 40; y += 4) {
  const a = Math.abs(y), z = 100 + 0.05 * x + (a <= 3 ? 0 : (a - 3) * 0.5) + 0.15 * Math.sin(x / 13 + y / 7);
  pts.push({ id: String(id++), x: X0 + x, y: Y0 + y, z: +z.toFixed(3), code: '' });
}
const data = { points: pts, rawCadPolys: [], rawCadTexts: [],
  axisNodes: [{ x: X0, y: Y0, r: 0 }, { x: X0 + 70, y: Y0 + 2, r: 60 }, { x: X0 + 145, y: Y0, r: 0 }],
  customStations: [], profile: { vips: [], drops: [], calc: [], mode: 'SIMPLE' } };
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1500, height: 950 } }); const errs = [];
  pg.on('pageerror', e => errs.push(e.message)); pg.on('dialog', d => d.accept());
  await pg.addInitScript(() => { try { localStorage.setItem('dizhu.demNet', JSON.stringify({ on: false })) } catch (e) { } });
  await pg.goto(ENV.URL); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(D => {
    applyProject({ app: 'DiZhu', schema: 1, version: 'demo', savedAt: new Date(0).toISOString(), data: D, ui: {} }, 'demo.tcproj');
    v90ProfileFromGround(0.3, 0); state.revs = [];   // 清掉預設全線護岸，只留下面兩段
    stAdd(70, 'dam'); rvAdd('L', 20, 60, 'grav'); rvAdd('R', 20, 60, 'grav');
    dnAdd('A', 'rect'); const d = state.dns[state.dns.length - 1]; d.s0 = 85; d.s1 = 130; d.side = 'R'; d._k = null;
    rebuildAlignmentAndSections();
    setViewMode('2D'); viewFit();
    const P = collectProject(); P.savedAt = new Date(0).toISOString();
    return { P, n: { pts: state.points.length, tri: (state.triangles || []).length, sta: (state.stations || []).length, L: +(state.alignment.endSta - state.alignment.startSta).toFixed(2), vips: state.profile.vips.length, st: state.structs.length, rv: state.revs.length, dn: state.dns.length } };
  }, data);
  await pg.waitForTimeout(500);
  fs.writeFileSync(ENV.DEMO, JSON.stringify(r.P));
  console.log(JSON.stringify(r.n), errs.length ? 'ERR ' + errs.join(' | ') : 'noerr');
  await b.close();
})();
