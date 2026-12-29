import {MediaMix} from './media.js'
import {binary,recording} from './resources.js'
import {speech} from './dialogue.js'
import {rng,dist,mix,clamp,smooth} from './core.js'
import {bridgeAt,shore,wet,dirt,river} from './land.js'

// Each hoof strike is driven by its contact event. The bank contains individual
// impacts, never a repeating soundtrack underneath a stationary horse.
const hoofs={
 board:[[7.519,.361,1],[8.011,.381,1.11],[8.509,.367,1.34],[9.003,.354,1.2],[9.741,.386,.8],[10.228,.44,1.091],[10.873,.406,1.187],[11.307,.476,1.06],[12.08,.444,1.09]],
 grass:[[15.196,.385,2.69],[16.951,.379,1.721],[17.81,.369,2.087],[20.661,.351,1.836],[21.08,.432,2.098]],
 earth:[[.608,.447,.938],[2.418,.409,1.986],[3.55,.42,2.344],[6.294,.388,2.389]],
}
const fx=['nuzzle','soft','call','willow','reply','foal','herd','birds','insects','train','brake','hoofbank','ridge']
const ears=['scent','warm','names']
export const openingSounds=[...ears,...fx].map(id=>'audio/'+id+'.mp3')
const decays=[.79,.61,.48,.334]
export class Soundscape{
 constructor(options={}){
   this.options=options;this.cache=new Map();this.tasks=new Map();this.roll=rng(212514)
   this.beds={};this.nextBird=1;this.rumble=0;this.tool=0;this.exhaust=0
   this.listener={x:0,z:0};this.yaw=0;this.mouthToken=0;this.recent=-1
   this.virtual=0;this.lastMusic=-1e4;this.thin=0;this.lastHerd=-300
 }
 get time(){return this.offline?this.virtual:this.ctx?.currentTime||0}
 get active(){return this.ctx&&this.master}
 bus(parent,v=1){
   const g=this.ctx.createGain();g.gain.value=v;g.connect(parent);return g
 }
 async init(context=null){
   if(this.ctx){
     await this.resume()
     return this.load
   }
   this.offline=!!context
   const Audio=window.AudioContext||window.webkitAudioContext
   if(this.media){this.media.pause(false);return this.load}
   if(!context&&Audio)try{this.ctx=new Audio({latencyHint:'interactive'})}catch{}
   if(!context&&!this.ctx){
     this.media=new MediaMix(this.options)
     this.load=this.media.init()
     return this.load
   }
   const ctx=this.ctx=context||this.ctx
   if(!context){
      const silence=ctx.createBufferSource()
      silence.buffer=ctx.createBuffer(1,1,22050);silence.connect(ctx.destination);silence.start()
      if(ctx.state!=='running')ctx.resume().catch(()=>{})
   }
   const protect=ctx.createDynamicsCompressor()
   Object.assign(protect.threshold,{value:-11});protect.knee.value=9;protect.ratio.value=3.4
   protect.attack.value=.003;protect.release.value=.288
   protect.connect(ctx.destination)
   this.master=this.bus(protect,.95)
   this.voices=this.bus(this.master);this.music=this.bus(this.master);this.ambience=this.bus(this.master)
   this.score=this.bus(this.music,.91);this.environment=this.bus(this.ambience,.93)
   this.mixer(true)
   const rnd=this.noise=ctx.createBuffer(1,Math.round(ctx.sampleRate*3.71),ctx.sampleRate)
   const b=rnd.getChannelData(0)
   for(let i=0;i<b.length;i++)b[i]=this.roll()*2-1
   this.load=(async()=>{
      // Safari decodes a bounded number at a time to avoid a burst of memory.
      const queue=[...ears,'heel',...fx.filter(k=>k!=='hoofbank')]
      const run=async()=>{while(queue.length){const k=queue.shift();await this.decode(k==='heel'?'hoofbank':k)}}
      await Promise.all(Array.from({length:4},run))
      this.ambient()
      return true
   })()
   return this.load
 }
 // Review a past line without advancing the suspended story mix. A separate
 // output exists only while the journal is open. Never queue a plot cue here.
 stopReview(close=true){
    const current=this.review
    this.review=null
    if(current){
      if(current.node){current.node.onended=null;current.node.stop()}
      if(current.el){current.el.onended=current.el.onerror=null;current.el.pause()}
      current.end()
    }
    if(close&&this.reviewBus){
       this.reviewBus.close().catch(()=>{});this.reviewBus=null
    }
 }
 async listen(id,end){
    if(!speech[id])return
    const same=this.review?.id===id
    this.stopReview(false)
    if(same)return
    const row=this.review={id,end,clock:()=>0}
    const finish=failed=>{
       if(this.review!==row)return
       this.review=null
       end(failed)
    }
    const volume=this.options.muted?0:this.options.voices**2
    try{
       const Context=window.AudioContext||window.webkitAudioContext
       if(this.ctx&&Context){
          const bus=this.reviewBus||=new Context({latencyHint:'interactive'})
          const [buf]=await Promise.all([this.decode(id),bus.resume()])
          if(this.review!==row)return
          if(!buf){finish(true);return}
          const gain=bus.createGain(),node=row.node=bus.createBufferSource()
          gain.gain.value=volume;gain.connect(bus.destination)
          node.buffer=buf;node.connect(gain)
          node.onended=()=>finish(false)
          const start=bus.currentTime
          row.clock=()=>bus.currentTime-start
          node.start()
       }else{
          const el=row.el=new Audio()
          el.setAttribute('playsinline','')
          el.volume=volume;el.muted=volume<.001
          el.src=recording(id)
          el.onended=()=>finish(false);el.onerror=()=>finish(true)
          row.clock=()=>el.currentTime
          await el.play()
       }
    }catch{finish(true)}
 }
 async resume(){
    if(this.media)return this.media.pause(false)
    if(!this.active||this.offline)return
    if(this.ctx.state!=='running')await this.ctx.resume().catch(()=>{})
 }
 pause(yes){
    if(yes)this.stopReview()
    if(this.media)return this.media.pause(yes)
    if(!this.active||this.offline)return
    if(yes){if(this.ctx.state==='running')this.ctx.suspend().catch(()=>{})}
    else this.resume()
 }
 mixer(immediate=false){
    if(this.media)return this.media.mixer()
    if(!this.active)return
    for(const key of ['voices','music','ambience']){
       const val=this.options.muted?0:(this.options[key]??.85)
       if(immediate)this[key].gain.value=val*val
       else this[key].gain.setTargetAtTime(val*val,this.time,.024)
    }
 }
 async decode(id){
    if(this.cache.has(id))return this.cache.get(id)
    if(this.tasks.has(id))return this.tasks.get(id)
    const promise=(async()=>{
      try{
         const data=await binary('audio/'+id+'.mp3')
         const value=await this.ctx.decodeAudioData(data)
         this.cache.set(id,value)
         if(!this.offline&&this.cache.size>39){
            const first=[...this.cache.keys()].find(k=>speech[k]&&!ears.includes(k))
            if(first)this.cache.delete(first)
         }
         return value
      }catch(e){this.failed=id;console.warn('Звуковой фрагмент '+id,e.message)}
      finally{this.tasks.delete(id)}
    })()
    this.tasks.set(id,promise)
    return promise
 }
 prepare(list){
   if(!this.active)return
   for(const id of list)if(id&&!this.tasks.has(id)&&!this.cache.has(id))this.decode(id)
 }
 space(p,far=48,focus=1){
   if(!p||p===this.listener)return {volume:1,pan:0}
   const dx=p.x-this.listener.x,dz=p.z-this.listener.z
   const r=Math.hypot(dx,dz)
   const pan=(-Math.cos(this.yaw)*dx+Math.sin(this.yaw)*dz)/Math.max(2.6,r)
   return {pan:clamp(pan*focus,-.908,.908),volume:(1-smooth(.47*far,far,r))*(.347+.653/(1+.000517*r*r))}
 }
 sample(key,bus,level=1,opts={}){
   if(!this.active)return null
   const buffer=typeof key==='string'?this.cache.get(key):key
   if(!buffer)return null
   const start=this.time+(opts.delay||0)
   const source=this.ctx.createBufferSource()
   source.buffer=buffer
   const gain=this.bus(bus,level)
   let panner
   if(this.ctx.createStereoPanner&&opts.pan!==undefined){
      panner=this.ctx.createStereoPanner();panner.pan.value=opts.pan;panner.connect(gain)
   }
   const end=panner||gain
   if(opts.freq){
      const filter=this.ctx.createBiquadFilter()
      filter.type=opts.type||'lowpass';filter.frequency.value=opts.freq
      filter.Q.value=opts.q||.56;source.connect(filter);filter.connect(end)
   }else source.connect(end)
   source.playbackRate.value=opts.rate||1
   source.loop=!!opts.loop
   if(opts.fade){
     gain.gain.setValueAtTime(.00001,start)
     gain.gain.linearRampToValueAtTime(level,start+opts.fade)
   }
   if(opts.duration)source.start(start,opts.offset||0,opts.duration)
   else source.start(start,opts.offset||0)
   if(opts.release){
     gain.gain.setValueAtTime(level,start+(opts.fade||.006))
     gain.gain.exponentialRampToValueAtTime(.00001,start+opts.release)
     source.stop(start+opts.release+.02)
   }
   return {source,gain:gain.gain,pan:panner?.pan}
 }
 stop(node,d=.09){
   if(!node)return
   const t=this.time
   node.gain.setTargetAtTime(.00001,t,d*.297)
   try{node.source.stop(t+d+.081)}catch{}
 }
 hiss(pitch,level,seconds,pan=0,delay=0,kind='bandpass',fade=.012){
   return this.sample(this.noise,this.environment,level,{delay,fade,release:seconds,offset:this.roll()*2,pan,loop:true,freq:pitch,q:.91,type:kind})
 }
 note(f0,f1,v,d,pan=0,delay=0,shape='sine',attack=.007){
   if(!this.active)return
   const ctx=this.ctx,at=this.time+delay,osc=ctx.createOscillator()
   osc.type=shape
   osc.frequency.setValueAtTime(f0,at)
   osc.frequency.exponentialRampToValueAtTime(f1,at+d)
   const o=this.bus(this.environment,0)
   o.gain.setValueAtTime(0,at);o.gain.linearRampToValueAtTime(v,at+attack)
   o.gain.exponentialRampToValueAtTime(.000003,at+d)
   if(ctx.createStereoPanner){
      const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(o);osc.connect(p)
   }else osc.connect(o)
   osc.start(at);osc.stop(at+d+.005)
 }
 strike(f,v,pan){
   for(const [i,factor] of [1,2.038,2.733,4.108].entries()){
     const pitch=f*factor
     this.note(pitch,pitch*.998,v*[.42,.276,.183,.083][i],decays[i]*1.48,pan)
   }
   this.hiss(3650,v*.35,.179,pan)
 }
 ambient(){
   const bus=this.environment
   for(const k of ['birds','insects'])this.beds[k]=this.sample(k,bus,0,{loop:true})
   for(const [key,pan,freq,type] of [['wash',-.44,775,'bandpass'],['water',.26,2956,'bandpass'],['drops',.58,5300,'highpass'],['wind',-.347,288,'lowpass'],['steam',0,1620,'bandpass']]){
     this.beds[key]=this.sample(this.noise,bus,0,{pan,loop:true,offset:this.roll()*2.9,freq,type})
   }
 }
 musicCue(name){
   if(this.media)return this.media.music(name)
   if(!this.active)return
   this.stop(this.musicNow,1.77)
   if(name==='quiet')return
   const offset=name==='ride'?11.76:0
   this.musicNow=this.sample('ridge',this.score,name==='morning'?.72:.836,{offset,fade:name==='ride'?1.82:.694})
   this.lastMusic=this.time
 }
 voice(id,p,ambient=false){
   if(this.media)return this.media.play('voices',id,ambient?.7:1)
   if(!this.active)return
   const stamp=++this.mouthToken
   this.stop(this.voiceNow,.04)
   const speak=buffer=>{
     if(!buffer||stamp!==this.mouthToken)return
     const at=this.space(p,33,.56)
     const pan=ambient?at.pan:at.pan*.416
     const volume=ambient?Math.max(.416,at.volume)*.941:1.05
     this.voiceNow=this.sample(buffer,this.voices,volume,{pan})
     this.recent=this.time+buffer.duration
   }
   if(this.cache.has(id))speak(this.cache.get(id))
   else this.decode(id).then(speak)
 }
 silence(){
   if(this.media)return this.media.stop('voices')
   this.mouthToken++;this.stop(this.voiceNow,.085);this.voiceNow=null;this.recent=-1
 }
 hoof(e,kind='earth',remote=false){
   if(this.media&&!remote)return this.media.hoof(kind,hoofs[kind]||hoofs.earth)
   if(!this.active)return
   const speed=e.speed||2,r=this.roll,self=!remote
   if(kind==='water'){
      this.hiss(1359,(self?.242:.126)*clamp(.37+speed*.07),.502,(r()-.5)*.66)
      this.hiss(4522,.075,.213,(r()-.5)*.72,.029)
   }
   const bank=hoofs[kind]||hoofs.earth
   const [offset,duration,volume]=bank[Math.floor(r()*bank.length)]
   const near=this.space(e,remote?19:12)
   const pan=remote?near.pan:(e.leg%2?.142:-.142)
   const strength=(self?.684:.267)*near.volume*mix(.469,.97,smooth(0,8,speed))
   if(strength<.012)return
   this.sample('hoofbank',this.environment,volume*strength,{pan,rate:.892+.219*r(),offset,duration})
   this.note(kind==='board'?150:114,52,strength*.136,.137,pan)
   if(kind==='grass'||speed>4)this.hiss(2290,.041*strength,.122,pan,.027)
 }
 fx(id,p,v=1){
   if(this.media)return this.media.fx(id)
   if(!this.active)return
   const near=this.space(p,id==='train'?300:85)
   const volume=near.volume*(typeof v==='number'?v:1)
   const {pan}=near
   if(id==='bell'){
     this.strike(762,.623,pan)
     this.note(508,504,.179,3.76,pan,.025)
     this.note(732,731,.146,2.153,pan,.46)
   }else if(id==='metal')this.strike(1419,.173,pan)
   else if(id==='gate'){
      this.strike(1377,.135,pan);this.hiss(870,.126,.883,pan,.15)
      this.note(332,148,.031,1.22,pan,.22,'triangle',.035)
      this.note(127,79,.163,.195,pan,.91)
   }else if(id==='land'){
      this.note(94,41,.122,.251);this.hiss(420,.13,.216)
   }else if(id==='crunch'){
      for(let j=0;j<4;j++)this.hiss(3411-j* 319,.141-j*.017,.224,pan,j*.071)
   }else if(id==='breath'){
      this.hiss(410,.122,.92,pan,0,'bandpass',.185)
   }else if(id==='thunder'){
      this.hiss(108,.24,4.874,-.317,.23,'lowpass',.163)
      this.hiss(146,.182,3.471,.376,.866,'lowpass',.391)
   }else if(this.cache.has(id)){
      const level=({train:.371,brake:.473,nuzzle:.731,soft:.673,call:.637,willow:.669,reply:.559,foal:.68,herd:.32})[id]||.546
      const rate=({willow:.951,call:1.051,reply:.856,foal:1.074})[id]||1
      const fraction=speech[id]?0:id==='train'?.6:id==='foal'||id==='willow'?.37:.08
      this.sample(id,this.environment,level*Math.max(volume,fraction),{pan:pan*.88,rate:rate*(.977+.044*this.roll()),fade:id==='train'?.109:.012})
   }
 }
 process(e){
   if(!this.active&&!this.media)return
   switch(e.type){
    case 'speech':this.voice(e.name,e.p,e.value);break
    case 'hush':this.silence();break
    case 'music':this.musicCue(e.name);break
    case 'fx':this.fx(e.name,e.p,e.value);break
    case 'hoof':{
      const a=e.p
      if(dist(a,this.listener)<18)this.hoof(a,wet(a.x,a.z)>.01?'water':bridgeAt(a.x,a.z)?'board':dirt(a.x,a.z)<1.4?'earth':'grass',true)
      break
    }
   }
 }
 tick(dt,p,yaw,weather,front,residents,story){
   if(this.media)return this.media.tick(dt,p,yaw,weather)
   if(!this.active)return
   this.listener=p;this.yaw=yaw
   this.thin-=dt
   if(this.thin>0)return
   const elapsed=.085-this.thin
   this.thin=.085
   const t=this.time,speaking=t<this.recent,train=front.train,speed=Math.abs(train.speed)
   const station=this.space(train,87),nearness=station.volume
   this.environment.gain.setTargetAtTime(speaking?.56:.91,t,.103)
   this.score.gain.setTargetAtTime(speaking?.32:.761,t,.221)
   const {night,rain,elapsed:clock}=weather
   const water=(1-smooth(1.5,30,shore(p.x,p.z)))*.0113
   const birds=.772*(1-night)*(1-.897*rain)*(.79+.202*Math.cos(clock*.394))
   const insects=(.088+.334*night)*(1-.783*rain)
   const breeze=.041+.17*rain+.036*(.5+.5*Math.sin(clock*.391))+.003*p.speed
   const beds={birds,insects,wind:breeze,water,drops:rain*.024,wash:.051*rain+water*.526,steam:nearness*(.0111+speed*.001)}
   for(const k of Object.keys(beds))this.beds[k]?.gain.setTargetAtTime(beds[k],t,.368)
   this.beds.steam?.pan.setTargetAtTime(station.pan,t,.156)
   this.beds.water?.pan.setTargetAtTime(this.space({x:river(p.z),z:p.z}).pan,t,.69)
   this.exhaust-=elapsed
   if(this.exhaust<=0&&speed>.324&&nearness>.021){
     this.exhaust=1.29/speed
     this.hiss(761,nearness*.131,.367,station.pan,0,'bandpass',.036)
     this.note(99,54,nearness*.104,.231,station.pan)
   }
   const hearth=p.z < -400 ? front.town?.fire : front.fire
   if(hearth&&dist(p,hearth)<15.61){
     this.crackle=(this.crackle||0)-elapsed
     if(this.crackle<0){
       this.crackle=.194+this.roll()**2*.448
       const fire=this.space(hearth,16),heat=fire.volume*(1-.71*rain)
       this.hiss(437,.031*heat,.31,fire.pan,.009,'lowpass',.089)
       if(this.roll()<.76){
         this.hiss(1437+this.roll()*1580,(.029+this.roll()*.061)*heat,.032,fire.pan,.006,'bandpass',.001)
         if(this.roll()<.44)this.hiss(2347,.056*heat,.044,fire.pan,.056,'highpass',.002)
       }
     }
   }
   this.tool-=elapsed
   if(this.tool<=0){
     this.tool=1.33+this.roll()*.529
     const a=dist(story.roles.worker,p)<27?story.roles.worker:residents?.all.find(a=>a.action==='hammer'&&dist(a,p)<29)
     if(a){const s=this.space(a,32);this.strike(1780,.131*s.volume,s.pan)}
   }
   if(story.id==='dash'&&t-this.lastHerd>48){
     this.lastHerd=t;this.fx('herd',p,.8)
   }
   if(story.free&&t-this.lastMusic>147&&!speaking)this.musicCue('free')
   const c=story.chat
   if(c.busy)this.prepare(c.lines.slice(c.pos+1,c.pos+3).map(b=>b.id))
 }
}
