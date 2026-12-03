// Admin panel service worker: network-only, never caches anything.
self.addEventListener('install',function(e){self.skipWaiting()});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.map(function(x){return caches.delete(x)}))}).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  e.respondWith(fetch(e.request,{cache:'no-store'}).catch(function(){return new Response('<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><body dir=rtl style="font-family:sans-serif;text-align:center;padding:40px">لوحة الإدارة محتاجة إنترنت. اتصل بالنت وافتحها تاني.</body>',{status:503,headers:{'Content-Type':'text/html;charset=utf-8'}})}));
});
