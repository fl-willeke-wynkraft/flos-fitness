const CACHE_NAME = 'flos-fitness-v21';
const VERSION = '21';
const scope = new URL(self.registration.scope);
const assets = ['index.html','styles.css','ux.css','ux-timer.css','auth.js','fitness-utils.js','app.js','fix.js','ux.js','manifest.webmanifest'];
const allowedPaths = new Set([...assets,'','icons/icon.svg','1.jpeg','2.jpeg','3.jpeg','4.jpeg'].map(path=>new URL(path,scope).pathname));
const versioned = assets.map(path => path === 'index.html' ? './index.html' : './'+path+'?v='+VERSION);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache=await caches.open(CACHE_NAME);
    await cache.addAll(versioned.map(path=>new Request(path,{cache:'reload'})));
    await Promise.allSettled(['./icons/icon.svg','./1.jpeg','./2.jpeg','./3.jpeg','./4.jpeg'].map(path=>cache.add(path)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys=await caches.keys();
    await Promise.all(keys.filter(key=>key.startsWith('flos-fitness-')&&key!==CACHE_NAME).map(key=>caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==scope.origin||!allowedPaths.has(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE_NAME);
    try {
      const res=await fetch(req,{cache:'no-cache'});
      if(res.ok && !res.redirected && new URL(res.url).origin===scope.origin && allowedPaths.has(new URL(res.url).pathname)) { try { await cache.put(req,res.clone()); } catch(_) {} }
      return res;
    } catch(e) {
      const exact=await cache.match(req);
      if(exact)return exact;
      if(req.mode==='navigate')return (await cache.match(new URL('index.html',scope).href))||Response.error();
      return Response.error();
    }
  })());
});
