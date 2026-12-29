import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import {river,ground,WATER} from '../src/land.js'
import assert from 'node:assert/strict'

const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const active=await launch({viewport:{width:1112,height:733}})
 browser=active.browser
 const {page,errors}=active
 await page.goto(url+'?manual',{timeout:180000})
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:180000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 await page.locator('#walk').tap()
 await page.waitForFunction(()=>window.frontier.started&&!window.frontier.busy,null,{timeout:180000})
 const z=-313,x=river(z),path=[]
 for(let i=0;i<=198;i++){
   const u=x-55+i*110/198
   path.push({x:u,z,y:ground(u,z)})
 }
 const swim=await page.evaluate(({path,water})=>{
   const a=window.frontier,h=a.hero.horse,c=a.climate
   c.rate=0;c.hour=8.64;c.changeWeather(0,true)
   a.ride.moveTo(path[0].x,path[0].z,Math.PI/2);a.warm()
   const recorder={min:999,maxRoll:0,maxPitch:0,deep:0,maxStep:0,full:0,shallow:0,after:0}
   let prev=0
   const v=a.camera.position.clone()
   for(const pass of [0,1,2,3]){
    const dir=pass%2?-1:1
    const hz=pass<2?30:24
    const count=pass<2?path.length:Math.ceil(110*hz/2.61)
    prev=0
    for(let i=0;i<count;i++){
     const index=(path.length-1)*i/(count-1)
     const n=dir===1?index:path.length-1-index
     const k=Math.min(path.length-2,Math.floor(n)),frac=n-k,a=path[k],b=path[k+1]
     const p={x:a.x*(1-frac)+b.x*frac,z:a.z,y:a.y*(1-frac)+b.y*frac}
     const depth=water-p.y
     h.advance(1/hz,{...p,heading:dir*Math.PI/2,speed:2.61,jump:0,turnSpeed:0,bow:.74})
     v.set(.001,-.061,.188);h.bones.head.localToWorld(v)
     if(depth>0){
       if(recorder.min>v.y-water){recorder.min=v.y-water;recorder.at=[pass,depth,h.pitch,p.x]}
       recorder.deep=Math.max(depth,recorder.deep)
       if(depth>1.05)recorder.full++
       else recorder.shallow++
     }else if(recorder.full)recorder.after++
     if(i>0)recorder.maxStep=Math.max(recorder.maxStep,Math.abs(prev-h.body.position.y))
     prev=h.body.position.y
     recorder.maxRoll=Math.max(recorder.maxRoll,Math.abs(h.roll))
     recorder.maxPitch=Math.max(recorder.maxPitch,Math.abs(h.pitch))
     for(const bone of Object.values(h.bones))if(!bone.matrixWorld.elements.every(Number.isFinite))throw Error('NaN in '+bone.name)
   }
   }
   return recorder
 },{path,water:WATER})
 console.log('Crossing',swim)
 const levels=[]
 for(const quality of ['auto','low','high','auto']){
   const data=await page.evaluate(({quality,x,z})=>{
     const a=window.frontier,c=a.climate
     a.ride.moveTo(x,z,Math.PI*.57)
     a.lens.align(2.71);a.lens.override=100;a.lens.pitch=.193;a.lens.distance=5.9
     a.setting('quality',quality);a.warm()
     a.lens.align(2.71);a.lens.override=100;a.lens.pitch=.193;a.lens.distance=5.9
     const before=c.reflection.passes
     for(let i=0;i<19;i++)a.frame(1/30)
     const r=a.renderer,gl=r.getContext()
     return {quality,reflections:c.reflection.passes-before,active:c.reflection.strength.value,shadow:c.lamp.shadow.map?.width,
             wake:c.wake.w,size:r.domElement.width,calls:r.info.render.calls,gl:gl.getError(),textures:r.info.memory.textures,
             restored:!r.getRenderTarget()&&!!a.scene.background&&c.stream.visible&&c.sky.visible}
   },{quality,x:x-6,z})
   levels.push(data);console.log(quality,JSON.stringify(data))
   await page.screenshot({path:out+'/water-'+quality+'.jpg',quality:94})
   if(errors.length)break
 }
 await writeFile(out+'/water.json',JSON.stringify({swim,levels},null,1))
 assert.ok(swim.full&&swim.shallow&&swim.after)
 assert.ok(swim.min>.05,'nose must stay above water')
 for(const row of levels){
    assert.ok(row.restored)
    assert.equal(row.gl,0)
    assert.equal(row.shadow,({low:1024,auto:1536,high:2048})[row.quality])
    assert.equal(row.active>0,row.quality!=='low')
    assert.equal(row.reflections>0,row.quality!=='low')
    assert.ok(row.wake>0)
 }
 assert.equal(errors.length,0)
}finally{await browser?.close();server.close()}
