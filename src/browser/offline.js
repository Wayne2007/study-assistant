// Only pre-built public resources are cached. Never handle cross-origin or model requests.
const prefix='study-static-'+self.registration.scope+'-';
const cacheName=prefix+version;
const allowed=new Set(assets.map(name=>new URL(name,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  for(let i=0;i<assets.length;i+=20) await cache.addAll(assets.slice(i,i+20).map(file=>new Request(file,{cache:'reload'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith(prefix)&&key!==cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET') return;
  const href=request.url.split('#')[0];
  const url=href===self.registration.scope?new URL('index.html',self.registration.scope).href:href;
  if(!allowed.has(url)) return;
  event.respondWith(caches.open(cacheName).then(async cache=>(await cache.match(url))||fetch(request)));
});
