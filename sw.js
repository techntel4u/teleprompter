// Page files: newest from the network, saved copy when offline. Voice files: saved once, then reused.
const C='teleprompter-2',V='teleprompter-voice-1';
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','follow.js','manifest.webmanifest','icon-192.png'])));});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('teleprompter')&&k!==C&&k!==V)await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;const u=new URL(e.request.url);
  const big=u.origin===location.origin&&(u.pathname.includes('/voice/')||u.pathname.endsWith('/vosk.js')),font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);
  if(big||font)e.respondWith(caches.open(V).then(async c=>{const h=await c.match(e.request);if(h)return h;const r=await fetch(e.request);if(r.ok)c.put(e.request,r.clone()).catch(()=>{});return r;}));
  else if(u.origin===location.origin)e.respondWith(fetch(e.request).then(r=>{if(r.ok){const k=r.clone();caches.open(C).then(c=>c.put(e.request,k));}return r;}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
