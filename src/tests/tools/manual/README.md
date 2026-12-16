# 操作說明書產生腳本

用虛擬範例專案 `src/tests/fixtures/demo.tcproj`（非實際案場）逐步截圖，組成 docx／PDF。

1. 準備資料夾 `/tmp/man`：放入建置好的 `DiZhu_v12.4.html`（檔名見 lib.js）、`demo.tcproj`，以及由 demo 測點轉出的 `範例測點.csv`（每列 點號,X,Y,Z,代碼），建立 `scr/`、`jpg/`、`out/`。
2. `PFX=A node partA.js`（B～F 同理）、`node inv3.js`、`node cat.js`（需 Playwright）。
3. `python3 build.py '微軟正黑體' out/說明書.docx`；PDF 版：`MAXW=1200 JQ=60 python3 build.py 'WenQuanYi Zen Hei' out/pdfsrc.docx`，再用 LibreOffice 轉 PDF。
4. 成品 PDF 放 `docs/manual/DiZhu_manual.pdf`，Pages 部署時會複製到網站根目錄（工具「設定」選單的下載連結指向它）。
