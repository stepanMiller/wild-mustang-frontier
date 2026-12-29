// Generated into docs by build.mjs. A cache becomes current only when every
// required file has arrived. Only this game may retire its older caches.
const version='wmf-assets-__KEY__'
const files=__FILES__
const base=self.registration.scope
const entry=new URL('index.html',base).href
const keys=new Set(files.map(k=>new URL(k,base).href))
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
    const store=await caches.open(version)
    const queue=files.slice()
    const run=async()=>{
      while(queue.length){
        const url=new URL(queue.shift(),base).href
        // Only content-addressed assets can safely survive a release change.
        const immutable=/\.[a-f0-9]{10}\.(bin|mp3)$/.test(url)
        let response=await fetch(url,{cache:immutable?'force-cache':'no-cache'})
        if(!response.ok)response=await fetch(url,{cache:'reload'})
        if(!response.ok)throw Error('Incomplete install '+url)
        await store.put(url,response)
      }
    }
    await Promise.all(Array.from({length:7},run))
    await self.skipWaiting()
 })())
})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
    for(const id of await caches.keys())if(id.startsWith('wmf-assets-')&&id!==version)await caches.delete(id)
    await self.clients.claim()
    const windows=await self.clients.matchAll({type:'window'})
    windows.forEach(client=>client.postMessage({ready:true}))
 })())
})
self.addEventListener('message',event=>{
 if(event.data==='status')event.source?.postMessage({ready:true})
})
self.addEventListener('fetch',event=>{
 const r=event.request
 if(r.method!=='GET'||!r.url.startsWith(base))return
 const url=new URL(r.url)
 url.search='';url.hash=''
 const key=url.href===base?entry:url.href
 if(!keys.has(key))return
 event.respondWith((async()=>{
    const store=await caches.open(version)
    const cached=await store.match(key)
    if(cached)return cached
    const response=await fetch(r)
    if(response.ok)await store.put(key,response.clone())
    return response
 })())
})
