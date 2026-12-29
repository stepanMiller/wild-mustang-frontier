// Drive a full story via real screen touches, using no guided travel.
// Rendering is sampled. Physics, NPCs, posture and the actual controls tick
// through every intermediate frame at 30 Hz, including the return trip.
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import {steerByHand} from './hand.mjs'
const {server,url}=await serve(0,'src/game.js')
const branch=process.env.PATHWAY||'0000'
assert.match(branch,/^[01]{4}$/)
const prefix=out+'/pad-'+branch
let browser
try{
 const a=await launch({viewport:{width:1112,height:774}})
 const {page,errors}=a;browser=a.browser
 const cdp=await page.context().newCDPSession(page)
 const touch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const click=selector=>page.locator(selector).tap({timeout:15000})
 await page.goto(url+'?manual',{timeout:180000})
 await page.waitForFunction(()=>window.frontier?.ready||window.failure,null,{timeout:240000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 await click('#start')
 await page.waitForFunction(()=>window.frontier.started&&!window.frontier.busy)
 await page.addScriptTag({content:steerByHand.toString()})
 await page.evaluate(()=>{
   const a=window.frontier,r=a.renderer
   const draw=r.render.bind(r),surface=a.climate.reflection
   r.render=()=>{}
   surface.draw=()=>{}
   a.audio.pause(true)
   const log={},seen=new Set()
   let jumps=0,inAir=false,travel=0
   const s=a.story
   window.onRide=steps=>{
     const prev=s.id
     for(let i=0;i<steps;i++){
       const before=a.ride.travel
       a.frame(1/30)
       if(s.guided||a.ride.guide.auto||s.pull?.auto)throw Error('Guide or automatic gate in '+s.id)
       if(a.input.joy!==null)travel+=a.ride.travel-before
       if(s.p.jump>0&&!inAir)jumps++
       inAir=s.p.jump>0
       if(prev!==s.id)break
     }
     const {x,y,width}=document.querySelector('#pad').getBoundingClientRect()
     const key=s.free?'home':s.pull&&s.progress>.41?s.id+'-ring':s.p.jump>.42?'leap'+jumps:
       ['trail','draw','dash','town','journey'].includes(s.id)&&s.age>5?s.id:''
     const picture=key&&!seen.has(key)?key:''
     if(picture){draw(a.scene,a.camera);seen.add(key)}
     return {command:steerByHand(s,log),id:s.id,time:+s.time.toFixed(2),age:s.age,x0:x+width*.5,y0:y+width*.5,
       radius:width*.342,basis:a.input.basis??a.lens.yaw,held:a.input.joy!==null,fast:a.input.fast,active:a.input.active,
       pos:[s.p.x,s.p.z].map(n=>+n.toFixed(2)),gate:!!s.pull,power:a.input.input.power,travel,jumps,picture,
       flags:s.free?s.flags:null,gl:r.getContext().isContextLost()}
   }
 })
 let digit=0,held=false,steps=0,prev='',presses=0,moves=0
 const gates=new Set(),path=[],unique=new Set()
 const release=async()=>{if(held){await touch('touchEnd',[]);held=false}}
 const pad=async(o,heading,power)=>{
   const r=(.096+power*.904)*o.radius,turn=o.basis-heading
   const x=o.x0+r*Math.sin(turn),y=o.y0-r*Math.cos(turn)
   if(held&&!o.held)await release()
   await touch(held?'touchMove':'touchStart',[{x,y,id:1}])
   held=true;moves++
 }
 const picture=key=>page.screenshot({path:prefix+'-'+key+'.jpg',quality:93})
 for(let i=0;i<2320;i++){
   const o=await page.evaluate(k=>window.onRide(k),steps)
   const {id,command:c}=o
   if(o.picture)await picture(o.picture)
   if(prev!==id){
      console.log(id,o.time,o.pos.join(','));prev=id
      path.push([id,o.time,o.pos]);unique.add(id)
   }
   if(o.age>91||o.time>695||o.gl||errors.length)throw Error('stopped '+JSON.stringify(o))
   if(c.done){
      await release()
      assert.ok(o.flags.returned&&o.active)
      assert.equal(digit,4);assert.equal(o.jumps,2)
      assert.ok(o.travel>533)
      assert.deepEqual([...gates],[...(branch[0]==='0'?['latch']:[]),'gate',branch[1]==='0'?'push':'nose'])
      await pad(o,o.basis,1)
      const end=await page.evaluate(()=>window.onRide(93))
      await release()
      const d=Math.hypot(o.pos[0]-end.pos[0],o.pos[1]-end.pos[1])
      assert.ok(d>5&&end.id==='wild'&&end.power>.92)
      const summary={branch,chapters:7,stages:unique.size,seconds:o.time,moves,presses,travel:o.travel,jumps:o.jumps,gates:[...gates],free:d,flags:o.flags}
      await writeFile(prefix+'.json',JSON.stringify({...summary,path},null,1))
      console.log('home',JSON.stringify(summary));break
   }
   if(c.tap||!c.power||!o.active){
      await release()
      if(c.tap){
        const selector=c.tap==='choice'?'#variants button:nth-child('+(1+Number(branch[digit++]))+')':'#'+c.tap
        await click(selector);presses++
      }
   }else{
      if((id==='dash')!==o.fast){await release();await click('#rush')}
      await pad(o,c.heading,c.power)
      if(o.gate)gates.add(id)
   }
   steps=8
 }
 assert.equal(prev,'wild')
 assert.deepEqual(errors,[])
}finally{await browser?.close();server.close()}
