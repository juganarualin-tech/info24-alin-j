const CACHE='info24-shell-v3';
const ASSETS=['./','index.html','style.css?v=3','app.js?v=3','icon.svg','manifest.webmanifest'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('info24-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  // Datele (data/*.json) mereu proaspete din rețea; shell-ul din cache la offline.
  if(u.pathname.includes('/data/')){e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));return}
  if(e.request.mode==='navigate'||ASSETS.some(a=>u.pathname.endsWith(a.split('?')[0])))
    e.respondWith(fetch(e.request).catch(()=>caches.match(e.request).then(r=>r||caches.match('index.html'))));
});
