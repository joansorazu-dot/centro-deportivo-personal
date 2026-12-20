const CACHE_NAME="centro-deportivo-shell-v7";
const CORE=["./","./index.html","./firebase-config.js","./manifest.json","./icons/icon-192.png","./icons/icon-512.png","./icons/apple-touch-icon.png"];
self.addEventListener("install",event=>{event.waitUntil(caches.open(CACHE_NAME).then(cache=>cache.addAll(CORE)).then(()=>self.skipWaiting()))});
self.addEventListener("activate",event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith("centro-deportivo-shell-")&&key!==CACHE_NAME).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))});
self.addEventListener("fetch",event=>{
  const request=event.request;if(request.method!=="GET")return;
  const url=new URL(request.url);if(url.origin!==self.location.origin)return;
  const indexUrl=new URL("./index.html",self.registration.scope).href;
  if(request.mode==="navigate"||url.pathname.endsWith("/firebase-config.js")){
    event.respondWith((async()=>{
      try{
        const response=await fetch(request);
        if(response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(request.mode==="navigate"?indexUrl:request,response.clone())}
        return response
      }catch(error){
        const cached=await caches.match(request.mode==="navigate"?indexUrl:request);
        if(cached)return cached;throw error
      }
    })());return
  }
  event.respondWith((async()=>{
    const cached=await caches.match(request),refresh=fetch(request).then(async response=>{
      if(response.ok){const cache=await caches.open(CACHE_NAME);await cache.put(request,response.clone())}
      return response
    }).catch(()=>cached);
    if(cached){event.waitUntil(refresh.then(()=>{}));return cached}
    const response=await refresh;return response||Response.error()
  })())
});
