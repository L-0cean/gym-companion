const CACHE_NAME = 'gym-companion-v10';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css?v=10',
  './exercises_db.js?v=10',
  './app.js?v=10',
  './plan_state.json',
  './manifest.json',
  './icon.svg'
];

let bgTimerId = null;
let bgTimerResolve = null;

function clearBgTimer() {
  if (bgTimerId !== null) {
    clearTimeout(bgTimerId);
    bgTimerId = null;
  }
  if (bgTimerResolve) {
    bgTimerResolve();
    bgTimerResolve = null;
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith('gym-companion-') && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SCHEDULE_TIMER_NOTIFICATION') {
    clearBgTimer();
    const delayMs = Math.max(500, Number(data.delayMs) || 1000);
    const keepAlive = new Promise((resolve) => {
      bgTimerResolve = resolve;
      bgTimerId = setTimeout(async () => {
        bgTimerId = null;
        bgTimerResolve = null;
        try {
          // Only pop system banner if app is in background / no focused visible window
          const clientList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
          const anyVisible = clientList.some((c) => c.visibilityState === 'visible' && c.focused);
          if (!anyVisible && self.registration && self.registration.showNotification) {
            await self.registration.showNotification(data.title || '⚡ 休息结束！', {
              body: data.body || '准备开始下一组训练',
              icon: './icon.svg',
              badge: './icon.svg',
              tag: 'gym-timer',
              renotify: true,
              vibrate: [220, 100, 220]
            });
          }
        } catch (_) {}
        resolve();
      }, delayMs);
    });
    event.waitUntil(keepAlive);
  } else if (data.type === 'CANCEL_TIMER_NOTIFICATION') {
    clearBgTimer();
    if (self.registration && self.registration.getNotifications) {
      self.registration.getNotifications({ tag: 'gym-timer' }).then((list) => list.forEach((n) => n.close())).catch(() => {});
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('./');
    })
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (url.hostname === 'api.github.com') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && event.request.method === 'GET') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('./index.html')))
  );
});
