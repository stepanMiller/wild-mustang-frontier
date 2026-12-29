import {dist,clamp,turn,mix,ease,smooth} from './core.js'
import {START,site,ground,wet,byId,porch,bridgeAt} from './land.js'
import {railBell,logs,gates} from './frontier.js'
import {Dialogue,bearing,speech} from './dialogue.js'
import {point,behind,makeCast,place,stepActor,strideTo,arrive,circuit,gaze,face,graze,Tracks,giveRoom,pack,people} from './ensemble.js'
import {plan,straight} from './trail.js'

export const chapters=[
 ['Тёплая трава','На вольном лугу','За рекой начинается гроза. На берегу остался жеребёнок.'],
 ['Звонкое кольцо','Форт Рыжий Камень','За оградой слышен знакомый голос. На щеколде блестит медное кольцо.'],
 ['Наперегонки с ветром','Дорога на восток','За воротами тянется дорога. Туман спускается с холмов.'],
 ['На расстоянии шага','Стоянка у ив','Нора и её тётя Роза чинят сёдла. Рядом с костром пахнет яблоками.'],
 ['Поезд на запад','Медный Брод','За железной дорогой томятся лошади. Обычный колокол может остановить целый поезд.'],
 ['Один за всех','Загон у насыпи','Как вывести лошадей к реке? Даже маленькому нужен свой шаг.'],
 ['Там, где нас ждут','Вольный луг','Теперь Янтарь сам выбирает дорогу домой.'],
 ['За горизонтом','Свободная прогулка','Дороги открыты. Можно гулять с мамой, знакомиться с жителями и скакать наперегонки.']
]
const stages=[
 ['dawn','touch','trail','lost','lull','draw','rain'],
 ['bars','pen','latch','gate','out'],
 ['dash','mist'],
 ['meet','trust','decide','rest','apple','tell'],
 ['town','welcome','plan','bell','guideMay','hold','stop'],
 ['yard','debate','push','nose','free','join','mother','gather','lead','cross'],
 ['way','journey','meadow','last'],
 ['wild']
]
const all=stages.flat()
export const chapterOf=id=>stages.findIndex(a=>a.includes(id))
const pi=Math.PI,half=pi/2
const westBank=point(127,205),shallow=point(139.3,209.9),refuge=point(116.6,199.5)
const goal=(p,radius=2.1,title='По следу')=>({x:p.x,z:p.z,radius,title})
const at=(x,z,r,text)=>goal(point(x,z),r,text)
const penSide=at(-149.166,-102.92,1.11,'Малая щеколда')
const bigDoor=at(-156.933,-109.135,1.14,'Большие ворота')
const station=at(-47.65,.44,2.9,'Станция')
const chime=at(railBell.x+.24,railBell.z-1.93,1.05,'Колокол')
const release=at(-77.29,14.08,1.06,'Засов')
const lean=at(-78.61,14.17,1.22,'Створка ворот')
const camp=at(45.7,-114.38,2.42,'Стоянка')
const noraHere=at(49,-114.85,1.11,'Нора')
const reunion=at(-79.5,24.46,1.1,'Ива')
const home=at(62,167,4.24,'Вольный луг')
const ring={latch:point(-147,-103.39),gate:point(-156.435,-111),nose:point(-76.935,16),push:point(-78.97,16)}
const gatesByAction={latch:'latch',gate:'paddock',nose:'release',push:'release'}
const quiet=(hold,shot,event='',gap=0)=>({hold,shot,event,gap})
const line=(id,shot,to='',event='',gap=.25)=>({id,shot,to,event,gap})
const valid=a=>a&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Math.hypot(a.x,a.z)<1153
const shotType=(m,id)=>m.find(pair=>pair.includes(id))?.[0]
export const stageValid=id=>all.includes(id)
export class Story{
 constructor(ride,climate,residents=null){
   this.ride=ride;this.climate=climate;this.residents=residents
   this.roles=makeCast();this.ensemble=Object.values(this.roles)
   this.company=this.ensemble.filter(a=>!a.resident);this.stages={}
   this.chat=new Dialogue(this)
   this.trace=new Tracks()
   this.events=[];this.stamp=0;this.time=0;this.sceneAge=0;this.age=0
   this.id='dawn';this.flags={};this.progress=0;this.loop=0;this.bow=0;this.call=0;this.callAgain=0
   this.checkpoint=0;this.guided=false;this.meetings={}
   this.walls={latch:false,paddock:false,release:false,train:'wait'}
   this.sound=(...args)=>this.emit(...args)
   this.placeWorld()
 }
 get parts(){return this.roles.clay.riding?[...this.company,this.roles.clay]:this.company}
 get p(){return this.ride.p}
 get chapter(){return chapterOf(this.id)}
 get movie(){return this.chat.film}
 get free(){return this.id==='wild'}
 get frozen(){return !!(this.movie||this.choices||this.work||this.visit)}
 actorFor(id){
    if(id==='amber'||id==='narr')return this.p
    const a=this.roles[id]
    return a?.resident&&!a.active?this.residents?.all.find(m=>m.id===id):a
 }
 emit(type,name,p=null,value=null){this.events.push({type,name,p,value})}
 tip(msg){this.emit('tip',msg)}
 effect(name,p=this.p,v){this.emit('fx',name,p,v)}
 placeWorld(){
   const m=this.roles
   place(m.willow,START.x-1.82,START.z-.215,.693)
   place(m.fern,68,152,.679)
   place(m.dust,51,159,1.29)
   place(m.smoke,78,177,-.581)
   place(m.mist,shallow.x,shallow.z,-1.742)
   place(m.ward,-156.39,-114.22,.28)
   place(m.ned,-152.47,-113.62,-.767)
   place(m.watch,-128,-137,.164)
   place(m.deputy,-126,-108,1.58)
   place(m.moss,-163.432,-91.44,3.13)
   place(m.pepper,-166.445,-84.94,3.12)
   place(m.rose,52.15,-116.82,-.607,{task:'work'})
   place(m.nora,50.94,-114.822,-1.416)
   place(m.jet,-85,27,-.48)
   place(m.copper,-75.5,30,-2)
   place(m.worker,-61.27,126.5,half,{task:'hammer'})
   place(m.teamster,-56.66,123,-half,{task:'work'})
 }
 open(start='dawn',data=null){
   this.ride.guide.clear();this.guided=false
   if(data&&stageValid(data.id)){
     this.flags={...data.flags}
     this.meetings=data.meetings||{}
     this.withdraw=data.withdraw;this.time=Number(data.time)||0;this.loop=data.loop||0
     this.walls={...this.walls,...data.walls}
     this.chat.restore(data.chat)
     if(valid(data.p))this.ride.moveTo(data.p.x,data.p.z,data.p.heading||0)
     for(const [key,c] of Object.entries(data.roles||{})){
       const a=this.roles[key]
       if(!a||!valid(c))continue
       place(a,c.x,c.z,c.h||0,{riding:!!c.m,active:!!c.a,task:c.t||'',posture:c.u||''})
     }
     if(Number.isFinite(data.hour))this.climate.hour=data.hour
     this.climate.day=data.day||1
     this.climate.changeWeather(data.weather??-1,true)
     this.enter(data.id,true)
     this.trace.list=Array.isArray(data.track)?data.track.filter(valid).slice(-136):[]
     if(!this.trace.list.length)this.trace.reset(this.p)
     else this.trace.total=20
     this.age=Math.max(0,Number(data.age)||0)
     if(data.race&&valid(data.race))this.restoreRace(data.race)
     if(this.free&&this.flags.returned)this.climate.changeWeather(-1)
     return
   }
   this.ride.moveTo(START.x,START.z,-.76)
   this.climate.hour=start==='wild'?16.68:8.2;this.climate.changeWeather(start==='wild'?-1:0,true)
   this.trace.reset(this.p)
   if(start==='wild'){
      this.flags.walk=true;this.flags.together=true
      this.walls={latch:true,paddock:true,release:true}
      place(this.roles.mist,64.36,164,1.823)
      place(this.roles.jet,73.63,169,-1.665)
      place(this.roles.copper,72.11,164,2.16)
      this.p.heading=START.heading
   }
   this.enter(start)
 }
 snapshot(){
   if(this.movie||this.work)return null
   const p=this.p,roles={}
   for(const a of this.ensemble)roles[a.id]={x:a.x,z:a.z,h:a.heading,a:a.active,m:a.riding,t:a.task,u:a.posture}
   return {id:this.id,flags:{...this.flags},meetings:{...this.meetings},walls:{...this.walls},time:this.time,age:this.age,loop:this.loop,withdraw:this.withdraw,
     p:{x:p.x,z:p.z,heading:p.heading},day:this.climate.day,hour:this.climate.hour,weather:this.climate.mode,
     roles,chat:this.chat.snapshot(),track:this.trace.list.slice(),race:this.race&&{x:this.roles.clay.x,z:this.roles.clay.z,h:this.roles.clay.heading,time:this.race.time,lap:this.race.lap,index:this.race.index,won:this.race.won}}
 }
 checkpointNow(){this.checkpoint++;this.emit('save')}
 moveHere(x,z,h){
   this.ride.moveTo(x,z,h);this.trace.reset(this.p)
   this.guided=false;this.emit('warp')
 }
 setLead(on=true){
   this.guided=on
   if(!on)this.ride.guide.clear()
 }
 choose(list){this.choices=list}
 film(kind,lines,next){
   this.choices=null;this.progress=0;this.sceneAge=0
   this.chat.play(lines,{film:kind,then:()=>{
      this.enter(typeof next==='function'?next():next)
   }})
 }
 chain(id){
   if(this.choices?.some(c=>c[0]===id)){
      this.choices=null;this.ride.guide.clear()
      const f=this.flags
      switch(id){
       case 'help':this.enter('latch');break
       case 'alone':f.alone=true;this.enter('gate');break
       case 'stay':f.trust=true;this.enter('rest');break
       case 'back':{
         f.trust=false
         const yaw=bearing(this.p,this.roles.nora)
         this.withdraw=behind({...this.p,heading:yaw},3.68)
         this.enter('rest');break
       }
       case 'signal':f.bell=true;this.enter('bell');break
       case 'partner':f.bell=false;this.enter('guideMay');break
       case 'time':f.route='town';this.enter('journey');break
       case 'river':f.route='river';this.enter('journey');break
       case 'run':this.startRace();break
       case 'no':this.meetings.raceAt=this.time+86;break
      }
      this.emit('ui','choice')
   }
 }
 enter(id,loaded=false){
   const old=this.chapter,from=this.id,f=this.flags,m=this.roles,p=this.p
   this.id=id;this.age=0;this.stamp++;this.choices=null;this.work=null;this.progress=0;this.loop=loaded?this.loop:0
   this.setLead(false)
   this.bow=0;this.call=0
   const ridingTalk=(id==='dash'||id==='out')&&!this.chat.ambient&&!this.chat.replay
   if(this.chat.busy&&!ridingTalk)this.chat.end()
   if(!loaded&&old!==this.chapter)this.emit('chapter',this.chapter)
   switch(id){
    case 'dawn':{
      this.film('first',[
        {id:'scent',shot:'field',event:'morning',gap:.23},
        {id:'warm',shot:'muzzle',gap:.46},
        {id:'names',shot:'pair',event:'sigh'},
        quiet(1.31,'willow','beckon')
      ],'touch')
      break
    }
    case 'touch':
      this.p.look=-.208
      break
    case 'trail':
      if(!loaded){
        this.effect('nuzzle');m.willow.voice=1
        this.emit('aim',.912);m.willow.trail=[]
      }
      break
    case 'lost':
      if(!loaded){
        this.climate.changeWeather(1)
        this.answer(m.mist,'foal');this.emit('aim',bearing(p,m.mist))
      }
      break
    case 'lull':
      if(!loaded){m.mist.alert=1;this.emit('aim',bearing(p,m.mist))}
      break
    case 'draw':
      if(!loaded){
        this.climate.changeWeather(2)
        this.answer(m.mist,'soft')
        this.trace.reset(p)
        this.emit('aim',bearing(p,refuge))
      }
      break
    case 'rain':{
      const x=p.x,z=p.z
      place(m.ward,x-14,z-8,.989,{riding:true})
      place(m.ned,x-15,z+6,1.986,{riding:true})
      this.film('rain',[
        quiet(2.2,'rainwide','thunder'),
        line('wardHold','arrive','ned'),line('nedSee','nedWet','amber'),
        line('wardGate','river','ned','lightning'),line('nedScared','circle','ward'),
        quiet(2.7,'family','callOut'),quiet(1.1,'dark')
      ],'bars')
      break
    }
    case 'bars':
      this.moveHere(-159.69,-102.98,2.88)
      this.climate.day++;this.climate.hour=8.761;this.climate.changeWeather(0,true)
      this.walls.paddock=false;this.walls.latch=false
      place(m.mist,-142.51,-102.09,-half)
      place(m.ward,-156.36,-113.62,2.08)
      place(m.ned,-154.23,-113.721,-1.914)
      place(m.willow,-79.97,26.94,2.817)
      this.film('prison',[
         quiet(2.38,'fort','wake'),
         line('wardPen','order','ned'),line('nedLatch','rattle','ward','metal'),
         quiet(2.81,'foal','foal')
      ],'pen')
      break
    case 'pen':
      this.choose([['help','Выпустить малыша','heart'],['alone','К большим воротам','gate']])
      break
    case 'latch':case 'gate':
      if(!loaded&&id==='gate'&&from==='latch')this.chat.after('nedSlip','ward')
      if(!loaded)this.emit('aim',bearing(p,ring[id]))
      break
    case 'out':
      this.walls.paddock=true
      if(!loaded){
        this.chat.after(f.together?'nedPair':'nedSlip','ward')
        this.emit('aim',bearing(p,point(-158,-116)))
      }
      break
    case 'dash':
      this.walls.paddock=true
      if(!loaded){
        this.climate.changeWeather(3)
        place(m.ward,-164.87,-118.43,1.36,{riding:true})
        place(m.ned,-161.11,-115.02,1.58,{riding:true})
        this.chat.after('wardEscape','ned')
        this.emit('aim',half)
        this.emit('music','ride')
      }
      break
    case 'mist':
      this.film('escape',[
       line('nedLook','chase','ward'),line('wardStop','stand','ned'),
       quiet(1.479,'camp','breath')
      ],'meet')
      break
    case 'meet':
      if(!loaded){
        this.emit('aim',bearing(p,camp))
        this.climate.changeWeather(0)
      }
      break
    case 'trust':
      place(m.rose,52.3,-116.55,-.742)
      place(m.nora,50.98,-114.8,-1.893)
      this.film('friends',[
        line('noraSee','seen','rose'),line('roseSlow','women','nora'),line('noraTrust','reach','amber')
      ],'decide')
      break
    case 'decide':
      this.choose([['stay','Успокоиться рядом','bow'],['back','Отступить на шаг','back']])
      break
    case 'rest':
      if(!f.trust&&!loaded){
        this.chat.play([line('noraSpace','','amber'),'roseOther'])
        m.nora.posture='wait'
      }
      if(!loaded)this.emit('aim',bearing(p,m.nora))
      break
    case 'apple':
      if(!loaded){
        m.nora.posture='reach'
        this.emit('aim',bearing(p,m.nora))
      }
      break
    case 'tell':
      this.film('apple',[
        ...(f.trust?[line('roseTrust','close','nora','touch'),line('noraNear','hello','amber'),line('noraApple','fruit','amber','apple')]:
                         [line('roseStory','women','nora'),line(this.climate.haze>.16?'noraFog':'roseQuiet','valley','rose')]),
        line('rosePath','looking','nora'),line('noraTrack','nora','amber','answer'),
        line('noraBell','road','rose','train')
      ],'town')
      break
    case 'town':
      this.walls.train='wait'
      if(!loaded){
        m.nora.posture='';this.climate.changeWeather(-1)
        if(!f.together)place(m.mist,-81.451,29.391,-2.54)
        place(m.isaac,-49.46,-2.574,.588)
        place(m.may,-47.57,-1.717,-1.477)
        place(m.ben,-82.55,13.987,1.584)
        place(m.clay,-81.52,12.692,.84)
        this.emit('aim',bearing(p,point(1,-40)))
      }
      break
    case 'welcome':
      m.may.heading=-.614;m.isaac.heading=.952
      this.film('station',[
        quiet(2.34,'engine','train'),line('mayFirst','visitor','isaac'),
        line('mayTrack','signal','isaac')
      ],'plan')
      break
    case 'plan':
      this.choose([['signal','Ударить в колокол','bell'],['partner','Позвать Мэй','call']])
      break
    case 'bell':
      this.walls.train='approach'
      if(!loaded)this.emit('aim',bearing(p,chime))
      break
    case 'guideMay':
      if(!loaded){
        this.say('amber')
        this.chat.play([line('mayLook','','isaac')])
        this.emit('aim',bearing(p,chime))
      }
      this.walls.train='approach'
      break
    case 'hold':
      this.walls.train='hold'
      this.film('brake',[
        quiet(1.16,'brass','bell'),
        ...(f.bell?[line('isaacWait','time','amber')]:[line('mayTell','visitor','isaac')]),
        line('isaacHear','fence','may','foalYard'),line('isaacStop','flag','may','brake'),
        line('isaacReady','brake','amber')
      ],'stop')
      break
    case 'stop':
      this.walls.train='hold'
      if(!loaded){
        place(m.nora,-74.38,11.66,-.927)
        this.emit('aim',bearing(p,point(-63,.4)))
      }
      break
    case 'yard':
      if(!loaded)this.emit('aim',bearing(p,point(-79,14)))
      break
    case 'debate':
      this.film('corral',[
        line('benCount','corral','clay'),...(f.together?[line('clayCount','count','ben'),line('benFoal','calf','clay')]:[line('benWater','count','clay')]),
        line(f.trust?'noraHelp':'noraWait','rope','clay'),line('benGate','lock','amber')
      ],f.trust?'push':'nose')
      break
    case 'push':case 'nose':
      if(!loaded)this.emit('aim',bearing(p,ring[id]))
      m.nora.posture=f.trust?'reach':'wait'
      break
    case 'free':
      this.walls.release=true
      this.film('unlock',[
        line(f.trust?'clayGate':'clayClear','swing','ben','gate'),
        line('mayName','willowGate','amber','reply'),line('noraBye','run','amber')
      ],'join')
      break
    case 'join':
      m.nora.posture=''
      if(!loaded){
        this.emit('aim',bearing(p,point(-79.26,22)))
        this.answer(m.willow,'willow')
      }
      break
    case 'mother':
      this.moveHere(-78.14,23.68,-.76)
      place(m.willow,-79.96,23.465,.693)
      place(m.mist,-75.95,22.34,-1.29)
      place(m.jet,-85.42,30.86,1.411)
      this.film('homecoming',[
        quiet(1.97,'mother','sigh'),quiet(3.6,'greeting','nuzzle'),quiet(2.469,'motherWide','together')
      ],'gather')
      break
    case 'gather':
      if(!loaded){
        place(m.jet,-85.2,26,-.412)
        place(m.copper,-74.61,28.73,-1.685)
        if(!f.together)place(m.mist,-81.451,29.391,-2.54)
        this.emit('aim',bearing(p,point(-79,16)))
      }
      break
    case 'lead':
      if(!loaded){
        this.trace.reset(p)
        this.emit('aim',bearing(p,point(-79,16)))
      }
      break
    case 'cross':
      if(!loaded){
        this.emit('aim',bearing(p,station))
        this.chat.play([line('isaacEnd','','amber'),line('isaacNew','','may')])
      }
      break
    case 'way':
      this.walls.train='leave'
      this.choose([['time','Через город','town'],['river','Вдоль реки','water']])
      break
    case 'journey':
      if(!loaded){
        this.emit('music','ride')
        this.emit('aim',bearing(p,f.route==='town'?point(0,0):point(80,0)))
        this.climate.changeWeather(1)
      }
      break
    case 'meadow':
      if(!loaded){
        place(m.ward,72.16,159,-.776,{riding:true})
        place(m.ned,74.63,162.47,-1.674,{riding:true})
        this.emit('aim',bearing(p,home))
      }
      break
    case 'last':
      this.moveHere(START.x,START.z,-.76)
      place(m.willow,START.x-1.82,START.z-.215,.693)
      place(m.mist,66.355,164.67,-1.207)
      place(m.copper,65.513,157.467,-.76)
      place(m.jet,56.138,168.67,-.375)
      this.climate.hour=17.797;this.climate.changeWeather(0,true)
      this.film('last',[
        line('wardHome','overlook','ned','strings'),
        line('nedHome','goodbye','ward'),
        quiet(3.76,'nest','nuzzle'),quiet(5.54,'sunset','ending')
      ],'wild')
      break
    case 'wild':
      if(!loaded&&from==='last'){
        f.returned=true;f.follow=true
        this.answer(m.mist,'soft')
        this.emit('final','Мы дома. Теперь можно гулять вместе')
      }
      this.walls={latch:true,paddock:true,release:true}
      if(!loaded)this.climate.changeWeather(-1)
      break
    default:throw Error('Unknown stage '+id)
   }
   if(!loaded&&!this.movie)this.checkpointNow()
 }
 say(who='amber',sound='call'){
   const a=this.actorFor(who)
   this.effect(sound,a)
   if(who==='amber'){this.call=1.69;this.callAgain=2.38}
   else a.voice=1.75
 }
 answer(a,sound){this.say(a.id,sound)}
 beat(event){
   const {willow,mist,ward,nora,jet}=this.roles
   switch(event){
    case 'morning':case 'strings':this.emit('music',event);break
    case 'wake':this.emit('music','quiet');this.effect('metal',ward);break
    case 'sigh':this.effect('soft',willow);break
    case 'nuzzle':this.effect('nuzzle',willow);break
    case 'beckon':this.answer(willow,'willow');break
    case 'foal':this.answer(mist,'foal');break
    case 'foalYard':this.answer(willow,'willow');break
    case 'reply':this.answer(willow,'soft');break
    case 'answer':this.say('amber','soft');break
    case 'callOut':this.say('amber');break
    case 'together':this.answer(jet,'reply');break
    case 'touch':this.effect('nuzzle',nora);break
    case 'apple':this.effect('crunch',nora);break
    case 'bell':this.emit('bell');this.effect('bell',railBell);break
    case 'ending':this.effect('willow',willow);break
    case 'train':case 'brake':this.effect(event,site.depot);break
    case 'lightning':this.emit('flash');this.effect('thunder');break
    default:this.effect(event)
   }
 }
 describe(){
   const p=this.p,m=this.roles,f=this.flags,d=a=>dist(p,a)
   const task=(title,hint,target=null,button='',icon='',ready=false)=>({title,hint,target,button,icon,ready})
   const reach=(title,hint,target,button,icon,r)=>task(title,d(target)<=r?({heart:'Протяни к маме нос',bow:'Нажми золотую кнопку и подожди',apple:'Угостись у Норы',bell:'Потяни за красный шнур',gate:'Надави на створку',ring:'Подцепи кольцо губами'}[icon]||'Нажми золотую кнопку'):hint,target,button,icon,d(target)<=r)
   if(this.work)return task(this.work.title,'',null,'','')
   if(this.movie||this.choices)return task(chapters[this.chapter][0],'')
   if(this.race){
      const ahead=this.race.lap===0?at(205,209,10):site.mill
      return task('До мельницы',this.race.lap===0?'На восток через отмель':'Не сбавляй темп на повороте',goal(ahead,11),'','')
   }
   if(this.pull){
      const push=this.id==='push',s=push?'Толкнуть':'Потянуть'
      return task(push?'Наляг на ворота':'Кольцо у тебя',push?'Веди вперёд или коснись «Толкнуть»':'Потяни джойстик к себе или нажми кнопку',null,s,push?'gate':'back',true)
   }
   switch(this.id){
    case 'touch':return reach('Рядом с мамой','Подойди к Иве',goal(m.willow,1.93),'Коснуться','heart',3.65)
    case 'trail':return task('Вслед за Ивой',d(m.willow)>12?'Мама остановилась и ждёт тебя':'Веди джойстик в сторону мамы',goal(m.willow,2.93))
    case 'lost':return task('Где жеребёнок?','Позови и послушай ответ',null,'Позвать','call',true)
    case 'lull':return reach('Дымок испугался','Подойди к малышу шагом',goal(m.mist,2.2),'Успокоить','bow',3.86)
    case 'draw':return task('Выведи Дымка из воды',d(m.mist)>8.5?'Оглянись и позови малыша':'Иди к траве и следи, чтобы он не отстал',goal(refuge,3.27),d(m.mist)>8.5?'Позвать':'','call',d(m.mist)>8.5)
    case 'gate':case 'latch':case 'push':case 'nose':{
      const target={gate:bigDoor,latch:penSide,nose:release,push:lean}[this.id]
      const push=this.id==='push'
      return reach(target.title,push?'Подойди к середине ворот':'Подойди к медному кольцу',target,push?'Упереться':'Зацепить',push?'gate':'ring',2.63)
    }
    case 'out':return task('Ворота открыты',f.together?'Покажи Дымку выход во двор':'Выйди на плац',at(-158,-115,1.86,'На волю'))
    case 'dash':{
      const obstacle=logs.find(a=>a.x>p.x-.65)
      const close=obstacle&&obstacle.x-p.x<11&&Math.abs(p.z-obstacle.z)<obstacle.w*.5+.72
      return task(close?'Бревно!':'Оторвись от погони',close?'Прыгай или обойди сбоку':p.x<-107?'Скачи через арку':'Вперёд по дороге, к туману',this.dashGoal(),close?'Прыгнуть':'','jump',!!close)
    }
    case 'meet':return task('Дымок над ивами','Подойди к костру',camp)
    case 'rest':
      if(f.trust)return reach('Дай Норе время','Подойди без спешки',goal(m.nora,3.4),'Опустить голову','bow',6.94)
      return task('Оставь немного места','Сделай пару шагов от Норы',goal(this.withdraw||point(39,-112),1.02,'На поляну'))
    case 'apple':return reach('Сладкий запах','Подойди тихо. Нора держит яблоко',noraHere,'Взять яблоко','apple',1.62)
    case 'town':return task('На станцию','В Медном Броде ищи водонапорную башню',station)
    case 'bell':return reach('Останови поезд','Дотянись до красного шнура',chime,'Позвонить','bell',2.53)
    case 'guideMay':return task('Проведи Мэй к колоколу',d(m.may)>6?'Подожди, Мэй идёт следом':'Остановись рядом с колоколом',chime)
    case 'stop':return task('Красный сигнал','Паровоз стоит. Перейди пути у станции',at(-65.41,.33,1.84))
    case 'yard':return task('За насыпью','Загляни в загон рядом с Беном',at(-78.92,12.68,2.5))
    case 'join':return reach('Белая звёздочка','Не торопись. Ива узнаёт тебя',goal(m.willow,2.26),'Обнять','heart',3.81)
    case 'gather':return task('Вместе на волю','Позови весь табун',null,'Позвать','call',true)
    case 'lead':{
      const n=this.herd.filter(id=>m[id].z<15.94).length
      const g=p.z>14.6?at(-79,12.94,1.54):p.z>6?at(-78.85,2.4,1.95):at(-67.1,.72,2.41)
      const slow=p.z<=5&&n<this.herd.length
      return task('Выведи табун · '+n+' из '+this.herd.length,slow?'Подожди и позови отставших':'Иди к переезду. Остальные пойдут следом',g,slow?'Позвать':'','call',slow)
    }
    case 'cross':{
      const n=this.herd.filter(id=>m[id].x>-55).length
      const title='Через переезд · '+n+' из '+this.herd.length
      // The fixed bearing to town can lead straight into the signal bell,
      // especially on a low approach from the pens. Show a clear lane to
      // players steering by hand. Guided travel has its own collision path.
      const dx=railBell.x-p.x,dz=p.z-railBell.z
      if(!this.guided&&dx> -1.87&&dx<18.2&&Math.abs(dz)<1.94){
        const upper=dz>0&&dx<8.71
        const edge=railBell.z+(upper?2.008:-2.008)
        const around=dx>1.22&&Math.abs(dz)<.937
        return task(title,'Обойди колокол и веди табун за собой',at(railBell.x+(around?-1.61:4.4),edge,1.21))
      }
      return task(title,p.x>-48?'Подожди табун и позови отставших':'Перейди рельсы и веди всех вперёд',at(-38.46,1.545,3.484),p.x>-48?'Позвать':'','call',p.x>-48)
    }
    case 'journey':{
      const town=f.route==='town',g=this.route[this.loop]||home
      const d=this.farthest()
      return task(town?'По главной улице':'По берегу реки',d>19?'Замедлись и дождись табуна':town?'Веди табун мимо почты к лугам':'От моста иди вверх по берегу до отмели',g,d>19?'Позвать':'','call',d>19)
    }
    case 'meadow':return reach('Трава пахнет домом','Остановись у родных ив',home,'Позвать маму','heart',6.29)
    case 'wild':{
      const a=this.nearby()
      if(a)return a
      return task(this.flags.follow?'Прогулка с Ивой':'Вольная прогулка',this.flags.follow?'Ива пойдёт рядом':'Следуй за ветром')
    }
    default:return task('','')
   }
 }
 get herd(){return [...pack,'mist']}
 get route(){
   return this.flags.route==='town'?[at(1.31,29,8.9),at(6,101,13.3),home]:[at(101,.44,12.5),at(94.46,112,16),at(123.7,207.79,13),home]
 }
 farthest(){return Math.max(...this.herd.map(id=>dist(this.p,this.roles[id])))}
 dashGoal(){
    const x=this.p.x
    if(x<-108)return at(-102,-114,2.78)
    if(x<-82)return at(-76,-114,3.31)
    if(x<-14)return at(-13.76,-114,1.8)
    return at(26.28,-114,3.91)
 }
 interact(key='action'){
   const f=this.flags,m=this.roles,p=this.p
   if(key==='repeat'){this.chat.repeat();return}
   if(this.visit){
     if(key==='action'||key==='outside'){this.visit=null;this.ride.resetAim=true;this.checkpointNow()}
     return
   }
   if(key==='skip'){if(this.movie)this.chat.skip();return}
   if(this.choices){this.chain(key);return}
   if(this.movie||this.work)return
   if(key==='guide'){this.guide();return}
   if(key==='jump'){if(!this.pull)this.ride.jump();return}
   if(this.pull){if(key==='action')this.pull.auto=true;return}
   const t=this.describe()
   let right=key==='action'||key==='call'&&t.icon==='call'||key==='bow'&&['heart','apple','bow'].includes(t.icon)
   if(!right||!t.ready){
     if(key==='call'&&this.callAgain<=0){
       this.say()
       const a=this.free?this.closestHorse():this.id==='join'?m.willow:this.id==='lull'||this.id==='draw'||this.id==='latch'?m.mist:null
       if(a&&dist(p,a)<68)this.incoming={a,t:1.81}
     }else if(key==='bow'){this.bow=3.16;this.effect('soft')}
     else if(key==='action'&&t.target)this.guide()
     return
   }
   this.setLead(false)
   switch(this.id){
    case 'touch':this.doWork('Тёплый нос',m.willow,1.9,'trail','nuzzle');break
    case 'lost':this.say();this.incoming={a:m.mist,t:1.938};this.enter('lull');break
    case 'lull':
      this.doWork('Спокойно, малыш',m.mist,2.63,'draw','nuzzle');break
    case 'draw':case 'cross':case 'journey':case 'lead':
      if(this.callAgain<=0){this.say();this.recall=7.3}break
    case 'latch':case 'gate':case 'push':case 'nose':
       this.pull={at:ring[this.id],power:0,phase:0,auto:false}
       this.effect('metal',this.pull.at)
       this.emit('aim',bearing(p,this.pull.at))
       break
    case 'dash':this.ride.jump();break
    case 'rest':this.doWork('Доверие',m.nora,2.47,'apple','soft');break
    case 'apple':this.doWork('Сладкий запах',m.nora,1.74,'tell','soft');break
    case 'bell':this.doWork('Удар в колокол',railBell,1.083,'hold','metal');break
    case 'join':this.doWork('Мама',m.willow,1.85,'mother','nuzzle');break
    case 'gather':this.say();this.enter('lead');break
    case 'meadow':if(this.farthest()>22){this.say();this.recall=7;this.tip('Слышишь шаги? Подожди остальных')}else{this.say();this.enter('last')}break
    case 'wild':this.freeAction(t);break
   }
 }
 doWork(title,target,duration,next,sound){
   this.work={title,target,duration,next,t:0};this.effect(sound,target)
 }
 guide(){
   if(this.pull){this.pull.auto=true;return}
   const s=this.describe()
   if(this.guided||this.ride.guide.auto){this.setLead(false);return}
   if(s.ready&&(!s.target||!['draw','cross','lead','journey','dash'].includes(this.id))){this.interact('action');return}
   if(!s.target)return
   this.guided=true;this.repath=true
 }
 markRoute(target){
   const g=this.ride.guide,p=this.p,id=this.id
   const direct=['trail','lull','draw','gate','latch','out','dash','meet','rest','apple','bell','guideMay','stop','yard','push','nose','join','lead','cross','meadow'].includes(id)
   g.set(p,target,true)
   if(direct||id==='journey'&&this.flags.route==='river'&&this.loop>0){
     g.path=[target]
     if(id==='join'&&p.z<15.89)g.path.unshift(point(-79.05,17.92))
     if(id==='lead'&&p.z>18.45)g.path.unshift(point(-79.05,18.53))
     if(id==='stop'&&p.z<-1.921)g.path.unshift(point(-56,.32))
   }
   if(id==='town'&&p.z<-91&&p.x>11)g.path=[point(25,-95),point(-4,-75),point(.52,-40),point(.44,.371),target]
   if(id==='journey'&&this.flags.route==='town'&&this.loop===0){
     g.path=[...(p.x<-4.82?[point(0,0)]:[]),target]
   }
   this.repath=false
 }
 steer(dt,input){
   const p=this.p,manual=input.power>.078
   if(this.pull){
      const a=this.pull,push=this.id==='push'
      face(p,a.at,dt,6)
      p.turnSpeed=0
      const reach=dist(a.at,p)
      if(a.phase===0&&reach>1.643&&(a.wait||0)<2.489){
        a.wait=(a.wait||0)+dt
        const l=Math.min(reach-1.63,dt*1.889)
        const u=l/reach
        const dest=this.ride.space.solve({x:mix(p.x,a.at.x,u),z:mix(p.z,a.at.z,u)},p.y,true)
        p.speed=dist(p,dest)/dt
        Object.assign(p,dest)
        return
      }
      a.phase+=dt;p.speed=0
      const pressure=manual?input.power*Math.cos(turn(p.heading,input.heading))*(push?1:-1):0
      this.bow=.51
      if(a.phase>.475){
        const w=a.auto?.893:Math.max(0,pressure)
        if(w>.06){
          const n=Math.min(1-a.power,w*dt*1.089)
          a.power+=n
          const l=(push?.713:-.785)*n
          const dest=this.ride.space.solve({x:p.x+Math.sin(p.heading)*l,z:p.z+Math.cos(p.heading)*l},p.y,true)
          Object.assign(p,dest)
        }
      }
      this.progress=a.power
      if(a.power>.998){
        this.walls[gatesByAction[this.id]]=true
        this.effect('gate',a.at)
        this.pull=null;this.progress=0
        if(this.id==='latch'){
          this.flags.together=true;this.answer(this.roles.mist,'soft');this.enter('gate')
        }else this.enter(this.id==='gate'?'out':'free')
      }
      return
   }
   if(this.frozen){
      p.speed=0;p.turnSpeed=0;p.jump=0
      if(this.work){
        const w=this.work
        w.t+=dt;this.progress=clamp(w.t/w.duration)
        if(this.id!=='touch')face(p,w.target,dt,5.08)
        const sharing=this.id==='apple'||w.gift
        const gap=sharing?1.455:this.id==='bell'?1.45:this.id==='lull'?1.977:0
        const d=dist(p,w.target)
        if(gap&&d>.001&&(d>gap+.009||sharing&&d<gap-.009)){
          const u=clamp(d-gap,-dt*1.64,dt*2.043)/d
          const dest=this.ride.space.solve({x:mix(p.x,w.target.x,u),z:mix(p.z,w.target.z,u)},p.y,true)
          p.speed=dist(p,dest)/dt
          Object.assign(p,dest)
        }
        this.bow=.48
        if(w.t>=w.duration){
          if(w.gift)this.share()
          else this.enter(w.next)
        }
      }
      return
   }
   if(manual&&this.guided)this.setLead(false)
   if(this.guided){
      const s=this.describe(),g=this.ride.guide
      if(!s.target||s.ready&&['gate','latch','apple','push','nose','join','bell','lull','rest'].includes(this.id))this.setLead(false)
      else if(!g.target||this.repath||dist(g.target,s.target)>1.542){
         if(dist(p,s.target)>s.target.radius)this.markRoute(s.target)
         else if(this.id!=='trail')this.setLead(false)
      }
   }
   if(this.id==='dash'&&this.guided){
     const g=this.ride.guide
     const obstacle=logs.find(l=>l.x>p.x-1.045&&l.x-p.x<16&&Math.abs(p.z-l.z)<l.w*.59)
     if(obstacle){
       g.auto=false
       const q=point(obstacle.x+11,-114)
       input={heading:bearing(p,q),power:1,fast:true}
     }else if(g.target)g.auto=true
   }
   const jumpHelp=this.ride.child||this.guided
   if(jumpHelp&&(p.speed>1.32||this.guided&&this.id==='dash')&&!p.jump&&Math.abs(Math.sin(p.heading))>.67){
      for(const l of logs){
        const dx=(l.x-p.x)/Math.sin(p.heading)
        if(dx>.13&&dx<Math.max(1.73,p.speed*.49)&&Math.abs(l.z-p.z-dx*Math.cos(p.heading))<l.w*.5+.52){
          p.speed=Math.max(4.35,p.speed);this.ride.jump()
        }
      }
   }
   const quiet=this.id==='lull'&&dist(p,this.roles.mist)<5.2||this.id==='apple'&&dist(p,this.roles.nora)<6.2
   this.ride.speedLimit=quiet&&(jumpHelp||input.slow)?1.617:
      ['lead','cross','journey','draw','meadow'].includes(this.id)&&this.farthest()>16&&jumpHelp?(this.id==='draw'?3.91:4.85):
      this.id==='guideMay'&&dist(p,this.roles.may)>4?2.26:Infinity
   this.ride.update(dt,input)
   this.trace.remember(p)
 }
 advance(dt,input={power:0}){
   this.time+=dt;this.age+=dt;this.sceneAge+=dt
   this.callAgain=Math.max(0,this.callAgain-dt)
   this.bow=Math.max(0,this.bow-dt);this.call=Math.max(0,this.call-dt)
   this.recall=Math.max(0,(this.recall||0)-dt)
   if(this.incoming){
      this.incoming.t-=dt
      if(this.incoming.t<=0){
         const a=this.incoming.a
         this.answer(a,a.id==='mist'?'foal':a.id==='willow'?'willow':'reply')
         this.incoming=null
      }
   }
   this.chat.cycle(dt)
   if(this.visit)this.visit.age+=dt
   else this.steer(dt,input)
   const m=this.roles,p=this.p
   const old=this.id
   this.live(dt)
   this.act(dt)
   if(!this.movie&&!this.work&&!this.choices&&!this.pull&&!this.race)this.overhear()
   for(const a of this.ensemble)if(a.active)stepActor(a,dt,this.ride.space,p,this.sound)
   if(!this.movie&&!this.work&&this.id!=='touch')giveRoom(this.ensemble,p,this.ride.space,dt)
   this.chat.pose(dt)
   const fruit=(this.id==='tell'&&this.flags.trust||this.movie==='orchard')&&this.chat.pos<3
   const giving=this.id==='apple'||this.work?.gift
   const bite=fruit&&this.chat.pos===2?this.chat.time:0
   m.nora.apple=!!(giving||fruit&&bite<.419)
   m.nora.pulp=1-smooth(.08,.418,bite)
   m.nora.offer=fruit?1-smooth(.43,1.28,bite):this.work&&giving?smooth(.31,1.5,this.work.t):0
   m.nora.sniff=fruit&&this.chat.pos===0?.079+.019*Math.sin(this.age*3):
      fruit&&this.chat.pos===1?.079*(1-smooth(.02,.576,this.chat.ratio)):0
   if(m.nora.apple||m.nora.offer>0)m.nora.mood='reach'
   else if(this.id==='tell'&&this.flags.trust&&this.chat.pos>=2)m.nora.posture=''
   if(this.residents){
     for(const c of this.residents.all)c.scenePart=m[c.id]?.active?m[c.id]:null
   }
   const warm=this.id==='touch'||this.id==='dawn'||this.id==='last'||this.id==='mother'
   let touch=0
   if(warm){
     const shot=this.chat.cue?.shot,progress=this.chat.ratio
     if(shot==='greeting'||shot==='muzzle'||shot==='nest'){
       touch=smooth(.013,.319,progress)*(1-smooth(.755,.987,progress))
     }else if(this.work&&this.id==='touch')touch=smooth(0,.53,this.work.t)
   }
   p.nuzzle=ease(p.nuzzle||0,touch,7.27,dt)
   const gazeAt=warm?m.willow:this.id==='rest'||giving||fruit||this.id==='tell'?m.nora:this.id==='lull'?m.mist:this.chat.actor
   const beKind=this.work&&this.id!=='bell'
   const taste=fruit&&bite>.4?.685-.344*smooth(.5,1.63,bite)+.047*Math.sin(13.5*bite):.624
   const bow=fruit?taste:this.pull?.409+(this.pull.power||0)*.218:beKind?this.id==='touch'?.178:giving?.618:.484:this.bow>0?.608:this.id==='tell'?.116:0
   p.bow=ease(p.bow||0,bow,3.65,dt)
   p.call=ease(p.call||0,this.call>0?1:0,5.71,dt)
   p.look=ease(p.look||0,m.nora.offer>.2?.316:warm?-.208:gazeAt&&gazeAt!==p&&dist(gazeAt,p)<15?gaze(p,gazeAt,.74):0,4.2,dt)
   p.ears=ease(p.ears||0,clamp(p.call+.61*(this.id==='lull'||this.id==='dash'||this.id==='rain')),6,dt)
 }
 live(dt){
   const m=this.roles,t=this.time,f=this.flags,id=this.id,p=this.p,chapter=this.chapter
   const fort=this.free||chapter>=3
   for(const a of [m.fern,m.dust,m.smoke,m.moss,m.pepper])graze(a,p,4.13)
   if(chapter<5)for(const a of [m.jet,m.copper])graze(a,p)
   if(chapter>0&&chapter<5)graze(m.willow,p)
   circuit(m.watch,[point(-128,-137),point(-157,-131),point(-171,-116),point(-116,-115)],1.458,t,4)
   circuit(m.deputy,[point(-126,-108),point(-125,-99),point(-126,-105),point(-110,-114),point(-145,-118)],1.18,t,5)
   if(fort){
      if(id==='meet'||chapter===3){
         if(m.ward.x>-136)strideTo(m.ward,point(-141,-115),5.16,1.63,true)
         if(m.ned.x>-139)strideTo(m.ned,point(-144,-116),5.24,1.63,true)
      }else if(id!=='last'&&id!=='meadow'){
         for(const [a,x,z] of [[m.ward,-156.4,-115.14],[m.ned,-154.45,-114.49]]){
            if(dist(a,p)>98&&dist(a,{x,z})>85)place(a,x,z,a===m.ward?1.26:-2.28)
            if(a.x<-97&&a.z<-72){
              a.riding=false
              const q=point(x,z)
              if(dist(a,q)>2.41&&dist(a,p)>4.91)strideTo(a,q,1.41,.43,true)
              else face(a,dist(a,p)<5.69?p:a===m.ward?m.ned:m.ward,dt)
            }else if(dist(p,a)<102)strideTo(a,point(123,162),4.6,7,true)
         }
      }
   }
   if(id==='wild'){
     const atCamp=m.nora.x>22
     if(!atCamp&&dist(p,m.nora)>92)place(m.nora,50.83,-114.79,-2.472)
     if(atCamp){
       if(this.work?.gift||this.movie==='orchard'){
         m.nora.speed=0
         face(m.nora,p,dt,5.26)
         face(m.rose,m.nora,dt)
       }else if(this.climate.rain>.35){
         strideTo(m.nora,point(49.1,-119.16),1.866,.294,true)
         strideTo(m.rose,point(50.66,-119.47),1.247,.27,true)
       }else{
         if(dist(p,m.nora)>4.69)circuit(m.nora,[point(50,-114.6),point(44.9,-114),point(46.88,-112),point(50,-116.45)],1.18,t,12)
         if(dist(m.rose,p)>4.32)circuit(m.rose,[point(51.9,-116.42),point(54.5,-112.67),point(57.86,-112.53)],1.042,t,18)
       }
       if(dist(m.nora,p)<4.69)face(m.nora,p,dt)
       m.nora.task=!this.work?.gift&&this.movie!=='orchard'&&m.nora.speed<.23?'work':'';m.rose.task='work'
     }
   }
   if(chapter>0&&chapter<3&&f.together&&id!=='bars'&&id!=='pen'&&id!=='latch'){
      if(m.mist.z>-110.7&&(m.mist.x>-147||m.mist.x>-151.64&&m.mist.z>-109))strideTo(m.mist,point(-152.64,-102.26),5.37,.61,true)
      else if(this.walls.paddock&&m.mist.z>-112.82&&m.mist.x<-136&&p.z<-110.74){
        strideTo(m.mist,point(-158,m.mist.z>-108.61?-109.27:-115.77),6.14,.34,true)
      }else if(id==='dash'&&m.mist.x<-108&&p.x>-103&&m.mist.z<-111.32){
        strideTo(m.mist,point(-100.33,-114),12.58,.5,true)
      }else this.trace.follow(m.mist,p,3.59,.69)
   }
   if(f.together&&(chapter===3||chapter===4||['yard','debate','nose','push','free','join'].includes(id))){
      this.trace.follow(m.mist,p,4.29,.95)
   }
   if(['stop','yard','debate','push','nose','free','join'].includes(id)){
     const go=m.may.x<-65?point(-75.12,14.07):m.may.x<-55?point(-66.92,.73):point(-56.18,.311)
     if(arrive(m.may,go,1.736,.42,true))face(m.may,m.willow,dt)
   }
   if(chapter>=5&&['lead','cross','way','journey','meadow'].includes(id)){
     this.herd.forEach((key,i)=>{
       const a=m[key]
       if((id==='lead'||id==='cross')&&a.z>13.95&&a.x<-66){
          const z=a.z>20?19.41:11.81
          const x=-79.264+(i%2?.71:-.71)
          const near=i&&dist(a,m[this.herd[i-1]])<2.489&&m[this.herd[i-1]].z<a.z
          if((this.age>i*.838||id==='cross')&&!near)strideTo(a,point(x,z),4.158,.34,true)
       }else if(id==='lead'&&a.x<-68.88&&a.z>.862&&p.z<7.8){
          strideTo(a,point(-78.59,1.782+i*.32),5.7,.61,true)
       }else if(a.x<-64.5&&p.x>-64&&id==='cross'){
          strideTo(a,point(-61,.281+i*.61),5.16,.45,true)
       }else{
          const gap=this.recall?1.967+i*1.87:2.64+i*2.74
          this.trace.follow(a,p,gap,id==='journey'&&this.loop>0?(i%2?1.44:-1.44):i%2?.74:-.714)
       }
     })
   }
 }
 act(dt){
   const m=this.roles,f=this.flags,t=this.age,p=this.p,c=this.chat,d=a=>dist(a,p)
   const id=this.id
   switch(id){
    case 'dawn':case 'touch':case 'last':case 'mother':
      m.willow.stance=.306
      m.willow.glance=.209
      if(this.work)m.willow.stance=.442
      if(id==='last'||id==='mother')graze(m.mist,p)
      break
    case 'trail':{
      const a=m.willow,q=d(a),route=[point(76.5,177.93),point(94.16,197.36),point(110.76,202.371),westBank]
      const goal=route[this.loop]||westBank
      if(q<15.84&&!arrive(a,goal,Math.min(7.1,Math.max(2.67,8.08-q*.43)),.69,true))a.alert=.63
      if(q>13.73){a.glance=gaze(a,p);if(q>16.65)face(a,p,dt,1.79)}
      if(dist(a,goal)<1.26){
        if(this.loop<route.length-1)this.loop++
        else if(q<9.86)this.enter('lost')
        else face(a,p,dt)
      }
      for(const [i,k] of ['fern','dust','smoke'].entries()){
        const b=m[k],aim=point(163+i*3.43,205+i*3.13)
        if(this.loop>0&&dist(b,aim)>2.2)strideTo(b,aim,6.39+i*.46,1.75,true)
      }
      break
    }
    case 'lost':case 'lull':case 'draw':{
      const a=m.mist,v=d(a)
      a.alert=1;m.willow.glance=gaze(m.willow,p)
      if(m.willow.x<161)strideTo(m.willow,point(164.1,208.2),5.43,1.44,true)
      else face(m.willow,p,dt)
      if(id==='lull'){
         face(a,p,dt,2.65)
         if(this.work)a.stance=.417
         else if(v<5.11&&p.speed>4.23)strideTo(a,point(144.15,210.56),2.35,.84)
      }else if(id==='draw'){
        if(this.recall||v>8.44)strideTo(a,p,6.7,2.081,true)
        else this.trace.follow(a,p,2.964,-.32)
        if(d(refuge)<5.86&&v<6.52&&wet(a.x,a.z)<.045&&!p.jump)this.enter('rain')
      }
      break
    }
    case 'rain':{
      const w=point(p.x-4.73,p.z-2.53),n=point(p.x-3.24,p.z+2.416)
      if(arrive(m.ward,w,4.58,.21))face(m.ward,p,dt)
      if(arrive(m.ned,n,4.79,.21))face(m.ned,p,dt)
      m.mist.glance=gaze(m.mist,p);p.heading+=turn(p.heading,bearing(p,t<14?m.ward:m.willow))*(1-Math.exp(-2*dt))
      break
    }
    case 'bars':case 'pen':case 'latch':case 'gate':case 'out':
      m.mist.glance=gaze(m.mist,p)
      if(id!=='bars'&&id!=='pen'){
        strideTo(m.ward,point(-166,-119),1.379,.831,true)
        strideTo(m.ned,point(-163.93,-116.22),1.578,.317,true)
      }
      if(id==='out'&&p.z<-112.325)this.enter('dash')
      break
    case 'dash':case 'mist':{
      const speed=clamp((p.speed+1.84),4.519,12.351)
      for(const [i,a] of [m.ned,m.ward].entries()){
        let x=Math.min(p.x-8.375-i*3.213,12.3-i*3.92)
        if(a.x<-107.7&&x>-103)x=-102.126
        const z=a.x<-100?-113.9-i*1.27:p.z+(i?1.68:-1.648)
        if(dist(a,p)<6.15||a.x>11.46)face(a,p,dt)
        else strideTo(a,point(x,clamp(z,-117.34,-111.54)),speed,1.983,true)
      }
      if(id==='dash'&&p.x>21.811&&!p.jump)this.enter('mist')
      break
    }
    case 'meet':
      if(d(camp)<4.464&&!p.jump)this.enter('trust')
      break
    case 'trust':case 'rest':case 'apple':case 'tell':
      if((t>2.088||id!=='trust')&&!(id==='rest'&&!f.trust))face(m.nora,p,dt,2.9)
      if(id==='rest'&&!f.trust){
        if(arrive(m.nora,point(52.93,-113.92),.819,.26))face(m.nora,p,dt)
        if((d(this.withdraw||point(39,-112))<1.62||d(m.nora)>14)&&!c.busy)this.enter('tell')
      }
      if(id==='apple'&&!this.ride.child&&d(m.nora)<4.487&&p.speed>3.11){
        strideTo(m.nora,point(51.74,-115.68),.921,.19)
      }
      break
    case 'town':
      if(d(station)<5.63&&!p.jump)this.enter('welcome')
      break
    case 'guideMay':
      if(d(m.may)>2.649||d(chime)<3.31)strideTo(m.may,d(chime)<3.31?point(-51.483,.469):p,1.993,d(chime)<3.31?.314:2.116,true)
      if(d(chime)<3.29&&dist(m.may,railBell)<2.347&&!c.busy)this.enter('hold')
      break
    case 'stop':if(p.x<-62.833)this.enter('yard');break
    case 'yard':
      if(d(point(-79,14))<5.862)this.enter('debate')
      break
    case 'debate':case 'push':case 'nose':
      if(f.trust){
        if(arrive(m.nora,point(-76.47,15.16),1.488,.327,true))face(m.nora,point(-78,16),dt)
      }else strideTo(m.nora,point(-72.16,12.68),.96,.369)
      break
    case 'free':case 'join':face(m.willow,p,dt);m.willow.glance=gaze(m.willow,p);break
    case 'gather':face(m.willow,p,dt);break
    case 'lead':
      if(this.herd.every(key=>m[key].z<15.94)&&p.z<6.9)this.enter('cross')
      break
    case 'cross':
      if(!c.busy&&p.x>-48.59&&this.herd.every(key=>m[key].x>-55))this.enter('way')
      break
    case 'journey':{
       const q=this.route[this.loop]||home
       const near=d(q)<q.radius+3.3
       if(near&&this.loop<this.route.length-1){this.loop++;this.repath=true}
       if(d(home)<23.82)this.enter('meadow')
       if(this.walls.train==='leave'&&t>18)this.walls.train=undefined
       if(d(station)>53)for(const key of people)m[key].active=false
       break
    }
    case 'wild':this.wander(dt);break
   }
 }
 closestHorse(){
   return this.ensemble.filter(a=>a.active&&a.kind!=='person').sort((a,b)=>dist(a,this.p)-dist(b,this.p))[0]
 }
 nearby(){
    const p=this.p,m=this.roles,f=this.flags
    const near=(a,r)=>dist(p,a)<r
    const offer=(title,button,icon,kind)=>({title,hint:'',button,icon,kind,ready:true})
    if(!p.jump&&p.speed<4.1&&!this.race){
      for(const house of Object.values(byId)){
        if(Math.abs(house.x-p.x)>15||Math.abs(house.z-p.z)>15)continue
        const door=porch(house,3.97)
        if(dist(p,door)<2.42)return {...offer(house.name,'Заглянуть','camera','door'),house}
      }
    }
    // A following mare walks within reach. She should not cover local
    // actions or make the signal bell impossible to use.
    if(near(m.nora,5.216)){
      const friends=f.trust||this.meetings.friend
      if(friends&&near(m.nora,3.83)&&p.speed<1.86&&!this.chat.busy&&this.climate.rain<.33&&this.time>=(this.meetings.snackAt||0)){
        return offer('Нора делит яблоко','Угоститься','apple','snack')
      }
      return offer('Нора',friends?'Поприветствовать':'Познакомиться','bow','nora')
    }
    if(near(railBell,3.847))return offer('Станция','Позвонить','bell','bell')
    if(near(home,16)&&!this.race&&this.time>=(this.meetings.raceAt||0)&&
        (!near(m.willow,4.847)||near(m.clay,4.66)))return offer('Клэй ждёт у дороги','Наперегонки','fast','race')
    if(near(m.ward,5.42))return offer('У ворот форта','Навострить уши','call','watch')
    const c=this.residents?.all.find(c=>dist(p,c)<5.71&&!c.scenePart&&people.includes(c.id))
    if(c)return offer(c.name,'Поприветствовать','call',c.id)
    const a=this.closestHorse()
    if(near(m.willow,4.847)&&(!a||a===m.willow||!near(a,2.411)))return offer('Рядом с мамой',f.follow?'Отдохнуть':'Гулять вместе','heart','together')
    if(a&&near(a,3.623))return offer(a.id==='mist'?'Дымок':'Сосед по лугу','Поприветствовать','heart','greet')
    return null
 }
 localWords(lines,seconds=134){
    const c=this.chat
    if(!lines.length||!lines[0]||c.busy||c.memory[lines[0]]>this.time)return false
    const cast=[...new Set(lines.map(id=>speech[id].who))]
    for(const key of cast){
      const who=this.actorFor(key)
      if(!who||who.active===false||dist(who,this.p)>18)return false
    }
    for(const line of lines)c.memory[line]=this.time+seconds
    c.play(lines.map(id=>({id,to:cast.find(key=>key!==speech[id].who)||'amber'})),{ambient:true})
    return true
 }
 share(){
    const m=this.roles,c=this.chat
    this.work=null;this.progress=0
    if(Math.abs(dist(m.nora,this.p)-1.455)>.095){
      this.tip('Подойди к Норе с другой стороны')
      return
    }
    const memento=this.meetings
    const offer=dist(m.rose,m.nora)<9&&m.rose.active
    const visit=memento.shares||0
    const welcome=this.flags.returned&&!visit?'noraHello':'noraNear'
    const line1=offer&&!visit?line('roseFeed','orchardWide','nora'):quiet(.99,'orchardWide')
    const line2=c.memory[welcome]>this.time?quiet(2.54,'orchard','touch'):line(welcome,'orchard','amber','touch')
    const line3=visit?quiet(2.23,'orchardBite','apple'):line('noraApple','orchardBite','amber','apple')
    memento.shares=visit+1
    memento.snackAt=this.time+157
    c.memory[welcome]=this.time+163
    c.play([line1,line2,line3],{film:'orchard',then:()=>{
      this.bow=1.32
      this.checkpointNow()
    }})
 }
 freeAction(t){
   const m=this.roles,f=this.flags
   switch(t.kind){
    case 'door':{
      const house=t.house
      this.visit={house,age:0,yaw:0,pitch:.075,touched:false}
      this.ride.guide.clear()
      this.p.speed=this.p.turnSpeed=0
      this.p.heading=bearing(this.p,house)
      this.effect('soft')
      const host=this.residents?.all.find(a=>a.lot===house&&!a.scenePart&&dist(a,house)<house.hd+1.5)
      if(host&&!host.conversation&&this.climate.elapsed-host.lastVoice>21)host.say(this.climate.elapsed)
      const owners={post:'may',forge:'clay',ranch:'ben',depot:'isaac'}
      const who=owners[house.id],owner=who&&this.actorFor(who)
      const lines={may:f.returned?'mayThanks':'',isaac:f.bell?'isaacHi':'',ben:'benHello',clay:f.returned?'clayHi':''}
      const line=lines[who]
      if(line&&owner&&dist(owner,house)<9.6&&!this.chat.busy&&!(this.chat.memory[line]>this.time)){
        this.chat.memory[line]=this.time+175
        this.chat.play([line],{ambient:true})
      }
      break
    }
    case 'together':f.follow=!f.follow;this.trace.reset(this.p);this.bow=2.14;this.effect('nuzzle');break
    case 'greet':this.bow=1.844;this.answer(this.closestHorse(),'soft');break
    case 'snack':
      this.doWork('Угощение у ив',m.nora,1.951,'wild','soft')
      this.work.gift=true
      break
    case 'nora':{
      this.bow=1.93
      const first=!(f.trust||this.meetings.friend)
      const line=first&&!this.chat.meet.nora?'noraTrust':f.returned?'noraHello':'noraNear'
      if(this.localWords([line]))this.meetings.friend=true
      else this.effect('soft')
      break
    }
    case 'bell':
      this.beat('bell')
      if(this.localWords([f.bell||this.meetings.rang?'isaacHi':'isaacWait']))this.meetings.rang=true
      break
    case 'watch':{
      this.bow=1.781
      const lines=f.returned||this.meetings.fort?['wardWatch','nedJoke','wardListen']:['wardReport','nedHay','wardMore']
      if(this.localWords(lines))this.meetings.fort=true
      break
    }
    case 'race':this.proposeRace();break
    default:{
      const greeted=this.meetings[t.kind]
      const greetings={
        may:this.climate.rain>.34?'mayRain':f.returned||greeted?'mayThanks':'',
        clay:f.returned?'clayHi':'',
        isaac:this.climate.night>.46?'isaacSleep':f.bell||this.meetings.rang?'isaacHi':'',
        ben:'benHello'
      }
      const host=this.actorFor(t.kind)
      if(!host||!Object.hasOwn(greetings,t.kind))break
      this.bow=1.51
      this.meetings[t.kind]=true
      if(!this.localWords([greetings[t.kind]])){
         this.effect('soft')
         if(typeof host.say==='function'&&this.climate.elapsed-host.lastVoice>4)host.say(this.climate.elapsed)
      }
    }
   }
   if(!this.movie)this.checkpointNow()
 }
 proposeRace(){
    const m=this.roles
    this.setLead(false);this.flags.follow=false
    place(m.clay,67,169.15,-2.326,{riding:true})
    place(m.ben,68.4,166,-.7)
    this.chat.play(['clayRace','benTurn','clayDeal','benHard'],{film:'race',then:()=>this.choose([['run','Скакать!','fast'],['no','В другой раз','back']])})
 }
 startRace(){
   this.moveHere(67,171,.79)
   place(this.roles.clay,68.67,169.433,.772,{riding:true})
   this.race={time:0,lap:0,index:0,won:false}
   this.flags.runs=(this.flags.runs||0)+1
   this.emit('music','ride');this.checkpointNow()
 }
 restoreRace(r){
    place(this.roles.clay,r.x,r.z,r.h||.77,{riding:true})
    this.race={time:r.time||0,lap:r.lap||0,index:r.index||0,won:!!r.won}
 }
 finishRace(cancelled=false){
    if(!this.race)return
    if(!cancelled){
      const win=!this.race.won
      this.tip(win?'Ты первым добежал до мельницы!':'Вместе до самой мельницы!')
      this.flags.fastest=Math.min(this.race.time,this.flags.fastest||Infinity)
      this.flags.races=(this.flags.races||0)+1
      if(win)this.flags.wins=(this.flags.wins||0)+1
      this.chat.play([win?'clayWin':'benRun'])
      this.effect('reply')
    }
    this.race=null;this.meetings.raceAt=this.time+16
    this.setLead(false);this.checkpointNow()
 }
 wander(dt){
    const m=this.roles,p=this.p,f=this.flags,r=this.race,d=a=>dist(p,a)
    if(r){
      const a=m.clay
      const track=[point(91,195),point(122,207.39),point(164,206.9),point(213,216),point(274,254),point(351,290),point(386,302)]
      r.time+=dt
      const q=track[r.index]||track.at(-1)
      if(r.time>.517&&arrive(a,q,r.won?1:clamp(11.18+Math.sin(r.time*.573)*1.257+(d(a,p)-14)*.022,9.72,12.55),2.38,true)){
        r.index++
        if(r.index>=track.length)r.won=true
      }
      if(r.lap===0&&p.x>185&&p.z>158){r.lap++;this.repath=true}
      if(r.lap&&d(site.mill)<12.26)this.finishRace()
    }else{
      const homeRace=d(home)<63&&this.time>=(this.meetings.raceAt||0)
      if(homeRace&&!m.clay.active){
        place(m.clay,67,169.15,-2.326,{riding:true});place(m.ben,68.4,166,-.7)
      }
      if(m.clay.active&&!this.choices&&!this.movie&&d(m.clay)>83){m.clay.active=false;m.clay.riding=false}
      if(m.ben.active&&d(m.ben)>78)m.ben.active=false
    }
    const chase=this.recall>0
    if(f.follow&&!r){
      this.trace.follow(m.willow,p,chase?1.76:3.38,-1.621)
      this.trace.follow(m.mist,p,chase?3.15:6.73,1.54)
    }else{
      for(const k of ['willow','mist'])graze(m[k],p)
    }
    for(const k of ['copper','jet'])graze(m[k],p)
    if(d(m.willow)>12&&d(m.willow)<73&&this.call>1.14&&this.callAgain>2.31){
      f.follow=true;this.recall=9.51
    }
 }
 overhear(){
   const c=this.chat,m=this.roles,p=this.p,t=this.time,id=this.id
   if(c.busy||t<8||c.quiet<9.93||this.age<3.25||p.speed>5.471)return
   if(!this.free&&(!['journey','town','meet','trail','gate','latch','out','lead'].includes(id)||this.age<15.724))return
   // Isaac and May are waiting for the signal in this scene. Don't
   // begin the incidental mail exchange just before the station reveal.
   if(id==='town'&&dist(p,station)<30)return
   const rain=this.climate.rain>.34,fog=this.climate.haze>.31,night=this.climate.night>.456,f=this.flags
   const hear=(lines,r=16,allow=true,timeout=271)=>{
     if(!allow||c.busy)return
     const key=lines[0]
     if(c.memory[key]>t)return
     for(const who of new Set(lines.map(id=>speech[id].who))){
       const actor=this.actorFor(who)
       if(!actor||actor.active===false||dist(p,actor)>r)return
     }
     c.memory[key]=t+timeout
     const roles=[...new Set(lines.map(k=>speech[k].who))]
     const exchange=roles.length===2?lines.map(id=>({id,to:roles.find(k=>k!==speech[id].who)})):lines
     c.play(exchange,{ambient:true})
   }
   hear(['nedRain'],14,rain)
   hear(['wardWatch','nedJoke','wardListen'],10.4,this.free&&!!f.returned)
   hear(['wardReport','nedHay','wardMore'])
   hear(['roseRain'],16,rain)
   hear(['noraFog'],17,fog)
   hear(['noraSeat','roseQuiet'])
   hear(['roseHome'],17,!!f.returned)
   hear(['roseStory'],13.8)
   hear(['mayRain'],14,rain)
   hear(['isaacSleep'],16,night)
   const meeting=(a,b)=>{
     const l=this.actorFor(a),r=this.actorFor(b)
     return l&&r&&l.active!==false&&r.active!==false&&!l.riding&&!r.riding&&dist(l,r)<5.19
   }
   hear(['mayWork','claySteps'],14,!night&&meeting('may','clay'))
   hear(['isaacMail','mayMail'],14,!night&&meeting('isaac','may'))
   hear(['isaacHi'],13,!!f.bell)
   hear(['mayThanks'],14,!!f.returned)
   hear(['clayWork'],17,!night&&!m.clay.riding&&this.actorFor('clay')?.action==='hammer')
   hear(['clayHi'],9,!!f.returned)
   hear(['benPlace'],14,!!f.returned)
   hear(['benHello'],8.46)
 }
}
