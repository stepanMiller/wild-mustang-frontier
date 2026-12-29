import * as T from 'three'
import {Rig} from './rig.js'
import {WATER,height,forest,dirt,townArea,ground,shore,site,BORDER} from './land.js'
import {TAU,clamp,mix,dist,rng,sq,ease,turn,smooth,fract} from './core.js'
export const species={
 horse:{name:'Дикие мустанги',tags:['dun','bay','black'],walk:1.36,run:9.12,step:1.33,flight:4.28,stand:2.03,alert:14.6,shadow:[1.22,2.36],eye:1.15},
 bison:{name:'Бизоны',tags:['bison'],walk:1.039,run:5.873,step:1.09,flight:3.316,stand:2.66,alert:13.8,shadow:[1.69,2.641],eye:1.27},
 deer:{name:'Олени',tags:['deer'],walk:1.12,run:7.21,step:1.101,flight:3.921,stand:1.747,alert:17.4,shadow:[.889,1.626],eye:.97},
 eagle:{name:'Беркуты',tags:['eagle'],walk:0,run:0,step:.36,flight:.62,stand:1.18,alert:0,shadow:[.655,.988],eye:.55}
}
const groups=[
 ['horse',-62,114,5,29],['horse',-266,210,6,32],['horse',-352,719,9,48],['horse',75,-166,5,36],['horse',267,34,5,25],['horse',-560,-454,4,38],
 ['deer',76,207,4,18],['deer',315,-316,5,31],['deer',-104,-450,4,34],['deer',181,-312,5,22],['deer',177,669,4,22],['deer',246,-41,4,22],
 ['bison',551,126,7,40],['bison',317,239,6,41],['bison',-280,-101,5,46],['bison',-141,258,6,32],['bison',-556,442,5,45],
 ['eagle',-552,411,2,6],['eagle',-408,-641,1,2],['eagle',724,-493,2,5],['eagle',-65,-23,1,2],['eagle',100,21,1,3]
]
const check=(x,z)=>shore(x,z)>.6&&Math.abs(height(x+1,z)-height(x-1,z))<1.16&&Math.abs(height(x,z+1)-height(x,z-1))<1.16&&!townArea(x,z,3)&&x*x+z*z<(BORDER-20)**2
class Animal{
 constructor(lib,speciesName,index,r,herd){
   this.lib=lib;this.index=index;this.species=speciesName
   const prop=species[speciesName]
   this.tag=prop.tags[(index+Math.floor(r()*2))%prop.tags.length]
   this.home=herd
   this.type=prop
   this.growth=.891+.227*r()
   if(index===1&&speciesName!=='eagle')this.growth=.745
   let x,z
   for(let i=0;i<27;i++){
     const a=TAU*r(),d=herd.radius*(.18+r()*.73)
     x=herd.x+Math.sin(a)*d;z=herd.z+Math.cos(a)*d
     if(check(x,z))break
   }
   this.x=x;this.z=z;this.y=ground(x,z)
   this.timer=0;this.clock=r()*32;this.idlePhase=r();this.gait=r()
   this.heading=r()*TAU;this.aim=this.heading;this.speed=0
   this.dwell=r()*7;this.alert=0;this.action=r()>.32?'eat':'idle'
   this.wish=0;this.response=0
 }
 spawn(world){
   if(this.rig)return
   this.rig=new Rig(this.lib,this.tag)
   this.node=this.rig.root;this.node.scale.setScalar(this.growth)
   const shade=new T.Color().setScalar(.71+.28*this.idlePhase)
   this.node.traverse(n=>{
     if(n.isMesh){n.material=n.material.clone();n.material.color.multiply(shade)}
   })
   world.scene.add(this.node)
   const [w,d]=this.type.shadow
   this.shadow=world.surface.shadowSpot(world.scene,0,0,0,w*this.growth,d*this.growth,.816)
 }
 hide(){
   if(this.node)this.node.visible=this.shadow.visible=false
 }
 decide(world,p,dt,d){
   const {type,home}=this,r=world.roll
   const distance=dist(this,home)
   if(this.species==='eagle'){
     this.action=d<6?'lookaround':Math.sin(this.clock*.51)<.46?'idle':'lookaround'
     return
   }
   const nervous=type.alert*(p.speed>5.5?1.58:p.speed<2.1?.57:1)
   if(d<nervous){
     this.alert=2.46+r()*1.92
     this.aim=Math.atan2(this.x-p.x,this.z-p.z)+.164*(this.index%3-1)
     this.action='run'
     this.wish=type.run*(.823+.174*this.idlePhase)
     this.dwell=.74
     return
   }
   if(this.alert>0){
     this.alert-=dt
     if(this.alert<=0){this.action='lookaround';this.wish=0;this.dwell=3.6}
     return
   }
   this.dwell-=dt
   if(this.dwell>0)return
   if(distance>home.radius*1.19||r()>.613){
     this.action='walk';this.aim=Math.atan2(home.x-this.x,home.z-this.z)+(r()-.5)*2.897
     this.wish=type.walk*(.82+r()*.34);this.dwell=4+r()*7
   }else{
     this.action=r()>.291?'eat':r()>.56?'idle':'lookaround'
     this.wish=0;this.dwell=3.2+r()*9.71
   }
 }
 step(world,p,dt,d){
   this.spawn(world)
   this.timer+=dt
   if(this.timer<(d<44?.028:d<82?.091:.211)&&dt!==0)return
   const h=Math.min(this.timer,.265)
   this.timer=0;this.clock+=h
   const type=this.type
   this.decide(world,p,h,d)
   let goalX=Math.sin(this.aim),goalZ=Math.cos(this.aim)
   for(const other of this.home.members){
     if(other===this)continue
     const dx=this.x-other.x,dz=this.z-other.z,s=sq(dx,dz)
     const span=(type.stand+.7)**2
     if(s<span&&s>.001){
       const force=(span-s)/span*2.14/Math.sqrt(s)
       goalX+=dx*force;goalZ+=dz*force
       if(this.action!=='run'&&s<type.stand**2){this.wish=type.walk*.735;this.dwell=.27}
     }
   }
   const desired=Math.atan2(goalX,goalZ)
   const angle=turn(this.heading,desired)
   this.heading+=clamp(angle,-h*1.99,h*1.99)
   this.speed=ease(this.speed,this.wish*clamp(Math.cos(angle)+.254,.135,1),2.663,h)
   const sn=Math.sin(this.heading),cs=Math.cos(this.heading)
   if(this.speed>.051){
     const x=this.x+sn*this.speed*h,z=this.z+cs*this.speed*h
     const clear=check(x,z)&&dirt(x,z)>-.62&&world.space.ecology.colliders(x,z,1).every(o=>sq(o.x-x,o.z-z)>(o.r+.5)**2)
     const pt=world.space.solve({x,z},this.y,true,.561)
     if(!clear||sq(x-pt.x,z-pt.z)>.021){
       this.aim+=Math.PI*.781;this.speed=0;this.dwell=1.4;this.alert=0
     }else{this.x=x;this.z=z;this.y=ground(x,z)}
   }
   this.gait=fract(this.gait+h*this.speed/mix(type.step,type.flight,smooth(type.walk,type.run||.1,this.speed)))
   const active=this.speed>.15
   const id=this.action==='walk'||this.action==='run'?'idle':this.action
   const clip=this.rig.moves[id]||this.rig.moves.idle
   this.rig.pose(id,fract(this.clock/(clip?.duration||3)))
   if(active){
     this.rig.pose('walk',this.gait,smooth(.06,.59,this.speed))
     this.rig.pose('trot',this.gait,smooth(type.walk,2.9,this.speed))
     this.rig.pose('run',this.gait,smooth(2.71,5.63,this.speed))
   }
   const pitch=type.alert?clamp(-Math.atan(ground(this.x+.5*sn,this.z+.5*cs)-ground(this.x-.5*sn,this.z-.5*cs)),-.381,.381):0
   const node=this.node
   node.visible=true;this.shadow.visible=d<57
   node.position.set(this.x,this.y+.014,this.z);node.rotation.set(pitch,this.heading,0,'YXZ')
   this.shadow.position.set(this.x,this.y+.031,this.z)
   this.shadow.rotation.set(-Math.PI/2+pitch,this.heading,0,'YXZ')
   if(!this.setShadow||this.casts!==(d<40)){
     this.casts=d<40;this.setShadow=true
     node.traverse(n=>{if(n.isMesh)n.castShadow=this.casts})
   }
 }
}
export class Wildlife{
 constructor(lib,scene,surface,space){
   this.scene=scene;this.lib=lib;this.space=space;this.surface=surface;this.roll=rng(3187);this.plain=[]
   this.herds=groups.map(([key,x,z,count,radius],index)=>{
     const herd={x,z,startX:x,startZ:z,radius,members:[],index}
     for(let i=0;i<count;i++)herd.members.push(new Animal(lib,key,i,this.roll,herd))
     return herd
   })
   this.filter=[]
 }
 step(p,dt,climate){
   this.filter.length=0
   let closest=Infinity
   this.near=null
   for(const herd of this.herds){
     if(dist(herd,p)>herd.radius+235){
       if(herd.active)for(const animal of herd.members)animal.hide()
       herd.active=false;continue
     }
     herd.active=true
     const t=TAU*climate.hour/24+herd.index*1.85
     herd.x=herd.startX+.45*herd.radius*Math.sin(t);herd.z=herd.startZ+.549*herd.radius*Math.cos(t)
     for(const animal of herd.members){
       const d=dist(animal,p)
       if(d<(animal.species==='eagle'?71:123)){
         animal.step(this,p,dt,d);this.filter.push(animal)
         if(closest>d){this.near=animal;closest=d}
       }else animal.hide()
     }
   }
 }
}
