// Generated into docs by build.mjs. A cache becomes current only when every
// required file has arrived. Only this game may retire its older caches.
const version='wmf-assets-__KEY__'
const files=__FILES__
const base=self.registration.scope
const entry=new URL('index.html',base).href
const keys=new Set(files.map(k=>new URL(k,base).href))
const fingerprint=/\.[a-f0-9]{10}\.(bin|mp3)$/

// Browsers can probe the first two bytes, seek from an offset or ask for
// just the end of a track. Never cache a 206 response as a complete file.
async function mediaRange(response,header){
 if(!header||response.status!==200)return response
 const match=/^bytes=(\d*)-(\d*)$/i.exec(header.trim())
 if(!match||(!match[1]&&!match[2]))return response
 const bytes=await response.arrayBuffer(),size=bytes.byteLength
 const from=match[1]?Number(match[1]):Math.max(0,size-Number(match[2]))
 const to=match[1]&&match[2]?Math.min(size-1,Number(match[2])):size-1
 if(!Number.isSafeInteger(from)||to<from||from>=size)return new Response(null,{status:416,
   headers:{'Content-Range':'bytes */'+size}})
 return new Response(bytes.slice(from,to+1),{status:206,headers:{
   'Content-Type':'audio/mpeg','Accept-Ranges':'bytes','Content-Length':String(to-from+1),
   'Content-Range':'bytes '+from+'-'+to+'/'+size
 }})
}
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
    const store=await caches.open(version)
    const queue=files.slice()
    const run=async()=>{
      while(queue.length){
        const url=new URL(queue.shift(),base).href
        // Only content-addressed assets can safely survive a release change.
        const immutable=fingerprint.test(url)
        let response=await fetch(url,{cache:immutable?'force-cache':'no-cache'})
        if(!response.ok)response=await fetch(url,{cache:'reload'})
        if(!response.ok)throw Error('Incomplete install '+url)
        await store.put(url,response)
      }
    }
    const queueWorkers=await Promise.allSettled(Array.from({length:7},run))
    const failed=queueWorkers.find(o=>o.status==='rejected')
    if(failed){await caches.delete(version);throw failed.reason}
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
    if(cached)return key.endsWith('.mp3')?mediaRange(cached,r.headers.get('Range')):cached
    const response=await fetch(r)
    if(response.status===200)await store.put(key,response.clone())
    return response
 })())
})
