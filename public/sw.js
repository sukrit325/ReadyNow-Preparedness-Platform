const SHELL='readynow-shell-v4';
const RUNTIME='readynow-runtime-v4';
const CORE=['/','/dashboard','/offline-kit','/pocket-guide','/readybot','/missing-pet','/manifest.webmanifest','/favicon.png','/assets/readynow-home.png'];

self.addEventListener('install',event=>{
  event.waitUntil(caches.open(SHELL).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('readynow-')&&![SHELL,RUNTIME,'readynow-downloads-v1'].includes(key)).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));
});
self.addEventListener('message',event=>{if(event.data==='SKIP_WAITING')self.skipWaiting()});
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(event.request.method!=='GET'||url.origin!==self.location.origin)return;
  if(url.pathname.startsWith('/@')||url.pathname.startsWith('/src/')||url.pathname.includes('node_modules'))return;
  if(event.request.mode==='navigate'){
    event.respondWith(fetch(event.request).then(response=>{const copy=response.clone();caches.open(RUNTIME).then(cache=>cache.put(event.request,copy));return response}).catch(async()=>await caches.match(event.request)||await caches.match('/')));
    return;
  }
  event.respondWith(fetch(event.request).then(response=>{if(response.ok){const copy=response.clone();caches.open(RUNTIME).then(cache=>cache.put(event.request,copy))}return response}).catch(()=>caches.match(event.request)));
});
