/**
 * sw.js —— Service Worker（bookkeeping：离线可用）
 *
 * 缓存策略按资源类型分三类：
 *   入口文档（index.html / manifest.json）→ network-first，3 秒超时回落缓存
 *   静态模块（JS / SVG / PNG）→ cache-first，命中即返回
 *   其他 → 直接透传网络
 *
 * 版本更新走"提示后刷新"，不自动 skipWaiting。
 */

const VERSION = 'bookkeeping-v1';
const CACHE_NAME = VERSION;

// 只预缓存"没有它页面就打不开"的最小外壳。
// 注意：不在这里缓存 index.html —— 它由 fetch 事件的 network-first 逻辑处理。
const PRECACHE_URLS = [
  './manifest.json',
  '../../assets/favicon.svg', '../../assets/icons/toolion-192.png', '../../assets/icons/toolion-512.png',
  '../../assets/theme.js',
  '../../assets/footer.js'
];

/* ---------------- install ---------------- */

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  // 不调用 skipWaiting()。等页面发消息再激活，避免用户正在记账时资源被换掉。
});

/* ---------------- activate ---------------- */

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

/* ---------------- 页面消息 ---------------- */

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

/* ---------------- fetch ---------------- */

self.addEventListener('fetch', (event) => {
  const req = event.request;

  // 只处理 GET；POST 等写操作一律透传，不碰
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 跨域直接放行

  // 1. 入口文档 / manifest：network-first，超时回落缓存
  if (isDocumentRequest(req, url)) {
    event.respondWith(networkFirst(req, 3000));
    return;
  }

  // 2. 静态资源与图标：cache-first
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(req));
    return;
  }

  // 3. 其他：透传
});

function isDocumentRequest(req, url) {
  if (req.mode === 'navigate') return true;
  const path = url.pathname;
  return path.endsWith('/') || path.endsWith('/index.html') || path.endsWith('/manifest.json');
}

function isStaticAsset(url) {
  const path = url.pathname;
  return (
    path.endsWith('.js') ||
    path.endsWith('.css') ||
    path.endsWith('.svg') ||
    path.endsWith('.png') ||
    path.endsWith('.woff2')
  );
}

/* ---------------- 策略实现 ---------------- */

async function cacheFirst(req) {
  const cached = await caches.match(req, { ignoreSearch: true });
  if (cached) return cached;

  try {
    const response = await fetch(req);
    if (response && response.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(req, response.clone());
    }
    return response;
  } catch (err) {
    // 离线且缓存未命中：给一个空响应，避免 unhandled rejection
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

async function networkFirst(req, timeoutMs) {
  const cache = await caches.open(CACHE_NAME);

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    const response = await fetch(req, { signal: controller.signal });
    clearTimeout(timer);

    if (response && response.ok) {
      cache.put(req, response.clone());
    }
    return response;
  } catch (err) {
    // 网络失败或超时：回落缓存
    const cached = await caches.match(req, { ignoreSearch: true });
    if (cached) return cached;

    // 连缓存都没有（首次访问就离线）：返回一个最小可用的 HTML 提示
    return new Response(
      '<!doctype html><meta charset="utf-8"><title>离线</title>' +
      '<p style="font-family:sans-serif;padding:2rem">离线状态下首次打开需要先联网加载一次。</p>',
      { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
    );
  }
}
