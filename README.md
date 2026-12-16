# 砥柱 DiZhu

[![CI](https://github.com/kachu87-hub/dizhu/actions/workflows/ci.yml/badge.svg)](https://github.com/kachu87-hub/dizhu/actions/workflows/ci.yml)

單檔 HTML 的 CAD 工具，在瀏覽器裡做平面、縱斷面、橫斷面設計，算出數量並輸出 DXF。主要用於水土保持與野溪治理工程。

**線上使用：<https://kachu87-hub.github.io/dizhu/>**　｜　離線：下載 [`index.html`](index.html) 直接用瀏覽器開啟（建議 Chrome／Edge）

**操作說明書（PDF）：<https://kachu87-hub.github.io/dizhu/DiZhu_manual.pdf>**（[repo 內檔案](docs/manual/DiZhu_manual.pdf)；工具右上「設定 ▾」也有下載連結）

![橫斷面上直接拖曳結構物尺寸](docs/img/cross_drag.gif)

| 平面配置 | 3D 檢視 | 出圖 DXF（橫斷面詳圖） |
|---|---|---|
| ![平面](docs/img/plan.png) | ![3D](docs/img/3d.png) | ![DXF](docs/img/dxf_cross.png) |

（截圖都用 repo 內的虛擬測試專案 `src/tests/fixtures/demo.tcproj` 拍攝，不是實際案場。）

## 核心特色

- **一條龍**：測量點／DEM → 中心線 → 縱斷面 → 橫斷面與結構物 → 檢核 → DXF 圖說與數量表。
- **結構物齊全**：防砂壩、梳子壩、各式固床工、護岸、擋土牆、護坡、排水溝、路面、整地與土方、崩塌地整治、滯洪沉砂池等，名冊可自訂。
- **數量由圖面幾何計算**，與圖上數量表一致；安定檢核依水保技術規範（判定標準可編輯）。
- **直接在圖上改**：拖曳把手改尺寸、即時重算，Ctrl＋Z 復原。
- **出圖包**：A3 圖框、標題欄、平面／縱斷／橫斷／結構物詳圖、數量表，一次輸出 DXF 與 Excel。
- **完全離線**：所有計算在瀏覽器內完成，專案存成 `.tcproj` 放在自己電腦，不會上傳。

## 三步驟上手

1. **匯入地形**：左側「匯入」讀測量點（CSV／DXF）或 DEM。
2. **畫中心線、產生縱斷面**：平面圖點選 IP 畫中心線，縱斷面可「依地面產生設計線」。
3. **放結構物、出圖**：在樁號上放防砂壩、護岸等，調參數後按「匯出」產生出圖包。

## 系統架構

```
src/profile-cross-section/index.html   母版（唯讀）
        │  patch.py：串接 src/tcv4/*.js 約 100 個模組（結構物引擎、護岸、排水、出圖…）
        ▼
   v10.3 基底 ── v103hand.json（v10.3 當時在成品上的 41 處修改）
        │  steps/s104.py … s126.py：各版注入模組與字串替換
        ▼
   dist/index.html（單檔，約 7.7 MB，可離線執行）
```

## 建置與測試

```bash
python3 src/tcv4/build.py                     # 產生 dist/index.html（約 10 秒，只需 Python 3）
python3 src/tcv4/build.py --check index.html  # 確認原始碼與 repo 的 index.html 完全一致

npm i -g playwright && npx playwright install chromium
NODE_PATH=$(npm root -g) bash src/tests/ci.sh      # 核心回歸（虛擬專案，CI 也跑這組）
```

- 新版本：寫模組 `src/tcv4/vXXXmod.js`，在 `src/tcv4/steps/` 加 `sXXX.py`（`def apply(h): … return h`），再把版本號加到 `build.py` 的 `CHAIN`。不要再讀前一版 HTML。
- `c01_core.js` 會比對 `fixtures/demo_golden.json`（斷面挖填、各工項數量、數量表、全圖 DXF）。故意改到數量時用 `UPDATE_GOLDEN=1` 重跑更新，並在變更說明列出差異。
- 完整回歸 `src/tests/runall.sh 輸出資料夾` 共 90 支，大多需要實際案場參考專案（不公開）：用環境變數 `DIZHU_PROJ` 指定，其餘路徑見 `src/tests/env.cjs`。
- `gen_*.py` 是從原工具 HTML 產生 `ormod*.js` 的產生器，原工具檔不在 repo 內，請直接使用現有的 `ormod*.js`。舊的 `build104.py`～`build116.py` 留在 `src/tcv4/tools/legacy/` 對照用。
- 推送 `main` 時 GitHub Actions 會自動建置並部署 Pages（`.github/workflows/pages.yml`）。

## 文件

- 更新紀錄：[CHANGELOG.md](CHANGELOG.md)（各版完整說明在 `docs/`）
- 專案指示與待辦：`docs/00_專案指示_貼進專案.md`、`docs/01_待辦與建議清單.md`

## 授權

保留所有權利（All Rights Reserved）。允許瀏覽原始碼，以及個人、教學與公務／專案設計參考使用；重新散布或商業使用須經作者書面同意。部分模組移植自既有標準圖工具，其權利歸原作者。詳見 [LICENSE](LICENSE)。

## 免責

本工具計算結果僅供設計參考，正式設計、數量與安定檢核請由專業技師核對。
