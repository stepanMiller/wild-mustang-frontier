// Archive an actual playthrough. The clock controls the game, actors and
// Web Audio together. A screenshot includes the same HUD and subtitles as
// a player sees. No game state, choice outcomes or scene positions are set.
import {serve} from '../tools/serve.mjs'
import {out,launch} from './browser.mjs'
import {mkdir,writeFile,open} from 'node:fs/promises'
import speech from '../src/speech.json' with {type:'json'}
import assert from 'node:assert/strict'
const {server,url}=await serve(0,'src/game.js')
const {REEL='review',PATHWAY='0000',WIDTH='1440',HEIGHT='900',FPS='30',FULL='0',LIMIT='480',SILENT='0',
       QUALITY='high',FIRST='0',LAST='999999',WIDE='0'}=process.env
const dir=out+'/'+REEL
const hz=48000,fps=+FPS,limit=+LIMIT
let browser
const begin=Date.now()
await mkdir(dir,{recursive:true})
try{
 const a=await launch({viewport:{width:+WIDTH,height:+HEIGHT},reducedMotion:'reduce'})
 const {page,errors}=a;browser=a.browser
 const cdp=await page.context().newCDPSession(page)
 const shot=async name=>{
   const {data}=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:94,fromSurface:true,optimizeForSpeed:true})
   await writeFile(dir+'/'+name+'.jpg',Buffer.from(data,'base64'))
 }
 await page.goto(url+'?manual',{timeout:170000})
 await page.waitForFunction(()=>window?.frontier?.ready||window.failure,null,{timeout:210000})
 if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
 await page.evaluate(({quality})=>{
   const a=window.frontier
   a.setting('quality',quality)
   a.warm()
   a.titleTime=3.1
   a.frame(.033,true)
 },{quality:QUALITY})
 await shot('title')
 if(WIDE==='1')await page.addStyleTag({content:'#letterbox button,#controls,#corner,#pause,#photoButton,#skip{visibility:hidden!important}'})
 await page.evaluate(async ({limit,hz,fps,keys,pathway,silent})=>{
   const a=window.frontier,au=a.audio,r=a.renderer
   if(!silent){
      const ctx=new OfflineAudioContext(2,hz*(limit+2),hz)
      await au.init(ctx)
      const queue=keys.slice()
      const run=async()=>{while(queue.length)await au.decode(queue.shift())}
      await Promise.all([run(),run(),run(),run()])
      if(au.failed)throw Error('Failed to decode '+au.failed)
   }else{
      au.init=async()=>{}
   }
   await a.start('story',true)
   const s=a.story,c=s.chat
   let k=0,frame=0,wait=0,block='',last='',prev='',jump=false,jumps=0,keyAge=0
   const marks=[],actions=[],voices=[],picked=new Set(),cycle=1/fps
   const render=r.render.bind(r)
   const mirror=a.climate.reflection.draw.bind(a.climate.reflection)
   let draw=true
   r.render=(...args)=>{if(draw)render(...args)}
   a.climate.reflection.draw=(...args)=>{if(draw)mirror(...args)}
   const at=()=>Number((frame*cycle).toFixed(4))
   const step=(command,value)=>{
     actions.push([at(),s.id,command,value])
     a.handle(command,value)
   }
   const decision=()=>{
     if(s.movie||s.work)return ''
     if(s.choices)return 'choose'
     if(s.pull)return s.pull.auto?'':'action'
     const t=s.describe()
     if(t.ready&&!['draw','lead','cross','journey','dash'].includes(s.id)){
       if(s.id!=='meadow'||s.farthest()<22||!s.callAgain)return 'action'
       return ''
     }
     if(t.target&&!s.guided&&!a.ride.guide.auto&&Math.hypot(t.target.x-s.p.x,t.target.z-s.p.z)>t.target.radius+.01)return 'guide'
     if(t.ready&&t.icon==='call'&&!s.callAgain&&!s.recall)return 'action'
     return ''
   }
   const action=()=>{
     if(s.free){
       if(s.age>1.46&&s.age<6.48)a.input.keys.add('ArrowUp')
       else a.input.keys.delete('ArrowUp')
       return
     }
     const cmd=decision(),name=cmd?s.id+' '+cmd+(s.pull?' hook':''):''
     if(name!==block){block=name;wait=0}
     if(!cmd)return
     wait+=cycle
     const pause=cmd==='choose'?2.09:s.id==='touch'?1.09:s.id==='dash'?.086:cmd==='action'?.573:.368
     if(wait<pause)return
     if(cmd==='choose'){
       const n=Number(pathway[k++]||0)
       step('choose',s.choices[n][0])
     }else step(cmd)
     wait=0
   }
   // Mix in small sections. Queuing the entire ride before starting the
   // audio thread makes every render quantum visit thousands of future nodes.
   window.mixTo=async target=>{
      if(!au.offline||target<=au.ctx.currentTime+.1)return
      const pause=au.ctx.suspend(target)
      if(!window.soundMix)window.soundMix=au.ctx.startRendering()
      else await au.ctx.resume()
      await pause
   }
   window.movieRecord=()=>({marks,actions,voices,jumps,n:frame,time:at(),id:s.id,flags:s.flags,finished:s.free,voiceBuffers:au.cache.size,
       error:a.audio.failed||null,gl:r.getContext().getError(),lost:r.getContext().isContextLost()})
   window.movieStep=(continuous,n)=>{
     let key,changed=false,picture=false,t
     for(let i=0;i<n;i++){
       au.virtual=at()
       action()
       draw=continuous
       a.frame(cycle)
       const isJump=s.p.jump>0
       if(isJump&&!jump)jumps++
       jump=isJump
       key=s.choices?'choice-'+s.id:s.movie?c.cue?.shot||c.id||s.id:s.pull?s.id+'-hook':isJump&&s.id==='dash'?'jump'+jumps:s.id
       if(key!==last){
          t=at();marks.push({t,frame,key,id:s.id,clip:c.id||'',x:+s.p.x.toFixed(2),z:+s.p.z.toFixed(2)})
          last=key;keyAge=0;changed=true
       }
       const word=c.busy?c.id||'':''
       if(word!==prev){
         voices.push({t:at(),clip:word})
         prev=word
       }
       keyAge+=cycle
       const middle=s.movie?c.ratio>=.426:jump?s.p.jump>=.418:keyAge>.31
       if(middle&&!picked.has(key)){
          picked.add(key);picture=true
       }
       if(!draw&&picture){
          draw=true
          a.climate.reflection.updated=-100
          mirror(r,a.camera,a.climate)
          render(a.scene,a.camera)
       }
       frame++
       if(s.free&&s.age>=8.09||s.age>89||frame>=fps*limit||changed||picture)break
     }
     return {frame,key,time:at(),picture,changed,done:s.free&&s.age>=8.09,stuck:s.age>89,lost:r.getContext().isContextLost()}
   }
 },{limit,hz,fps,keys:Object.keys(speech),pathway:PATHWAY,silent:SILENT==='1'})
 let n=0,next=0,done=false,section=8
 while(n<fps*limit){
   const movie=FULL==='1'&&n>=Number(FIRST)&&n<=Number(LAST)
   const batch=FULL==='1'&&n<Number(FIRST)?Math.min(150,Number(FIRST)-n):150
   const o=await page.evaluate(args=>window.movieStep(...args),[movie,movie?1:batch])
   n=o.frame
   if(SILENT!=='1'&&o.time>=section+.3){
      await page.evaluate(t=>window.mixTo(t),section)
      section+=8
   }
   if(movie)await shot(String(n-1).padStart(6,'0'))
   if(o.picture)await shot('s-'+o.key)
   if(o.time>=next||o.done){
      const meta=await page.evaluate(()=>window.movieRecord())
      await writeFile(dir+'/timeline.json',JSON.stringify({fps,hz,...meta},null,1))
      console.log(o.time,o.key,n,Math.round((Date.now()-begin)/1000)+'s',meta.voiceBuffers,'clips')
      next=o.time+15
   }
   if(o.stuck||o.lost||errors.length)throw Error('Stopped '+JSON.stringify(o))
   if(o.done){done=true;break}
   if(FULL==='1'&&n>Number(LAST))break
 }
 const meta=await page.evaluate(()=>window.movieRecord())
 await writeFile(dir+'/timeline.json',JSON.stringify({fps,hz,...meta},null,1))
 console.log('End',meta.id,meta.jumps,'jumps',meta.actions.length,'actions')
 if(SILENT!=='1'){
   const samples=await page.evaluate(async()=>{
     const a=window.frontier.audio
     if(window.soundMix)await a.ctx.resume()
     const buffer=await (window.soundMix||a.ctx.startRendering())
     const left=buffer.getChannelData(0),right=buffer.getChannelData(1)
     window.pcm=(start,n)=>{
       const data=new Int16Array(n*2)
       for(let i=0;i<n;i++){
         data[i*2]=Math.round(Math.min(1,Math.max(-1,left[start+i]))*32767)
         data[i*2+1]=Math.round(Math.min(1,Math.max(-1,right[start+i]))*32767)
       }
       const b=new Uint8Array(data.buffer)
       let v=''
       for(let i=0;i<b.length;i+=16384)v+=String.fromCharCode(...b.subarray(i,i+16384))
       return btoa(v)
     }
     return buffer.length
   })
   const file=await open(dir+'/sound.s16le','w')
   const end=Math.min(samples,Math.round(n*hz/fps)),batch=hz*6
   try{
     for(let i=0;i<end;i+=batch){
       const s=await page.evaluate(args=>window.pcm(...args),[i,Math.min(batch,end-i)])
       await file.writeFile(Buffer.from(s,'base64'))
     }
   }finally{await file.close()}
   console.log(end,'stereo samples')
 }
 if(n<Number(LAST)&&limit>=465)assert.ok(done)
 if(done){
   for(let i=0;i<meta.voices.length;i++){
     const start=meta.voices[i],end=meta.voices[i+1]?.t??meta.time
     if(start.clip)assert.ok(end-start.t+1/fps>=speech[start.clip].length,start.clip+' interrupted at '+end)
   }
 }
 assert.ok(!meta.error&&!meta.lost&&meta.gl===0)
 assert.ok(errors.length===0)
}finally{await browser?.close();server.close()}
