import {clamp,dist,ease,smooth,turn} from './core.js'
import track from './speech.json' with {type:'json'}

export const cast={
 narr:['Янтарь','Голос воспоминаний','Запах мокрой травы напоминает ему о доме. Молодой мустанг учится ждать тех, кто отстал.'],
 ward:['Капитан Уорд','Командир форта','Однажды потерял обоз у переправы. При большой воде он собирает на плацу всех, кого находит на берегу. Даже вольных лошадей.'],
 ned:['Нэд','Кавалерист','Вырос на почтовой станции. В конюшне умеет по звуку отличить голодного жеребёнка от испуганного. Любит шутить.'],
 nora:['Нора','Ученица шорницы','Семья Норы из народа лакота. Нора помогает тёте чинить сёдла. Мечтает найти для своих лошадей безопасную дорогу к реке.'],
 rose:['Роза','Шорница','Помнит эту долину ещё без железной дороги. Привезла в город упряжь и два седла. Два её коня остались по другую сторону путей.'],
 may:['Мэй','Начальница почты','Обещала младшей сестре каждую субботу посылать весточку. Никогда не теряет писем и всегда ждёт одного для себя.'],
 isaac:['Айзек','Смотритель станции','Научился читать по расписанию поездов. Для него нет ничего дороже верного сигнала. Даже когда его подаёт мустанг.'],
 ben:['Бен','Хозяин ранчо','В первый год на ранчо ему помогли соседи. С тех пор в седельной сумке Бена всегда есть гостинец для чужой лошади.'],
 clay:['Клэй','Кузнец','Днём чинит упряжь и куёт подковы. К вечеру помогает прокладывать рельсы. Уверен, что на своей кобыле обгонит ветер.']
}
export const speech=track
const gestures={
 wardGate:'point',wardEscape:'point',wardStop:'reach',wardWatch:'point',nedLatch:'point',nedSee:'wait',nedPair:'kind',
 noraSee:'point',noraTrust:'wait',noraNear:'kind',noraApple:'reach',noraWait:'reach',noraHelp:'point',noraBye:'kind',noraHello:'kind',noraTrack:'point',
 roseStory:'kind',roseQuiet:'wait',roseTrust:'kind',rosePath:'point',roseSlow:'wait',
 isaacHear:'point',isaacStop:'point',isaacNew:'point',isaacEnd:'kind',isaacHi:'kind',mayName:'kind',mayLook:'point',mayTell:'reach',mayThanks:'kind',
 clayGate:'reach',clayRace:'point',clayWin:'kind',benGate:'point',benHello:'reach',benTurn:'point'
}
const byRole={ward:'ned',ned:'ward',rose:'nora',nora:'rose',ben:'clay',clay:'ben',isaac:'may',may:'isaac'}
export function bearing(a,b){return Math.atan2(b.x-a.x,b.z-a.z)}
export class Dialogue{
 constructor(host){
   this.host=host;this.lines=[];this.history=[];this.meet={};this.memory={};this.quiet=0
   this.end();this.gap=0
 }
 get busy(){return !!this.clip}
 get who(){return this.clip?.who}
 get ratio(){return this.clip?clamp(this.time/this.clip.length):0}
 get actor(){return this.host.actorFor(this.who)}
 play(lines,options={}){
   if(!lines.length)return
   if(this.busy)this.end()
   this.lines=lines.map(s=>typeof s==='string'?{id:s}:s)
   this.pos=-1;this.film=options.film||'';this.done=options.then
   this.sceneTime=0;this.replay=!!options.replay;this.ambient=!!options.ambient
   this.next()
 }
 // Ordinary lines can carry across a change in the player's task. The
 // response is queued behind the current actor without replaying the cue.
 after(id,to){
   const cue={id,to}
   if(this.busy&&!this.ambient&&!this.replay&&!this.film)this.lines.push(cue)
   else this.play([cue])
 }
 next(){
   this.pos++
   if(this.pos>=this.lines.length){
     const f=this.done
     this.end()
     if(f)f()
     return
   }
   const cue=this.lines[this.pos]
   this.cue=cue;this.id=cue.id
   this.clip=track[this.id]||{length:cue.hold||2,text:'',who:''}
   this.time=0
   if(this.id){
     if(!track[this.id])throw Error('Missing voice line '+this.id)
     const a=this.actor
     this.host.emit('speech',this.id,a,this.ambient)
     if(!this.replay){
       this.last=this.id
       this.history=[this.id,...this.history.filter(id=>id!==this.id)]
       this.meet[this.who]=(this.meet[this.who]||0)+1
     }
   }
   if(cue.event)this.host.beat(cue.event)
 }
 end(){
   if(this.clip)this.host.emit('hush')
   this.done=null;this.clip=null;this.cue=null;this.film='';this.quiet=0;this.time=0;this.pos=-1
   this.lines=[];this.id='';this.ambient=false;this.replay=false
 }
 skip(){
   if(!this.busy)return
   const f=this.done
   this.end()
   if(f)f()
 }
 repeat(id=this.id||this.last){
   if(!track[id])return
   if(this.busy&&(this.film||this.id===id)){
      if(this.id){
        this.time=0
        this.host.emit('speech',this.id,this.actor,false)
      }
      return
   }
   this.play([id],{replay:true})
 }
 cycle(dt){
   if(!this.clip){this.quiet+=dt;return}
   this.time+=dt;this.sceneTime+=dt
   const a=this.actor
   const delay=this.cue.gap??(this.id?.26:0)
   if(this.time>=this.clip.length+delay){
     // Finish the sentence already in earshot. At a gallop the next line
     // might be coming from someone now too far away to hear.
     if(this.ambient&&a&&dist(this.host.p,a)>30)this.end()
     else this.next()
   }
 }
 pose(dt){
   const host=this.host,a=this.actor,clip=this.clip,t=this.time
   const env=clip?.env
   const cursor=t*25,index=Math.floor(cursor)
   const lip=i=>parseInt(env[i]||'0',16)/15
   const v=env?lip(index)*(1-cursor+index)+lip(index+1)*(cursor-index):0
   for(const id of Object.keys(cast)){
     if(id==='narr')continue
     const c=host.actorFor(id)
     if(!c||c.active===false)continue
     const speaking=c===a
     c.conversation=null
     c.mouth=ease(c.mouth||0,speaking?v:0,37,dt)
     c.nod=ease(c.nod||0,speaking?Math.sin(t*3.14)*.36:a&&dist(a,c)<6?.41*Math.sin(3.83*t)*smooth(1.2,2,t):0,5.26,dt)
     let other=host.actorFor(byRole[id])
     if(this.cue?.to)other=host.actorFor(this.cue.to)
     const chatting=other&&other.active!==false&&dist(c,other)<9
     const target=(speaking?(this.cue.to==='amber'||!chatting||this.cue.player?host.p:other):a&&dist(a,c)<9?a:host.p)
     let look=0
     if((speaking||target===a||dist(c,host.p)<5)&&target!==c){
       look=clamp(turn(c.heading,bearing(c,target)),-.59,.59)
     }
     if(this.ambient&&this.cue?.to&&(speaking||id===this.cue.to)&&target&&target!==c&&dist(c,target)<6.1){
       c.conversation={yaw:bearing(c,target)}
     }
     c.look=ease(c.look||0,look,5.6,dt)
     c.mood=speaking?(gestures[this.id]||'speak'):(c.posture||'')
   }
 }
 snapshot(){return {history:this.history,meet:this.meet,memory:this.memory,last:this.last}}
 restore(data){
   if(!data)return
   this.history=Array.isArray(data.history)?data.history.filter(k=>track[k]).slice(0,Object.keys(track).length):[]
   this.meet=data.meet||{};this.memory=data.memory||{};this.last=data.last
 }
}
