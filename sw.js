/* Cambia VERSION cada vez que subas archivos nuevos: así los teléfonos descargan la versión actual. */
const VERSION='lucya-v5';
const CORE=['./','./index.html','./style.css','./story.js','./game.js','./manifest.webmanifest','./icon-192.png','./icon-512.png','./retrato-lucya.png','./retrato-esther.png','./retrato-jonathan.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(VERSION).then(c=>c.addAll(CORE)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==VERSION).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
/* Lo esencial se guarda al instalar. Todo lo demás (zonas, música, sprites nuevos) se guarda la primera vez que se pide. */
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  e.respondWith(caches.match(r).then(hit=>hit||fetch(r).then(res=>{
    if(res.ok){const copy=res.clone();caches.open(VERSION).then(c=>c.put(r,copy));}
    return res;
  }).catch(()=>r.mode==='navigate'?caches.match('./index.html'):Response.error())));
});
