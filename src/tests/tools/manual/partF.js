const L=require('./lib.js');const {step,ch,sec,para,table,V,tab,view,T,card,fold,LP}=L;
(async()=>{const {b,pg,errs}=await L.open();await L.load(pg);const W=ms=>pg.waitForTimeout(ms);
const LPF={x:0,y:55,width:520,height:845};
const side=async id=>{await pg.evaluate(id=>{const el=document.querySelector('.panel-tab[data-tab="'+id+'"]');if(el&&!el.classList.contains('active'))switchSideTab(id,el);},id);await W(500);};
ch('第 16 章　v11.6～v12.4 新增功能');
para('本章介紹 v11.5 說明書之後加入的功能。各版完整說明見 GitHub 的 CHANGELOG 與 docs 資料夾。');
sec('16.1 特徵線（v12.3）');
para('測點不夠時，三角網會把明明是平的路面連成斜面。特徵線強制三角網沿著指定的線連接（例如兩條路邊線），讓橫斷面的地形變正確。做法同 Civil 3D 的 Breakline。');
await T('特徵線',async()=>{await view(pg,'2D');await side('tab-tin');await fold(pg);
 await pg.evaluate(()=>{const c=document.getElementById('v123card');if(c){c.classList.remove('folded');V123.open=true;c.scrollIntoView({block:'start'})}});await W(500);
 await step(pg,'特徵線卡片','在「圖層」分頁展開「〰 特徵線」。① ✏️ 畫特徵線：在平面上點，靠近測點自動鎖點；② 🎯 點選 DXF 線，或依圖層整層加入；③ 測點代碼連線：同代碼的測點依點號自動連成線；④ 外邊界／挖空邊界：三角網只保留邊界內，或挖掉邊界內的三角形。',{hl:[{text:'✏️ 畫特徵線',n:1},{text:'🎯 點選 DXF 線',n:2},{text:'測點代碼連線',n:3},{text:'⬡ 畫外邊界',n:4}],clip:LPF});
 await pg.evaluate(()=>{pushUndoSnapshot();for(const off of [-3,3]){const P=[];for(let s=10;s<=70;s+=5){const q=getPointAndNormalAtStation(s);P.push({x:q.x+q.nx*off,y:q.y+q.ny*off});}
   V123.brk.push(v123NewLine(P,{type:'std',src:'draw'}));}v123Rebuild();
   const q=getPointAndNormalAtStation(40);state.cam2D.cx=q.x;state.cam2D.cy=q.y;state.cam2D.scale=16;requestRedraw();});await W(1500);
 await step(pg,'加入兩條路邊線後','清單列出每條特徵線與高程來源（線本身 Z、鄰近測點或三角網）。高程可逐點手改。「強制橫向水平」選兩條線，把兩條線對應點拉成同高，路面橫向就是平的。三角網立即重建，平面圖上特徵線以橘色虛線顯示。',{clip:LPF});
 await step(pg,'平面圖上的特徵線','特徵線所在的三角形邊不會被交換，等高線沿線轉折。輸出 DXF 時放在 TIN_BREAKLINE、TIN_BOUNDARY 圖層（出圖包不畫）。',{});
 await pg.evaluate(()=>{const c=document.getElementById('v123card');if(c){const e=[...c.querySelectorAll('div')].find(d=>d.textContent.trim()==='地形編輯');e&&e.scrollIntoView({block:'start'})}});await W(400);
 await step(pg,'地形編輯與最小化平坦','① 🔄 交換邊：點兩個三角形的共用邊，換對角線；② ✂ 刪三角形；③ 📍 改測點高程或刪點；④ ➕ 補高程點。交換邊與刪三角形記成清單，每次重建三角網時重放，可個別取消。⑤「最小化平坦區域」：等高線轉地形時，溪谷與山脊常出現三點同高的平三角形，勾選後自動換邊並補點。',{hl:[{text:'🔄 交換邊',n:1},{text:'✂ 刪三角形',n:2},{text:'📍 改測點高程',n:3},{text:'➕ 補高程點',n:4},{sel:'#v123MinFlat',n:5}],clip:LPF});
 para('匯入 DXF 時，測點（圖塊點、高程文字）不再依網格抽稀，只去掉 5 cm 內的重複點；等高線點維持原本的抽稀。');
});
sec('16.2 既有物與路邊線（v12.4）');
para('橫斷面會自動延伸到能看到既有物（再多 3 m），引線文字放不下時翻到另一側。平面上已指認的既有擋土牆以橘色加粗並畫刻線。DXF 的路邊線圖層不再預設當成擋土牆；擋土牆若在 DXF 是兩條平行線，厚度取兩線間距。');
sec('16.3 匯出 HEC-RAS（v12.4）');
await T('HEC',async()=>{await pg.evaluate(()=>{V91W.forEach(w=>V91.work.add(w.k));uimRail();});await W(400);await tab(pg,'水力');await fold(pg);await card(pg,'水力檢核');
 await pg.evaluate(()=>{const e=document.getElementById('v124HecBtn');e&&e.scrollIntoView({block:'center'})});await W(400);
 await step(pg,'「匯出 HEC-RAS」','水力檢核卡片最下方的按鈕。先按「計算水面線」確認有流量與邊界條件，再按此鈕下載 zip，內含 HEC-RAS 6 的專案檔 .prj、幾何檔 .g01（各斷面、曼寧 n、岸點；壩轉成 Inline Weir）、穩定流量檔 .f01 與計畫檔 .p01。解壓後在 HEC-RAS 開 .prj 即可計算。',{hl:[{sel:'#v124HecBtn',n:1}],clip:LPF});});
sec('16.4 出圖包（v11.8～v12.4）');
table(['項目','現在的做法'],[
['數量表','每座結構物的數量改成格線表（項目｜計算式｜數量｜單位），放在該座詳圖同一張；另有工程數量總表。'],
['縱斷面','固定跨距分張；高程差太大時同一張圖分段斷基準（標 DATUM），最多 4 段。'],
['橫斷面','左右只裁到最外側設計物再留 5 m，緊密排版，每張放更多斷面；斷面標面積 m²。'],
['標準圖','小張標準圖自動合併在同一張。'],
['結構物詳圖','每張都畫完整平面。'],
['文字','自動避開重疊，移太遠時拉引線；不再標「斜交」。'],
['文字張','空白範本，可匯入 DXF（含圖塊、填充）與文字。']]);
sec('16.5 護岸與結構物操作（v11.6～v12.2）');
table(['功能','說明'],[
['護岸控制點表','選取護岸後，控制點表在平面圖下方的「護岸控制點」頁籤，多欄顯示；另有偏距 e－樁號折線圖。'],
['中心線置中','按「⇔ 中心線置中」後，橫斷面停在原本的樁號。'],
['安定檢核','只做壩類（防砂壩、副壩、原圖壩型）與擋土牆；護岸、固床工不再檢核。'],
['背填面坡度','預設 0，背填頂拉高後水平。'],
['原圖型式壩翼','所有壩型的壩翼參數與防砂壩相同（h1、r1～r5、s4、s5、依地面、把手）。'],
['既有物','平面、縱橫斷面、DXF 只畫引線與文字；需要外形時可逐筆開「顯示外形」並調尺寸。'],
['存檔提醒','有未存檔的變更時，「另存專案」按鈕出現紅點。']]);
L.save('mF.json');console.log(errs.slice(0,5));await b.close();})();
