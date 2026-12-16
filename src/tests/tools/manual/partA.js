const L=require('./lib.js');const {step,ch,sec,para,table,V,tab,view}=L;
(async()=>{const {b,pg,errs}=await L.open();
// ===== 第1章 認識畫面 =====
await L.load(pg);
ch('第 1 章　認識畫面');
para('砥柱開啟後畫面分成幾個固定區域。下圖以參考專案示範，紅框編號對應下表。不論在哪個視圖，頂部列、左側圖示欄、視圖控制與底部狀態列的位置都相同。');
await step(pg,'畫面總覽','紅框編號說明見下表。',{hl:[
 {sel:'.brand, #brand, header img',n:1,text:null},
 {text:'中心線',n:2},{sel:'#btnView2D',n:3},{text:'開啟 DXF',n:4},{sel:'#btnChk',n:5},{sel:'#uimSetBtn',n:6},
 {sel:'.panel-tab[data-tab="tab-data"]',n:7},{sel:'#v91FindIn',n:8},{text:'平面工具',n:9,exact:true},
 {sel:'#toolPan',n:10},{sel:'#uimBLeg',n:11},{box:{x:1543,y:268,width:54,height:340},n:12},{text:'地形導航雷達',n:13},{text:'樁號表',n:14},{sel:'#statusMsg',n:15}]});
table(['編號','區域','用途'],[
['1','標誌與版本','顯示目前版本（v11.5）。'],
['2','中心線選單','切換目前中心線（主流／支流）。縱斷面、橫斷面、樁號表、結構物清單都跟著切換。'],
['3','視圖切換','1. 平面、2. 縱斷、3. 橫斷、4. 3D。左側面板的分頁會跟著視圖換。'],
['4','檔案','開啟 DXF（也可開 CSV 座標點檔）、另存專案（.tcproj）、載入專案。'],
['5','檢核與匯出','全專案檢核（紅＝錯誤、橘＝警告、灰＝提示）；匯出 DXF、數量表、出圖包、報表。'],
['6','設定','介面與圖面文字大小、自動存檔、改中心線時物件保持平面位置等。'],
['7','左側圖示欄','左側面板的分頁。各視圖顯示的分頁不同；再點一次目前的圖示可收合面板。最下方「＋ 工項」決定要顯示哪些工項分頁（排水、崩塌地、路面、水力等）。'],
['8','搜尋框','輸入關鍵字找設定或按鈕（快捷鍵 Ctrl＋K），點結果直接跳到該欄位。'],
['9','左側面板卡片','目前分頁的卡片。卡片預設摺疊，點標題展開。面板右緣可拖寬，雙擊恢復預設寬。標題列右側三鍵：全部展開、全部收合、收合面板。'],
['10','視圖工具列','平面：平移、繪中心線、鎖點、吸附、更多、IP 表、既有物等。縱斷、橫斷、3D 各有自己的浮動列。'],
['11','圖面右上','🎨 圖例、📋 物件清單、🧭 雷達（地形導航小地圖）開關。'],
['12','視圖控制','放大、縮小、平移、全圖、前視角、復原（Ctrl＋Z）。'],
['13','地形導航雷達','小地圖顯示全區與目前視窗位置，點雷達可跳過去；「置中」把視窗置中。'],
['14','底部資料表','樁號表、實測展點表、IP 要素表、物件清單；點標籤開啟，右側 ⌃ 展開／收合。'],
['15','狀態列','COMMAND 列顯示最近一次操作的結果；下方顯示挖方、填方總量、游標座標、TIN 高程與操作提示。']]);
sec('1.2 快捷鍵與滑鼠');
table(['操作','作用'],[['滑鼠滾輪','以游標為中心縮放'],['按住滑鼠中鍵或右鍵拖曳','平移圖面（平移工具下左鍵也可拖曳）'],['Ctrl＋Z／Ctrl＋Y','復原／重做'],['Ctrl＋K','開啟搜尋框'],['F3','鎖點總開關'],['Enter／右鍵','結束繪中心線、結束目前的點選工具'],['Esc','取消目前工具，回到平移'],['Delete','刪除目前選取的物件（結構物、護岸等，可復原）'],['Alt（放置時按住）','暫時不吸附樁號或結構物']]);
// 左側面板操作
await tab(pg,'平面');
await V(pg,'中心線（主流／支流）').click();await pg.waitForTimeout(400);
await step(pg,'展開卡片','點卡片標題就會展開（再點一次收起）。標題右側的小標籤顯示摘要，例如「1 條・目前：主流」。',{hl:[{text:'中心線（主流／支流）',n:1}],clip:{x:0,y:55,width:520,height:800}});
await pg.keyboard.press('Control+k');await pg.waitForTimeout(300);await pg.keyboard.type('護岸');await pg.waitForTimeout(600);
await step(pg,'用搜尋框找功能','按 Ctrl＋K 或點搜尋框，輸入關鍵字（例如「護岸」），下方列出符合的設定與按鈕，點一列就會切到那個分頁並把欄位亮出來。',{hl:[{sel:'#v91FindIn',n:1}],clip:{x:0,y:55,width:620,height:700}});
await pg.keyboard.press('Escape');await pg.evaluate(()=>{const i=document.getElementById('v91FindIn');if(i){i.value='';i.dispatchEvent(new Event('input'))}});
L.save('mA.json');console.log(errs.slice(0,5));await b.close();})();
