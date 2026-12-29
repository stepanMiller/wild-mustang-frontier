import * as T from 'three'
import {Library,progress,binary} from './resources.js'
import files from './art.json' with {type:'json'}
import recordings from './sound.json' with {type:'json'}
import {Space} from './space.js'
import {Hero} from './actors.js'
import {Company} from './company.js'
import {Frontier} from './frontier.js'
import {Settlement} from './town.js'
import {START,ground,sites} from './land.js'
import {Climate} from './climate.js'
import {Surfaces} from './surface.js'
import {Terrain} from './terrain.js'
import {Ecology} from './ecology.js'
import {Residents} from './people.js'
import {Wildlife} from './animals.js'
import {Controls} from './controls.js'
import {Riding} from './riding.js'
import {Story,chapters,stageValid} from './story.js'
import {Journal} from './journal.js'
import {Lens} from './camera.js'
import {Cinema} from './cinema.js'
import {Soundscape,openingSounds} from './audio.js'
import {Interface,$} from './interface.js'
import {clamp,dist} from './core.js'

const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const key='wm.frontier.v1.'
const read=(slot)=>{try{return JSON.parse(localStorage.getItem(key+slot))}catch{return null}}
const write=(slot,value)=>{try{localStorage.setItem(key+slot,JSON.stringify(value));return true}catch{return false}}
const total=new Map()
for(const group of Object.values({...files,...Object.fromEntries(openingSounds.map(k=>[k,recordings[k]]))}))for(const [name,,,size] of group)total.set(name,size)
const bytes=[...total.values()].reduce((a,b)=>a+b,0)
const defaults={music:.69,ambience:.89,voices:1,subtitles:true,child:true,stable:false,muted:false,quality:'auto',camera:'chase',captions:1,weather:-1}
const params=new URLSearchParams(location.search)
class Game{
 constructor(){
   this.started=false;this.ready=false;this.phase='cover';this.slot='story';this.titleTime=0
   this.options={...defaults,...(read('settings')||{})}
   this.stores={story:read('story'),roam:read('roam')}
   for(const [slot,payload] of Object.entries(this.stores)){
      if(payload?.version!==1||!stageValid(payload.state?.id))this.stores[slot]=null
   }
   this.journal=new Journal(read('journal'))
   this.audio=new Soundscape(this.options)
   this.touch=navigator.maxTouchPoints>0
   this.quality=this.options.quality==='low'?0:this.options.quality==='high'?2:1
   this.scene=new T.Scene()
   this.camera=new T.PerspectiveCamera(48,innerWidth/innerHeight,.091,3995)
   this.camera.layers.enable(1)
   this.ui=new Interface(this)
   this.lib=new Library()
   this.scale=1;this.average=0;this.budget=0;this.ema=.034;this.hold=0;this.ticks=0;this.fps=0
   this.photo=false;this.dialog='';this.paused=false;this.saving=0;this.change=0;this.warning=false
   this.draw=this.draw.bind(this)
   if(__DEV__){window.frontier=this;this.manual=params.has('manual')}
 }
 async boot(){
   const scene=this.scene,q=this.quality
   const renderer=this.renderer=new T.WebGLRenderer({antialias:q!==0,alpha:false,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:__DEV__})
   renderer.toneMapping=T.ACESFilmicToneMapping
   renderer.toneMappingExposure=1.093
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
   this.resize()
   $('field').append(renderer.domElement)
   renderer.domElement.addEventListener('webglcontextlost',e=>{
     e.preventDefault();this.save();this.lost=true;this.audio.pause(true)
     this.ui.error('Браузер приостановил графику. Прогресс сохранён.')
   })
   renderer.domElement.addEventListener('webglcontextrestored',()=>location.reload())
   const lib=this.lib,space=this.space=new Space()
   this.lens=new Lens(this.camera,space,this.options)
   this.cinema=new Cinema(this.camera)
   this.input=new Controls(this)
   window.addEventListener('resize',()=>this.resize())
   window.addEventListener('pagehide',()=>this.save())
   document.addEventListener('visibilitychange',()=>{
      this.last=performance.now();this.input.reset()
      if(document.hidden){
        this.save();this.audio.pause(true)
        if(this.started&&!this.dialog&&!this.photo)this.panel('pause')
      }
   })
   progress(done=>this.ui.loading(.038+.572*done/bytes,done/bytes<.58?'Открываем долину':'За рекой слышны копыта'))
   const audioKeys=openingSounds
   await Promise.all([lib.prepare(),lib.people(),lib.wild(),document.fonts.ready,Promise.all(audioKeys.map(name=>binary(name)))])
   progress(null)
   this.ui.loading(.637,'Прерия просыпается')
   await nextFrame()
   const climate=this.climate=new Climate(scene,lib,{quality:q,hour:8.44,weather:0,rate:0})
   climate.night=0;climate.changeWeather(0,true)
   const surf=this.surf=new Surfaces(lib,climate)
   const ride=this.ride=new Riding(space,null,this.options)
   const hero=this.hero=new Hero(scene,surf)
   const p=ride.p
   p.heading=-.76;p.look=-.208
   this.terrain=new Terrain(scene,surf,q);this.terrain.warm(p)
   this.eco=new Ecology(scene,surf,q);this.eco.warm(p)
   space.ecology=this.eco
   this.ui.loading(.723,'Зажигаем огни станции')
   await nextFrame()
   this.town=new Settlement(scene,surf,space)
   this.front=new Frontier(this.town)
   this.residents=new Residents(lib,scene,surf,space,climate)
   this.wildlife=new Wildlife(lib,scene,surf,space)
   this.company=new Company(scene,surf)
   this.story=new Story(ride,climate,this.residents)
   this.story.roles.willow.bow=.306;this.story.roles.willow.look=.209
   this.ui.loading(.837,'Ива уже рядом')
   await nextFrame()
   this.front.step(0,p,climate,this.story.walls,this.story.ensemble,true)
   this.frame(.016,true)
   this.ui.loading(.982,'Можно в путь')
   await nextFrame()
   this.frame(.033,true)
   this.ready=true;this.ui.cover()
   this.last=performance.now()
   if(!this.manual)requestAnimationFrame(this.draw)
   if(!__DEV__&&location.protocol!=='file:'&&'serviceWorker'in navigator){
     const previous=navigator.serviceWorker.controller
     if(previous)navigator.serviceWorker.addEventListener('controllerchange',()=>{
        // Reload only an untouched title screen. A live ride must keep its
        // exact position and unsaved conversation until the child leaves it.
        if(!this.started&&!this.busy&&!this.dialog&&!this.lost)location.reload()
        else this.ui.updateReady=true
     },{once:true})
     navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(()=>{
        navigator.serviceWorker.addEventListener('message',event=>{if(event.data?.ready)this.ui.offline()})
        navigator.serviceWorker.ready.then(r=>r.active?.postMessage('status')).catch(()=>{})
     }).catch(()=>{})
   }
   if(location.protocol==='file:')this.ui.offline()
 }
 resize(){
   if(!this.renderer)return
   const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
   const cap=this.quality===0?607000:this.quality===2?2073600:this.touch?1100000:1330000
   const dpr=Math.min(devicePixelRatio||1,Math.sqrt(cap/(w*h)))*this.scale
   this.renderer.setPixelRatio(Math.max(.39,dpr))
   this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix()
   if(this.ui)this.ui.resize()
   if(this.ready&&(this.dialog||this.manual))this.frame(0,true)
 }
 tune(dt){
   if(!this.started||this.dialog||this.photo||this.manual||this.lost)return
   const early=this.story.age<2.3
   if(!early&&dt<.245)this.ema+=.083*(dt-this.ema)
   this.budget+=dt;this.ticks++
   this.hold=Math.max(0,this.hold-dt)
   if(this.budget>=1.379){
     this.fps=Math.round(this.ticks/this.budget)
     this.ticks=0;this.budget=0
     if(this.options.quality==='auto'&&!early){
       const prev=this.scale
       // Keep the HUD at native resolution. A slow frame while loading a
       // sector is not enough to downscale the scene or pump the image.
       if(this.ema>.0353&&this.fps<30){
          this.scale=Math.max(.667,this.scale-.0833)
          this.hold=3.5
       }else if(!this.hold&&this.ema<.027&&this.fps>36)this.scale=Math.min(1,this.scale+.042)
       if(Math.abs(this.scale-prev)>.002)this.resize()
     }
   }
 }
 draw(time){
   if(this.manual||this.lost)return
   requestAnimationFrame(this.draw)
   if(document.hidden||this.dialog)return
   const diff=(time-this.last)/1000
   if(diff<.001)return
   if(!this.started&&diff<.034)return
   this.last=time
   this.tune(diff)
   this.frame(Math.min(diff,.199))
 }
 frame(dt,force=false){
   if(!this.story||this.lost||!force&&this.dialog)return
   const {story,climate,ride,renderer,camera,audio,front}=this
   const photo=this.photo,play=this.started&&!photo
   const wasMovie=story.movie
   if(!this.started)this.titleTime+=dt
   if(play&&dt){
     const n=Math.max(1,Math.ceil(dt*35))
     const input=this.input.input
     for(let i=0;i<n;i++){
        story.advance(dt/n,input)
        if(story.events.some(e=>e.type==='warp'))break
     }
     this.output()
   }
   const p=ride.p,step=photo?0:dt
   if(ride.resetAim||wasMovie&&!story.movie){
      this.lens.align(this.aim??p.heading)
      ride.resetAim=false;this.aim=undefined
   }
   if(this.started){
     this.input.active=!this.dialog&&!photo&&!story.frozen
     if(!this.input.active&&this.input.joy!==null)this.input.reset()
   }
   climate.step(step,p)
   this.terrain.update(p,climate);this.eco.update(p)
   this.residents.step(step,climate,p)
   this.town.step(p,step,climate,this.residents.all,story.visit)
   front.step(step,p,climate,story.walls,story.ensemble)
   let view
   if(!this.started)view=this.cinema.intro(p,this.titleTime)
   else if(story.visit)view=this.lens.threshold(story.visit)
   else if(story.movie&&!photo)view=this.cinema.frame(story,front)
   else view=this.lens.step(dt,ride,climate.elapsed,photo)
   climate.frame(camera,!!view.inside)
   this.hero.step(step,ride,camera,climate,view,this.started?audio:null,!this.started)
   this.company.step(step,p,climate,story.parts,this.hero.horse)
   this.wildlife.step(p,step,climate)
   if(this.started){
     const yaw=story.movie||story.visit?Math.atan2(-camera.matrixWorld.elements[8],-camera.matrixWorld.elements[10]):this.lens.yaw
     if(play){
       audio.tick(dt,p,yaw,climate,front,this.residents,story)
       this.journal.step(this,dt)
       this.saving+=dt;if(this.saving>4.2)this.save()
     }
     this.ui.hud(dt)
   }
   // While standing still the sun and distant cast can share a shadow
   // map for more than one frame. Keep a fresh contact shadow during a ride.
   const slow=this.quality<2&&this.started&&!story.movie&&!photo&&!force&&
      Math.abs(p.speed)<.17&&Math.abs(p.turnSpeed)<.062&&!p.jump&&!story.work&&!story.pull
   const shadows=renderer.shadowMap
   shadows.autoUpdate=!slow
   this.shadowWait=(this.shadowWait||0)-dt
   if(!slow||this.shadowWait<=0||!climate.lamp.shadow.map){
     shadows.needsUpdate=true
     const interval=this.quality===0?1/14:1/21
     this.shadowWait=slow?Math.max(0,this.shadowWait+interval):0
   }
   climate.reflection.draw(renderer,camera,climate)
   renderer.render(this.scene,camera)
 }
 output(){
   const story=this.story
   for(const item of story.events){
      const {type,name}=item
      this.audio.process(item)
      switch(type){
       case 'tip':this.ui.toast(name);break
       case 'chapter':this.ui.chapters(name);break
       case 'final':this.ui.toast(name,4.21);this.input.fast=false;break
       case 'aim':this.lens.align(name);if(this.ride.resetAim)this.aim=name;break
       case 'bell':this.front.ring=1;break
       case 'warp':this.warm();break
       case 'save':this.save();break
       case 'flash':this.ui.flash=.23;break
      }
   }
   story.events.length=0
   for(const e of this.ride.notices){
      if(e.type==='tip'||e.type==='switch')this.ui.toast(e.text)
      if(e.type==='land')this.audio.fx('land',this.ride.p)
      if(e.type==='arrive'&&e.extra?.id)this.ui.toast(e.text)
   }
   this.ride.notices.length=0
 }
 warm(){
   const p=this.ride.p
   this.terrain.warm(p);this.eco.warm(p)
   this.front.step(0,p,this.climate,this.story.walls,this.story.ensemble,true)
   this.lens.align(p.heading);this.input.reset()
   this.input.fast=false
 }
 save(){
   if(!this.started)return
   this.saving=0
   const state=this.story.snapshot()
   if(!state)return
   const content={version:1,state}
   this.stores[this.slot]=content
   const ok=write(this.slot,content)&&write('journal',this.journal.data)
   if(!ok&&!this.warning){this.warning=true;this.ui.toast('Сохранение доступно до закрытия вкладки')}
 }
 async start(slot='story',fresh=false){
   if(this.busy||!this.ready)return
   this.busy=true
   const audio=this.audio
   const init=audio.init().catch(()=>{this.ui.toast('Браузер не включил звук')})
   $('launch').hidden=true
   this.ui.loading(.99,'Прислушайся к ветру')
   this.close()
   await init
   const data=fresh?null:this.stores[slot]?.state
   if(fresh){this.stores[slot]=null;write(slot,null)}
   this.slot=slot
   this.started=true
   this.phase='play'
   this.ride=new Riding(this.space,null,this.options)
   this.climate.rate=1
   this.story=new Story(this.ride,this.climate,this.residents)
   this.story.open(slot==='roam'?'wild':'dawn',data)
   if(this.story.free)this.climate.changeWeather(this.options.weather,true)
   this.lens.style=this.options.camera;this.lens.distance=6.4
   this.input.fast=false
   this.ui.launch()
   this.warm()
   audio.listener=this.ride.p;audio.yaw=this.ride.p.heading
   this.output()
   if(!this.story.movie&&this.story.describe().target){
      const g=this.story.describe().target,p=this.story.p
      this.aim=Math.atan2(g.x-p.x,g.z-p.z)
   }
   if(this.story.free)audio.musicCue('free')
   if(this.audio.failed)this.ui.toast('Не загрузился звук. Открой игру ещё раз')
   this.last=performance.now()
   this.busy=false
   this.frame(.016)
 }
 cover(){
   if(this.ui.updateReady){this.save();location.reload();return}
   this.save();this.started=false;this.phase='cover';this.photo=false
   this.close();this.audio.silence();this.audio.musicCue('quiet');this.audio.pause(true)
   this.climate.rate=0;this.climate.hour=8.44;this.climate.changeWeather(0,true)
   this.input.active=false
   this.ride.moveTo(START.x,START.z,-.76);this.ride.p.look=-.208
   this.story=new Story(this.ride,this.climate,this.residents)
   this.story.roles.willow.bow=.306;this.story.roles.willow.look=.209
   for(const a of this.residents.all)a.scenePart=null
   this.warm();this.ui.cover();this.frame(.016)
 }
 panel(name){
   this.input.reset();this.input.active=false
   if(this.started){this.save();this.audio.pause(true)}
   this.dialog=name
   this.ui.panel(name)
 }
 close(){
   this.audio.stopReview()
   this.input.reset();this.ui.close();this.dialog=''
   this.last=performance.now();this.input.active=this.started&&!this.photo&&!this.story.frozen
   if(this.started&&!this.photo)this.audio.resume()
 }
 togglePhoto(){
   if(this.story.movie||this.story.choices||this.story.work)return
   this.close();this.photo=!this.photo;this.input.active=!this.photo
   this.lens.first=true;this.input.reset()
   if(this.photo){this.beforeLens=[this.lens.yaw,this.lens.pitch,this.lens.distance];this.audio.pause(true)}
   else{
      if(this.beforeLens)[this.lens.yaw,this.lens.pitch,this.lens.distance]=this.beforeLens
      this.lens.override=0;this.audio.resume()
   }
   this.ui.hud(0)
 }
 shoot(){
   this.renderer.render(this.scene,this.camera)
   const photo=this.renderer.domElement.toDataURL('image/jpeg',.945)
   this.journal.picture(this.ui.subject)
   this.panel('picture')
   $('snapshot').src=photo;$('download').href=photo
 }
 handle(action,value,button){
    if(!this.ready||this.busy){if(action==='reload')location.reload();return}
    const s=this.story,p=s.p
    if(action==='reload'){this.save();location.reload();return}
    if(s.visit&&!this.dialog&&this.started&&!['pause','sound','repeat'].includes(action)){
       if(['action','outside','back'].includes(action)){
         s.interact('outside');this.input.reset();this.output();this.ui.hud(0)
       }
       return
    }
    if(action==='back'){
       if(this.dialog){
         if(['reset','cast','lines'].includes(this.dialog))this.panel(this.dialog==='reset'?'pause':'journal')
         else this.close()
       }else if(this.photo)this.togglePhoto()
       else if(this.started)this.panel('pause')
       return
    }
    if(['play','roam','new'].includes(action)){
       this.start(action==='roam'?'roam':action==='new'?this.slot:'story',action==='new').catch(e=>this.ui.error(e.message));return
    }
    if(action==='cover'){this.cover();return}
    if(action==='continue'){this.close();return}
    if(action==='sound'){
       this.setting('muted',!this.options.muted)
       if(!this.dialog&&!this.photo)this.audio.resume()
       else this.audio.stopReview()
       return
    }
    if(['settings','help','about'].includes(action)){this.panel(action);return}
    if(!this.started)return
    if(['map','pause','journal','reset','cast','lines'].includes(action)){
       if(action==='map'&&(s.movie||s.work||s.choices||s.pull))return
       this.panel(action);return
    }
    if(action==='photo'){this.togglePhoto();return}
    if(action==='shoot'&&this.photo){this.shoot();return}
    if(action==='retell'&&this.dialog==='lines'){this.ui.listen(value,button);return}
    if(action==='retell'){this.close();s.chat.repeat(value);this.output();return}
    if(action==='find'){this.ui.focusSite(value);return}
    if(action==='travel'){this.ui.direct(value);return}
    if(action==='checkpoint'){
      this.close()
      const safe=s.snapshot()||this.stores[this.slot]?.state
      if(safe){this.ui.rescue(safe);this.output()}
      return
    }
    if(action==='weather'){
       this.setting('weather',Number(value));this.panel('settings');return
    }
    if(action==='time'){
      if(s.free)this.climate.hour=Number(value)
      this.close();return
    }
    if(action==='stopRace'){s.finishRace(true);this.close();return}
    if(this.dialog||this.photo)return
    if(action==='camera'&&!s.frozen){
       this.lens.cycle();this.setting('camera',this.lens.style)
       this.ui.toast({chase:'За Янтарём',eyes:'Глазами Янтаря',trail:'Кинокамера'}[this.lens.style]);return
    }
    if(action==='fast'){this.input.fast=!this.input.fast;this.ui.hud(0);return}
    if(action==='guide'&&s.free&&!s.race&&this.ride.guide.target){
       const g=this.ride.guide
       g.set(p,g.target,!g.auto);return
    }
    if(action==='guide'&&s.free&&!s.race&&!this.ride.guide.target&&!s.describe().ready){this.panel('map');return}
    s.interact(action==='choose'?value:action)
    if(s.frozen)this.input.reset()
    this.output()
    this.ui.hud(0)
 }
 setting(keyName,v){
    this.options[keyName]=v
    if(keyName==='child')this.ride.child=v
    if(keyName==='stable')this.lens.smooth=v
    if(keyName==='weather'&&this.story.free)this.climate.changeWeather(v)
    if(keyName==='quality'){
      this.quality=v==='high'?2:v==='low'?0:1
      this.scale=1;this.budget=0;this.ticks=0;this.hold=0;this.ema=.034
      this.eco.configure(this.quality)
      this.terrain.quality=this.quality;this.terrain.schedule(this.ride.p,true)
      this.climate.configure(this.quality)
      this.resize()
    }
    if(keyName==='captions')this.ui.captionSize()
    this.audio.mixer()
    write('settings',this.options)
 }
}
const game=new Game()
game.boot().catch(e=>{
  console.error(e.stack)
  if(__DEV__)window.failure=e.message
  game.ui.error(e.message)
})
