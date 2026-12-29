import {recording} from './resources.js'
import {clamp} from './core.js'

// Some embedded browsers can decode MP3 in an HTML media element but do not
// implement Web Audio. Reuse five elements and the same local recordings.
export class MediaMix{
 constructor(opts){
    this.opts=opts;this.paused=false;this.seeks={}
    this.ch={};this.jobs={};this.wanted={};this.next=0;this.levels={}
    for(const name of ['voices','music','air','effect','feet']){
      const a=this.ch[name]=new Audio()
      a.preload='auto';a.setAttribute('playsinline','')
      a.onended=()=>{this.wanted[name]=false;this.mixer()}
      a.onerror=()=>{if(a.error?.code!==1)this.problem=true}
    }
 }
 init(){return Promise.resolve(true)}
 mixer(){
    for(const [name,ch] of Object.entries(this.ch)){
       const channel=name==='music'||name==='voices'?name:'ambience'
       const v=this.opts[channel]??1
       const duck=this.wanted.voices&&channel!=='voices'?.44:1
       ch.muted=!!this.opts.muted||v<=.002
       ch.volume=clamp(v*v*duck*(this.levels[name]??1))
    }
 }
 pause(yes){
    this.paused=yes
    for(const [id,a] of Object.entries(this.ch)){
       if(yes)a.pause()
       else if(this.wanted[id]&&a.src&&a.paused)this.run(a)
    }
 }
 run(a){
    a.play().catch(e=>{if(e.name!=='AbortError')this.problem=true})
 }
 stop(channel){
    this.jobs[channel]=(this.jobs[channel]||0)+1
    this.wanted[channel]=false
    clearTimeout(this.seeks[channel])
    this.ch[channel].pause();this.mixer()
 }
 play(channel,id,vol=1,loop=false,offset=0,duration=0){
    this.stop(channel)
    const ref=this.jobs[channel]
    if(!id)return
    try{
       const url=recording(id)
       const el=this.ch[channel]
       if(el.getAttribute('src')!==url)el.src=url
       this.levels[channel]=vol;this.wanted[channel]=true
       el.loop=loop
       this.mixer()
       if(el.readyState>=1)el.currentTime=offset
       else el.onloadedmetadata=()=>{el.onloadedmetadata=null;if(this.jobs[channel]===ref&&offset)el.currentTime=offset}
       if(!this.paused)this.run(el)
       if(duration)this.seeks[channel]=setTimeout(()=>{if(this.jobs[channel]===ref)this.stop(channel)},duration*1000)
    }catch{this.problem=true}
 }
 fx(id){
    if(['call','reply','soft','nuzzle','foal','willow','herd','train','brake'].includes(id))this.play('effect',id,.697)
 }
 hoof(kind,bank){
    if(this.paused||this.next>performance.now())return
    const [offset,duration]=bank[Math.floor(Math.random()*bank.length)]
    this.next=performance.now()+119
    this.play('feet','hoofbank',.719,false,offset,duration)
 }
 music(id){
   if(id==='quiet')this.stop('music')
   else this.play('music','ridge',.68,false,id==='ride'?11.74:0)
 }
 tick(dt,p,yaw,weather){
   const bed=weather.night>.59?'insects':'birds'
   if(this.air!==bed){this.air=bed;this.play('air',bed,.381,true)}
 }
}
