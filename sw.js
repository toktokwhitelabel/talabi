/* اسم الكاش من version.js — الرقم بيتكتب في مكان واحد */
const _v=(new URL(self.location.href).searchParams.get('v'))||'';
importScripts('./version.js'+(_v?'?v='+encodeURIComponent(_v):''));
const CACHE='talabi-v'+TALABI_VERSION;
const FILES=['./','./index.html',
  './auth.js',
  './app.js','./v8.js','./x9.js','./m12.js','./p.html','./e.html','./welcome.js','./version.js','./visits.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon-180.png','./favicon-32.png','./favicon.ico'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>Promise.all(FILES.map(f=>c.add(new Request(f,{cache:'reload'}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{const ks=await caches.keys();const upgraded=ks.some(x=>x!==CACHE);await Promise.all(ks.filter(x=>x!==CACHE).map(x=>caches.delete(x)));await self.clients.claim();if(upgraded){const cl=await self.clients.matchAll({type:'window'});cl.forEach(c=>{try{c.navigate(c.url)}catch(err){}})}})())});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const u=new URL(e.request.url);
  if(u.pathname.endsWith('/gen.html'))return;
  if(u.origin!==location.origin)return;
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(res=>{
    if(res&&res.ok){const cp=res.clone();caches.open(CACHE).then(c=>c.put(e.request,cp))}
    return res}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||(e.request.mode==='navigate'?caches.match('./index.html'):Response.error()))));
});
self.addEventListener('notificationclick',e=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./';e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.length?l[0].focus():self.clients.openWindow(u)))});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(err){try{d={title:e.data.text()}}catch(e2){d={}}}
  const t=d.title||'طلابي';
  const o={body:d.body||'',tag:d.tag||'talabi',icon:'icon-192.png',badge:'icon-192.png',lang:'ar',dir:'rtl',vibrate:[300,120,300],renotify:true,data:{url:d.url||'./'}};
  e.waitUntil(self.registration.showNotification(t,o));
});
