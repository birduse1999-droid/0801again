// 嶼鳥日誌 Service Worker
const CACHE_VERSION = 'v1.0.0';
const APP_SHELL_CACHE = `bird-journal-shell-${CACHE_VERSION}`;
const RUNTIME_CACHE = `bird-journal-runtime-${CACHE_VERSION}`;

// 需要預先快取的核心檔案（App Shell）
const APP_SHELL_FILES = [
  './',
  './index.html',
  './manifest.json',
  './offline.html',
  './icons/icon-72.png',
  './icons/icon-96.png',
  './icons/icon-128.png',
  './icons/icon-144.png',
  './icons/icon-152.png',
  './icons/icon-192.png',
  './icons/icon-384.png',
  './icons/icon-512.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png'
];

// 安裝階段：預先快取 App Shell
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE)
      .then((cache) => cache.addAll(APP_SHELL_FILES))
      .then(() => self.skipWaiting())
  );
});

// 啟用階段：清除舊版快取
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== APP_SHELL_CACHE && key !== RUNTIME_CACHE)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// 攔截請求
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // 僅處理 GET 請求（Supabase 的訂單寫入是 POST，本來就不會被攔截）
  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  // Supabase API 與 jsdelivr（Supabase JS 客戶端模組）：一律走網路，確保資料即時、正確
  if (url.hostname.includes('supabase.co') || url.hostname.includes('jsdelivr.net')) {
    return;
  }

  // 導覽請求（切換頁面）：Network first，離線時回退到快取的 index.html / offline.html
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(APP_SHELL_CACHE).then((cache) => cache.put('./index.html', clone));
          return response;
        })
        .catch(() =>
          caches.match('./index.html').then((cached) => cached || caches.match('./offline.html'))
        )
    );
    return;
  }

  // 同源的靜態資源：Cache first
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          const clone = response.clone();
          caches.open(APP_SHELL_CACHE).then((cache) => cache.put(request, clone));
          return response;
        });
      })
    );
    return;
  }

  // 跨源靜態資源（Google Fonts、Tailwind CDN、Lucide icons）：Stale-while-revalidate
  if (
    url.hostname.includes('fonts.googleapis.com') ||
    url.hostname.includes('fonts.gstatic.com') ||
    url.hostname.includes('tailwindcss.com') ||
    url.hostname.includes('unpkg.com')
  ) {
    event.respondWith(
      caches.open(RUNTIME_CACHE).then((cache) =>
        cache.match(request).then((cached) => {
          const fetchPromise = fetch(request)
            .then((response) => {
              cache.put(request, response.clone());
              return response;
            })
            .catch(() => cached);
          return cached || fetchPromise;
        })
      )
    );
    return;
  }

  // 其他跨源請求（例如 GA）：一律走網路，不快取
});
