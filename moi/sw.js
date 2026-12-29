/* Giao diện: trả ngay bản đã lưu, đồng thời tải bản mới ngầm cho lần mở sau.
   Sửa bất kỳ file giao diện nào thì TĂNG SỐ ở CACHE để mọi máy nhận trọn bộ mới cùng lúc.
   Dữ liệu đơn hàng (Apps Script) KHÔNG đi qua đây. */
const CACHE = 'moi-v8', IMGS = 'lx-img';   // tên không bắt đầu bằng lx-: sw của app cũ xóa các bộ lx- khác
const SHELL = ['./', 'kieu.css', 'loi.js', 'man.js', 'bill.js', 'tinhbc.js', 'baocao.js', 'chay.js', 'logo.jpg', '../manifest.webmanifest', '../config.js', '../bridge.js', '../icons/icon-180.png', '../icons/icon-192.png'];
const LIBS = /^https:\/\/(unpkg\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//;
const DRIVE = /^https:\/\/(?:drive\.google\.com\/thumbnail\?(?:.*&)?id=|lh3\.googleusercontent\.com\/d\/)([-\w]{20,})/;

self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('moi-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  if (new URL(r.url).origin === location.origin) e.respondWith(page(e, r));
  else if (LIBS.test(r.url)) e.respondWith(lib(r));
  else if (r.destination === 'image' && DRIVE.test(r.url)) e.respondWith(photo(e, r));
});

async function page(e, r) {
  const c = await caches.open(CACHE), old = await c.match(r, { ignoreSearch: true });
  const net = fetch(r.url, { cache: 'no-cache' }).then(async res => { if (res.ok) await c.put(r.url.split('?')[0], res.clone()); return res; });
  if (!old) return net;
  e.waitUntil(net.catch(() => {}));
  return old;
}
async function lib(r) {
  const c = await caches.open(CACHE), old = await c.match(r);
  if (old) return old;
  const res = await fetch(r);
  if (res.ok || res.type === 'opaque') await c.put(r, res.clone());
  return res;
}
/* Ảnh sản phẩm: lấy bản nhẹ (JPEG ~22KB) một lần rồi giữ trên máy; có sẵn bản cũ (-rw) thì dùng luôn. Lỗi thì để trình duyệt tải như cũ. */
async function photo(e, r) {
  const goc = 'https://lh3.googleusercontent.com/d/' + r.url.match(DRIVE)[1], url = goc + '=w300-rj-l80';
  const c = await caches.open(IMGS), old = await c.match(url) || await c.match(goc + '=w300-rw');
  if (old) return old;
  try {
    const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
    if (res.ok && /^image\//.test(res.headers.get('content-type') || '')) { e.waitUntil(c.put(url, res.clone()).catch(() => {})); return res; }
  } catch (err) {}
  return fetch(r);
}
