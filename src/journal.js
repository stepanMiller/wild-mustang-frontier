import {dist,clamp} from './core.js'
import {byId,local,site,sites,ground} from './land.js'
import {atHouse} from './space.js'
import {species} from './animals.js'

export const tasks=[
 {id:'mail',title:'Важное письмо',text:'Возьми письмо на почте Медного Брода. Отвези его на ранчо Ивы. Отправитель просил передать конверт лично или оставить в доме.',award:'Почтовый всадник'},
 {id:'water',title:'След у реки',text:'Найди у воды отпечатки копыт, а потом подойди шагом к дикому мустангу. Дай ему привыкнуть к тебе.',award:'Друг табуна'},
 {id:'press',title:'Газета о прериях',text:'Сфотографируй четыре вида животных. Принеси свои наблюдения в редакцию Медного Брода.',award:'Фотограф прерий'},
 {id:'stars',title:'Огни перевала',text:'Доберись до лагеря на Звёздном перевале. Дождись темноты и посмотри на небо у костра.',award:'Звездочёт'},
 {id:'forge',title:'Звон железа',text:'Узнай у Клэя, как звучит мост. Пересекай его без остановки, от одного берега до другого.',award:'Знаток аллюров'},
 {id:'stations',title:'Весточка по проводам',text:'Проверь телеграф на станции, у почты и в конторе землемера. Порядок не важен.',award:'Телеграфист'},
 {id:'ridge',title:'Верхняя тропа',text:'Найди три обзорные точки. С Орлиного склона видно всю долину, а у Двух сестёр и Красных столбов скалы особенно красивы.',award:'Смотритель гор'},
 {id:'travel',title:'Карта Медного Брода',text:'Открой все пятнадцать мест. К любой точке можно проложить маршрут через карту.',award:'Следопыт'}
]
const taskMap=Object.fromEntries(tasks.map(t=>[t.id,t]))
const speciesLocations={horse:site.ranch,deer:site.ford,bison:site.meadow,eagle:site.sunrise}
export const residentLines={
 may:[
 'Здравствуй! Добро пожаловать в Медный Брод.',
 'Отвезёшь письмо на ранчо Ивы?',
 'Спасибо, друг. Счастливого пути!',
 'Дикие лошади собираются у реки.'
 ],
 ben:[
 'Привет, сосед!',
 'Письмо из города? Большое спасибо.',
 'Тише. Пусть табун подойдёт к тебе сам.',
 'Какой же у тебя красивый конь!'
 ]
}
export const mailStop=(id)=>{
 const a=byId[id]
 return {...local(a,0,a.hd+4.99),radius:2.3,id:a.id,title:a.name}
}
export const goalFor=(id)=>site[id]||mailStop(id)
const keysOf=(db,s)=>db.filter(k=>s.includes(k))
export class Journal{
 constructor(saved={}){
  this.places=new Set(keysOf(sites.map(a=>a.id),saved.places||[]))
  this.photos=new Set(keysOf(Object.keys(species),saved.photos||[]))
  this.notes=new Set(saved.notes||[])
  this.done=new Set(keysOf(tasks.map(t=>t.id),saved.done||[]))
  this.friends=new Set(saved.friends||[])
  this.miles=saved.miles||0
  this.focus=taskMap[saved.focus]?saved.focus:'mail'
  this.warnings=[];this.jobs=[];this.last=null
  this.enteredBridge=0
  this.hp=0
 }
 save(){
   return {places:[...this.places],photos:[...this.photos],notes:[...this.notes],done:[...this.done],friends:[...this.friends],miles:this.miles,focus:this.focus}
 }
 note(type,title,desc='',who=null,clip=null){
   this.warnings.push({type,title,desc,who,clip})
 }
 award(id){
   if(this.done.has(id))return
   this.done.add(id)
   this.note('award',taskMap[id].award,'Завершено «'+taskMap[id].title+'»')
   if(this.focus===id)this.focus=tasks.find(t=>!this.done.has(t.id))?.id||'travel'
   if(this.done.size===tasks.length)this.note('finish','Лука, ты открыл долину!','Теперь Медный Брод знает имя каждого из своих героев.')
 }
 progress(id){
   if(id==='travel')return [this.places.size,sites.length]
   if(id==='press')return [this.done.has(id)?5:this.photos.size,5]
   if(id==='ridge')return [['mesa','sunrise','twin'].filter(k=>this.places.has(k)).length,3]
   if(id==='stations')return [['depot','post','office'].filter(k=>this.notes.has(k)).length,3]
   return [this.done.has(id)?2:this.notes.has(id)?1:0,2]
 }
 destination(id=this.focus){
   const note=this.notes
   if(id==='mail')return note.has('mail')?site.ranch:mailStop('post')
   if(id==='forge')return note.has('forge')?site.bridge:mailStop('forge')
   if(id==='water')return note.has('water')?{id:'herd',title:'Луг мустангов',x:-65,z:114,radius:17}:site.ford
   if(id==='stars')return site.camp
   if(id==='stations')return mailStop(['depot','post','office'].find(k=>!note.has(k))||'depot')
   if(id==='press'){
     const left=Object.keys(species).find(k=>!this.photos.has(k))
     return left?speciesLocations[left]:mailStop('print')
   }
   if(id==='ridge')return ['mesa','sunrise','twin'].map(k=>site[k]).find(k=>!this.places.has(k.id))||site.mesa
   return sites.find(s=>!this.places.has(s.id))||site.town
 }
 describe(id=this.focus){
   if(this.done.size===tasks.length)return 'Свободная поездка'
   const a=this.notes.has(id)
   if(id==='mail')return a?'Передай письмо Бену на ранчо':'Зайди на почту или найди Мэй'
   if(id==='water')return a?'Шагом подойди к табуну':'Изучи следы на Тихой отмели'
   if(id==='forge')return a?'Пересечь мост от края до края':'Зайди в кузницу или найди Клэя'
   if(id==='press'&&this.photos.size===4)return 'Отнеси снимки в редакцию'
   if(id==='stars'&&a)return 'Посмотри на звёзды у костра'
   if(id==='stations')return 'Телеграф · '+this.destination(id).title
   if(id==='travel'||id==='ridge')return 'Открой место · '+this.destination(id).title
   return taskMap[id].title
 }
 step(ride,world,dt,moved){
   this.miles+=moved
   const p=ride.p
   for(const s of sites){
      const radius=s.id==='town'?44:s.id==='ranch'?19:s.id==='mill'||s.id==='pines'?16:14
      if(this.places.has(s.id)||dist(p,s)>radius)continue
      this.places.add(s.id);this.last=s
      this.note('discover',s.title,s.story)
      if(s.id==='camp')this.notes.add('stars')
      if(this.places.size===sites.length)this.award('travel')
      if(this.progress('ridge')[0]===3)this.award('ridge')
   }
   if(this.notes.has('forge')&&!this.done.has('forge')){
     if(Math.abs(p.z)>3.48||Math.abs(p.x-site.bridge.x)>41||ride.p.speed<.13)this.enteredBridge=0
     else{
       const side=Math.sign(p.x-site.bridge.x)
       if(Math.abs(p.x-site.bridge.x)>32.5){
         if(this.enteredBridge===-side)this.award('forge')
         this.enteredBridge=side
       }
     }
   }
   const near=world?.near
   if(this.notes.has('water')&&!this.done.has('water')&&near?.species==='horse'&&dist(p,near)<12.6&&p.speed<2.42){
     this.hp+=dt;if(this.hp>=1.6)this.award('water')
   }else this.hp=0
 }
 call(actor,climate){
   const id=actor.id
   const first=!this.friends.has(id)
   this.friends.add(id);actor.say(climate.elapsed)
   let n=first?0:3
   if(id==='may'&&!this.notes.has('mail')){this.notes.add('mail');this.focus='mail';n=1}
   else if(id==='ben'&&this.notes.has('mail')&&!this.done.has('mail')){n=1;this.jobs.push('mail')}
   else if(id==='clay'){this.notes.add('forge');if(!this.done.has('forge'))this.focus='forge'}
   else if(id==='may'&&this.done.has('mail'))n=2
   else if(id==='ben'&&this.notes.has('water')&&!this.done.has('water'))n=2
   const lines=residentLines[actor.id]
   this.note('dialog',actor.name+' · '+actor.role,lines?lines[n]:actor.greeting,actor,lines?id+n:null)
   for(const job of this.jobs)this.award(job)
   this.jobs.length=0
 }
 context(ride,residents,clock){
   const p=ride.p,room=atHouse(p.x,p.z),npc=residents?.closest
   const inside=room?.id
   if(npc&&npc.id==='may'&&!this.notes.has('mail'))return {name:'Мэй · письмо',key:'talk',npc}
   if(npc&&npc.id==='ben'&&this.notes.has('mail')&&!this.done.has('mail'))return {name:'Передать письмо',key:'talk',npc}
   if(inside==='post'&&!this.notes.has('mail'))return {name:'Взять письмо',key:'mail'}
   if(inside==='ranch'&&this.notes.has('mail')&&!this.done.has('mail'))return {name:'Оставить письмо',key:'ranch'}
   if(inside==='forge'&&!this.notes.has('forge'))return {name:'Узнать о мосте',key:'forge'}
   if(inside==='print'&&this.photos.size===4&&!this.done.has('press'))return {name:'Отдать снимки',key:'press'}
   if(inside&&['depot','post','office'].includes(inside)&&!this.notes.has(inside))return {name:'Телеграф',key:inside}
   if(dist(p,site.ford)<17&&!this.notes.has('water'))return {name:'Изучить следы',key:'water'}
   if(dist(p,site.camp)<18)return {name:clock.night>.42?'Смотреть звёзды':'До сумерек',key:'stars'}
   if(npc)return {name:'Поговорить · '+npc.name,key:'talk',npc}
   if(!ride.mounted&&ride.nearHorse)return {name:'Погладить',key:'pet'}
   if(inside&&['hotel','ranch','cabin'].includes(inside))return {name:'До рассвета',key:'rest'}
   return null
 }
 use(c,ride,clock){
   if(!c)return
   const k=c.key
   if(k==='talk')this.call(c.npc,clock)
   else if(k==='mail'){this.focus='mail';this.notes.add(k);this.note('event','Письмо в сумке','Теперь найди Бена на ранчо Ивы.')}
   else if(k==='ranch')this.award('mail')
   else if(k==='forge'){this.focus='forge';this.notes.add(k);this.note('event','Секрет кузнеца','Проедь через весь мост. Слышишь, как меняется звук копыт?')}
   else if(k==='water'){this.focus='water';this.notes.add(k);this.note('event','Следы мустангов','Найди табун и подойди шагом. Подожди рядом пару секунд.')}
   else if(k==='stars'){
      if(clock.night>.42){this.award('stars');return 'sky'}
      clock.hour=21.12;this.note('event','Уже темнеет','Подними взгляд к звёздам.')
   }else if(k==='press')this.award(k)
   else if(['depot','post','office'].includes(k)){
     this.notes.add(k)
     this.note('event','Телеграф работает',byId[k].name+' · '+this.progress('stations').join(' / '))
     if(this.progress('stations')[0]===3)this.award('stations')
   }else if(k==='rest'){
     clock.hour=6.8;clock.day++;this.note('event','Доброе утро','Новый день в Медном Броде')
   }else if(k==='pet'){
     this.note('event','Серебро','Конь узнаёт тебя по шагам.');return 'pet'
   }
 }
 picture(key){
   if(!key)return
   this.photos.add(key)
   this.note('picture',species[key].name,'Наблюдение записано · '+this.photos.size+' / 4')
 }
}
