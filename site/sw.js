const prefix='html-study-', name=prefix+version
self.oninstall=e=>e.waitUntil((async()=>{
  const cache=await caches.open(name)
  await cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))
  await self.skipWaiting()
})())
self.onactivate=e=>e.waitUntil((async()=>{
  for(const k of await caches.keys()) if(k.startsWith(prefix)&&k!==name) await caches.delete(k)
  await self.clients.claim()
})())
self.onfetch=e=>{
  if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return
  e.respondWith((async()=>{
    const cache=await caches.open(name)
    try{
      const res=await fetch(e.request,{cache:'no-cache',signal:AbortSignal.timeout(4000)})
      if(res.status>=500)throw Error()
      return res
    }catch{
      return await cache.match(e.request,{ignoreSearch:true}) || Response.error()
    }
  })())
}
