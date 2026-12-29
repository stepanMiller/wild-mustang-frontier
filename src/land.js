import {clamp,noise,smooth,mix,makePath,pathDistance,sq} from './core.js'

// World convention: a metre per unit, north is -Z. The prairie is closed by a belt of high ridges.
export const BORDER=1152
export const WATER=-2.85
export const YEAR=1887
export const START={x:62,z:167,heading:1.008}
export const FORT={x:-149,z:-114}
export const CAMP={x:51,z:-114}
export const PLATFORM={x:-59.32,z:-21}
export const PASTURE={x:-79,z:30}
export const river=z=>141+27*Math.sin(z*.011)+15*Math.sin(z*.026)+4*Math.sin(z*.057)
export const riverWidth=z=>11+3.5*Math.cos(z*.02)+4.8*smooth(-1,1,noise(43,z*.017))+22*(1-smooth(15,130,Math.abs(z+322)))
export const creek=x=>-220-100*Math.sin((x-160)*.004)+22*Math.sin(x*.024)+4*Math.sin(x*.08)
export const creekWidth=x=>5.3+2.4*Math.sin(x*.023)
export const shore=(x,z)=>Math.min(Math.abs(x-river(z))-riverWidth(z),x>136?Math.abs(z-creek(x))-creekWidth(x):1e4)
export const bridge={x:river(0),z:0,span:36,width:3.55,deck:-.54}
export const bridgeAt=(x,z,margin=0)=>Math.abs(z)<bridge.width+margin&&Math.abs(x-bridge.x)<=bridge.span+margin
export const bridgeLevel=x=>bridge.deck+.65*(1-clamp(Math.abs(x-bridge.x)/bridge.span)**2)
export const addresses=[
 // local X axis along facade, front points to +local Z
 {id:'post',x:-14,z:18.5,face:1,w:10.6,d:9.4,stories:1,title:'POST  OFFICE',name:'Почта',tag:'U.S. MAIL',paint:0x9f4835,trim:0xf0daaa},
 {id:'hotel',x:-15,z:33,face:1,w:14,d:11.4,stories:2,title:'GRAND  HOTEL',name:'Гостиница',tag:'ROOMS   •   BATHS',paint:0xf0c886,trim:0x594335,balcony:true},
 {id:'forge',x:-15,z:-17,face:1,w:11.5,d:10,stories:1,title:'BLACKSMITH',name:'Кузница',tag:'HORSES  SHOD',paint:0x735443,trim:0xe4bd80},
 {id:'office',x:-14,z:-31,face:1,w:10,d:9.2,stories:2,title:'LAND  OFFICE',name:'Землемер',tag:'MAPS  &  CLAIMS',paint:0x597477,trim:0xe7ce9e},
 {id:'store',x:15,z:17.5,face:-1,w:13.8,d:11.2,stories:2,title:'GENERAL  STORE',name:'Лавка',tag:'FLOUR    •    COFFEE',paint:0x658279,trim:0xe6cfaa,balcony:true},
 {id:'saddles',x:14.5,z:33,face:-1,w:10,d:9.5,stories:1,title:'SADDLERY',name:'Шорная мастерская',tag:'BOOTS  &  SPURS',paint:0xbb843f,trim:0xf3d6a2},
 {id:'doctor',x:14,z:-15.2,face:-1,w:9.4,d:9,stories:1,title:'DOCTOR',name:'Доктор',tag:'DR. E. BELL',paint:0xe0d4af,trim:0x436567},
 {id:'print',x:14,z:-29.6,face:-1,w:12.2,d:9,stories:2,title:'THE  GAZETTE',name:'Редакция',tag:'COPPER  BEND',paint:0x92553d,trim:0xf2d8ac},
 {id:'depot',x:-46,z:-12,face:0,w:19,d:8.8,stories:1,title:'COPPER  BEND',name:'Станция',tag:'PACIFIC  EXPRESS',paint:0xb3623d,trim:0xe8d098},
 {id:'ranch',x:-227,z:158,face:0,w:12.2,d:10,stories:1,title:'WILLOW  RANCH',name:'Ранчо Ивы',tag:'EST.  1865',paint:0xc2af87,trim:0x704030},
 {id:'cabin',x:355,z:-341,face:0,w:9,d:8,stories:1,title:'PINE  LODGE',name:'Лесной дом',tag:'RANGERS',paint:0x765038,trim:0xcaa87b},
 {id:'mill',x:402,z:305,face:-1,w:11,d:10,stories:1,title:'SILVER  MILL',name:'Мельница',tag:'GRAIN',paint:0x925345,trim:0xeaca8a}
]
export const byId=Object.fromEntries(addresses.map(a=>[a.id,a]))
export function local(a,u,v){
 return {x:a.x+(a.face?v*a.face:u),z:a.z+(a.face?-u*a.face:v)}
}
export function relative(a,x,z){
 return {u:a.face?-(z-a.z)*a.face:x-a.x,v:a.face?(x-a.x)*a.face:z-a.z}
}
export const porch=(a,dist=3.5)=>local(a,0,a.d*.5+dist)
export const sites=[
 ['town','Медный Брод',0,3,'Вдоль улицы пахнет кедровой стружкой. На станции разбирают мешки с письмами.'],
 ['bridge','Мост паромщика',141,0,'Прежде путники переправлялись здесь на плоту. У перил ещё видны старые причальные кольца.'],
 ['ranch','Ранчо Ивы',-222,173,'Здешних скакунов узнают по клейму в виде веточки ивы.'],
 ['ford','Тихая отмель',river(209),209,'Самое мелкое место на реке. К сумеркам здесь встречаются косули.'],
 ['mill','Серебряная мельница',385,305,'Крылья мельницы поворачиваются навстречу ветру с равнины.'],
 ['lake','Зеркальная заводь',river(-322)-47,-322,'В тихой воде можно увидеть сразу два неба.'],
 ['pines','Сосновый приют',355,-328,'На крыльце лежит книга путников. Среди записей много рисунков птиц.'],
 ['mesa','Красные столбы',-395,-197,'Дожди и ветер выточили в песчанике башни и узкие арки.'],
 ['sunrise','Орлиный склон',-556,411,'На каменном уступе над равниной гнездятся беркуты.'],
 ['meadow','Долина бизонов',560,133,'Бизоны протоптали в траве целую сеть троп. Отсюда удобно наблюдать за ними издалека.'],
 ['grove','Золотая роща',-81,-475,'Осенью листья здесь шелестят даже в самый тихий день.'],
 ['camp','Звёздный перевал',-415,-639,'Седловина между двух вершин. Ночью здесь видно полосу Млечного Пути.'],
 ['twin','Две сестры',736,-508,'Ручей разделяет два каменных утёса. К северу начинается горная гряда.'],
 ['spring','Дальняя излучина',river(696)-27,696,'В этой излучине на рассвете играют золотые блики.'],
 ['fort','Форт Рыжий Камень',-145,-117,'Дважды в день солдаты выводят лошадей на плац. Сюда ведёт широкая дорога через железнодорожный переезд.'],
 ['campfire','Стоянка у ив',46,-110,'Здесь остановилась семья Норы. Её тётя Роза привезла в город починенные сёдла и упряжь.'],
 ['depot','Станция Медного Брода',-49,.4,'Отсюда уходят поезда с почтой. У переезда стоит сигнальный колокол.'],
 ['works','Укладка пути',-77,10,'За путями делают насыпь. Пока идёт работа, поезд пропускают по сигналу.'],
 ['prairie','Южная прерия',-362,728,'Мустанги любят здешнюю высокую траву. Если двигаться шагом, они подпускают ближе.']
].map(([id,title,x,z,story])=>({id,title,x,z,story}))
export const site=Object.fromEntries(sites.map(s=>[s.id,s]))
export const trails=[
 makePath([[-132,7],[-125,-43],[-123,-70],[-120,-101],[-122,-114],[-145,-117]],2.65),
 makePath([[-145,-117],[-122,-114],[-103,-114],[-77,-114],[-59.32,-114],[-21,-114],[19,-114],[46,-110],[68,-105],[85,-91]],2.79),
 makePath([[-21,-114],[-23,-136]],2.4),
 makePath([[-7,-86],[-21,-114]],2.46),
 makePath([[-64,0],[-77,10],[-110,20]],2.38),
 makePath([[0,45],[1,76],[12,111],[34,144],[61,166],[92,198],[120,209],[161,209],[212,218],[271,255],[353,291],[385,305],[478,355],[558,412],[642,504],[770,510],[1030,727]],2.55),
 makePath([[0,-40],[-7,-86],[-23,-136],[-41,-166],[-67,-208],[-64,-266],[-88,-357],[-81,-475],[-179,-479],[-235,-553],[-334,-581],[-415,-639],[-542,-784],[-728,-800]],2.3),
 makePath([[-64,0],[-49,0],[0,0],[80,0],[201,0],[255,-19],[337,-1],[404,67],[454,91],[560,133],[648,126],[763,16],[1007,-4]],2.85),
 makePath([[-64,0],[-99,10],[-110,20],[-137,84],[-169,155],[-179,159],[-184,159],[-185,172],[-222,173],[-224,188],[-283,191],[-350,257],[-416,364],[-556,411],[-694,420],[-835,503]],2.5),
 makePath([[-206,166],[-171,93],[-132,7],[-182,-75],[-259,-124],[-348,-163],[-395,-197],[-437,-282],[-391,-372],[-239,-421],[-81,-475]],1.9),
 makePath([[255,-19],[267,-76],[314,-125],[310,-215],[342,-247],[355,-328],[315,-379],[226,-431],[202,-515],[100,-560],[-81,-475]],2.05),
 makePath([[355,-328],[470,-357],[546,-394],[655,-500],[736,-508],[815,-678]],2),
 makePath([[-41,-166],[10,-210],[23,-261],[site.lake.x,-322],[-23,-396],[-81,-475]],1.7),
 makePath([[12,111],[-28,149],[-110,185],[-182,191],[-224,188]],2.1),
 makePath([[-224,188],[-179,258],[-186,345],[-261,502],[-271,647],[-362,728],[-490,847]],2),
 makePath([[-362,728],[-241,745],[-61,682],[site.spring.x,696],[70,588],[66,440],[87,319],[92,198]],1.7)
]
const cells=new Map()
for(const trail of trails){
 for(const s of trail.lines){
   for(let i=Math.floor(s.a/48);i<=Math.floor(s.b/48);i++)for(let j=Math.floor(s.c/48);j<=Math.floor(s.d/48);j++){
     const k=i+j*4096
     if(!cells.has(k))cells.set(k,[])
     cells.get(k).push({width:trail.width,lines:[s]})
   }
 }
}
export function dirt(x,z){
 let value=Math.min(Math.max(Math.abs(z)-46,Math.abs(x)-8.9),Math.max(Math.abs(x)-56,Math.abs(z)-5.2))
 if(Math.abs(z)<144)value=Math.min(value,Math.abs(x-PLATFORM.x)-1.663)
 const lines=cells.get(Math.floor(x/48)+4096*Math.floor(z/48))
 if(lines)for(let i=0;i<lines.length;i++)value=Math.min(value,pathDistance(x,z,lines[i])-lines[i].width)
 return value
}
export const townArea=(x,z,pad=0)=>x>-64-pad&&x<43+pad&&Math.abs(z)<57+pad
export function reserved(x,z,pad=0){
 if(townArea(x,z,pad))return true
 if(Math.abs(x-site.camp.x)<10+pad&&Math.abs(z-site.camp.z)<10+pad)return true
 if(Math.abs(x-FORT.x)<46+pad&&Math.abs(z-FORT.z)<39+pad)return true
 if(Math.abs(x-CAMP.x)<17+pad&&Math.abs(z-CAMP.z)<16+pad)return true
 if(Math.abs(x-PLATFORM.x)<5.4+pad&&Math.abs(z)<299)return true
 if(Math.abs(x-PASTURE.x)<14+pad&&Math.abs(z-PASTURE.z)<18+pad)return true
 if(Math.abs(x+27)<96+pad&&Math.abs(z+114)<6+pad)return true
 return (Math.abs(x+227)<50+pad&&Math.abs(z-158)<30+pad)||
   (Math.abs(x-355)<15+pad&&Math.abs(z+341)<15+pad)||
   (Math.abs(x-402)<26+pad&&Math.abs(z-305)<24+pad)||
   (Math.abs(x-bridge.x)<bridge.span+pad+6&&Math.abs(z)<5+pad)
}
export const columnFields=[[-358,-250,48,54,56],[-456,-201,36,43,68],[-500,-258,42,35,53],[-380,-317,44,49,65],
 [-244,-310,62,46,49],[-610,335,67,57,63],[-612,482,85,53,68],[793,-466,70,43,95],[695,-557,50,35,75],
 [204,503,82,39,36],[-321,470,42,74,32],[-144,-746,122,80,99]]
function baseHeight(x,z){
 const r=Math.sqrt(x*x+z*z)
 const wave=noise(x*.003+7,z*.003-4)*.58+noise(x*.007+34,z*.007)*.32+noise(x*.016,z*.016)*.17
 let h=(4+wave*21+noise(x*.037,z*.037)*.73+noise(x*.1,z*.1)*.16)*smooth(34,177,r)
 h+=smooth(188,979,r)*(14+66*wave+34*noise(14+x*.0016,26+z*.0016))
 h=Math.max(-1.1,h)
 const west=smooth(70,250,-x)
 let rising=0
 if(x<25||x>160){
   for(let i=0;i<columnFields.length;i++){
     const f=columnFields[i],dx=Math.abs(x-f[0]),dz=Math.abs(z-f[1])
     if(dx>f[2]*1.65||dz>f[3]*1.65)continue
     const rock=noise(x*.058,z*.058),tooth=noise(x*.178,z*.178)
     const s=Math.pow((dx/f[2])**3.38+(dz/f[3])**3.38,1/3.38)+rock*.107+tooth*.041
     // Sandstone breaks on shelves. The lip is harder than the talus below.
     const cap=(1-smooth(.22,.53,s))*(.121+rock*.051+tooth*.029)
     const strata=.187*(1-smooth(.486,1.46,s))+.209*(1-smooth(.712,.975,s))+.157*(1-smooth(.625,.692,s))+.34*(1-smooth(.435,.589,s))
     rising=Math.max(rising,f[4]*(cap+strata))
   }
 }
 h+=rising+west*6*smooth(100,580,-x)
 const rim=smooth(670,1470,r)
 const foothills=1-Math.abs(noise(x*.004,z*.004+27)+noise(x*.009+8,z*.009)*.31+noise(x*.018,z*.018+4)*.14)
 h+=rim*(39+foothills*98+47*noise(90+x*.002,z*.002))
 return h
}
const farms=[[FORT.x,FORT.z,46,39],[CAMP.x,CAMP.z,17,14],[-227,158,52,32],[355,-341,17,17],[402,305,30,28],[site.camp.x,site.camp.z,9,9]]
for(const p of farms)p[4]=baseHeight(p[0],p[1])
export function height(x,z){
 if(Math.abs(x)<24&&Math.abs(z)<49)return 0
 const edge=Math.max(-x-67,x-44,Math.abs(z)-59)
 const rheight=baseHeight(x,z)
 let h=rheight*smooth(0,40,edge)
 for(const [cx,cz,dx,dz,v] of farms){
   if(Math.abs(x-cx)<dx+40&&Math.abs(z-cz)<dz+40)h=mix(v,h,smooth(0,38,Math.max(Math.abs(x-cx)-dx,Math.abs(z-cz)-dz)))
 }
 // Ballast forms a gentle grade. Keep the main street level at the crossing.
 const rail=Math.abs(x-PLATFORM.x)
 if(rail<23&&Math.abs(z)<332){
   const level=z<0?.056*Math.max(0,-z-62):-.006*Math.max(0,z-60)
   h=mix(level,h,Math.max(smooth(5,23,rail),smooth(292,332,Math.abs(z))))
 }
 // Finish the full nine metre blend. An early cut at x=-95 left a
 // half-metre step across the westbound trail beside the pens.
 if(x>-98&&x<-60&&z>5&&z<55)h*=smooth(0,9,Math.max(Math.abs(x+79)-10,Math.abs(z-30)-16))
 const wash=Math.abs(x+1.4*Math.sin(z*.28)+6.1)
 if(wash<12&&Math.abs(z+114)<44)h-=.817*(1-smooth(1.18,11,wash))*(1-smooth(21,44,Math.abs(z+114)))
 const bank=shore(x,z)
 if(bank<122){
   const ford=1-smooth(5,18,Math.abs(z-209))
   const shallow=1-smooth(0,8,-bank)
   const water=bank>0?WATER+Math.min(bank*.26,2.35)+noise(x*.28,z*.28)*.15*smooth(0,4,bank):WATER-(.19*shallow+mix(1.63,.29,ford)*(1-shallow))
   if(bank<=0)return water
   const reach=clamp(22+h*.76,22,92)
   h=mix(water,h,smooth(2,reach,bank))
 }
 const embank=Math.max(Math.abs(x-bridge.x)-bridge.span,Math.abs(z)-bridge.width)
 if(embank<42&&Math.abs(x-bridge.x)>bridge.span-9){
   const end=Math.abs(x-bridge.x)-bridge.span
   h=mix(h,bridge.deck-.08,(1-smooth(.1,39,embank))*smooth(-9,-1,end))
 }
 return h
}
export function ground(x,z){return bridgeAt(x,z)?bridgeLevel(x):height(x,z)}
export const wet=(x,z)=>Math.max(0,WATER-ground(x,z))
export function forest(x,z){
 const bank=shore(x,z)
 const ridge=smooth(185,416,-z)*.87+smooth(230,612,x)*.51+smooth(140,440,Math.abs(z))*.28
 return clamp(ridge+noise(x*.008,z*.008)*.45+noise(x*.027,z*.027)*.17+.14*(1-smooth(4,24,bank)))
}
export function slopes(x,z,r=1){
 return [(height(x+r,z)-height(x-r,z))/(2*r),(height(x,z+r)-height(x,z-r))/(2*r)]
}
export const pads=farms
