# 天導群英錄

原創 H5 山寨經營原型。Phaser 3 + TypeScript + Vite，手機橫屏優先。

## v8.1 啟動修正

劇本畫面載入後，新局與第八版存檔使用隨程式提供的圖集。開啟舊地圖時才會要求舊素材。無法讀取時可直接再按「讀取存檔」，進度仍保存在原瀏覽器。請避免清除網站資料。

啟動 npm run preview 後，執行 node scripts/release-check.cjs 驗證阻擋外部圖片時仍可進入遊戲。執行 node --require tsx/cjs scripts/startup-check.cjs 驗證舊圖逾時、原存檔保留與重試。測試使用獨立瀏覽器環境。

## 第八版水滸聚義

[立即試玩](https://conyku0508.github.io/tiandao-heroes/?v=8.1) · [劇本、來源與驗收說明](docs/WATER-MARGIN-8.md)

橫屏選擇時期與首領。預設 1106 年晁蓋，冬季梁山泊。試玩春景可選 1101 年史進。1121 年宋江有 108 名可派工人物。新局為單寨經營原型，32 組專屬肖像與造型，其餘共用部分圖像。舊進度可直接讀檔。手動存檔沿用一欄。

## 第七版地景與設施住民（舊檔）

[住民制、攻略差異與舊檔轉換](docs/RESIDENTS-7.md) · [第六版手機操作](docs/REPLAN-6.md) · [試玩](https://conyku0508.github.io/tiandao-heroes/?v=7)

- 點下方頭像定位，綠點代表空閒，橙點代表已接令。選「營建」後點設施與空地，確認後該名好漢直接接手。選「派工」後點已有設施。點「休息」停止工作。暫停時可先下令，再按 1×、2× 或 4×。
- 上方「營建」可先放設施後選人。「好漢」支援勾選多人。「寨務」可調整稅率、預覽人口、檢視地形、定位設施與查記事。
- 預設隱藏格線，點「地格」切換。選址時改顯示綠色合法起點與金框地基。點左邊的百分比可輪換 35%、50%、75%、100%、150%。遠景自動隱藏格線。
- 地圖沿用 v5，不需另開新局。舊制進度會先備份，可從「讀檔」重新轉換。手動存檔只有一欄，儲存會取代原進度。

## 本機啟動

Node.js 22.12+ 或24：

```sh
npm ci
npm run dev
```

開啟 http://localhost:5173/tiandao-heroes/ 。同網路手機可使用開發機IP與5173連接埠（需允許防火牆）。雲端工作區的localhost不能當作公開手機網址。

選擇時期、首領 → 開始新局 → 營建 → 耕地 → 點空地 → 確認 → 指派好漢 → 勾選人物 → 確認派工 → 1×或4× → 觀察施工與收成 → 存檔。重新開啟同來源網頁後選「讀取存檔」。存檔保存在目前瀏覽器IndexedDB，跨裝置不會同步。

地圖可拖曳、雙指縮放、滾輪縮放；點人物或建築顯示面板。手機直向會顯示旋轉提示。時間暫停時可下令，離開分頁自動暫停。

## 已實作

- 64×64固定種子地形、64×32菱形格、暫定16px階高；平地、山坡、岩地、森林、河流、道路與橋。
- 舊地圖有8位原創測試好漢；尋路、繞障礙、橋梁優先與過水船型。
- 9種可建設項目，合法性預覽、扣款、到場施工、多人派工、規模成長、拆除確認。
- 暫停/1×/2×/4×，固定tick可重現模擬，金錢／糧食／人口、稅率、滿意度、設施住民與遷移。
- IndexedDB存讀檔、版本／資料檢查、不相容檔案拒讀而不覆寫。

所有平衡數值均為暫定：1×現實24秒=遊戲1日；測試季30日、半年60日；耕地半年、漁場與商業每季結算。這是縮短的測試曆法，不是原作數值。原作設施購糧、完整人口經濟公式尚未還原。

## 美術狀態

目前使用依使用者參考圖風格設計的原創建築／環境4×4圖集及人物4×2圖集，由image_gen產生並做透明處理。v5 新增 3×3 等角建築與山景圖集，開局有三戶民居、聚義堂、農田和漁場。素材與人物面板一致，可獨立替換；來源、版本與格號記錄於src/data/assets.json，完整說明見[整體美術重做](docs/DENSE-ART-DIRECTION.md)。舊版程序素材與生成腳本保留作歷史版本；正常建置不需Python。

第七版新局為環水主島 v5。舊存檔保留原地圖及進度。南側 x=25–40，y=29–44 保留 16×16 空地。建設模式綠格為合法起點，金框為完整地基。人物目前為靜態造型，素材仍待美術方向驗收。

## 測試

`npm run typecheck`、`npm test`、`npm run build`。寨務與舊檔測試用 node scripts/report-check.cjs，手機指令測試用 node scripts/commands-check.cjs，新局觸控檢查用 node scripts/island-check.cjs。舊圖回歸檢查用 node scripts/dense-art-check.cjs、node scripts/classic-ui-check.cjs。啟動dev後執行 `node scripts/browser-check.cjs` 進行Chromium流程測試；預設 `/usr/bin/chromium`，可設CHROMIUM_PATH。測試專用狀態入口僅DEV且網址帶?test時啟用，production不提供。

## 部署

PR/push CI執行npm ci、型別檢查、測試和build，提供dist artifact下載。公開測試站：https://conyku0508.github.io/tiandao-heroes/ 。Pages工作流程採手動發布，更新經PR合併後執行Publish Pages manually。Vite base為 `/tiandao-heroes/`。

## 後續保留

建築升級、整地、完整職業／體力成長、徵兵、招募、外交、遠征、世界地圖與戰鬥；後續存檔格式遷移、音效與動畫、細緻美術、真機手勢驗收。普通居民以設施住民數表現，不新增可操作NPC。

[規格差異](docs/DECISIONS.md) · [架構](docs/ARCHITECTURE.md) · [美術草案](docs/ART-DIRECTION.md) · [第一版交付](docs/PROTOTYPE.md)

## 經典介面更新

上方營建／好漢／寨務與存讀檔選單、右側人物窗、底部肖像及右下可操作小地圖。第七版新局為環水主島 v5，v1/v2/v3/v4 舊存檔保留各自地形。查核來源與差異見 [CLASSIC-UI-REFERENCE](docs/CLASSIC-UI-REFERENCE.md)。
