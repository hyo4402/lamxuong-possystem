/* Lưu sẵn giao diện để app mở nhanh. Trang của mình: ưu tiên bản mới trên mạng, mạng chậm/mất thì dùng bản đã lưu.
   Dữ liệu đơn hàng (Apps Script) KHÔNG đi qua đây, luôn lấy trực tiếp. */
const CACHE = 'lx-v2';
const SHELL = ['./', 'lich.html', 'baocao.html', 'config.js', 'bridge.js', 'app.js', 'app.css', 'manifest.webmanifest', 'icons/icon-180.png', 'icons/icon-192.png'];
const LIBS = /^https:\/\/(unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('lx-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (new URL(r.url).origin === location.origin) e.respondWith(fresh(e, r));
  else if (LIBS.test(r.url)) e.respondWith(lib(r));
});

async function fresh(e, r) {
  const c = await caches.open(CACHE);
  const net = fetch(r, { cache: 'no-cache' }).then(async res => { if (res.ok) await c.put(r, res.clone()); return res; });
  e.waitUntil(net.catch(() => {}));
  const old = await c.match(r, { ignoreSearch: true });
  if (!old) return net;
  return Promise.race([net.catch(() => old), new Promise(ok => setTimeout(() => ok(old), 3000))]);
}
async function lib(r) {
  const c = await caches.open(CACHE), old = await c.match(r);
  if (old) return old;
  const res = await fetch(r);
  if (res.ok || res.type === 'opaque') await c.put(r, res.clone());
  return res;
}
