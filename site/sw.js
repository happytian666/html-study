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
    const url=new URL(e.request.url)
    const quiz=url.pathname.endsWith('/resp-quiz.html')
    if((quiz&&!url.searchParams.has('refresh'))||url.pathname.includes('/resp-quiz-images/')){
      const hit=await cache.match(e.request,{ignoreSearch:true})
      if(hit)return hit
    }
    // Limit time to response headers only. Never abort a body being read.
    const controller=new AbortController()
    const timer=setTimeout(()=>controller.abort(),4000)
    try{
      const res=await fetch(e.request,{cache:'no-cache',signal:controller.signal})
      if(res.status>=500)throw Error()
      return res
    }catch{
      return await cache.match(e.request,{ignoreSearch:true}) || Response.error()
    }finally{
      clearTimeout(timer)
    }
  })())
}
