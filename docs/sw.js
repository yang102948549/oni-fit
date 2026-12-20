const cacheName='oni-fit-v3'
const files=['./','./index.html','./style.css','./app.js','./music.js','./drive.mp3','./pulse.mp3','./timer.js','./font.woff2','./app.webmanifest','./192.png','./180.png','./512.png']
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files)).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('oni-fit-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(cacheName).then(async c=>await c.match(e.request,{ignoreSearch:true})||fetch(e.request)))
}
