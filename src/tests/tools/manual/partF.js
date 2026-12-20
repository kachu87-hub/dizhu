const L=require('./lib.js');const {step,ch,sec,para,table,V,tab,view,T,card,fold,LP}=L;
(async()=>{const {b,pg,errs}=await L.open();await L.load(pg);const W=ms=>pg.waitForTimeout(ms);
const LPF={x:0,y:55,width:520,height:845};
const side=async id=>{await pg.evaluate(id=>{const el=document.querySelector('.panel-tab[data-tab="'+id+'"]');if(el&&!el.classList.contains('active'))switchSideTab(id,el);},id);await W(500);};
ch('第 16 章　v11.6～v13.4 新增功能');
para('本章介紹 v11.5 說明書之後加入的功能。各版完整說明見 GitHub 的 CHANGELOG 與 docs 資料夾。');
sec('16.1 護岸橫斷面補齊植生、坡腳塊石、錨釘；控制點預設套合（v13.4）');
para('v13.3 疊上的標準圖斷面線，有些部分被濾掉了。v13.4 把它們補回來，包括植生、坡腳塊石、J 型錨釘、坡頂覆土與排塊石、錨定溝，以及木樁捲包的背填砂。展開式蜂巢、混凝土格籠、木樁捲包、木排樁、B 型的差別最明顯。有標準圖線條時，不再疊畫計算外形的黃線與填色，畫面與 DXF 都是如此；數量照舊依計算外形計算。渠底拋石照舊不畫。');
para('控制點：專案座標像 TWD97 時，預設改回依控制點套合，比例固定 1，原座標差超過 50 m 的點自動排除。不勾選就是只檢核，「依控制點套合」勾選框已移到控制點表正上方。原座標差分三級：20 m 以內綠色；20～50 m 黃色，標示「請確認」；超過 50 m 紅色，標示「可能點錯」。兩點相距不到測區長 1/3 時，會警告「兩點太近，旋轉不可靠」，並列出每點對旋轉的影響。在地圖選點時，工具列會顯示游標處的 DEM 高程與該控制點的專案高程，兩者相差超過 10 m 會寫紅字「不是同一點」。');
await T('護岸橫斷面補齊細部',async()=>{
 await pg.evaluate(()=>{const A=state.alignment,a=A.startSta||0,L=(A.endSta||A.totalLength)-a;state.revs=[];rvAdd('L',a+L*0.35,a+L*0.55,'hcell');rebuildAlignmentAndSections();rvRecalc();pgOpen('rv',0,'CROSS');});await W(2500);
 await step(pg,'展開式蜂巢護岸橫斷面照標準圖','① 網格與加勁材、J 型錨釘；② 坡腳塊石與混凝土基礎台；③ 坡頂排塊石與植生。都照原工具標準圖斷面圖，不再疊計算外形黃線。',{clip:{x:0,y:0,width:1600,height:900}});
 await pg.evaluate(()=>{try{pgClose();}catch(e){}});await W(300);
 await L.load(pg);
});
sec('16.2 護岸橫斷面照標準圖、重力式／擋土牆細部、護岸高程基準（v13.3）');
para('B 型、A 型、預鑄 RC 箱、植生塊、預鑄舖排、混凝土格籠、展開式蜂巢、木樁捲包、木排樁 9 種護岸的橫斷面，不再只畫外框示意，改畫原工具標準圖「斷面圖」的線條（塊石、RC 箱內格與鋼筋、蜂巢格與錨釘、捲包填石、排樁、立椿、植生），自動對齊牆腳與設計河床、左右岸翻轉；原圖的示意地形、水位、渠底拋石與底版不畫。畫面、專頁、DXF、出圖包、工項縮圖都一樣，數量不變。重力式護岸與三種擋土牆加 PC 打底（預設厚 10 cm、前後各寬 10 cm，開挖底＝PC 底）與背填透水礫石（預設寬 30 cm），兩者都列入數量，設 0 即不設。B 型護岸乾砌石下緣貼到混凝土斜肩，數量改依實際幾何（前緣、背緣斜長平均），上段乾砌石低於 100 cm 時檢核提醒。');
para('護岸卡片（或專頁）的「高程基準」：預設「跟設計線」，護岸頂、基礎底隨縱斷面設計線移動；改成「固定高程」時，記下目前每個樁號的基準河床高，之後調固床工、改設計線，護岸都不動。設計河床降到使根入不足時，橫斷面寫紅字、卡片與檢核清單提醒；按「重新貼齊設計線」把固定高程重設成目前設計線。');
await T('護岸橫斷面照標準圖',async()=>{
 await pg.evaluate(()=>{const A=state.alignment,a=A.startSta||0,L=(A.endSta||A.totalLength)-a;state.revs=[];rvAdd('L',a+L*0.35,a+L*0.55,'arev');rebuildAlignmentAndSections();rvRecalc();pgOpen('rv',0,'CROSS');});await W(2500);
 await step(pg,'橫斷面畫出標準圖斷面圖的線條','（範例：A 型護岸）① 混凝土砌石塊石、RC 牆鋼筋、洩水管、坡頂疏伐木立椿與植生，都照原工具標準圖斷面圖；② 外形與數量照舊。',{clip:{x:0,y:0,width:1600,height:900}});
 await pg.evaluate(()=>{try{pgClose();}catch(e){}state.revs=[];const A=state.alignment,a=A.startSta||0,L=(A.endSta||A.totalLength)-a;rvAdd('L',a+L*0.35,a+L*0.55,'grav');rebuildAlignmentAndSections();rvRecalc();v133ZbSet(0,'fix');state.profile.vips.forEach(v=>{v.z-=0.5;});rebuildAlignmentAndSections();rvRecalc();RV_SIG='';pgOpen('rv',0,'CROSS');});await W(2500);
 await step(pg,'高程基準：固定高程與根入不足警告','① 專頁名稱下方「高程基準」選「固定高程」後，設計線改動護岸不動；② 設計河床降低使根入不足時，橫斷面與卡片顯示紅字；③「重新貼齊設計線」重設基準。重力式護岸也看得到新加的 PC 打底與背填礫石。',{clip:{x:0,y:0,width:1600,height:900}});
 await pg.evaluate(()=>{try{pgClose();}catch(e){}});await W(300);
 await L.load(pg);
});
sec('16.3 排水溝平面細節、縱斷溝頂線、工項清單縮圖（v13.2）');
para('排水溝 26 種型式的平面圖：畫面放大到看得清楚時，才在外緣線之間畫出細節（各材料分界線、箱籠格線、砌石、土袋、植生、樁柱、混凝土接縫），縮小時只畫外緣、內緣、中心三條線；匯出 DXF 時細節放在圖層 DN_PLAN_DET。縱斷面的排水溝除了溝底線，再加溝頂（虛線）與基礎底（中心線型）；路面、護欄、擋土牆、護坡類維持原本一條線。工項清單（＋加入的型式卡片）縮圖一律用斷面圖：結構物、護岸、擋土牆、排水溝共 76 種都從各型式的實際斷面幾何產生，線寬一致，材料用統一填樣（混凝土淡灰、塊石橢圓、籠格網、碎石點、木料棕、植生綠、鋼材紅）；箱涵的斷面圖是橫向正視圖。數量都不變。');
await T('排水溝平面細節',async()=>{await view(pg,'2D');
 await pg.evaluate(()=>{const A=state.alignment,a=A.startSta||0,L=(A.endSta||A.totalLength)-a;dnAdd('A','gab');const d=state.dns[state.dns.length-1];Object.assign(d,{s0:a+L*0.3,s1:a+L*0.6,side:'L',e:6});d._k=null;state.dnSel=-1;rebuildAlignmentAndSections();const q=dnAt(d,a+L*0.45);state.cam2D.cx=q.x;state.cam2D.cy=q.y;state.cam2D.scale=55;requestRedraw();});await W(1500);
 await step(pg,'放大時平面圖畫出排水溝細節','（範例：箱籠溝）① 各層箱籠的分界線；② 每 1 m 一道籠格線。縮小到線距不到 4 個像素時只剩外緣、內緣、中心線。',{clip:{x:520,y:55,width:1080,height:845}});
 await pg.evaluate(()=>{try{catOpen('add');}catch(e){}});await W(2500);
 await step(pg,'工項清單縮圖一律用斷面圖','① 縮圖都取型式的斷面圖，線寬與材料填樣統一，方便比較；② 滑鼠移到卡片可看名稱與材料。',{clip:{x:0,y:0,width:1600,height:900}});
 await pg.evaluate(()=>{try{catClose();}catch(e){}});await W(300);
 await L.load(pg);
});
sec('16.4 壩與固床工圖面比照標準圖（v13.1）');
para('原圖移植的壩與固床工型式（鋼格框潛壩、截水溝、靜水池、魚道、階梯式、複式階梯、分段階梯、損壞壩修復、丁壩、槽式、梯形砌塊石、砌石階梯、防汛階梯、崁石）：平面、縱斷面、橫斷面改畫原工具標準圖本身的平面圖、剖面圖、正視圖（含塊石、鋼筋、鋼格構件、分格、保護工），參數改了跟著原圖一起變；DXF 與出圖包相同。數量、開挖仍照原本的計算外形，數量不變。分段階梯的設計線落差在下游趾，正視圖畫在落差樁號上游側的斷面。崁石、中段缺口固床工改參數時的把手試算加了時間上限，不再卡住畫面。');
await T('壩與固床工圖面',async()=>{await view(pg,'2D');
 await pg.evaluate(()=>{state.structSel=-1;stAdd(40,'sill');sltSetType('tro');});await W(1500);
 const i=await pg.evaluate(()=>state.structSel);
 await pg.evaluate(i=>pgOpen('st',i,'PROFILE'),i);await W(1800);
 await step(pg,'槽式固床工縱斷面＝原圖 AA 斷面','① 齒牆、底板與鋼筋（紅點）；② 砌塊石與下游拋石，都取自標準圖的 AA 斷面圖。',{clip:{x:0,y:55,width:1600,height:845}});
 await pg.evaluate(()=>pgView('2D'));await W(1500);
 await step(pg,'平面＝原圖平面圖','① 塊石排列與分段線取自標準圖平面圖，隨河寬等參數改變。',{clip:{x:0,y:55,width:1600,height:845}});
 await pg.evaluate(()=>pgClose());await W(300);
 await L.load(pg);
});
sec('16.5 護岸、擋土牆圖面比照標準圖、攔石工、控制點只檢核、踏步式總高（v13.0）');
para('護岸與擋土牆 18 種型式的平面圖：畫面放大到看得清楚時，才在牆腳線與岸頂線之間畫出細節（階梯線、箱籠／蜂巢格線、砌石、坡腳拋石、木樁、混凝土伸縮縫），縮小時只畫外框三條線；匯出 DXF 時細節放在圖層 REV_PLAN_DET。縱斷面的護岸頂線、基礎底線改成預設打開（舊專案載入時也會打開一次）。');
await T('平面細節',async()=>{await view(pg,'2D');
 await pg.evaluate(()=>{state.revs.push(...[]);rvAdd('L',62,95,'hc13');rebuildAlignmentAndSections();const rv=state.revs[state.revs.length-1],s=78,g=getPointAndNormalAtStation(s),R=rvAt(rv,s,rvEDefAt(s)),G=rvGeo(R,0),e=(R.e+G.a0b)/2,sg=rvSg(rv);state.rvSel=-1;state.cam2D.cx=g.x-g.nx*sg*e;state.cam2D.cy=g.y-g.ny*sg*e;state.cam2D.scale=45;requestRedraw();});await W(1500);
 await step(pg,'放大時平面圖畫出護岸細節','（範例：堆疊式蜂巢圍束網格護岸）① 每層內退形成的階梯線與 20 cm 網格；② 坡腳拋石。縮小到線距不到 4 個像素時只剩外框。',{clip:{x:520,y:55,width:1080,height:700}});
 const i=await pg.evaluate(()=>state.revs.length-1);
 await pg.evaluate(i=>pgOpen('rv',i,'CROSS'),i);await W(1800);
 await step(pg,'堆疊式蜂巢護岸橫斷面比照標準圖','① 每層網格線（外側混凝土格黃色、碎石格紫色）；② 綠色虛線＝地工加勁材；③ 背側顆粒性回填（頂寬預設 1.70 m，參數「背側顆粒性回填頂寬」）；④ 坡腳拋石畫成塊石。數量表多一列「背側顆粒性回填材料」，不再列伸縮縫。',{clip:{x:0,y:55,width:1600,height:845}});
 await pg.evaluate(()=>pgClose());await W(300);
 await L.load(pg);
});
para('攔石工（H 型鋼＋疏伐木）：H 型鋼露明段在設計線以上，不再當成上下游設計線的落差；開挖底＝原圖基礎底再下 10 cm。丁壩、砌石階梯、防汛階梯同樣處理。舊專案中設為「獨立高程」的這幾種結構物，載入時基礎底自動加回原落差，位置不變。');
para('控制點：專案座標看起來已是 TWD97 時，控制點預設只拿來檢核（顯示真實座標與專案原座標差），底圖與線上 DEM 直接用專案座標、不平移旋轉；要套合請勾「依控制點套合底圖」，套合時原座標差超過 50 m 的點自動排除。地圖小視窗一開就在紫色◇原位置，青色（套合後）預設不畫，並以橙色框標出測量範圍、橙點標出起點樁號。健康檢查提醒卡有控制點問題時，多兩個按鈕「🗑 清除控制點」「🛰 DEM 檢查」。');
await T('踏步式總高',async()=>{await view(pg,'2D');
 await pg.evaluate(()=>{state.structSel=-1;stAdd(40,'sill');sltSetType('s0603');});await W(1500);
 const i=await pg.evaluate(()=>state.structSel);
 await pg.evaluate(i=>pgOpen('st',i,'CROSS'),i);await W(1800);
 await pg.evaluate(()=>{const e=document.getElementById('v130Tot');if(e){const c=e.closest('.stsec-b');if(c&&!e.offsetParent&&c.previousElementSibling)c.previousElementSibling.click();}});await W(600);await pg.evaluate(()=>{const e=document.getElementById('v130Tot');if(e)e.scrollIntoView({block:'center'});});await W(400);
 await step(pg,'踏步式固床工的總高欄','① 結構物卡 ① 高程區多一欄「總高（h1＋H）」，輸入總高會自動換算 H；② 原圖參數的 H 欄名改為「下游河床以下深度 H（總高＝踏步高 h1＋H）」。',{hl:[{sel:'#v130Tot',n:1}],clip:{x:0,y:55,width:1600,height:845}});
 await pg.evaluate(()=>pgClose());await W(300);
 await L.load(pg);
});
sec('16.6 斜斷面接護岸、新放結構物依溪床寬、護岸位置（v12.9）');
para('起點、終點（或護岸端點所在）的橫斷面調了偏角之後，護岸的趾線、頂線、背線與收頭封牆會延伸或截短，接到斜的斷面線上；數量（實長、體積）依新端點計算。斜斷面的橫斷圖上，護岸位置換算成沿斜線的距離（e÷cosθ）。');
await T('斜斷面接護岸',async()=>{await view(pg,'2D');
 await pg.evaluate(()=>{secRotSet(20,25,true);state.rvSel=1;const g=getPointAndNormalAtStation(20);state.cam2D.cx=g.x+4;state.cam2D.cy=g.y;state.cam2D.scale=14;requestRedraw();});await W(1200);
 await step(pg,'起點斷面偏角 25° 時護岸接到斜斷面線','（範例：0K+020 斷面偏角 +25°）① 兩岸護岸端點都落在斜的斷面線上，一岸變長、一岸變短；端點小方塊也在斜線上。',{clip:{x:520,y:55,width:1080,height:780}});
 await pg.evaluate(()=>{secRotSet(20,0,true);});await W(400);
});
para('新放防砂壩、副壩、固床工時，寬度先依該樁號兩岸的護岸牆腳決定（每岸取實際生效的那段護岸；沒有護岸的一岸用設計河寬的一半），兩岸不對稱時自動左右偏移置中：一般固床工全長＝溪床寬＋兩岸各嵌入 2 m；防砂壩、副壩的溢洪口照預設寬度，壩翼水平段加長到護岸牆腳外 2 m；原圖型式（箱籠固床工、曲型副壩等）用原本的「依溪床寬」規則。已放好的結構物不會自動改，結構物卡片的「左右偏移」列多了「📏 依溪床寬」按鈕，可隨時重套。狀態列會寫出用了哪兩段護岸或河寬。');
await T('依溪床寬',async()=>{await view(pg,'2D');
 await pg.evaluate(()=>{state.structSel=-1;stAdd(40,'sill');});await W(1500);
 const i=await pg.evaluate(()=>state.structSel);
 await pg.evaluate(i=>pgOpen('st',i,'CROSS'),i);await W(1500);
 await pg.evaluate(()=>{const s=document.getElementById('stf_p_off');const c=s&&s.closest('.stsec');if(c&&!(s.offsetParent)){const h=c.firstElementChild;if(h)h.click();}});await W(600);
 await pg.evaluate(()=>{const b=document.querySelector('button[onclick="v129FitBtn()"]');if(b)b.scrollIntoView({block:'center'});});await W(400);
 await step(pg,'新放固床工依兩岸護岸設定全長','（範例：0K+040 新放固床工）① 「📏 依溪床寬」可隨時依目前護岸重套寬度與置中；狀態列寫出溪床寬與左右護岸。',{hl:[{sel:'button[onclick="v129FitBtn()"]',n:1}]});
 await pg.evaluate(()=>pgClose());await W(300);
 await L.load(pg);
});
para('護岸的「位置：自動／上邊坡／下邊坡」（依地形決定放左岸或右岸）只用在擋土牆類；溪流護岸不再顯示，舊專案的溪流護岸一律改成手動、維持原來的左右岸。切開、拆開或複製護岸時，新段沿用原段的左右岸，位置改為手動。擋土牆依地形自動換岸時，狀態列與健康檢查會提示。');
sec('16.7 專案健康檢查、護岸重疊、控制點（v12.8）');
para('載入專案與存檔後，系統自動做「健康檢查」：同岸護岸重疊、整段被別段蓋住的護岸、控制點點到工地外或與專案原座標差超過 5 m、同型式結構物放在同一位置、斷面地面高異常等。有問題時右下角跳出提醒卡，點任一列跳到該位置；同樣的項目也列在頂部「✔ 檢核」清單裡。');
await T('健康檢查',async()=>{await view(pg,'2D');
 await pg.evaluate(async()=>{const d=collectProject();d.data.revs=(d.data.revs||[]).concat([{side:'R',type:'grav',s0:null,s1:null}]);applyProject(d,'demo.tcproj');await new Promise(r=>setTimeout(r,2600));});await W(400);
 const r=await pg.evaluate(()=>{const e=document.getElementById('v128Hc');if(!e)return null;const a=e.getBoundingClientRect();return {x:Math.max(0,a.left-10),y:Math.max(0,a.top-10),width:Math.min(1600-Math.max(0,a.left-10),a.width+20),height:Math.min(900-Math.max(0,a.top-10),a.height+20)};});
 await step(pg,'健康檢查提醒卡','範例：右岸多加了一段全線護岸。① 點任一列跳到位置；② 「開啟檢核清單」看全部檢核；③ 勾「這次開啟不再提醒」本次不再跳出。',{hl:[{sel:'#v128Hc .v128hc-row',n:1},{sel:'#v128HcAll',n:2},{sel:'#v128HcMute',n:3}],clip:r||'full'});
 await pg.evaluate(()=>{const e=document.getElementById('v128Hc');if(e)e.remove();});
 await pg.evaluate(()=>pgOpen('rv',state.revs.length-1,'CROSS'));await W(1500);
 await step(pg,'被蓋住的護岸：專頁與橫斷面都會提示','同岸兩段護岸重疊時，重疊段以起點較後（起點相同時以清單較後）的那段為準：① 專頁上方寫明哪一段被誰取代；② 橫斷面寫「本樁號被…取代（不畫、不計數量）」。被蓋住的段落不再重複計算數量。開專頁時會自動跳到這段護岸實際生效的樁號。',{hl:[{sel:'#v128PgOvl',n:1}]});
 await step(pg,'專頁「顯示地形線」','① 取消勾選後，專頁的橫斷面、縱斷面不畫地面線，只看結構物本身；② 「出圖含地形線」只影響匯出 DXF。',{hl:[{sel:'#pgTopoCk',n:1},{sel:'#pgTopoOutCk',n:2}],clip:{x:900,y:0,width:700,height:48}});
 await pg.evaluate(()=>pgClose());await W(300);
 await L.load(pg);
});
para('新增護岸時，若該岸已沒有空檔，新段會接在最後一段之後（把最後一段的後半讓給新段），兩段不重疊；之後可再改起迄樁號，按 Ctrl+Z 一步復原。');
para('控制點（圖層分頁 › 國土測繪中心底圖・控制點）：專案座標看起來已是 TWD97 時，「比例固定 1」一律勾選；要取消會先確認，而且只在這次開啟有效、不存進專案。誤差欄另顯示「原座標差」（真實座標－專案原座標），超過 5 m 標「可能點錯」。「🛰 用 DEM 檢查專案座標」下載公開 DEM（SRTM 約 30 m）比對測點高程，判斷專案座標是否本來就正確、根本不需要控制點；「🗑 清除全部控制點」刪掉全部控制點（可復原）。在地圖上點選真實位置時，若點在測量範圍外 50 m 以上，套用前會先提醒。');
await T('控制點',async()=>{await view(pg,'2D');
 await pg.evaluate(()=>{document.documentElement.style.setProperty('--uim-pw','450px');try{uimFixFixed();resizeCanvases();}catch(e){}});await W(300);
 await pg.evaluate(()=>{window.__raw=ctlRawOK;ctlRawOK=()=>true;const p=state.points[10],q=state.points[200];state.dzCtrl=[{px:p.x,py:p.y,mode:'tw',E:p.x+1.2,N:p.y-0.8},{px:q.x,py:q.y,mode:'tw',E:q.x-180,N:q.y+20}];CTL.key='';
  const t=document.getElementById('dzMapBox').closest('[id^=tab-]');switchSideTab(t.id,document.querySelector('.panel-tab[data-tab="'+t.id+'"]'));if(typeof uimRail==='function')uimRail();ctlChanged();
  const c=[...document.querySelectorAll('#dzMapBox .sec-card')].find(c=>/底圖/.test((c.querySelector('.sec-title')||{}).textContent||''));if(c)c.querySelector('.sec-title').click();});await W(600);
 await pg.evaluate(()=>{const e=document.querySelector('.v128od');if(e)e.scrollIntoView({block:'start',inline:'nearest'});document.querySelectorAll('.side-panel,.panel-content,[id^=tab-]').forEach(x=>x.scrollLeft=0);});await W(300);
 await step(pg,'控制點：原座標差與可能點錯','（範例資料）① 「原座標差」＝真實座標－專案原座標，點對的話應在 5 m 內；② 超過時標「可能點錯」。下方紅字列出可能點錯的點與原因。',{hl:[{sel:'.v128od',n:1},{sel:'.ctl-sus',n:2}],clip:{x:0,y:55,width:700,height:845}});
 await pg.evaluate(()=>{const e=document.getElementById('v128DemBtn');if(e)e.scrollIntoView({block:'center',inline:'nearest'});document.querySelectorAll('.side-panel,.panel-content,[id^=tab-]').forEach(x=>x.scrollLeft=0);});await W(300);
 await step(pg,'用 DEM 檢查、清除全部控制點','① 「🛰 用 DEM 檢查專案座標」：比對測點與公開 DEM 高程（需連網），顯示原座標與控制點套合各自的吻合度，以及原座標最佳平移量；在 DEM 解析度內就判定「專案座標已是 TWD97，建議不用控制點」。② 「🗑 清除全部控制點」。',{hl:[{sel:'#v128DemBtn',n:1},{sel:'#v128ClrBtn',n:2}],clip:{x:0,y:55,width:700,height:845}});
 await pg.evaluate(()=>{ctlRawOK=window.__raw;state.dzCtrl=[{},{}];ctlChanged();document.documentElement.style.setProperty('--uim-pw',(UIM.pw||360)+'px');try{uimFixFixed();resizeCanvases();}catch(e){}});
});
sec('16.8 左側面板兩層操作與介面大小（v12.7）');
para('左側面板改成兩層：第 1 層只列卡片標題；點標題進入第 2 層，只顯示那張卡。回清單有三種方式：頂端「← 回上層」、按 Esc（滑鼠在左側面板上）、再點一次左側目前的圖示。開專案時所有分頁一律先顯示清單。不習慣的話，「設定 ▾」取消「左側面板鑽入式」可切回傳統手風琴。');
await T('兩層',async()=>{await view(pg,'2D');await side('tab-tin');await pg.evaluate(()=>v127Back());await W(400);
 await step(pg,'第 1 層：卡片清單','「圖層」分頁的第 1 層：每張卡片只顯示標題。點任一標題進入該卡。',{clip:LPF});
 await pg.evaluate(()=>{const c=document.getElementById('v123card');c.querySelector('.sec-title').click();});await W(500);
 await step(pg,'第 2 層：只顯示一張卡','① 「← 回上層」回到清單；② 目前位置（分頁 › 卡片名稱）。其他卡片暫時藏起來，不用再往下拉找。',{hl:[{sel:'#v127Back',n:1},{sel:'#v127Crumb',n:2}],clip:LPF});
 await pg.evaluate(()=>v127Back());await W(300);
 await pg.evaluate(()=>document.getElementById('uimSetBtn').click());await W(400);
 const r=await pg.evaluate(()=>{const a=document.getElementById('uimSetPop').getBoundingClientRect();return {x:Math.max(0,a.left-260),y:0,width:Math.min(1600,a.right+8)-Math.max(0,a.left-260),height:Math.min(900,a.bottom+10)};});
 await step(pg,'設定：重設介面大小、左側面板模式','① 「↺ 重設介面大小」把介面與圖面文字倍率回到預設（快捷鍵 Ctrl+Alt+0，Ctrl＋K 搜尋「重設」也找得到）；② 左側面板鑽入式開關。放大縮小時設定面板會跟著按鈕，不再跑出畫面；視窗太窄、設定鈕擠到畫面外時，本次自動暫縮介面（不存檔）。',{hl:[{sel:'#v127Reset',n:1},{sel:'#v127DDcb',n:2}],clip:r});
 await pg.evaluate(()=>document.getElementById('uimSetBtn').click());await W(200);
});
para('地面高程模型用「等高線內插法」時，DXF 裡高程不合理的線（例如「隱藏線」圖層 Z=-1618 的圖框、高程超出測點範圍 50 m 以上、軸向矩形框）不再當成等高線，地面高程模型卡會列出略過哪些線；等高線範圍外的斷面改用三角網高程。檢核會列出地面高程超出測點範圍 100 m 以上的斷面。');
sec('16.9 特徵線（v12.3，v12.5 改版介面）');
para('測點不夠時，三角網會把明明是平的路面連成斜面。特徵線強制三角網沿著指定的線連接（例如兩條路邊線），讓橫斷面的地形變正確。做法同 Civil 3D 的 Breakline。');
await T('特徵線',async()=>{await view(pg,'2D');await side('tab-tin');await fold(pg);
 await pg.evaluate(()=>{const c=document.getElementById('v123card');if(c){c.classList.remove('folded');V123.open=true;c.scrollIntoView({block:'start'})}});await W(500);
 await step(pg,'特徵線卡片','在「圖層」分頁展開「〰 特徵線」。① ✏️ 畫特徵線：在平面上點，靠近測點自動鎖點；② 🎯 點選 DXF 線，或依圖層整層加入；③ 測點代碼連線：同代碼的測點依點號自動連成線；④ 外邊界／挖空邊界：三角網只保留邊界內，或挖掉邊界內的三角形。',{hl:[{text:'✏️ 畫特徵線',n:1},{text:'🎯 點選 DXF 線',n:2},{text:'測點代碼連線',n:3},{text:'⬡ 畫外邊界',n:4}],clip:LPF});
 await pg.evaluate(()=>{pushUndoSnapshot();const P2=[];for(const off of [-3,3]){const P=[];for(let s=10;s<=70;s+=5){const q=getPointAndNormalAtStation(s);P.push({x:q.x+q.nx*off,y:q.y+q.ny*off});}P2.push({pts:P});}
   v123AddPolys(P2,'draw');V123.sel=-1;
   const q=getPointAndNormalAtStation(40);state.cam2D.cx=q.x;state.cam2D.cy=q.y;state.cam2D.scale=16;v123UI();requestRedraw();
   const e=document.getElementById('v125Flat');e&&e.scrollIntoView({block:'start'});});await W(1500);
 await step(pg,'加入兩條路邊線後','「🛣 路面拉平」框在清單上方。下方清單依來源分組（DXF 圖層會顯示中文名，例如「$00340　鬆路面」），每組列出條數與總長，點組名可展開／收合，組名左邊的勾可整組套用或不套用，✕ 整組刪除。每條線旁顯示長度；點橘色名稱，平面圖跳到那條線，並顯示它經過的樁號。「加入整層」會把首尾相接的線段合併成一條，同一條線不會重複加入。',{clip:LPF});
 await pg.evaluate(()=>{const [a,b]=v125AutoPair();v125Flat(a,b);const e=document.getElementById('v125Flat');e&&e.scrollIntoView({block:'start'});});await W(1200);
 await step(pg,'路面拉平（強制橫向水平）','左、右各選一條路邊線（系統先自動挑最長、最像同一條路兩側的一對；兩個下拉不能選同一條），按「套用」；或按「🖱 圖上點兩條」，在平面圖上依序點左、右路邊線，點完自動套用。套用後框內顯示改了幾點、平均與最大改多少；兩線太遠或沒有重疊時會出現警告。Ctrl＋Z 可復原。不套用時，路面依兩邊實測高程（有真實橫坡）。',{hl:[{sel:'#v125Flat',n:1}],clip:LPF});
 await step(pg,'平面圖上的特徵線','特徵線所在的三角形邊不會被交換，等高線沿線轉折。平面上以橘色虛線顯示；輸出 DXF 時放在 TIN_BREAKLINE、TIN_BOUNDARY 圖層（出圖包不畫）。',{});
 await view(pg,'CROSS');await pg.evaluate(()=>{const k=state.sections.findIndex(s=>Math.abs(s.sta-40)<0.5);state.selectedStaIdx=k;requestRedraw();});await W(600);await pg.click('text=單樁放大').catch(()=>{});await W(1500);
 await step(pg,'橫斷面上的特徵線','特徵線穿過斷面的位置畫橘色三角（壁面為紅色）、往上的虛線與線名，三角下方標高程。斷面讀取寬會自動涵蓋 40 m 內的特徵線；更遠的或在顯示範圍外的，斷面左上角會提示「顯示範圍外另有 N 處特徵線」。',{});
 await pg.click('text=單樁放大').catch(()=>{});await view(pg,'2D');await side('tab-tin');
 await pg.evaluate(()=>{const c=document.getElementById('v123card');if(c){const e=[...c.querySelectorAll('div')].find(d=>d.textContent.trim()==='地形編輯');e&&e.scrollIntoView({block:'start'})}});await W(400);
 await step(pg,'地形編輯與最小化平坦','① 🔄 交換邊：點兩個三角形的共用邊，換對角線；② ✂ 刪三角形；③ 📍 改測點高程或刪點；④ ➕ 補高程點。交換邊與刪三角形記成清單，每次重建三角網時重放，可個別取消。⑤「最小化平坦區域」：等高線轉地形時，溪谷與山脊常出現三點同高的平三角形，勾選後自動換邊並補點。',{hl:[{text:'🔄 交換邊',n:1},{text:'✂ 刪三角形',n:2},{text:'📍 改測點高程',n:3},{text:'➕ 補高程點',n:4},{sel:'#v123MinFlat',n:5}],clip:LPF});
 para('匯入 DXF 時，測點（圖塊點、高程文字）不再依網格抽稀，只去掉 5 cm 內的重複點；等高線點維持原本的抽稀。');
});
sec('16.10 地形分析（v12.6）');
para('「圖層」分頁的「📐 地形分析」卡片（在特徵線卡片下方）提供五項比照 Civil 3D 的分析工具：快速剖面、水滴路徑、特徵線投影到縱斷面、橫斷面設計後地形線、依特徵線放坡。快速剖面不存檔；水滴路徑與放坡會存在專案裡。');
await T('地形分析',async()=>{await view(pg,'2D');await side('tab-tin');await fold(pg);
 await pg.evaluate(()=>{const g=s=>getPointAndNormalAtStation(s);V123.brk=V123.brk.filter(L=>L.src!=='man126');
  const mk=(off,s0,s1)=>{const P=[];for(let s=s0;s<=s1;s+=5){const t=g(s),x=t.x+t.nx*off,y=t.y+t.ny*off;P.push({x,y,z:v126GZ(x,y)+0.3});}return P;};
  v123AddPolys([{pts:mk(6,10,90)}],'man126');
  const P7=[];for(let s=20;s<=60;s+=4){const t=g(s),x=t.x-t.nx*12,y=t.y-t.ny*12;P7.push({x,y,z:v126GZ(x,y)+1});}const L=v123NewLine(P7,{});L.src='man126';L.name='便道邊線';V123.brk.push(L);const li=V123.brk.length-1;L.pts.forEach((p,k)=>p.z=P7[k].z);
  V126.gr=[];V126.wd=[];v126GrAdd(li,'R',1,2,0.5,1.5);for(const [s,o] of [[30,-14],[60,14]]){const t=g(s);v126WDAdd(t.x+t.nx*o,t.y+t.ny*o);}
  V126.open=true;const c=document.getElementById('v123card');if(c)c.classList.add('folded');v126UI();document.getElementById('v126card').scrollIntoView({block:'start'});});await W(500);
 await step(pg,'地形分析卡片','① 📈 快速剖面；② 💧 水滴路徑，下方列出每條路徑的長度、落差、平均坡度、止於何處、穿過哪些特徵線（含樁號）；③ 勾選後把中心線兩側指定距離內的特徵線畫到縱斷面；④ 勾選後橫斷面畫設計後地形線；⑤ 依特徵線放坡：選線、左右側、平台寬與橫坡、挖方與填方坡比，按「新增放坡」，表中列出挖方、填方 m³ 與面積 m²。',{hl:[{sel:'#v126QPBtn',n:1},{sel:'#v126WDBtn',n:2},{sel:'#v126Proj',n:3},{sel:'#v126Fin',n:4},{sel:'#v126GAdd',n:5}],clip:LPF});
 await pg.evaluate(()=>{const g=s=>getPointAndNormalAtStation(s);const A=g(25),B=g(75);V126.qp={pts:[{x:A.x+A.nx*16,y:A.y+A.ny*16},{x:B.x-B.nx*16,y:B.y-B.ny*16}],done:true};V126.qpR=v126QPCalc();v126QPShow();try{const t=g(45);focusWorldPos(t.x,t.y);}catch(e){}requestRedraw();});await W(700);
 await step(pg,'快速剖面','按「📈 快速剖面」後在平面圖依序點兩點以上，雙擊、Enter 或右鍵結束。右下角跳出剖面視窗：白線＝原地形（三角網）、橘虛線＝DEM、青線＝設計後地形、▲＝特徵線。標題列有長度、起終高程、高差、平均坡與最陡坡；滑鼠移到剖面上，下方顯示該點高程、挖填與最近樁號，平面圖同步標黃圈。「複製表」可貼到 Excel。視窗標題列可拖曳，✕ 關閉。',{hl:[{sel:'#v126QPHd',n:1}]});
 await pg.evaluate(()=>v126QPClose());await W(300);
 await step(pg,'水滴路徑與放坡（平面）','① 水滴路徑：藍線＋箭頭，起點標編號、長度與平均坡度，穿過特徵線處畫紅圈（林道上該處可考慮設橫向排水）。② 放坡：棕色範圍為放坡面，接地線挖方段橘色虛線、填方段綠色虛線，並畫長短坡線與挖填方量。輸出 DXF 時放在 WATER_DROP、GRADING_DAYLIGHT、GRADING_SLOPE 圖層。',{});
});
await T('投影',async()=>{await view(pg,'PROFILE');await W(600);
 await step(pg,'特徵線投影到縱斷面','中心線兩側指定距離內（預設 10 m）的特徵線依樁號畫在縱斷面：左側綠色、右側粉紅，線名後標距中心線距離。用來同時檢查路邊、溝底與設計線的高程關係。輸出 DXF 時放在 PROF_BRK 圖層。',{});
 await pg.evaluate(()=>{V126.fin.cross=true;});await view(pg,'CROSS');await W(700);
 await step(pg,'橫斷面設計後地形線','勾選「橫斷面畫設計後地形線」後，青色虛線畫出開挖、回填與放坡後的完成面（與原地形相同處不畫）。縱斷面的設計線本身就是中心線上的完成面，所以不另畫。',{});
 await pg.evaluate(()=>{V126.fin.cross=false;V126.gr=[];V126.wd=[];V123.brk=V123.brk.filter(L=>L.src!=='man126');requestRedraw();});await view(pg,'2D');
});
sec('16.11 既有物與路邊線（v12.4）');
para('橫斷面會自動延伸到能看到既有物（再多 3 m），引線文字放不下時翻到另一側。平面上已指認的既有擋土牆以橘色加粗並畫刻線。DXF 的路邊線圖層不再預設當成擋土牆；擋土牆若在 DXF 是兩條平行線，厚度取兩線間距。');
sec('16.12 匯出 HEC-RAS（v12.4）');
await T('HEC',async()=>{await pg.evaluate(()=>{V91W.forEach(w=>V91.work.add(w.k));uimRail();});await W(400);await tab(pg,'水力');await fold(pg);await card(pg,'水力檢核');
 await pg.evaluate(()=>{const e=document.getElementById('v124HecBtn');e&&e.scrollIntoView({block:'center'})});await W(400);
 await step(pg,'「匯出 HEC-RAS」','水力檢核卡片最下方的按鈕。先按「計算水面線」確認有流量與邊界條件，再按此鈕下載 zip，內含 HEC-RAS 6 的專案檔 .prj、幾何檔 .g01（各斷面、曼寧 n、岸點；壩轉成 Inline Weir）、穩定流量檔 .f01 與計畫檔 .p01。解壓後在 HEC-RAS 開 .prj 即可計算。',{hl:[{sel:'#v124HecBtn',n:1}],clip:LPF});});
sec('16.13 出圖包（v11.8～v12.5）');
table(['項目','現在的做法'],[
['數量表','每座結構物的數量改成格線表（項目｜計算式｜數量｜單位），放在該座詳圖同一張；另有工程數量總表。'],
['縱斷面','固定跨距分張；高程差太大時同一張圖分段斷基準（標 DATUM），最多 4 段。'],
['橫斷面','左右只裁到最外側設計物再留 5 m，緊密排版，每張放更多斷面；斷面標面積 m²。'],
['標準圖','小張標準圖自動合併在同一張。'],
['結構物詳圖','每張都畫完整平面。'],
['平面詳圖','預設沿中心線方向旋轉取景（指北針跟著轉，全區平面上的範圍框也是斜的）；出圖包「平面詳圖」比例旁可取消「沿中心線旋轉」。'],
['文字','自動避開重疊，移太遠時拉引線；不再標「斜交」。'],
['文字張','空白範本，可匯入 DXF（含圖塊、填充）與文字。']]);
sec('16.14 護岸與結構物操作（v11.6～v12.2）');
table(['功能','說明'],[
['護岸控制點表','選取護岸後，控制點表在平面圖下方的「護岸控制點」頁籤，多欄顯示；另有偏距 e－樁號折線圖。'],
['中心線置中','按「⇔ 中心線置中」後，橫斷面停在原本的樁號。'],
['安定檢核','只做壩類（防砂壩、副壩、原圖壩型）與擋土牆；護岸、固床工不再檢核。'],
['背填面坡度','預設 0，背填頂拉高後水平。'],
['原圖型式壩翼','所有壩型的壩翼參數與防砂壩相同（h1、r1～r5、s4、s5、依地面、把手）。'],
['既有物','平面、縱橫斷面、DXF 只畫引線與文字；需要外形時可逐筆開「顯示外形」並調尺寸。'],
['存檔提醒','有未存檔的變更時，「另存專案」按鈕出現紅點。']]);
L.save('mF.json');console.log(errs.slice(0,5));await b.close();})();
