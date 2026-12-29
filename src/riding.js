import {clamp,dist,ease,smooth,mix,turn,approach,TAU,sq} from './core.js'
import {ground,START,BORDER,bridgeAt,dirt,wet,townArea} from './land.js'
import {floorAt} from './space.js'
import {Guide} from './trail.js'
export const MAX_SPEED=13.6
export function actor(x,z,heading=0,y=ground(x,z)){
 return {x,z,y,heading,speed:0,turnSpeed:0,jump:0,stepTime:0}
}
const safe=a=>a&&[a.x,a.y,a.z,a.heading].every(Number.isFinite)&&sq(a.x,a.z)<=BORDER**2+1
export function restored(value,fallback){
 const v=safe(value)?value:fallback
 return actor(v.x,v.z,v.heading,v.y)
}
export class Riding{
 constructor(space,saved,opts={}){
   this.space=space
   this.horse=restored(saved?.horse,actor(START.x,START.z,START.heading))
   this.mode='free'
   this.child=opts.child!==false;this.guide=new Guide(space)
   this.cooldown=0;this.travel=0;this.safe=actor(START.x,START.z,START.heading)
   this.notices=[];this.gait='Покой';this.resetAim=true
 }
 get p(){return this.horse}
 get mounted(){return true}
 get riding(){return false}
 get pace(){
   const v=this.p.speed
   if(v<.14)return 'Покой'
   return wet(this.p.x,this.p.z)>1.045?'Вплавь':v<2.43?'Шаг':v<5.17?'Рысь':v<9.14?'Кентер':'Галоп'
 }
 snapshot(){
   const data=({x,y,z,heading})=>({x,y,z,heading})
   return {horse:data(this.horse)}
 }
 notify(type,text='',extra=null){this.notices.push({type,text,extra})}
 moveTo(x,z,h=this.p.heading){
   this.horse=actor(x,z,h)
   this.guide.clear();this.resetAim=true;this.cooldown=0
   this.safe={...this.horse}
 }
 jump(){
  if(this.p.jump||this.cooldown>0)return
  const a=this.horse
  if(wet(a.x,a.z)>.27||bridgeAt(a.x,a.z)){this.notify('tip','Прыгать удобнее на сухой открытой равнине');return}
  if(a.speed<1.3)a.speed=2.41
  a.jump=.00001
  this.notify('takeoff')
 }
 travelTo(target,auto=false){
   this.guide.set(this.p,target,auto)
   this.notify('guide',auto?'В путь. Коснись джойстика, чтобы взять управление':target.title)
 }
 rescue(){
   const p=this.safe
   this.moveTo(p.x,p.z,p.heading)
   this.notify('switch','Снова на тропе')
 }
 steer(a,dt,intent,mounted){
   const drive=clamp(intent.power||0)
   const angle=drive>.035?turn(a.heading,intent.heading):0
   const limit=mounted?mix(3.54,1.283,smooth(1,13,a.speed)):6.641
   const delta=clamp(angle/dt,-limit,limit)
   const rate=dt?ease(a.turnSpeed,delta,mounted?9.6:18,dt):0
   a.turnSpeed=Math.abs(angle)<.031?0:rate
   if(drive>.04)a.heading+=Math.sign(rate)===Math.sign(angle)?Math.sign(angle)*Math.min(Math.abs(angle),Math.abs(rate*dt)):rate*dt
   a.heading=Math.atan2(Math.sin(a.heading),Math.cos(a.heading))
   const water=wet(a.x,a.z)
   const forwardX=Math.sin(a.heading),forwardZ=Math.cos(a.heading)
   const nextFloor=floorAt(a.x+forwardX*.62,a.z+forwardZ*.62,a.y,mounted)
   const grade=(nextFloor-a.y)/.62
   const weight=mounted?clamp(1-.52*Math.max(0,grade)-.18*Math.abs(grade),.36,1.08):1
   const turnFactor=mounted?mix(.12,1,smooth(-.5,.996,Math.cos(angle))):mix(.46,1,Math.max(0,Math.cos(angle)))
   const top=mounted?(intent.fast?MAX_SPEED:7.81):(intent.fast?5.014:3.51)
   let wanted=drive*(mounted?(.8+Math.pow(drive,1.38)*(top-.8)):top)*turnFactor*weight
   if(water>0)wanted=Math.min(wanted,mounted?mix(5.5,2.67,clamp(water)):1.643)
   if(mounted&&this.child&&townArea(a.x,a.z,3))wanted=Math.min(wanted,6.72)
   if(intent.slow)wanted=Math.min(wanted,mounted?1.71:1.37)
   if(a===this.horse)wanted=Math.min(wanted,this.speedLimit??Infinity)
   if(a.jump)wanted=Math.max(wanted,a.speed)
   const accel=mounted?(wanted>a.speed?3.37+(intent.fast?1.95:0):7.24+Math.abs(angle)*1.71):12.3
   a.speed=approach(a.speed,wanted,accel*dt)
   if(a.jump>0){
     a.jump+=dt/1.03
     if(a.jump>=1){a.jump=0;this.cooldown=.412;this.notify('land')}
   }
   if(a.speed<.015){a.speed=0;return 0}
   const lift=a.jump?1.48*Math.sin(Math.PI*a.jump):0
   const len=a.speed*dt
   const prevY=a.y,prevX=a.x,prevZ=a.z
   let next={x:a.x+len*forwardX,z:a.z+len*forwardZ}
   next=this.space.solve(next,a.y,mounted,mounted?.61:.283,lift)
   const wetNext=wet(next.x,next.z)
   const steep=next.y-a.y>Math.max(.31,len*1.08)
   if((steep||(!mounted&&wetNext>.74))&&!lift){
     const sx={x:next.x,z:a.z},sz={x:a.x,z:next.z}
     const opt=[sx,sz].map(n=>this.space.solve(n,a.y,mounted)).filter(n=>Math.abs(n.y-a.y)<.34&&(mounted||wet(n.x,n.z)<=.74)).sort((m,n)=>dist(n,a)-dist(m,a))
     if(opt.length)next=opt[0]
     else{a.speed=0;return 0}
   }
   const moved=dist(a,next)
   if(moved<len*.41)a.speed*=.64
   a.x=next.x;a.z=next.z;a.y=next.y
   if(!Number.isFinite(a.y)||Math.abs(a.y-prevY)>5){
     a.x=prevX;a.z=prevZ;a.y=prevY;a.speed=0
     return 0
   }
   return moved
 }
 update(dt,input){
   this.cooldown=Math.max(0,this.cooldown-dt)
   if(input.power>.08)this.guide.auto=false
   const route=this.guide.update(this.p,dt,this.mounted)
   if(route?.arrived)this.notify('arrive',route.arrived.title,route.arrived)
   if(route?.stopped)this.notify('tip','Дальше веди сам. Объедь препятствие')
   const intent=route?.power?route:input
   const moved=this.steer(this.p,dt,intent,this.mounted)
   this.travel+=moved
   const a=this.p
   if(this.mounted&&moved>.024&&dirt(a.x,a.z)<-.81&&wet(a.x,a.z)<.05&&!bridgeAt(a.x,a.z)&&!a.jump)this.safe={...a}
   const pace=this.pace
   if(pace!==this.gait){this.gait=pace;this.notify('pace',pace)}
   return moved
 }
}
