import {serve} from '../tools/serve.mjs'
import {launch,out} from '../tests/browser.mjs'
import {scenes} from '../tests/plates.mjs'
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const active=await launch({viewport:{width:1120,height:724}})
 browser=active.browser
 const {page,errors}=active
 const ready=page.goto(url+'?manual',{timeout:150000})
 const frames=scenes(['hello'])
 await ready
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:170000})
 await page.evaluate(frames=>{
    const a=window.frontier,s=a.story,c=s.chat,h=a.hero.horse
    a.started=true
    a.ui.launch()
    const [f]=frames
    Object.assign(s.p,f.hero)
    h.rate=0;h.clock=f.time
    for(const [k,b] of Object.entries(f.roles))Object.assign(s.roles[k],b)
    Object.assign(s,{age:f.age,id:f.scene,walls:f.walls,flags:f.flags,choices:f.choices,time:f.time})
    Object.assign(c,{id:f.id,lines:f.lines,clip:f.clip,cue:f.cue,pos:f.pos,time:f.elapsed,film:f.film})
    a.climate.hour=f.hour;a.climate.elapsed=f.time;a.climate.changeWeather(0,true)
    a.warm()
    a.frame(0,true)
    const n=a.company.parts.get('nora'),r=s.roles.nora
    const V=()=>a.camera.position.clone().set(0,0,0)
    const mesh=h.root.getObjectByProperty('isSkinnedMesh',true)
    const coat=mesh.geometry.attributes.coat
    const tip=[]
    for(let i=0;i<coat.count;i++)if(coat.getZ(i)>1.07&&coat.getY(i)>1.19)tip.push(i)
    const render=a.renderer.render.bind(a.renderer)
    const result=window.traces=[]
    a.renderer.render=()=>{}
    const seen=new Set()
    window.take=()=>{
      for(let frame=0;frame<230;frame++){
        const t=c.pos===1?c.time-c.clip.length-.26:c.time
        if(t>=1.66)return
        const apple=n.apple.getWorldPosition(V())
        if(r.apple&&t<.14&&t>-.66){
           let d=Infinity
           for(const i of tip)d=Math.min(d,mesh.getVertexPosition(i,V()).applyMatrix4(mesh.matrixWorld).distanceTo(apple))
           result.push([Number(t.toFixed(2)),Number(d.toFixed(3))])
        }
        const k=t<-.784?'offer':t<-.58?'kind':t<-.08?'near':t<.111?'bite':t<.31?'take':t<.594?'eat':'hand'
        if(!seen.has(k)){seen.add(k);render(a.scene,a.camera);a.frame(1/30);return k}
        a.frame(1/30)
      }
    }
 },frames)
 for(let i=0;i<8;i++){
   const key=await page.evaluate(()=>window.take())
   if(!key)break
   await page.screenshot({path:out+'/'+(process.env.PREFIX||'apple')+'-'+key+'.jpg',quality:95})
 }
 const data=await page.evaluate(()=>({trace:window.traces,visible:window.frontier.company.parts.get('nora').apple.visible}))
 console.log(data)
 await writeFile(out+'/apple.json',JSON.stringify(data))
 assert.ok(data.trace.length>17)
 assert.ok(!data.visible)
 assert.ok(data.trace.every(([t,d])=>d<.073&&d>.014))
 assert.equal(errors.length,0)
}finally{await browser?.close();server.close()}
