/* Batch Image Studio - 离线壳缓存
 * 注意：每次发布更新页面/资源后，务必同步修改下方 CACHE 版本号（或改为构建哈希），
 * 否则已安装的客户端会继续命中旧缓存。
 */
const CACHE = 'batch-image-studio-v1.1.5';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  '../../assets/theme.js', '../../assets/scene-module.css'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 不拦截跨域 CDN（heic2any / jszip），靠浏览器 HTTP 缓存
  if (url.origin !== location.origin) return;

  e.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res.ok && url.pathname.startsWith('./')) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(req, clone)).catch(() => {});
        }
        return res;
      }).catch(() =>
        // 离线回退：始终返回一个合法 Response，避免 respondWith(undefined) 抛错
        caches.match('./').then((r) => r || Response.error())
      );
    })
  );
});
