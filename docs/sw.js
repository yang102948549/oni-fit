const cacheName='oni-fit-v8'
const files=['./','./index.html','./style.css','./app.js','./music.js','./boombap.mp3','./coach.mp3','./timer.js','./font.woff2','./app.webmanifest','./192.png','./180.png','./512.png']
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files.map(path=>new Request(path,{cache:'reload'})))).then(()=>self.skipWaiting()))
self.onactivate=e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('oni-fit-')&&k!==cacheName).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))
self.onfetch=e=>{
 if(e.request.mode==='navigate'&&['','index.html'].includes(e.request.url.slice(self.registration.scope.length).split('?')[0])){
  e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error();return r}).catch(()=>caches.match('./index.html',{cacheName})))
  return
 }
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(cacheName).then(async c=>{
  const hit=await c.match(e.request,{ignoreSearch:true})
  if(!hit)return fetch(e.request)
  const range=e.request.headers.get('Range')
  if(!range||!hit.url.endsWith('/boombap.mp3'))return hit
  const match=/^bytes=(\d+)-(\d*)$/.exec(range)
  if(!match)return fetch(e.request)
  const data=await hit.blob(),size=data.size
  const start=Number(match[1]),end=Math.min(size-1,match[2]?Number(match[2]):size-1)
  if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+size}})
  return new Response(data.slice(start,end+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(end-start+1),
   'Content-Range':'bytes '+start+'-'+end+'/'+size
  }})
 }))
}
