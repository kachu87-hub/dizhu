import json,re,sys,os
MW=int(os.environ.get('MAXW','1800'));JQ=int(os.environ.get('JQ','80'))
from docx import Document
from docx.shared import Cm,Pt,RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement
from PIL import Image
FONT=sys.argv[1] if len(sys.argv)>1 else '微軟正黑體'
OUT=sys.argv[2]
d=Document()
sec=d.sections[0];sec.page_width=Cm(21);sec.page_height=Cm(29.7)
for s in ('left_margin','right_margin'):setattr(sec,s,Cm(2))
sec.top_margin=Cm(1.8);sec.bottom_margin=Cm(1.8)
def setfont(st,size=None,bold=None,color=None):
  st.font.name=FONT;st.element.rPr.rFonts.set(qn('w:eastAsia'),FONT)
  if size:st.font.size=Pt(size)
  if bold is not None:st.font.bold=bold
  if color:st.font.color.rgb=RGBColor.from_string(color)
for n,sz,c in [('Normal',10.5,None),('Heading 1',18,'0F4C5C'),('Heading 2',14,'0E7490'),('Heading 3',12,'155E75'),('Title',28,'0F4C5C')]:
  st=d.styles[n];
  if st.element.rPr is None: st.element.get_or_add_rPr()
  setfont(st,sz,None,c)
# footer page number
def pagenum(p):
  r=p.add_run();f=OxmlElement('w:fldSimple');f.set(qn('w:instr'),'PAGE');r._r.append(f)
fp=sec.footer.paragraphs[0];fp.alignment=WD_ALIGN_PARAGRAPH.CENTER;fp.add_run('砥柱 DiZhu v14.7 操作說明書　－ ');pagenum(fp);fp.add_run(' －')
for r in fp.runs:r.font.size=Pt(8)
def P(t,bold=False,size=None,color=None,align=None,space=4):
  p=d.add_paragraph();r=p.add_run(t);r.bold=bold
  if size:r.font.size=Pt(size)
  if color:r.font.color.rgb=RGBColor.from_string(color)
  if align:p.alignment=align
  p.paragraph_format.space_after=Pt(space);return p
def shade(cell,hexc):
  tcPr=cell._tc.get_or_add_tcPr();s=OxmlElement('w:shd');s.set(qn('w:val'),'clear');s.set(qn('w:color'),'auto');s.set(qn('w:fill'),hexc);tcPr.append(s)
def TABLE(head,rows,widths):
  t=d.add_table(rows=1,cols=len(head));t.style='Table Grid';t.alignment=WD_TABLE_ALIGNMENT.CENTER;t.autofit=False
  tblPr=t._tbl.tblPr;lay=OxmlElement('w:tblLayout');lay.set(qn('w:type'),'fixed');tblPr.append(lay)
  grid=t._tbl.tblGrid
  for i,g in enumerate(grid.findall(qn('w:gridCol'))):g.set(qn('w:w'),str(int(widths[i]*567)))
  for i,h in enumerate(head):
    c=t.rows[0].cells[i];c.text='';r=c.paragraphs[0].add_run(h);r.bold=True;r.font.size=Pt(9.5);shade(c,'D7EEF2')
  for row in rows:
    cs=t.add_row().cells
    for i,v in enumerate(row):
      cs[i].text='';r=cs[i].paragraphs[0].add_run(str(v));r.font.size=Pt(9)
  for row in t.rows:
    for i,c in enumerate(row.cells):c.width=Cm(widths[i])
  d.add_paragraph().paragraph_format.space_after=Pt(2)
def IMG(path,maxw=17,maxh=21):
  im=Image.open(path).convert('RGB');w,h=im.size
  if w>MW:im=im.resize((MW,int(h*MW/w)),Image.LANCZOS);w,h=im.size
  jp='/tmp/man/jpg/'+os.path.basename(path).replace('.png','.jpg');im.save(jp,quality=JQ);path=jp
  wc=maxw;hc=wc*h/w
  if hc>maxh:hc=maxh;wc=hc*w/h
  p=d.add_paragraph();p.alignment=WD_ALIGN_PARAGRAPH.CENTER;p.add_run().add_picture(path,width=Cm(wc));p.paragraph_format.space_after=Pt(6)
# ---------- cover
for _ in range(6):d.add_paragraph()
P('砥柱 DiZhu',True,40,'0F4C5C',WD_ALIGN_PARAGRAPH.CENTER)
P('v14.7 操作說明書',True,26,'0E7490',WD_ALIGN_PARAGRAPH.CENTER)
P('逐步圖解　每個功能都有說明',False,14,'475569',WD_ALIGN_PARAGRAPH.CENTER,20)
P('平面・縱斷面・橫斷面設計與 DXF 輸出\n水土保持與野溪治理工程用',False,12,'475569',WD_ALIGN_PARAGRAPH.CENTER,40)
P('2026 年 12 月 20 日',False,12,None,WD_ALIGN_PARAGRAPH.CENTER)
d.add_page_break()
# ---------- manifests
M=[]
for f in ['mA.json','mB.json','mC.json','mD.json','mE.json','mF.json']:M+=json.load(open(f))
chs=[x['t'] for x in M if x['k']=='ch']
d.add_heading('目錄',1)
TOC=['第 0 章　開始之前']+chs+['第 17 章　常見問題與注意事項','附錄 A　工項名冊（全部型式）','附錄 B　功能鍵總表（逐卡片）']
for t in TOC:P(t,size=11,space=2)
d.add_page_break()
# ---------- ch0
d.add_heading('第 0 章　開始之前',1)
d.add_heading('0.1 砥柱是什麼',2)
P('砥柱（DiZhu）是一個單一 HTML 檔的 CAD 工具，用瀏覽器開啟即可使用。它從測量地形開始，完成中心線定線、縱斷面與橫斷面設計，放置防砂壩、固床工、護岸、擋土牆、排水溝、整地等工程，自動算出土方與各工項數量、做安定檢核，最後輸出 DXF 圖與數量表。主要用於水土保持與野溪治理工程，也可做農路、林道。')
d.add_heading('0.2 建議的工作流程',2)
TABLE(['順序','工作','本書章節'],[
['1','匯入測量點（DXF／CSV），檢查展點','第 2 章'],['2','畫中心線、設定曲線半徑、樁距與設計寬','第 3 章'],['3','套底圖、補 DEM、調整等高線','第 4 章'],
['4','設計縱斷面（VIP、豎曲線、跌水落差）','第 5 章'],['5','調整各橫斷面','第 6 章'],['6','放結構物、護岸、擋土牆、整地、排水、路面等工項','第 7～12 章'],
['7','水力檢核、3D 檢視','第 13、14 章'],['8','全專案檢核、存檔、匯出 DXF／數量表／出圖包','第 15 章']],[1.5,10,5.5])
d.add_heading('0.3 使用環境',2)
P('・建議 Chrome 或 Edge（最新版），螢幕寬 1366 以上。\n・不必安裝；檔案存在自己電腦。線上底圖、線上 DEM 需要網路，其餘離線可用。\n・專案存成 .tcproj（一個檔包含全部資料）。瀏覽器另有自動存檔，但換電腦或清除瀏覽資料會消失，請記得另存專案。')
d.add_heading('0.4 本書的讀法',2)
P('・第 1 章先認識畫面；第 2、3 章從空白專案示範匯入與畫中心線；第 4 章以後用虛擬範例專案（repo 內 demo.tcproj，非實際案場）逐項示範；第 16 章介紹 v11.6～v14.2 新功能。\n・每個「步驟」都附截圖：紅框＋編號標出要按的地方，說明文字的 ①②③ 對應紅框編號。\n・附錄 B 列出每張卡片的每個按鈕與欄位，查單一功能時用。')
d.add_heading('0.5 v10.0 說明書之後新增的主要功能',2)
TABLE(['版本','新增或改變'],[
['v10.1','設計條件卡、擋土牆穩定檢核、懸臂式擋土牆、型式圖卡選單、所有結構物可在圖上拖曳改尺寸'],
['v10.2～v10.4','結構物／護岸專頁、參數反亮、護岸自動截斷、10 種新標準圖'],
['v10.5～v10.9','護岸自交處理、建議 R、平滑化、木排樁／木構柵檢核、配筋設計、鋼筋等級'],
['v11.0～v11.2','鋼筋依配置、農路標準、道路標準橫斷面、坡度分析、淤砂區扣填方、滯洪沉砂池、目標線'],
['v11.3～v11.4','依地面產生設計線扣結構物落差、壩翼參數統一比照防砂壩、工項分頁可收回'],
['v11.5','參數卡反亮擴及原圖型式、邊打邊更新、不作用欄位灰色、提示框說明欄位影響哪張圖'],
['v11.6～v11.7','既有物改引線、平面不閃、改參數先輕算、縱斷模式鈕、樁號表放大、未存檔紅點'],
['v11.8～v12.2','出圖包數量格線表與總表、文字張、安定檢核只留壩與擋土牆、背填坡預設 0、護岸控制點表移到平面圖下方、護岸截斷跟隨壩位置'],
['v12.3','特徵線（Breakline）、地形編輯、最小化平坦區域、DXF 測點不抽稀'],
['v12.4','既有物與路邊線改善、匯出 HEC-RAS、出圖包縱斷斷基準、橫斷緊密排版、文字避讓'],
['v12.5','特徵線卡片改版（路面拉平、依圖層分組、合併線段）、橫斷面特徵線標記、平面詳圖沿中心線旋轉'],
 ['v12.6','地形分析：快速剖面、水滴路徑、特徵線投影到縱斷面、橫斷面設計後地形線、依特徵線放坡'],
 ['v12.7','左側面板兩層（點標題進入、← 回上層）、新卡預設摺疊、介面縮放後面板不跑出畫面＋重設介面大小、等高線略過不合理的線'],
 ['v14.6','魚道槽底改由入口底高程＋斜率 S 決定（預設取護岸基礎頂、可重設、懸空／過高警告）；結構物專頁內直接編輯附掛工、重複新增提示、掛點只列型式有的'],
 ['v14.7','魚道改用完整原圖：多階迴轉、迴轉池、出口段（階數 2＝直槽），靠岸側牆可用護岸牆面，數量照原工具 28 列，專頁原圖視圖可選'],
 ['v14.5','魚道附掛工沿用原工具 54 欄參數（配筋算鋼筋、消能檻、靠岸植筋、側面封牆、排石深槽）並加魚道專頁三視圖＋標準圖；左右偏移 ◀ ▶ 跟橫斷面畫面方向；現地橫斷淡化時把手滑鼠移上去恢復原色'],
 ['v14.4','靜水池有護岸那岸不做自帶牆、塊石池鋪到護岸前緣；魚道改為護岸附屬設施（附掛工）；梳子壩翼牆上下游對稱 1:0.1 內縮；現地橫斷面主結構物上色、其他灰'],
 ['v14.3','階梯式、複式階梯式、槽式、梯形砌塊石固床工兩端逐高程貼護岸前緣（有縫補實、伸進護岸裁掉），數量加減端部貼護岸'],
 ['v14.2','階梯式固床工頂部胸牆頂齊溢洪口；魚道底＝護岸基礎頂並可改手動；丁壩數量加結構物開挖（埋入部分）'],
 ['v14.1','8 種防砂壩式壩翼翼根接壩身、③ 卡翼頂寬與上下游坡；丁壩壩底＝護岸基礎底、根部預留鋼筋、高程可下降；魚道／砌石階梯／防汛階梯依岸別鏡射；改數字時焦點與位置不跳'],
 ['v14.0','石樑固床工石塊原尺寸排滿；階梯式固床工兩端逐高程貼護岸、補結構物開挖；丁壩、魚道、砌石階梯、防汛階梯貼護岸前緣並自動跟著護岸、設於左右岸移到參數卡最上面；丁壩橫斷面畫實際切面、數量卡顯示主材料'],
 ['v13.9','固床工換型式／新放／依溪床寬後一律接到兩岸（引擎壩翼補到牆腳外 2 m、左右不同寬者自動置中、槽式／梯形砌塊石／攔石工／石樑修正、件數無條件進位）；預鑄拱型自動增加拱跨數；階梯式固床工既有固床工畫到胸牆頂、拿掉斜角線'],
 ['v13.8','固床工換型式依溪床寬（鋼構潛壩、中段缺口型、預鑄拱型一併修）；專頁三視圖一律回三窗、各窗以圖名記；梳子壩斜坡翼牆寬改由壩翼控制、翼牆段下游面 1:0.5 加厚到基礎、止滑齒牆可選上下游（預設下游）；特徵線交叉清單（逐點選高程、修剪過頭、CSV、列入檢核、只略過交叉段）'],
 ['v13.7','壩下游護坦、側牆、尾檻沿中心線彎（數量依內外岸修正）、護坦材料混凝土／拋石／乾砌石＋末端巨石；緩和曲線（A 值，TS/SC/CS/ST）；橫斷面資料區帶（偏距／地面高／設計高）、洪水位選重現期、表頭不重疊；平面游標樁號偏距；縱斷左右岸頂線'],
 ['v13.6','專頁三視圖：上方一大窗、下方兩小窗，同時看平面、立面、斷面；與橫斷同方向的一窗預設畫現地橫斷；各窗可換圖、放大；改參數時本體窗亮出變動線；三窗合成 PNG'],
 ['v13.5','壩、副壩、固床工保證有前後斷面（挖填陰影依落差垂直切開）；分段階梯式趾到軸拉平；鋼構壩縱斷側視；工項清單縮圖壩用立面並預先內嵌；護岸 DXF 修正、件數取整、寫死值改參數；特徵線卡不跳卡；護岸小預覽照標準圖'],
 ['v13.4','護岸橫斷面補齊植生、坡腳塊石、J 型錨釘、坡頂覆土（不再疊計算外形）；控制點預設套合、原座標差 20／50 m 分級、兩點太近警告、選點地圖顯示 DEM 高程'],
 ['v13.3','護岸橫斷面改畫原工具標準圖斷面圖線條（9 種）、重力式護岸與擋土牆加 PC 打底與背填礫石、B 型乾砌石貼混凝土斜肩並依實際幾何計量、護岸高程基準（跟設計線／固定）＋重新貼齊＋根入不足警告'],
 ['v13.2','排水溝平面放大畫細節（材料分界、箱籠格、砌石、植生、樁柱、接縫）、縱斷加溝頂與基礎底線、工項清單縮圖一律用斷面圖（76 種，統一線寬與材料填樣），數量不變'],
 ['v13.1','壩與固床工圖面比照標準圖（鋼構壩、梳子壩、階梯式固床工等 14 種原圖型式的平面、橫斷、縱斷改用標準圖視圖，數量不變）、慢型式效能改善'],
 ['v13.0','護岸、擋土牆圖面比照標準圖（平面放大畫細節、縱斷岸頂／基礎底線預設開、堆疊式蜂巢橫斷與數量）、攔石工不當落差、控制點只檢核不套合、踏步式總高欄'],
 ['v12.9','起終點斷面偏角時護岸接斜斷面（數量跟著算）、新放壩／固床工寬度依兩岸護岸或河寬＋「依溪床寬」鈕、護岸「位置自動」只給擋土牆（切開不再跳岸）'],
 ['v12.8','專案健康檢查（載入／存檔自動提醒）、同岸護岸重疊不重複計量、新增護岸接在既有段後、控制點比例固定 1＋原座標差＋用 DEM 檢查、專頁「顯示地形線」接上']],[3,14])
# ---------- body
stepno=0
for x in M:
  k=x['k']
  if k=='ch':h=d.add_heading(x['t'],1);h.paragraph_format.page_break_before=True;stepno=0
  elif k=='sec':d.add_heading(x['t'],2)
  elif k=='p':P(x['txt'])
  elif k=='tbl':
    w=[2.2,3.3,11.5] if len(x['head'])==3 else [5,12]
    TABLE(x['head'],x['rows'],w)
  elif k=='step':
    stepno+=1
    ratio=9
    if x.get('img') and os.path.exists(x['img']):
      im=Image.open(x['img']);ratio=im.size[0]/im.size[1]
    if ratio<1.2:
      t=d.add_table(rows=1,cols=2);t.autofit=False
      tblPr=t._tbl.tblPr;lay=OxmlElement('w:tblLayout');lay.set(qn('w:type'),'fixed');tblPr.append(lay)
      for i,g in enumerate(t._tbl.tblGrid.findall(qn('w:gridCol'))):g.set(qn('w:w'),str(int([8.2,8.8][i]*567)))
      a,bc=t.rows[0].cells;a.width=Cm(8.2);bc.width=Cm(8.8)
      im2=Image.open(x['img']).convert('RGB');w,h=im2.size
      if w>MW//2:im2=im2.resize((MW//2,int(h*(MW//2)/w)),Image.LANCZOS);w,h=im2.size
      jp='/tmp/man/jpg/'+os.path.basename(x['img']).replace('.png','.jpg');im2.save(jp,quality=JQ)
      wc=7.9;hc=wc*h/w
      if hc>17:wc=17*w/h
      a.paragraphs[0].add_run().add_picture(jp,width=Cm(wc))
      p=bc.paragraphs[0];r=p.add_run(f'步驟 {stepno}　');r.bold=True;r.font.color.rgb=RGBColor.from_string('B91C1C');r2=p.add_run(x['t']);r2.bold=True;r2.font.size=Pt(11.5)
      if x['txt']:
        q=bc.add_paragraph();q.add_run(x['txt'])
      sp=d.add_paragraph();sp.paragraph_format.space_after=Pt(6);sp.paragraph_format.space_before=Pt(0);sp.paragraph_format.line_spacing=Pt(2)
    else:
      p=d.add_paragraph();r=p.add_run(f'步驟 {stepno}　');r.bold=True;r.font.color.rgb=RGBColor.from_string('B91C1C');r2=p.add_run(x['t']);r2.bold=True;r2.font.size=Pt(11.5)
      p.paragraph_format.space_before=Pt(8);p.paragraph_format.space_after=Pt(2);p.paragraph_format.keep_with_next=True
      if x['txt']:
        q=P(x['txt']);q.paragraph_format.keep_with_next=True
      if x.get('img') and os.path.exists(x['img']):IMG(x['img'],17,15)
# ---------- FAQ
d.add_page_break();d.add_heading('第 17 章　常見問題與注意事項',1)
TABLE(['問題','處理方式'],[
['改錯了怎麼辦？','按 Ctrl＋Z 復原、Ctrl＋Y 重做；右側視圖控制也有「復原」。'],
['左側找不到排水、崩塌地、路面、水力分頁','按左側最下方「＋ 工項」勾選要顯示的分頁。沒有資料的工項預設收起；分頁上的 × 或右鍵可再收回。'],
['匯入 DXF 後地形不見','檢查 DXF 高程過濾設定（Z＝0 的線會被排除）；按「飛回地形主區」或視圖控制的「全圖」。'],
['滑到參數欄沒有反亮','v11.5 起會在結構物左上角出現粉紅提示框，說明這個欄位改的是哪張圖或只影響數量；灰色欄位表示目前型式用不到。'],
['安定檢核出現橘色「缺條件」標籤','點標籤會跳到設計條件卡的對應欄位，填好後自動重算。'],
['結構物太小、把手看不到','縱斷面上方會出現提示，點提示即放大到該結構物。'],
['與原工具（標準圖 HTML）數字不同','以本系統計算為主；差異對照見各版變更說明。'],
['以「支、塊、片」計的數量','一律取整數。'],
['檔案太大或很慢','關閉坡度陰影、三角網線等圖層；3D 降低高程誇大或關閉部分物件。'],
['換電腦後專案不見','自動存檔只存在該瀏覽器，請用「另存專案」存 .tcproj 帶走。']],[5.5,11.5])
# ---------- Appendix A catalog
d.add_page_break();d.add_heading('附錄 A　工項名冊（全部型式）',1)
cat=json.load(open('cat.json'));G={}
for g in cat['G']:
  o=json.loads(g if g.endswith('}') else g+'"}') if False else None
import ast
gname={}
for g in cat['G']:
  m=re.search(r'"k":"([^"]+)","t":"([^"]+)"',g)
  if m:gname[m.group(1)]=m.group(2)
P(f'名冊共 {len(cat["it"])} 項（「＋ 名冊選型新增」或結構物卡片的型式按鈕開啟）。')
rows=[[gname.get(i['g'],i['g']),i['name'],i.get('sub') or '',i.get('mat') or '']for i in cat['it']]
TABLE(['類別','名稱','說明','材料'],rows,[4,4.5,6,2.5])
# ---------- Appendix B
d.add_page_break();d.add_heading('附錄 B　功能鍵總表（逐卡片）',1)
P('依視圖與左側分頁排列。每張卡片附截圖（已全部展開），下表列出卡片內每個按鈕、欄位與勾選項。說明優先採用程式內建的滑鼠提示文字。')
v100={}
for r in (json.load(open('v100rows.json')) if os.path.exists('v100rows.json') else []):
  if len(r)==3 and r[0] not in ('編號','功能鍵／欄位') and not r[0].isdigit():v100.setdefault(re.sub(r'\W','',r[0]),r[2])
VN={'2D':'平面','PROFILE':'縱斷','CROSS':'橫斷','3D':'3D'}
TY={'BUTTON':'按鍵','SELECT':'下拉','TEXTAREA':'文字框'}
def typ(c):
  if c['tag']=='INPUT':return {'checkbox':'勾選','radio':'單選','number':'數字','text':'文字','range':'滑桿','file':'選檔','color':'顏色','search':'搜尋'}.get(c['type'],'欄位')
  return TY.get(c['tag'],c['tag'])
inv=json.load(open('inv.json'))
lastrail=None
for c in inv:
  key=(c['view'],c['rail'])
  if key!=lastrail:d.add_heading(f'{VN[c["view"]]}視圖　「{c["rail"]}」分頁',2);lastrail=key
  d.add_heading(c['title'],3)
  if c.get('img') and os.path.exists(c['img']):IMG(c['img'],9,19)
  rows=[];seen=set();blank=0
  for x in c['ctl']:
    lab=((x['ph'] if x['tag']=='INPUT' and x['ph'] else '') or x['lab'] or x['ph'] or '').strip()
    if x['tag']=='INPUT' and x['type']=='checkbox' and lab=='' : lab=x['title'][:30]
    if not lab:blank+=1;continue
    lab=lab[:34]
    t=typ(x);kk=(lab,t)
    if kk in seen:continue
    seen.add(kk)
    desc=x['title'] or v100.get(re.sub(r'\W','',lab),'')
    if not desc:
      if t=='按鍵':desc=f'按下執行「{lab}」。'
      elif t=='勾選':desc=f'勾選＝開啟「{lab}」，取消＝關閉。'
      elif t=='下拉':desc='下拉選擇。'+('（選項：'+'、'.join(x['opts'][:8])+('…' if len(x['opts'])>8 else '')+'）' if x.get('opts') else '')
      elif t in('數字','文字'):desc=f'輸入「{lab}」；按 Enter 或離開欄位即重算。'
      else:desc='設定此項。'
    elif t=='下拉' and x.get('opts') and '選項' not in desc:desc+='（選項：'+'、'.join(x['opts'][:8])+('…' if len(x['opts'])>8 else '')+'）'
    rows.append([lab,t,desc[:220]])
  if blank:rows.append(['表格內欄位',f'共 {blank} 格','表格的數值格（例如逐列的樁號、高程、尺寸），直接點格子修改，改完即重算。'])
  if rows:TABLE(['功能鍵／欄位','類型','說明'],rows,[4.6,1.6,10.8])
d.save(OUT);print('saved',OUT)
