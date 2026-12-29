import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {writeFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const {server,url}=await serve(0,'src/game.js')
let browser
try{
 const {page,errors,browser:b}=await launch({viewport:{width:1152,height:756}})
 browser=b
 const branch=(process.env.PATHWAY||'0000').split('').map(Number)
 const prefix=process.env.PREFIX||'t'
 const pics=process.env.PICTURES!=='0'
 const wanted=process.env.SECTIONS?.split(' ')
 await page.goto(url+'?manual',{timeout:150000})
 await page.waitForFunction(()=>window?.frontier?.ready||window.failure,null,{timeout:180000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 const screen=label=>page.screenshot({path:out+'/'+prefix+'-'+label+'.jpg',quality:93})
 if(pics)await screen('title')
 await page.locator('#start').tap()
 await page.waitForFunction(()=>window.frontier.started&&!window.frontier.busy,null,{timeout:80000})
 await page.evaluate(()=>{
    const a=window.frontier,r=a.renderer
    window.show=new Set()
    window.renderFrame=r.render.bind(r)
    window.before=performance.now()
    window.jumps=0
    window.seenLines=new Set()
    // Exercise all game logic and animations, drawing only the review frames.
    // Use the actual production renderer for every image saved below.
    r.render=()=>{}
    window.stepEpisode=()=>{
      let act='',key='',record=false
      const s=a.story,dt=1/30
      for(let n=0;n<81;n++){
         a.frame(dt)
         const t=s.describe(),c=s.chat
         if(s.chat.id)window.seenLines.add(c.id)
         if(a.ride.p.jump>0&&!window.jumping){window.jumps++}
         window.jumping=!!a.ride.p.jump
         const id=s.id,k=(s.movie?c.cue?.shot||c.id:id)+(s.pull?'-hooked':'')
         if(!window.show.has(k)&&(!s.movie||c.ratio>.493)&&(!s.pull||s.progress>.3)){
            window.show.add(k);key=k;record=true;break
         }
         if(s.movie||s.work)continue
         if(s.choices){act='choice';break}
         if(s.free){act='complete';break}
         if(n%6!==0)continue
         if(s.pull){if(!s.pull.auto){act='act';break}continue}
         if(t.ready&&!['draw','lead','cross','journey','dash'].includes(id)){
            if(id!=='meadow'||s.farthest()<22||!s.callAgain){act='act';break}
            continue
         }
         if(t.target&&!s.guided&&!a.ride.guide.auto&&Math.hypot(t.target.x-s.p.x,t.target.z-s.p.z)>t.target.radius+.01){act='needle';break}
         if(t.ready&&t.icon==='call'&&!s.callAgain&&!s.recall){act='act';break}
      }
      const c=s.chat,p=s.p,m=s.roles.mist
      const v=point=>[+point.x.toFixed(1),+point.z.toFixed(1)]
      const g=s.ride.guide
      if(record)window.renderFrame(a.scene,a.camera)
      return {id:s.id,t:+s.time.toFixed(2),age:s.age,act,key,sub:c.id,xy:v(p),mist:v(m),who:c.who,jumps:window.jumps,seen:window.seenLines.size,progress:s.progress,goal:v(s.describe().target||p),path:g.path.slice(0,3).map(v),calls:r.info.render.calls,triangles:r.info.render.triangles}
    }
 })
 let prev='',k=-1,complete=false
 const history=[]
 for(let j=0;j<535;j++){
   const o=await page.evaluate(()=>window.stepEpisode())
   history.push(o)
   if(o.id!==prev||o.key){console.log(o.t,o.id,o.key,o.act,o.xy.join(','),o.mist.join(','),o.jumps)}
   prev=o.id
   if(pics&&o.key&&(!wanted||wanted.includes(o.id)||wanted.includes(o.key)))await screen(o.key)
   if(o.age>85||o.t>690||errors.length){console.error('Stopped',JSON.stringify(o));break}
   if(!o.act)continue
   if(o.act==='complete'){complete=true;console.log('Final reached',o.t,o.seen,'voices, jumps',o.jumps);break}
   const selector=o.act!=='choice'?'#'+o.act:'#variants button:nth-child('+(1+branch[++k])+')'
   await page.locator(selector).tap({timeout:4000})
 }
 await writeFile(out+'/'+prefix+'-history.json',JSON.stringify(history))
 assert.ok(complete)
 assert.equal(errors.length,0)
 const q=await page.evaluate(()=>{
    const a=window.frontier
    const p={...a.ride.p}
    return [a.input.active,p.x,p.z,a.ride.p.heading,a.story.flags]
 })
 const pad=await page.locator('#pad').boundingBox()
 const client=await page.context().newCDPSession(page)
 const touch=(type,points)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 const x=pad.x+pad.width*.5,y=pad.y+pad.height*.5
 await touch('touchStart',[{x,y,id:1}])
 await touch('touchMove',[{x,y:y-pad.width*.35,id:1}])
 const end=await page.evaluate(()=>{
    const a=window.frontier
    for(let i=0;i<93;i++)a.frame(1/30)
    window.renderFrame(a.scene,a.camera)
    return [a.ride.p.x,a.ride.p.z,a.story.free,a.input.input.power]
 })
 await touch('touchEnd',[])
 const meters=Math.hypot(q[1]-end[0],q[2]-end[1])
 console.log('Free pad',meters.toFixed(1),'m',q,end)
 assert.ok(meters>4&&end[2])
 if(pics)await screen('wildMove')
 await page.locator('.topLeft [data-do=map]').tap()
 await page.waitForTimeout(450)
 if(pics)await screen('map')
 await page.locator('#overlay header button').tap()
 await page.locator('.topLeft [data-do=pause]').tap()
 if(pics)await screen('pause')
 await page.locator('#overlay [data-do=settings]').tap()
 if(pics)await screen('settings')
 assert.equal(errors.length,0)
}finally{await browser?.close();server.close()}
