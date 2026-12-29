import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {start,next,map} from './road.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
export function scenes(wanted,branch=0){
 const geo=map(),s=start('dawn',null,geo)
 const plates=[]
 let done=new Set()
 for(let i=0;i<14750;i++){
   const c=s.chat,shot=c.cue?.shot||s.id
   if(c.busy&&c.ratio<.49&&!s.free){}
   else if(!done.has(shot)&&(!wanted||wanted.includes(shot))){
      const clock=s.climate
      const frame={name:shot,hero:s.p,age:s.age,time:s.time,weather:clock.mode,hour:clock.hour,
       roles:s.roles,flags:s.flags,scene:s.id,shot:c.cue?.shot,walls:s.walls,train:geo.front.train.z,lines:c.lines,id:c.id,pos:c.pos,elapsed:c.time,
       cue:c.cue,clip:c.clip,film:c.film,choices:s.choices}
      plates.push(JSON.parse(JSON.stringify(frame)))
      done.add(shot)
      if(wanted&&done.size===wanted.length)break
   }
   if(s.free)break
   if(i%8===0)next(s,branch)
   s.step(1/30)
   if(s.age>85)throw Error('stuck '+s.id)
 }
 return plates
}
if(process.argv[1].endsWith('plates.mjs')){
 const shots=process.env.SHOTS?.split(' ')
 const prefix=process.env.PREFIX||'c'
 const {server,url}=await serve(0,'src/game.js')
 let browser
 try{
 const active=await launch({viewport:{width:Number(process.env.W||1088),height:Number(process.env.H||716)}})
 browser=active.browser
 const {page,errors}=active
 const ready=page.goto(url+'?manual',{timeout:170000})
 const frames=scenes(shots,Number(process.env.BRANCH||0))
 await ready
 await page.waitForFunction(()=>window?.frontier?.ready||window.failure,null,{timeout:160000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 await page.evaluate(()=>{
   const a=window.frontier
   a.started=true
   a.ui.launch()
 })
 const meta=[]
 for(const f of frames){
   const o=await page.evaluate(f=>{
      const a=window.frontier,s=a.story,c=s.chat
      const warp=Math.hypot(s.p.x-f.hero.x,s.p.z-f.hero.z)>63
      Object.assign(s.p,f.hero)
      a.hero.horse.rate=f.hero.speed;a.hero.horse.clock=f.time
      for(const [k,b] of Object.entries(f.roles))Object.assign(s.roles[k],b)
      for(const h of a.residents.all)h.scenePart=s.roles[h.id]?.active?s.roles[h.id]:null
      Object.assign(s,{age:f.age,id:f.scene,walls:f.walls,flags:f.flags,choices:f.choices,time:f.time})
      Object.assign(c,{id:f.id,lines:f.lines,clip:f.clip,cue:f.cue,pos:f.pos,time:f.elapsed,film:f.film})
      a.climate.hour=f.hour;a.climate.elapsed=f.time;a.climate.changeWeather(f.weather,true)
      a.front.train.z=f.train;a.front.train.speed=0
      if(warp)a.warm()
      else a.front.step(0,s.p,a.climate,s.walls,s.ensemble,true)
      a.lens.align(s.p.heading)
      for(let k=0;k<2;k++)a.frame(0,true)
      const headHeights={}
      for(const [id,obj] of a.company.parts)if(obj.walker&&obj.obj.visible){
        const x=obj.walker.bones.Head
        headHeights[id]=+(x.matrixWorld.elements[13]-s.roles[id].y).toFixed(3)
      }
      return {name:f.name,headHeights,camera:a.camera.position.toArray(),calls:a.renderer.info.render.calls,faces:a.renderer.info.render.triangles}
   },f)
   meta.push(o)
   const file=out+'/'+prefix+'-'+f.name+'.jpg'
   await page.screenshot({path:file,quality:92})
   if(errors.length)break
 }
 console.log('Shots',meta.length,meta.map(a=>a.name).join(' '))
 await writeFile(out+'/'+prefix+'-plates.json',JSON.stringify(meta,null,1))
 assert.equal(errors.length,0)
 }finally{await browser?.close();server.close()}
}
