const CACHE = 'mimi-fly-room-v18';
const HOME = '/applications/mimi/';
const CORE = [
  '/km-discovery.js?v=family-1','/km-family-access.js?v=family-1',
  HOME, HOME+'flight.css?v=6', HOME+'flight.mjs?v=family-1', HOME+'flight-record.mjs?v=1', HOME+'flight-engine.mjs?v=6',
  HOME+'wardrobe.mjs?v=family-1', HOME+'adventure-art.mjs?v=family-1',
  HOME+'manifest.webmanifest', HOME+'icon-192.png?v=6', HOME+'icon-512.png?v=6',
  HOME+'assets/mimi-flight-cycle-8f.webp', HOME+'assets/mimi-waddle-cycle-8f.webp',
  HOME+'assets/mimi-world-parallax-background.webp',
  '/mon-mimi/nunito-latin.woff2', '/km-activity-return.js?v=family-nav-2'
];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache =>
    cache.addAll(CORE.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(k=>k.startsWith('mimi-fly-') && k!==CACHE)
    .map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==self.location.origin||req.headers.has('range'))return;
  const home=url.pathname===HOME || url.pathname===HOME+'index.html';
  if(req.mode==='navigate' && home) {
    event.respondWith(fetch(req,{cache:'no-cache'}).catch(()=>caches.match(HOME,{cacheName:CACHE})));
  } else if(!home && CORE.includes(url.pathname+url.search)) {
    event.respondWith(caches.match(req,{cacheName:CACHE}).then(cached=>cached||fetch(req)));
  }
});
