# 嶼鳥日誌｜台灣原生鳥類文青選物（RWD + PWA 版）

## 這次調整了什麼

### RWD（響應式網頁設計）
- 商品列表在手機（1欄）、平板（2欄）、桌機（4欄）自動切換版面（原設計已支援，本次維持並強化）
- 購物車側邊欄、結帳表單皆維持原本的響應式行為
- 新增 iOS 瀏海/安全區域（safe-area-inset）支援，避免內容被裝置邊角遮擋
- `viewport-fit=cover` 讓畫面能延伸至全螢幕裝置邊緣

### PWA（漸進式網頁應用）
- `manifest.json`：定義「嶼鳥日誌」App 名稱、圖示、主題色（#627254 鼠尾草綠），可加到主畫面、全螢幕獨立視窗執行
- `service-worker.js`：離線快取機制
  - App 外殼（HTML、圖示）採 Cache First，離線也能開啟
  - Google Fonts / Tailwind CDN / Lucide icons 採 Stale-While-Revalidate
  - **Supabase API 與 jsdelivr（Supabase JS 客戶端）一律直接走網路，不快取**，確保訂單寫入的即時性與正確性，不會因快取造成資料錯誤
  - 離線時導覽會自動退回快取版本或 `offline.html` 提示頁
- `icons/`：以網站原有的羽毛（feather）Logo 重新繪製全尺寸圖示（72~512px），含一般與 maskable 兩種樣式
- `favicon.ico`：瀏覽器分頁圖示
- 導覽列新增「安裝 App」按鈕（lucide download icon，風格與原站一致）：偵測瀏覽器 `beforeinstallprompt` 事件後顯示，點擊即可安裝到桌面/主畫面

## 如何測試

PWA 的 Service Worker 需要在 **HTTPS** 或 **localhost** 環境下才能運作，直接用 `file://` 開啟無法啟用離線功能。

### 方法一：使用簡易本機伺服器
```bash
# 在此資料夾內執行
python3 -m http.server 8080
```
接著瀏覽器開啟 `http://localhost:8080`

### 方法二：部署到靜態網站託管
可直接把整個資料夾上傳到 GitHub Pages、Netlify、Vercel、Firebase Hosting 等服務，皆會自動提供 HTTPS。

## 檔案結構
```
bird-journal/
├── index.html          # 主頁面（已加入PWA meta標籤與SW註冊）
├── manifest.json        # PWA 應用程式清單
├── service-worker.js    # 離線快取邏輯（已排除 Supabase / jsdelivr）
├── offline.html         # 離線提示頁
├── favicon.ico
├── icons/                # 各尺寸App圖示（以羽毛Logo重繪）
│   ├── icon-72.png ... icon-512.png
│   └── icon-maskable-192.png / icon-maskable-512.png
└── README.md
```

## 重要提醒
- 本頁面內含**真實的 Supabase 連線資訊**（URL 與 publishable key），送出訂單會實際寫入您的資料庫 `orders` 資料表，這次的 PWA 調整完整保留了此功能，未做任何變動
- Google Analytics（gtag.js）、Supabase、Lucide icons 皆需要網路連線；離線時這些功能會自然停用，但商品圖片（SVG Data URI 內嵌）與頁面版型仍可正常瀏覽
- 圖示以品牌配色（鼠尾草綠 #627254、溫潤米白 #F7F6F2）重新繪製網站原有的羽毛 Logo 造型，可依需求替換成正式 Logo
- 若日後更新網站內容，記得修改 `service-worker.js` 中的 `CACHE_VERSION`，讓使用者端能抓到最新版本
