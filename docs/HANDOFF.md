# id-lembur-calc 接手紀錄

## 專案定位與地區標記
- **產品名稱**：ID Lembur Overtime (1/173)（印尼法定加班費 1/173 試算）
- **Slug / Repo**：`id-lembur-calc` / `peterkuo/id-lembur-calc`（預計）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，ISO 3166-1 alpha-2 地區代碼：**`ID`**（Indonesia，公開清單 `webApps` 標記 `data-region="ID"`）。
- **語系政策**：依規範與 Beta 期規格，產品內文 UI 支援 `id` + `en`（其餘首選語系自動回退至 `en`）；`tools/directory-names.json` 已填齊全 18 語系簡短名稱並標示印尼適用地區（採用 Unicode 分數斜線 `1⁄173` 以通過路徑字元防呆檢查）。
- **目前版本**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調顯示 `v001 · Beta by TaiOne`）。

## 預覽編號與離線單檔
- 已執行 `node tools/icons.mjs` 產生 180/192/512 PNG 圖示，並執行 `node tools/prepare-preview.mjs` 確認 `v001` 與建置零 CDN 單檔 `offline.html`。
- `offline.html` 保留 `#moreApps`（`https://peterkuo.github.io/webApps/`）與 `#feedback`（`https://peterkuo.github.io/webApps/feedback/`）精確白名單連結，以及完整 MIT License。
- 分享按鈕（`#share`）依 R053 置於「？」說明彈窗頂端，守住主頁極簡。

## 本機預覽、測試與發布指令
```sh
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
共用庫品質閘門：
```sh
node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs id-lembur-calc --strict
node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs id-lembur-calc
```

## GitHub 儲存庫、Pages 與公開目錄狀態
- **本機 Git**：已初始化獨立儲存庫（分支 `main`），完成乾淨本機提交，工作區乾淨。
- **GH 單線解耦待辦**：**待 GH 發布員統一建倉（`peterkuo/id-lembur-calc`）、推送 `main`、啟用 GitHub Pages（`main` `/`）、線上驗收並投遞 `directory-queue`（標註 `data-region="ID"`、`Beta` 標籤）**。本開發對話依產線規定未執行 `gh repo create` 或 `git push`。
- **Local 測試清單**：已透過 `catalog.mjs --add id-lembur-calc "ID Lembur Overtime (1/173)"` 登記至 `webapp-kit/catalog.local`。

## 已測項目與結果
- `node tools/icons.mjs`：PASS（產出 `icons/app-180.png`、`192.png`、`512.png`）
- `node tools/prepare-preview.mjs`：PASS（`Preview v001`，同步產生 `offline.html`）
- `node --test tools/verify.mjs`：19/19 PASS（含 PP 35/2021 1/173 工作日／5日制／6日制／最短工作日／75% 規則／邊界夾緊數學驗證、`(A)` 類 `id`+`en` 語系回退、18 語系 `directory-names.json`、雙導流白名單、SW 與離線一致性、無孤兒控制項）
- `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs id-lembur-calc --strict`：PASS（0 error, 0 warn）
- `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs id-lembur-calc`（於 `concurrency-gate --max 3` 槽位保護下執行並立即釋放）：PASS（5/5 gates）
- 無頭 Edge 深度 CDP 檢查（`1280x800` 桌面 + `390x844` 手機）：0 錯誤、0 水平溢位、全可見互動控件 ≥ 44×44px 且中心點 Hit-Test 通過；`id` 語系切換、假日 11h 試算、「？」彈窗 `#share` 與 `#moreApps` 位置、Reset 還原、`file://offline.html` 互動點擊均正常。

## 免責與法規常數依據
- 主畫面結果區與「？」說明頁均明示「僅供本機試算參考，非正式法律／稅務／財務意見」。
- 法規依據（2025–2026）：PP No. 35 Tahun 2021 Pasal 31–34 & UU Cipta Kerja（每小時基數 = `1/173 × Upah Sebulan`；平日 1.5×/2× 上限 4h；休假日 5 日制 2×(1–8)/3×(9)/4×(10+) 上限 12h、6 日制 2×(1–7)/3×(8)/4×(9+) 上限 11h、最短工作日 2×(1–5)/3×(6)/4×(7+) 上限 9h；Pasal 32 固定薪低於總薪 75% 時採總薪 75% 為基數）。

## 已知限制與下一步
- 本試算聚焦法定加班費總額與倍率分層，未含 PPh 21 所得稅扣繳或公司優於法規之特別津貼。
- 待 **GH 發布員** 建倉推送與公開目錄上架；日後若要拿掉 `Beta` 轉正式版，須先補齊 5 角色黑盒假人驗貨（Persona QA）並依正式版規範評估補齊 18 語系 UI。

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T01:28:54.115Z
- **GitHub 儲存庫**：https://github.com/peterkuo/id-lembur-calc（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/id-lembur-calc/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs id-lembur-calc --sync --queue` 投遞至 `webApps` 待合批收錄。

- 2026-12-27 (v002): 依 R105/R154 補齊 `[hidden] { display: none !important; }` / `#toast:not(:popover-open):not(.show)` 防護，`stability-lint` 0 錯誤與 `stability-smoke` 8/8 通過。
