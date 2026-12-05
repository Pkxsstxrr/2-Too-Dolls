/* 2 too dolls — service worker
   ทุกครั้งที่อัปเดตเกม ให้เปลี่ยนเลข VERSION ด้านล่าง (เช่น 1.0.1) เพื่อให้เครื่องที่ติดตั้งแล้วรู้ว่ามีของใหม่ */
const VERSION = '1.0.17';
const CACHE = '2toodolls-' + VERSION;
const FONTS = '2toodolls-fonts';
const CORE = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('2toodolls-') && k !== CACHE && k !== FONTS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);

  /* ไฟล์ของเกมเอง: ลองเอาจากเน็ตก่อน (ได้ของใหม่เสมอ) ถ้าเน็ตช้า/ไม่มี ใช้ที่เก็บไว้ */
  if (u.origin === location.origin) {
    e.respondWith((async () => {
      const cached = await caches.match(r, { ignoreSearch: true });
      try {
        const res = await Promise.race([
          fetch(r),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), cached ? 4000 : 20000))
        ]);
        if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
        return res;
      } catch (err) {
        return cached || (r.mode === 'navigate' ? caches.match('index.html') : Response.error());
      }
    })());
    return;
  }

  /* ฟอนต์จาก Google: เก็บไว้ครั้งแรกที่ออนไลน์ แล้วใช้ออฟไลน์ได้ */
  if (/(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com)$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(async c => {
      const hit = await c.match(r);
      if (hit) return hit;
      try { const res = await fetch(r); c.put(r, res.clone()); return res; }
      catch (err) { return Response.error(); }
    }));
  }
});
