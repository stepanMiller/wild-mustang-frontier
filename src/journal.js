import {dist} from './core.js'
import {site,sites,bridgeAt,wet,porch,byId,ground} from './land.js'
import {species} from './animals.js'

export const tasks=[
 ['water','Наедине с табуном','Подойди шагом к дикому мустангу и опусти голову.'],
 ['press','Глаз беркута','Сними на камеру лошадь, оленя, бизона и беркута.'],
 ['stars','Ночное небо','Подойди к огню на Звёздном перевале ночью.'],
 ['bridge','Звонкие доски','Пробеги весь мост от одного берега до другого.'],
 ['gallop','Быстрее ветра','Проскачи галопом сто метров подряд.'],
 ['ridge','Верхняя тропа','Найди Орлиный склон, Красные столбы и Двух сестёр.'],
 ['race','Два яблока','Заверши скачку с Клэем от Вольного луга до мельницы.'],
 ['guest','Любопытный нос','Загляни с крыльца в три разных дома.'],
 ['map','Следопыт','Открой все места на карте долины.']
]
export const shelters=Object.fromEntries(Object.values(byId).map(a=>[a.id,{...porch(a,4.87),title:a.name,id:a.id,radius:2.515}]))
export const homeSite={id:'home',title:'Вольный луг',x:62,z:167,story:'Место, где вырос Янтарь. Здесь начинается скачка до мельницы.'}
export const places=[homeSite,...sites]
export class Journal{
 constructor(saved){
   this.data={seen:{},photos:{},medals:{},rooms:{},feet:0,...saved}
   this.meters=0;this.timer=0;this.startEdge=0
 }
 picture(key){if(species[key])this.data.photos[key]=true}
 count(item){return Object.keys(this.data[item]).length}
 step(app,dt){
   const s=app.story,p=s.p,data=this.data
   if(s.movie||s.choices)return
   const moved=p.speed*dt
   data.feet+=moved
   this.meters=p.speed>9.062?this.meters+moved:0
   this.timer-=dt
   if(this.timer>0)return
   this.timer=.186
   const award=id=>{
     if(data.medals[id])return
     data.medals[id]=true
     app.ui.toast('Открытие · '+tasks.find(t=>t[0]===id)[1],3.47)
   }
   for(const a of places){
      if(dist(a,p)>(a.id==='town'?32:19)||data.seen[a.id])continue
      data.seen[a.id]=true
      if(s.free&&!s.race)app.ui.toast(a.title)
   }
   const x=p.x
   if(bridgeAt(x,p.z,.62)){
      if(x<107&&!this.startEdge)this.startEdge=-1
      if(x>175&&!this.startEdge)this.startEdge=1
      if(x>174&&this.startEdge===-1||x<108&&this.startEdge===1)award('bridge')
   }else this.startEdge=0
   if(app.climate.night>.61&&dist(p,site.camp)<13.46)award('stars')
   const near=app.wildlife.near
   if(near?.species==='horse'&&dist(p,near)<8.618&&p.speed<1.85&&p.bow>.347)award('water')
   if(s.visit?.age>1.25)data.rooms[s.visit.house.id]=true
   if(this.count('rooms')>=3&&!s.visit)award('guest')
   if(this.count('photos')>=4)award('press')
   if(this.count('seen')===places.length)award('map')
   if(this.meters>=100)award('gallop')
   if(['twin','sunrise','mesa'].every(k=>data.seen[k]))award('ridge')
   if(s.flags.races>0)award('race')
 }
}
