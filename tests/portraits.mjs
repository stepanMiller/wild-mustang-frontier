// Detail and silhouette sheets for the principal actors. Uses the game rig, lights and camera.
import {serve} from '../tools/serve.mjs'
import {launch,out} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {PREFIX='portraits',CAST='nora rose ward ned',SIZE='554'}=process.env
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const a=await launch({viewport:{width:+SIZE,height:Math.round(+SIZE*1.066)}})
 const {page,errors}=a
 browser=a.browser
 await page.goto(url+'?manual',{timeout:170000})
 await page.waitForFunction(()=>window?.frontier?.ready||window.failure,null,{timeout:160000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 await page.evaluate(async()=>{
   const a=window.frontier
   await a.start('roam',true)
   a.audio.pause(true)
   a.setting('quality','high')
   a.ride.moveTo(44,-112,3.6)
   a.climate.hour=15.24;a.climate.elapsed=91
   a.climate.changeWeather(0,true);a.warm()
   a.frame(.04,true)
 })
 for(const key of CAST.split(' '))for(const [index,yaw,voice,kind,blink] of [[0,0,0,0,0],[1,-.655,.44,1,0],[2,1.258,0,0,0],[3,.18,.788,0,1]]){
    const jpg=await page.evaluate(({key,yaw,voice,kind,blink})=>{
       const a=window.frontier,s=a.story
       const p=s.p
       const actor={...s.roles[key],kind:'person',id:key,x:p.x,y:p.y,z:p.z-3.3,heading:0,active:true,riding:false,clock:1.37}
       a.company.step(.01,p,a.climate,[actor])
       const walker=a.company.parts.get(key).walker
       walker.reset()
       if(walker.motion)walker.motion.set(voice,blink,kind,0)
       const {camera,renderer,scene}=a
       const v=walker.bones.Head.getWorldPosition(camera.position.clone())
       camera.position.copy(v)
       camera.position.y+=.043
       camera.position.z+=.67*Math.cos(yaw)
       camera.position.x+=.67*Math.sin(yaw)
       camera.fov=29
       camera.lookAt(v.x,v.y+.017,v.z+.038)
       camera.updateProjectionMatrix()
       renderer.shadowMap.needsUpdate=true
       renderer.render(scene,camera)
       return renderer.domElement.toDataURL('image/jpeg',.951).split(',')[1]
    },{key,yaw,voice,kind,blink})
    await writeFile(out+'/'+PREFIX+'-'+key+index+'.jpg',Buffer.from(jpg,'base64'))
    assert.equal(errors.length,0)
 }
}finally{await browser?.close();server.close()}
