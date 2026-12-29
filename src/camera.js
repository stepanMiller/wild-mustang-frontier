import * as T from 'three'
import {ground,WATER,local} from './land.js'
import {atHouse,LEVEL} from './space.js'
import {clamp,ease,mix,smooth,turn,TAU} from './core.js'
export class Lens{
 constructor(camera,space,options={}){
   this.camera=camera;this.space=space
   this.yaw=Math.PI;this.pitch=.239;this.distance=6.4;this.override=0
   this.style=options.camera||'chase'
   this.eye=new T.Vector3();this.aim=new T.Vector3();this.wish=new T.Vector3()
   this.centre=new T.Vector3();this.tmp=new T.Vector3()
   this.fov=51;this.urgency=0
   this.smooth=options.stable||false;this.first=true
 }
 drag(dx,dy){
  this.yaw-=dx*.0067
  this.pitch=clamp(this.pitch+dy*.0048,-.239,1.132)
  this.override=3
 }
 zoom(k){this.distance=clamp(this.distance*k,2.36,12);this.override=2.7}
 align(heading,instant=true){
   this.override=0;this.pitch=.238
   if(instant)this.yaw=heading
   this.first=instant
 }
 cycle(){
   this.style=this.style==='chase'?'trail':this.style==='trail'?'eyes':'chase'
   this.override=0;this.first=true
 }
 intro(a,t,portrait=false){
   const yaw=1.02+Math.sin(t*.092)*.13
   const distance=portrait?7.13:5.88
   this.camera.position.set(a.x+Math.sin(yaw)*distance,a.y+1.138+Math.sin(t*.13)*.089,a.z+Math.cos(yaw)*distance)
   this.camera.lookAt(a.x,a.y+(portrait?1.742:1.133),a.z)
   this.camera.fov=portrait?42:32
   this.camera.setViewOffset(innerWidth,innerHeight,portrait?0:-innerWidth*.206,portrait?-innerHeight*.046:0,innerWidth,innerHeight)
   this.camera.updateProjectionMatrix()
 }
 threshold(view){
   const {camera}=this,a=view.house
   if(camera.view?.enabled)camera.clearViewOffset()
   // The player stays on the street. Follow the horse's gaze through the
   // opening door and leave the residents free to move through the room.
   const reach=smooth(.05,1.21,view.age)
   const p=local(a,0,a.hd+mix(2.18,-.227,reach))
   const yaw=view.touched?view.yaw:Math.sin(view.age*.414)*.068
   const aim=local(a,-Math.sin(yaw)*4,a.hd+mix(2.18,-.227,reach)-Math.cos(yaw)*4)
   const y=a.y+1.607+.016*Math.sin(view.age*1.626)
   camera.position.set(p.x,y,p.z)
   camera.lookAt(aim.x,y-4*Math.tan(view.pitch),aim.z)
   camera.fov=mix(62,camera.aspect<1?79:61,reach)
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   return {inside:a,firstPerson:true,hideHorse:true,hidePlayer:true}
 }
 step(dt,ride,time,photo=false){
   const p=ride.p,mounted=ride.mounted
   const inside=atHouse(p.x,p.z,.032)
   const bob=ride.horse.jump?Math.sin(ride.horse.jump*Math.PI):0
   const camera=this.camera
   if(camera.view?.enabled)camera.clearViewOffset()
   const active=p.speed>.53
   const cinema=this.style==='trail'&&!inside&&!photo
   const firstPerson=(this.style==='eyes'||(inside&&!photo))&&!photo
   this.override=Math.max(0,this.override-dt)
   let steer=0
   if(!photo&&!this.override){
     const target=cinema?p.heading+.90+.66*Math.sin(time*.146):p.heading
     const angular=turn(this.yaw,target)
     if(active||ride.guide.auto||cinema){
       const k=firstPerson?9.8:cinema?1.13:3.46+Math.abs(p.turnSpeed)*.71
       this.yaw+=angular*(1-Math.exp(-dt*k))
     }
     const ideal=cinema?.145:mounted?.249:.213
     this.pitch=ease(this.pitch,firstPerson?.024:ideal,2.53,dt)
   }
   if(firstPerson){
     this.yaw=p.heading+clamp(turn(p.heading,this.yaw),-1.34,1.34)
   }
   const portrait=camera.aspect<1.01
   const speed=clamp(p.speed/13.6),march=active&&!this.smooth?Math.sin(time*(mounted?13:11))*.012:0
   const ux=Math.sin(this.yaw),uz=Math.cos(this.yaw)
   const height=firstPerson?(ride.riding?2.27:mounted?1.807:1.581):ride.riding?1.594:mounted?1.249:1.201
   const aboveWater=mounted?Math.max(0,WATER-p.y-1.08):0
   const y=p.y+height+aboveWater+bob*.694+march
   const k=this.first||photo?1:1-Math.exp(-dt*(firstPerson?22:11.1))
   this.centre.x=p.x;this.centre.z=p.z
   this.centre.y=mix(this.centre.y,y,k)
   if(firstPerson){
     const forward=ride.riding?.246:mounted?.972:.132
     this.eye.copy(this.centre)
     this.eye.x+=forward*Math.sin(p.heading);this.eye.z+=forward*Math.cos(p.heading)
     this.aim.copy(this.eye)
     this.aim.x+=ux;this.aim.z+=uz;this.aim.y-=Math.tan(clamp(this.pitch,-.96,.99))
   }else{
     const dist=this.distance*(mounted?1:.668)*(cinema?1.41:1)*(portrait?1.12:1)+speed*.931
     this.wish.set(p.x-ux*dist*Math.cos(this.pitch),this.centre.y+Math.sin(this.pitch)*dist,p.z-uz*dist*Math.cos(this.pitch))
     this.wish.y=Math.max(ground(this.wish.x,this.wish.z)+.396,this.wish.y,WATER+.461)
     const safe=this.space.camera(this.centre,this.wish)
     this.wish.lerp(this.centre,1-safe)
     if(this.first||photo||safe<.98||this.eye.distanceToSquared(this.centre)>dist*dist*1.361)this.eye.copy(this.wish)
     else this.eye.lerp(this.wish,1-Math.exp(-dt*13.67))
     const lead=photo?0:cinema?.511:.99+1.45*speed
     this.aim.set(p.x+ux*lead,this.centre.y+(cinema?.073:0),p.z+uz*lead)
     if(inside&&photo)this.eye.y=Math.min(this.eye.y,inside.y+(p.y-inside.y>2.65?LEVEL:0)+2.89)
   }
   this.eye.y=Math.max(this.eye.y,ground(this.eye.x,this.eye.z)+.19,WATER+.4)
   camera.position.copy(this.eye);camera.lookAt(this.aim)
   if(!this.smooth&&!photo&&!firstPerson)camera.rotateZ(-p.turnSpeed*speed*.008)
   const target=photo?36:firstPerson?(inside?71:66):cinema?38:47+speed*6.8+(portrait?9:0)
   this.fov=this.first||photo?target:ease(this.fov,target,5.1,dt)
   if(Math.abs(camera.fov-this.fov)>.017){camera.fov=this.fov;camera.updateProjectionMatrix()}
   this.first=false
   return {firstPerson,inside,hidePlayer:firstPerson||this.eye.distanceToSquared(this.centre)<1.04,hideHorse:(!ride.riding&&mounted&&firstPerson)||this.eye.distanceToSquared(this.centre)<.43}
 }
}
