// Snapshot the same camera positions at a fixed sun angle for art reviews.
import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const seats={
 valley:[62,167,2.15,2.84,.085,7.3,8.4],ridges:[66,164,1.9,-1.14,.068,6.5,17.21],
 sunset:[62,167,.3,-1.55,.09,5.81,17.93],flat:[-21,-114,1.52,1.54,.114,6.02,12.81],
 ford:[134,210,1.44,.94,.075,6.53,9.1],mesa:[-395,-197,.9,-1.59,.054,6.68,15.54],
 town:[0,2.4,2.84,2.988,.108,6.18,9.45],station:[-41,1.51,3.8,3.59,.071,5.88,16.67],
 rain:[0,13,3.13,3.113,.025,4.76,15.22,2],blue:[1,5,.11,.115,.062,6.81,18.79,0],
 morning:[-5.26,16.93,-1.88,-1.81,.078,4.116,7.4],
 dusk:[-71,33,1.74,1.79,.108,6.42,17.6],pines:[355,-327,2.46,2.93,.097,7.37,12.26],
 bank:[111,-309,2.14,2.27,.097,5.78,7.8],fog:[114,-320,2.11,2.31,.109,5.26,6.8,3],
 field:[502,147,-.58,1.83,.121,6.55,12.24],fort:[-147,-120,1.51,1.1,.098,6.97,10.47],
 camp:[46,-114,1.6,1.9,.063,5.38,16.84],pass:[-415.67,-637,2.28,2.962,.099,7.31,8.379],
 mirror:[142,213,1.177,1.572,.165,5.97,16.31],
 stream:[139,3.274,1.2,.35,.143,6.17,16.53],
 low:[119,-320,2.74,2.672,.198,6.12,17.54],
 duskCamp:[47.42,-108,.91,1.98,.072,4.821,18.42],hearth:[48.31,-111,1.116,1.124,.088,4.13,19.24],
 stars:[-415,-637,2.824,2.811,.109,6.7,21.78],fire:[56.34,-109,-1.84,-1.985,.113,5.424,17.45],
 trees:[354,-361,1.33,.76,.086,6.41,11.44],
 side:[76,137,.0,1.594,.066,4.96,8.84],
 trail:[68,136,1.571,.749,.101,5.58,17.6],
 sunsetBack:[175,238,-.472,.01,.09,4.99,17.71],
 night:[0,-6.6,-.93,-.44,.085,6.05,21.38],
}
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const {PREFIX:prefix='l',FRAMES:num='0',W:w=1088,H:h=716,SCENES}=process.env
 const n=Number(num),adaptive=process.env.ADAPTIVE==='1'
 const active=await launch({viewport:{width:+w,height:+h}})
 browser=active.browser
 const {page,errors}=active
 await page.goto(url+'?manual',{timeout:180000})
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:160000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 await page.evaluate(async quality=>{
   const a=window.frontier
   if(quality)a.setting('quality',quality)
   await a.start('roam',true)
   a.audio.pause(true);a.climate.rate=0
 },process.env.QUALITY)
 const rows=[]
 for(const key of SCENES?SCENES.split(' '):Object.keys(seats)){
   assert.ok(seats[key],key)
   const data=await page.evaluate(async ({seat,n,adaptive})=>{
      const [x,z,h,angle,pitch,range,hour,mode=0]=seat
      const a=window.frontier,{ride,renderer,climate,lens}=a
      const before=performance.now()
      ride.moveTo(x,z,h)
      climate.hour=hour;climate.elapsed=92.56;climate.changeWeather(mode,true)
      a.story.time=42;a.story.chat.end()
      a.warm();a.photo=false
      lens.align(angle);lens.pitch=pitch;lens.distance=range;lens.override=12
      a.frame(.033,true);a.frame(.033,true)
      const warm=Math.round(performance.now()-before),info=renderer.info
      const jpg=renderer.domElement.toDataURL('image/jpeg',.936).split(',')[1]
      const stats={warm,calls:info.render.calls,tri:info.render.triangles,reflection:climate.reflection?.strength.value?climate.reflection.cost:0,reflectionTris:climate.reflection?.strength.value?climate.reflection.faces:0,textures:info.memory.textures,geometry:info.memory.geometries}
      if(n<0){
        const totals={}
        const probe=kind=>function(renderer,scene,eye,geo,mat){
          const n=this,name=geo.attributes.position
          let root=n
          while(root.parent&&root.parent!==a.scene)root=root.parent
          const own=root.name||''
          const label=
            own.startsWith('Prairie')?'prairie':n.name==='River bend'?'river':n===climate.sky?'sky':n.name==='Continental Divide'?'peaks':
            n.isSkinnedMesh?'skins':n.isInstancedMesh?'instances':mat===a.surf.grass?'meadow':mat===a.surf.branches?'leaves':
            mat===a.surf.town?'town':mat===a.surf.simple?'props':n.material?.map&&n.geometry?.type==='PlaneGeometry'?'decals':
            n.isSprite?'sprites':'others'
          const info=totals[label]||=( [0,0,0,0] )
          info[kind*2]++
          info[kind*2+1]+=Math.round(Math.min(geo.drawRange.count,geo.index?geo.index.count:name.count)*(n.isInstancedMesh?n.count:1)/3)
        }
        const hooks=[]
        a.scene.traverse(o=>{
          if(!o.isMesh)return
          hooks.push([o,o.onBeforeRender,o.onBeforeShadow])
          o.onBeforeRender=probe(0)
          o.onBeforeShadow=function(r,s,c,eye,g,m){probe(1).call(this,r,s,eye,g,this.material)}
        })
        a.frame(.033,true)
        for(const [o,b,h] of hooks){o.onBeforeRender=b;o.onBeforeShadow=h}
        const total=Object.values(totals).reduce((row,v)=>row.map((n,i)=>n+v[i]),[0,0,0,0])
        stats.draws={total,...totals}

      }
      const stamps=[]
      let time=0
      if(adaptive){
         a.scale=1;a.ema=.034;a.hold=a.ticks=a.budget=0;a.resize()
         a.manual=false // the production RAF loop was never scheduled on this page
      }
      for(let i=0;i<n;i++){
        const now=await new Promise(requestAnimationFrame)
        const diff=time?Math.max(.001,(now-time)/1000):1/30
        time=now
        if(adaptive)a.tune(diff)
        a.frame(adaptive?Math.min(.199,diff):1/30)
        if(i>=4&&(!adaptive||i>=n-100))stamps.push(performance.now())
      }
      if(adaptive){
        a.manual=true
        stats.scale=Number(a.scale.toFixed(3))
        stats.pixels=renderer.domElement.width+'x'+renderer.domElement.height
      }
      if(stamps.length>1){
        const dt=stamps.slice(1).map((t,i)=>t-stamps[i]).sort((a,b)=>a-b)
        stats.hz=+(1000*dt.length/(stamps.at(-1)-stamps[0])).toFixed(1)
        stats.median=+dt[dt.length>>1].toFixed(1)
        stats.p95=+dt[Math.floor(dt.length*.95)].toFixed(1)
      }
      return {jpg,stats}
   },{seat:seats[key],n,adaptive})
   await writeFile(out+'/'+prefix+'-'+key+'.jpg',Buffer.from(data.jpg,'base64'))
   rows.push({key,...data.stats})
   console.log(key,...Object.values(data.stats))
   if(errors.length)break
 }
 await writeFile(out+'/'+prefix+'-stats.json',JSON.stringify(rows,null,1))
 assert.equal(errors.length,0)
}finally{await browser?.close();server.close()}
