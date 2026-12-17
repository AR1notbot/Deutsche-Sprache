const prefix='deutsche-sprache:'+self.registration.scope+':',name=prefix+'v02-decks-actions-20261217'
self.addEventListener('install',e=>e.waitUntil(caches.open(name).then(c=>c.addAll(["./","192.png","512.png","cards.json","index.html","licenses.txt","logo.svg","manifest.webmanifest"]))))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==name)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method==='GET'&&e.request.url.startsWith(self.registration.scope))e.respondWith(caches.open(name).then(async c=>(await c.match(e.request,{ignoreSearch:true}))||fetch(e.request)))
})