self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {
    title: '명지대 분실물 새 알림',
    body: '구독하신 카테고리에 새 게시글이 등록되었습니다.',
    tag: 'mju-lost-found-general',
    itemId: '',
    url: '/',
  };

  try {
    const parsed = event.data.json();
    payload = { ...payload, ...parsed };
  } catch {
    const text = event.data.text();
    if (text) payload.body = text;
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: '/assets/aistudio/image_2707fb28.png',
      badge: '/assets/aistudio/image_2707fb28.png',
      tag: payload.tag || undefined,
      renotify: true,
      data: {
        url: payload.url || '/',
        itemId: payload.itemId || '',
      },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const itemId = data.itemId || '';
  const targetUrl = data.url || (itemId ? `/?item=${encodeURIComponent(itemId)}` : '/');

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if (itemId) {
            client.postMessage({ type: 'MJU_NOTIFICATION_CLICK', itemId });
          }
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
      return undefined;
    })
  );
});
