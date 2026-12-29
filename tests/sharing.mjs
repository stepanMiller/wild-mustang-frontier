// Approach Nora from different sides in the open world. Measure the fruit
// against skinned vertices as well as saving the wide, medium and close shots.
import {serve} from '../tools/serve.mjs'
import {launch,out} from './browser.mjs'
import assert from 'node:assert/strict'
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const b=await launch({viewport:{width:1200,height:768}})
 browser=b.browser
 const {page,errors}=b
 await page.goto(url+'?manual',{timeout:170000})
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:160000})
 await page.evaluate(async()=>{
   const a=window.frontier
   await a.start('roam',true)
   a.audio.pause(true)
   a.climate.hour=16.4
   a.climate.changeWeather(0,true)
   const render=a.renderer.render.bind(a.renderer)
   a.renderer.render=()=>{}
   a.climate.reflection.draw=()=>{}
   const m=a.hero.horse.root.getObjectByProperty('isSkinnedMesh',true)
   const coat=m.geometry.attributes.coat,tip=[]
   for(let i=0;i<coat.count;i++)if(coat.getZ(i)>1.07&&coat.getY(i)>1.19)tip.push(i)
   const V=()=>a.camera.position.clone()
   const s=a.story,c=s.chat,g=s.roles.nora
   window.beginTrial=n=>{
      if(c.film)c.skip()
      c.end()
      s.flags.trust=false
      s.meetings={friend:true}
      Object.assign(g,{x:50.94,z:-114.82,heading:-1.416,speed:0,aim:null})
      const heading=[1.29,-1.38,.26,-2.48][n]
      a.ride.moveTo(g.x-Math.sin(heading)*2.77,g.z-Math.cos(heading)*2.77,heading+.29)
      a.warm();a.lens.align(heading)
      a.frame(.031,true)
      window.values=[]
      window.seen=new Set()
      return s.describe().kind
   }
   window.nextTrial=()=>{
     for(let i=0;i<490;i++){
       a.frame(1/30)
       if(!s.work&&!c.film)return {end:true,values:window.values,hidden:!a.company.parts.get('nora').apple.visible}
       const key=c.cue?.shot
       if(key&&c.pos===1&&c.ratio>.84){
          const apple=a.company.parts.get('nora').apple.getWorldPosition(V())
          let gap=Infinity
          for(const j of tip)gap=Math.min(gap,m.getVertexPosition(j,V()).applyMatrix4(m.matrixWorld).distanceTo(apple))
          window.values.push(+gap.toFixed(4))
       }
       if(key&&!window.seen.has(key)&&c.ratio>(c.pos===1?.913:c.pos===2?.14:.526)){
         window.seen.add(key)
         render(a.scene,a.camera)
         return {key}
       }
     }
     throw Error('The scene did not finish')
   }
 })
 for(let n=0;n<4;n++){
   const name=await page.evaluate(n=>window.beginTrial(n),n)
   assert.equal(name,'snack')
   await page.locator('#act').tap({timeout:8000})
   for(let i=0;i<5;i++){
     const shot=await page.evaluate(()=>window.nextTrial())
     if(shot.end){
       const d=shot.values
       console.log(n,d.length,Math.min(...d),Math.max(...d),shot.hidden)
       assert.ok(d.length>7&&Math.min(...d)>.013&&Math.max(...d)<.065&&shot.hidden)
       break
     }
     assert.ok(i<4)
     await page.screenshot({path:out+'/'+(process.env.PREFIX||'snack')+'-'+n+shot.key+'.jpg',quality:92})
   }
 }
 assert.equal(errors.length,0)
}finally{await browser?.close();server.close()}
