const CACHE_NAME = 'midnight-entry-v4';
const URLS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  './midnight-entry-192.png',
  './midnight-entry-512.png'
];

// インストール処理
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // ブラウザのHTTPキャッシュを使わず、サーバーから取得して保存する
      return cache.addAll(URLS_TO_CACHE.map((url) => new Request(url, { cache: 'reload' })));
    })
  );
  self.skipWaiting();
});

// アクティベート処理
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    })
  );
  self.clients.claim();
});

// リクエストフェッチ処理（ネットワーク優先）
self.addEventListener('fetch', (event) => {
  const request = event.request;

  // 自サイトのGET以外はブラウザの通常の動作に任せる
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    // no-cache: 毎回サーバーに更新の有無を確認する
    fetch(request, { cache: 'no-cache' })
      .then((response) => {
        // 取得できた最新版をオフライン用に保存し直す
        if (response.ok) {
          const copy = response.clone();
          event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.put(request, copy)));
        }
        return response;
      })
      .catch(() => caches.match(request))
  );
});
