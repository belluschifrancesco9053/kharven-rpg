const CACHE_NAME = 'kharven-v3-0-offline-v1';
const CORE = [
  './',
  './index.html',
  './style.css?v=3.0.0',
  './v3.css?v=3.0.0',
  './audio.js?v=3.0.0',
  './js/media.js?v=3.0.0',
  './js/core.js?v=3.0.0',
  './js/cloud.js?v=3.0.0',
  './js/clinic.js?v=3.0.0',
  './js/covo.js?v=3.0.0',
  './js/story.js?v=3.0.0',
  './js/combat.js?v=3.0.0',
  './js/nightlife.js?v=3.0.0',
  './js/ui_init.js?v=3.0.0',
  './js/v3.js?v=3.0.0',
  './manifest.json',
  './assets/manifest.json'
];
const DATA = [
  'catalog','story_ch1','scenes','story_nodes','enemy_moves','encounters','training',
  'sub_moves','dom_moves','preludes','combat_layers','slaves_pool','daily_contracts',
  'commissions','skills_tree','sera_demon','nonsex_enemy_moves','cnc_defeats','piercings',
  'clinic_sub_visits','clinic_services','properties','dungeons','private_sessions',
  'bounties','clinic_procedures','nightlife'
].map(n => './data/' + n + '.json?v=3.0.0');

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE_NAME);
    const required = CORE.concat(DATA);
    await c.addAll(required.map(u => new Request(u, { cache: 'reload' })));
    const manifest = await (await c.match('./assets/manifest.json')).json();
    const images = (manifest.files || []).map(f => './' + f);
    await c.addAll(images.map(u => new Request(u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith('kharven-') && k !== CACHE_NAME).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const scope = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scope.pathname)) return;

  const isImage = /\.(jpg|jpeg|png|webp|mp3|ogg)$/i.test(url.pathname);
  e.respondWith((async () => {
    const c = await caches.open(CACHE_NAME);
    if (isImage) {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
    }
    try {
      const response = await fetch(req);
      if (response && response.ok && response.type === 'basic') {
        const copy = response.clone();
        e.waitUntil(c.put(req, copy).catch(() => {}));
      }
      return response;
    } catch (err) {
      const hit = await c.match(req) || await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') {
        const index = await c.match('./index.html') || await c.match('./');
        if (index) return index;
      }
      throw err;
    }
  })());
});
