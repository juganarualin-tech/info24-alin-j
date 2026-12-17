const CACHE='info24-shell-v20';
const ASSETS=['./','index.html','style.css?v=19','app.js?v=19','monetizare.js?v=19','icon.svg','manifest.webmanifest',
  'despre.html','contact.html','confidentialitate.html','termeni.html','cookies.html','ghiduri.html',
  'politica-editoriala.html','drepturi-autor.html','publicitate.html','accesibilitate.html',
  'ghid-verificare-stire.html','ghid-prognoza-meteo.html','ghid-curs-bnr.html',
  'ghid-escrocherii-online.html','ghid-cutremur.html','ghid-facturi-iarna.html'];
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

// Notificari silentioase Breaking News, fara sunet, in bara de notificari.
self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(clients.openWindow(url));
});
async function checkBreaking(){
  try{
    const r=await fetch('data/news-breaking.json',{cache:'no-store'});
    if(!r.ok)return;
    const d=await r.json();const items=d.data||[];
    const cache=await caches.open(CACHE);
    const prev=await cache.match('breaking-seen');
    const seen=new Set(prev?await prev.json():[]);
    const fresh=items.find(x=>x.id&&!seen.has(x.id));
    await cache.put('breaking-seen',new Response(JSON.stringify(items.map(x=>x.id)),{headers:{'Content-Type':'application/json'}}));
    if(fresh&&seen.size&&self.registration.showNotification){
      await self.registration.showNotification('INFO24 · Breaking News',{
        body:fresh.title,silent:true,tag:'info24-breaking',renotify:false,
        icon:'icon.svg',badge:'icon.svg',data:{url:fresh.url}});
    }
  }catch(e){}
}
self.addEventListener('periodicsync',e=>{
  if(e.tag==='info24-breaking')e.waitUntil(checkBreaking());
});
