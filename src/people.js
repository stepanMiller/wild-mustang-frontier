import * as T from 'three'
import {expression,perform} from './faces.js'
import {Walker} from './rig.js'
import {buildings,floorAt,atHouse} from './space.js'
import {byId,local,porch,ground,site} from './land.js'
import {smooth,mix,clamp,TAU,turn,ease,dist,sq,fract,rng} from './core.js'
import {detour,straight} from './trail.js'
import {Kit,FLAT,METAL} from './builder.js'

const skinCache=new Map()
// Retarget lower limbs and spine of four work outfits to the common walking rig.
// Hands carrying a prop remain locked to the torso. Bind in metres after GLB decoding.
function bindWorkClothes(lib,walker,key){
 const original=walker.root.getObjectByProperty('isSkinnedMesh',true)
 const rig=original.skeleton
 if(!skinCache.has(key)){
   const model=lib.models[key],mesh=model.scene.getObjectByProperty('isMesh',true)
   mesh.updateWorldMatrix(true,false)
   const geometry=mesh.geometry.clone(),pos=geometry.getAttribute('position'),normal=geometry.getAttribute('normal')
   const vertex=new T.Vector3(),nrm=new T.Vector3(),base=model.box.min.y
   const normalMatrix=new T.Matrix3().getNormalMatrix(mesh.matrixWorld)
   const s=(key==='grower'?1.727:key==='hay'?1.857:1.821)/(model.box.max.y-base)
   const count=pos.count,p=new Float32Array(3*count),n=new Float32Array(count*3)
   const joints=new Uint16Array(count*4),weights=new Float32Array(count*4)
   const slots=Object.fromEntries(rig.bones.map((b,i)=>[b.name,i]))
   const anchor=key==='hay'?.067:key==='porter'?.028:0
   let footMin=Infinity,footMax=-Infinity
   for(let i=0;i<count;i++){
     vertex.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld)
     vertex.x-=anchor;vertex.y-=base;vertex.multiplyScalar(s)
     vertex.toArray(p,i*3)
     nrm.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(n,i*3)
     if(vertex.y<.077&&Math.abs(vertex.x)<.3){
       footMin=Math.min(footMin,vertex.z);footMax=Math.max(footMax,vertex.z)
     }
   }
   const forward=Number.isFinite(footMin)?(footMin+footMax)*.5:0
   for(let i=0;i<count;i++){
     p[i*3+2]-=forward
     const x=p[i*3],y=p[i*3+1],z=p[i*3+2],label=x>0?'Left':'Right'
     let lo='Hips',hi='Hips',w=0
     if(key==='hay'&&x<-.354){
       lo='Spine';hi='Chest';w=.54
     }else if(y<1.019&&!(Math.abs(x)>.229&&y>.788)){
       if(y<.296){lo=label+'Foot';hi=label+'LowerLeg';w=smooth(.09,.281,y)}
       else if(y<.755){lo=label+'LowerLeg';hi=label+'UpperLeg';w=smooth(.403,.637,y)}
       else{lo=label+'UpperLeg';hi='Hips';w=smooth(.767,.983,y)}
     }else if(y<1.16){lo='Hips';hi='Spine';w=smooth(.982,1.154,y)}
     else if(y<1.42){lo='Spine';hi='Chest';w=smooth(1.156,1.323,y)}
     else{lo='Chest';hi='Head';w=smooth(1.415,1.568,y)}
     joints[i*4]=slots[lo];joints[i*4+1]=slots[hi]
     weights[i*4]=1-w;weights[i*4+1]=w
   }
   geometry.setAttribute('position',new T.BufferAttribute(p,3));geometry.setAttribute('normal',new T.BufferAttribute(n,3))
   geometry.setAttribute('skinIndex',new T.BufferAttribute(joints,4));geometry.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
   geometry.computeBoundingSphere()
   skinCache.set(key,{geometry,material:mesh.material})
 }
 const {geometry,material}=skinCache.get(key)
 const obj=new T.SkinnedMesh(geometry,material)
 walker.root.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(rig.bones)
 obj.bind(skeleton,new T.Matrix4())
 obj.castShadow=obj.receiveShadow=true
 obj.boundingSphere=new T.Sphere(new T.Vector3(0,.97,0),1.79)
 original.visible=false
 walker.root.add(obj)
 return obj
}
const citizenData=[
 ['may','Мэй','Начальница почты','rancher','post','read',0xffdeb3,'Почту с ранчо приносят по утрам.'],
 ['clay','Клэй','Кузнец','rider','forge','hammer',0x9dacc4,'У моста доски гулкие. Каждое копыто слышно с другого берега.'],
 ['abby','Эбби','Хозяйка лавки','grower','store','work',0xffffff,'Если двигаться вдоль реки на юг, увидишь тихую отмель.'],
 ['finn','Финн','Гостиничный портье','porter','hotel','work',0xffffff,'У нас свободно наверху. С балкона видно весь Медный Брод.'],
 ['isaac','Айзек','Смотритель станции','foreman','depot','look',0xffffff,'Паровоз стоит у депо. Сосны за переправой видны из его кабины.'],
 ['ed','Эд','Землемер','rider','office','read',0xd3c3a3,'Красные столбы лучше всего видны с тропы к западу от ранчо.'],
 ['lucy','Люси','Репортёр','rancher','print','read',0xbabae1,'Поймай в объектив дикий табун. Для первой полосы этого вполне хватит!'],
 ['ann','Энн','Доктор','grower','doctor','work',0xecdcca,'В полдень лошади ищут тень под старыми деревьями.'],
 ['sam','Сэм','Шорник','foreman','saddles','work',0xd3e3dd,'В нашу мастерскую заходят путники с обоих берегов.'],
 ['ben','Бен','Хозяин ранчо','hay','ranch','look',0xffffff,'От почты до ранчо путь немалый. За загонами живут дикие лошади.'],
 ['jo','Джо','Лесничая','rancher','cabin','look',0x89a48c,'Олени выходят к ручью в сумерках. Подходи к ним тихо.'],
 ['leo','Лео','Мельник','hay','mill','look',0xe0ceaf,'Ветер повернул к востоку. Там за холмом пасутся бизоны.']
]
const place=(x,z)=>({x,z})
const entrance=(a,extra=0)=>local(a,0,a.hd+3.992+extra)
function inside(a){
 const u=a.id==='forge'?-1.15:a.id==='hotel'?1.315:a.stories===2?.74:.09
 const v=a.id==='forge'?.533:a.id==='hotel'?-.389:1.029
 return local(a,u,v)
}
function onStreet(a){
 if(a.id==='depot')return place(-45,.47)
 if(a.id==='ranch')return place(-221,172)
 if(a.id==='cabin')return place(356,-329)
 if(a.id==='mill')return place(389,305)
 return place(a.face===1?-3.31:3.31,a.z)
}
export class Resident{
 constructor(lib,scene,surf,info,index,space,clock){
   const [id,name,role,skin,home,activity,tint,greeting]=info
   this.space=space;this.scene=scene
   Object.assign(this,{id,name,role,home,skin,activity,greeting,index})
   const custom=skin!=='rider'&&skin!=='rancher'
   const rig=new Walker(lib,custom?(skin==='grower'?'rancher':'rider'):skin,custom?null:tint)
   if(custom){
     const obj=bindWorkClothes(lib,rig,skin)
     if(tint!==0xffffff){obj.material=obj.material.clone();obj.material.color.set(tint)}
   }
   expression(rig,id,skin,custom?rig.root.children.find(o=>o.isSkinnedMesh&&o.visible):null)
   this.rig=rig;this.node=rig.wrap
   this.node.name=name
   const a=byId[home];this.lot=a
   this.scale=.966+(index*17%11)*.008
   this.node.scale.setScalar(this.scale)
   this.shadow=surf.shadowSpot(scene,0,0,0,.967,1.179,.667)
   scene.add(this.node)
   this.action='';this.phase=index*.739;this.dir=a.face*Math.PI/2
   this.speed=0;this.timer=0;this.wait=0;this.gesture=0;this.lastVoice=-1e3;this.path=[]
   this.jammed=0;this.time=0;this.lastSchedule=null
   this.house=inside(a);this.porch=local(a,0,a.hd+1.197)
   this.street=onStreet(a)
   this.door=entrance(a)
   this.remote=['ranch','cabin','mill'].includes(home)
   this.heading=this.dir;this.schedule(clock,true)
   if(activity==='hammer'){
     const b=new Kit()
     b.box(0,-.044,.108,.036,.039,.392,0x8e6043)
     b.box(0,-.046,.292,.156,.088,.087,0x464039,METAL)
     this.tool=b.finish(surf,rig.bones.RightHand)
   }
 }
 routeFor(hour){
   const a=this.lot
   const f=(hour+(this.index%5)*.143)%24
   const near=this.remote
   // At noon Clay checks the creaking step. In the afternoon Isaac
   // brings the mail from the depot and May waits under the porch.
   if(this.id==='clay'&&hour>=11.72&&hour<13.73)return ['repairs',place(-5.27,17.53)]
   if(this.id==='may'&&hour>=11.72&&hour<13.73)return ['open',this.porch]
   if(this.id==='isaac'&&hour>=16.12&&hour<18.38)return ['mail',place(-5.45,19.18)]
   if(f<5.85||f>=21.15)return ['home',this.house]
   if(f<7.68)return ['open',this.porch]
   if(f<11.77)return ['work',this.house]
   if(f<13.85)return ['noon',this.street]
   if(f<16.12)return ['work',this.house]
   if(f<18.55){
     if(near)return ['visit',this.street]
     if(this.id==='may')return ['open',this.porch]
     if(this.id==='isaac')return ['visit',place(-29,1.299)]
     const z=a.z+(this.index%2?7.36:-8.76)
     return ['visit',place(this.street.x+.173*(this.index%3),clamp(z,-39,39))]
   }
   if(f<20.6)return ['open',this.porch]
   return ['home',this.house]
 }
 schedule(hour,instant=false){
   const [job,goal]=this.routeFor(hour)
   if(job===this.lastSchedule&&!instant)return
   const a=this.lot
   const path=[this.house,local(a,0,a.hd-1.14),this.porch,this.door,this.street]
   const errands={
      repairs:[place(-3.09,1.673),place(-4.211,15.14),place(-5.27,17.53)],
      mail:[place(-16.4,1.41),place(-3.16,1.274),place(-3.717,16.863),place(-5.45,19.18)]
   }
   if(job==='visit')path.push(goal)
   if(errands[job])path.push(...errands[job])
   const end=job==='home'||job==='work'?0:job==='open'?2:job==='noon'?4:path.length-1
   if(errands[this.lastSchedule]&&!errands[job])path.push(...errands[this.lastSchedule])
   if(instant){
     this.x=goal.x;this.z=goal.z;this.y=floorAt(this.x,this.z,a.y)
     this.path=[];this.wait=0
   }else{
     let close=0
     for(let i=1;i<path.length;i++)if(dist(this,path[i])<dist(this,path[close]))close=i
     this.path=close<=end?path.slice(close,end+1):path.slice(end,close+1).reverse()
     this.wait=this.index*.291
   }
   this.lastSchedule=job
 }
 say(t){
   this.gesture=3.969;this.lastVoice=t
 }
 step(dt,clock,p,all){
   this.time+=dt;this.wait-=dt;this.gesture=Math.max(0,this.gesture-dt)
   const role=this.scenePart
   if(role){
     this.directed=true
     this.x=role.x;this.z=role.z;this.y=role.y;this.heading=role.heading;this.speed=role.speed
     const d=dist(this,p)
     this.node.visible=!role.riding&&d<127;this.shadow.visible=!role.riding&&d<39
     if(!this.node.visible)return
     this.node.position.set(this.x,this.y,this.z);this.node.rotation.y=this.heading
     this.shadow.position.set(this.x,this.y+.012,this.z)
     this.action=role.task||''
     if(this.tool)this.tool.visible=this.action==='hammer'
     this.rig.animate(dt,role.speed,this.time+this.phase,this.action,0)
     perform(this.rig,this.time+this.phase,role.mouth||0,role.mood||'',role.look||0,role.nod||0)
     return
   }
   const reset=this.directed
   this.directed=false
   this.schedule(clock.hour,reset)
   const d=dist(this,p),near=d<75
   const active=d<132
   this.node.visible=active
   this.shadow.visible=d<42
   const close=d<3.56&&Math.abs(this.y-p.y)<2
   let target=this.path[0]
   while(target&&dist(this,target)<.207){this.path.shift();target=this.path[0]}
   let h=this.dir,rate=0
   if(this.conversation){
     h=this.conversation.yaw
   }else if(close||this.gesture>0){
     h=Math.atan2(p.x-this.x,p.z-this.z)
     if(close&&clock.elapsed-this.lastVoice>39&&p.speed<4.1)this.say(clock.elapsed)
   }else if(target&&this.wait<=0){
     h=Math.atan2(target.x-this.x,target.z-this.z);rate=1.16+(this.index%5)*.092
     const cs=Math.cos(h),sn=Math.sin(h)
     for(const other of all){
       if(other===this||other.index>this.index||sq(other.x-this.x,other.z-this.z)>1.22)continue
       if((other.x-this.x)*sn+(other.z-this.z)*cs>0)h+=.46
     }
   }else if(this.lastSchedule==='mail'||this.lastSchedule==='repairs')h=-Math.PI/2
   else if(this.lastSchedule==='work')h+=Math.PI
   else if(this.lastSchedule==='home')h+=Math.sin(this.index)+Math.PI*.83
   else h+=Math.sin(clock.elapsed*.487+this.phase)*.393
   this.heading+=turn(this.heading,h)*(1-Math.exp(-dt*5.1))
   const speed=ease(this.speed,rate,6.8,dt)
   const next=this.space.solve({x:this.x+Math.sin(h)*speed*dt,z:this.z+Math.cos(h)*speed*dt},this.y,false,.253)
   const moved=dist(next,this)
   this.x=next.x;this.z=next.z;this.y=next.y;this.speed=speed
   if(rate>.1&&moved<dt*.24)this.jammed+=dt
   else this.jammed=0
   if(this.jammed>1&&target){
     const path=detour(this.space,this,target,false)
     this.jammed=0
     if(path.length&&this.path.length<12)this.path.unshift(...path)
   }
   if(!active)return
   this.node.position.set(this.x,this.y,this.z);this.node.rotation.y=this.heading
   this.shadow.position.set(this.x,this.y+.014,this.z)
   this.action=rate>.05?'walk':this.lastSchedule==='work'&&!close&&!this.conversation&&this.gesture<=0?this.activity:'idle'
   if(this.tool)this.tool.visible=this.action==='hammer'
   this.timer+=dt
   if(this.timer>(near?.026:.103)||dt===0){
     this.rig.animate(this.timer,this.speed,this.time+this.phase,this.action,this.gesture>0?1-this.gesture/3.969:0)
     perform(this.rig,this.time+this.phase,this.mouth||0,this.mood||'',this.look||0,this.nod||0)
     this.timer=0
   }
 }
}
export class Residents{
 constructor(lib,scene,surf,space,clock){
   this.all=citizenData.map((info,i)=>new Resident(lib,scene,surf,info,i,space,clock.hour))
   this.closest=null;this.last=clock.hour
 }
 step(dt,climate,p){
   let min=3.28
   this.closest=null
   for(const c of this.all){
     if(Math.abs(climate.hour-this.last)>1.7)c.schedule(climate.hour,true)
     c.step(dt,climate,p,this.all)
     const near=dist(c,p)
     if(near<min&&Math.abs(c.y-p.y)<1.62&&atHouse(c.x,c.z)===atHouse(p.x,p.z)){
       min=near;this.closest=c
     }
   }
   this.last=climate.hour
 }
}
