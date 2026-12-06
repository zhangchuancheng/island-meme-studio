// build.cjs fills in the revision and the local files that belong to this version.
const scope = self.registration.scope;
const prefix = 'island-meme-studio:' + new URL(scope).pathname + ':';
const cacheName = prefix + "b60a8afb604f6424";
const appFiles = ["index.html","manifest.webmanifest","assets/capybara-192.png","assets/capybara-maskable-512.png","register-worker.js","studio.css","assets/cat-mark.png","vendor/animalese-js.js","animalese-voice.js","video-bubble.js","scene.js","vendor/video-muxers.js","movie.js","vendor/gifenc.js","gif.js","editor.js","cat-photos.js","cat-picker.js","assets/capybara-512.png"].map(file => new URL(file, scope).href);
const indexUrl = new URL('index.html', scope).href;
const urls = new Set(appFiles);

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(appFiles.map(url => new Request(url, {cache: 'reload'})));
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(prefix) && name !== cacheName).map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  const key = url.href === scope ? indexUrl : url.href;
  if (!urls.has(key)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    return await cache.match(key) || fetch(event.request);
  })());
});
