const CACHE_NAME = 'nyanglog-pwa-v2';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // 외부 CDN(Tailwind, 폰트, Firebase, ExcelJS 등)은 가로채지 않음 (모바일 로드 멈춤 방지)
  if (url.origin !== self.location.origin) return;

  // 페이지 진입(index.html)만 최신 네트워크 우선 + 오프라인일 때만 캐시 응답
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok && res.type === 'basic') {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = (await caches.match(req))
            || (await caches.match('./index.html'))
            || (await caches.match('./'));
          return cached || new Response('인터넷 연결을 확인한 뒤 새로고침해 주세요.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' }
          });
        })
    );
  }
});
