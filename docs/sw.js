// Generated into docs by build.mjs. A cache becomes current only when every
// required file has arrived. Only this game may retire its older caches.
const version='wmf-assets-46471ac5586180'
const files=["index.html","frontier.js","interface.css","brand.svg","touch.png","frontier.webmanifest","fonts/alegreya-OFL.txt","fonts/alegreya-cyrillic-wght-normal.woff2","fonts/alegreya-latin-wght-normal.woff2","fonts/oswald-OFL.txt","fonts/oswald-cyrillic-wght-normal.woff2","fonts/oswald-latin-wght-normal.woff2","fonts/rye-OFL.txt","fonts/rye-latin-400-normal.woff2","licenses/THREE.txt","licenses/meshoptimizer.txt","assets/people-1.f9f22d501c.bin","assets/plain-1.03dd6df6ec.bin","assets/plain-2.4b5e2408ec.bin","assets/sky-1.9c5aefc2ab.bin","assets/sky-2.09da2e990e.bin","assets/sky-3.00e041830f.bin","assets/sky-4.8c80cd1120.bin","assets/town-1.10e14c21a9.bin","assets/town-2.3543712d20.bin","assets/trail-1.2f1f987d02.bin","assets/trail-2.4c1f67b7cd.bin","assets/trail-3.1470c5513b.bin","sound/benCount.9fd04c91da.mp3","sound/benFoal.ef404df357.mp3","sound/benGate.0ed3174684.mp3","sound/benHard.a7b549572b.mp3","sound/benHello.68b131b825.mp3","sound/benPlace.f785349be5.mp3","sound/benRun.7406943be3.mp3","sound/benTurn.7b7f9f8a95.mp3","sound/benWater.b417c9619f.mp3","sound/birds.cfb96d57b1.mp3","sound/brake.b43b06460d.mp3","sound/call.02047e237b.mp3","sound/clayClear.cb09ad60b0.mp3","sound/clayCount.08b805e4b2.mp3","sound/clayDeal.627245a385.mp3","sound/clayGate.40fb2302f7.mp3","sound/clayHi.5ef5bf79a3.mp3","sound/clayRace.6277c4bb2f.mp3","sound/claySteps.8db8e65db2.mp3","sound/clayWin.06fd344447.mp3","sound/clayWork.a807f3191a.mp3","sound/foal.71a7923368.mp3","sound/herd.20fe3b542c.mp3","sound/hoofbank.133dc71e8c.mp3","sound/insects.afd4bea579.mp3","sound/isaacEnd.d5a66b1898.mp3","sound/isaacHear.0d81df9d4c.mp3","sound/isaacHi.d35e09c49a.mp3","sound/isaacMail.34a5c56d56.mp3","sound/isaacNew.c91283abbb.mp3","sound/isaacReady.f1615a7aaf.mp3","sound/isaacSleep.2a5be01a07.mp3","sound/isaacStop.e3d565dd0a.mp3","sound/isaacWait.edc253cfbb.mp3","sound/mayFirst.ece88fcad5.mp3","sound/mayLook.3a93189259.mp3","sound/mayMail.2fddebf3e7.mp3","sound/mayName.9c646712ea.mp3","sound/mayRain.ba5c082478.mp3","sound/mayTell.5bdd11740b.mp3","sound/mayThanks.ef3f41a77a.mp3","sound/mayTrack.9973b11cf0.mp3","sound/mayWork.bf777b9da3.mp3","sound/names.b2c660fb4e.mp3","sound/nedHay.24120e3d36.mp3","sound/nedHome.7160cb4785.mp3","sound/nedJoke.751b0b72d2.mp3","sound/nedLatch.46578f151d.mp3","sound/nedLook.63293b3226.mp3","sound/nedPair.21e2d49115.mp3","sound/nedRain.ebf8861f43.mp3","sound/nedScared.eb6a6b7516.mp3","sound/nedSee.aa4e1b3924.mp3","sound/nedSlip.7412f755f3.mp3","sound/noraApple.1e7bc53647.mp3","sound/noraBell.eb608fe222.mp3","sound/noraBye.70c3aec0a7.mp3","sound/noraFog.907e7bdfd1.mp3","sound/noraHello.818fc27eac.mp3","sound/noraHelp.27a973e495.mp3","sound/noraNear.f5339fc02e.mp3","sound/noraSeat.55e311c061.mp3","sound/noraSee.1be63171de.mp3","sound/noraSpace.6ad93507a9.mp3","sound/noraTrack.da6a89632e.mp3","sound/noraTrust.fc31b1fa7d.mp3","sound/noraWait.d9b7e4f205.mp3","sound/nuzzle.9e172206e2.mp3","sound/reply.30a6518d11.mp3","sound/ridge.1afb6b80de.mp3","sound/roseFeed.5c3fcd565e.mp3","sound/roseHome.e1e849a433.mp3","sound/roseOther.1d7769e7a7.mp3","sound/rosePath.e316bb876e.mp3","sound/roseQuiet.7e46853433.mp3","sound/roseRain.38f666f505.mp3","sound/roseSlow.aa1e3bd8d6.mp3","sound/roseStory.bb46f02d31.mp3","sound/roseTrust.5c729bb428.mp3","sound/scent.dc1efe9d18.mp3","sound/soft.05c11b7b17.mp3","sound/train.b3a5192c05.mp3","sound/wardEscape.310376f2a9.mp3","sound/wardGate.22254c4641.mp3","sound/wardHold.b6b373e547.mp3","sound/wardHome.e648b217f0.mp3","sound/wardListen.53d2f6faa1.mp3","sound/wardMore.6f5537f5a7.mp3","sound/wardPen.32d0ee5b80.mp3","sound/wardReport.73e23bdb1d.mp3","sound/wardStop.39cc8449bb.mp3","sound/wardWatch.2c34695ed8.mp3","sound/warm.c0be8b326e.mp3","sound/willow.5400aea2bf.mp3"]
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
