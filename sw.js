const CACHE_NAME = 'fluidcalc-v1.0';
const urlsToCache = [
  './',
  './index.html',
  './manifest.json',
  './sw.js',
  './icon-192.png',
  './icon-512.png',
  'https://cdn.fontcdn.ir/Font/Persian/Vazir/Vazir.css'
];

// مرحله نصب
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('فایل‌های FluidCalc کش شدند');
        return cache.addAll(urlsToCache);
      })
      .catch(err => console.error('خطا در کش فایل‌ها:', err))
  );
  self.skipWaiting();
});

// مرحله فعال‌سازی و پاک‌سازی کش قدیمی
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.filter(name => name !== CACHE_NAME)
          .map(name => caches.delete(name))
      );
    })
  );
  event.waitUntil(clients.claim());
});

// استراتژی Cache-first با به‌روزرسانی پس‌زمینه
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;

  event.respondWith(
    caches.match(event.request)
      .then(cachedResponse => {
        if (cachedResponse) {
          // به‌روزرسانی کش برای دفعات بعد
          fetch(event.request).then(networkResponse => {
            if (networkResponse && networkResponse.status === 200) {
              caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, networkResponse.clone());
              });
            }
          }).catch(() => {});
          return cachedResponse;
        }
        // در غیر این صورت از شبکه بگیر
        return fetch(event.request)
          .then(networkResponse => {
            if (networkResponse && networkResponse.status === 200) {
              const clonedResponse = networkResponse.clone();
              caches.open(CACHE_NAME).then(cache => {
                cache.put(event.request, clonedResponse);
              });
            }
            return networkResponse;
          })
          .catch(() => {
            // Fallback برای درخواست‌های HTML
            if (event.request.headers.get('accept').includes('text/html')) {
              return caches.match('./index.html');
            }
            return new Response('', { status: 503 });
          });
      })
  );
});