import * as T from 'three'
import {Mustang} from './horse.js'
import {Walker} from './rig.js'
import {ease,clamp,mix,rng,TAU,sq} from './core.js'
import {bridgeAt,ground,WATER,dirt,wet} from './land.js'
import {floorAt,atHouse} from './space.js'
function puffTexture(){
 const c=document.createElement('canvas')
 c.width=c.height=128
 const ctx=c.getContext('2d'),r=rng(194)
 for(let i=0;i<47;i++){
   const a=r()*TAU,d=r()*37,x=64+d*Math.sin(a),y=64+d*Math.cos(a)
   const g=ctx.createRadialGradient(x,y,0,x,y,12+14*r())
   g.addColorStop(0,'rgba(255,255,255,.27)');g.addColorStop(1,'rgba(255,255,255,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 }
 return new T.CanvasTexture(c)
}
export class Footprints{
 constructor(scene){
   this.roll=rng(442)
   this.cloud=Array.from({length:28},()=>({life:0}))
   this.cursor=0
   this.smokeMap=puffTexture()
   this.smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:this.smokeMap,transparent:true,depthWrite:false,opacity:.32,side:T.DoubleSide}),28)
   this.smoke.frustumCulled=false;this.smoke.renderOrder=3
   this.smoke.instanceMatrix.setUsage(T.DynamicDrawUsage)
   scene.add(this.smoke)
   const c=document.createElement('canvas');c.width=c.height=64
   const ctx=c.getContext('2d')
   ctx.strokeStyle='rgba(83,57,34,.78)';ctx.lineWidth=7
   ctx.beginPath();ctx.arc(32,32,18,-.39,3.531);ctx.stroke()
   ctx.fillStyle='rgba(88,54,34,.48)';ctx.beginPath();ctx.arc(32,35,16,0,TAU);ctx.fill()
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
   this.marks=new T.InstancedMesh(new T.PlaneGeometry(.239,.247),new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.591,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),108)
   this.marks.frustumCulled=false;this.marks.count=0;this.last=0
   scene.add(this.marks);this.parts=new T.Object3D();this.temp=new T.Color()
 }
 hit(a,event,weather){
   const {x,y,z,speed}=event
   if(bridgeAt(x,z))return 'board'
   const liquid=y<WATER+.08
   if(liquid)weather.splash(x,z,clamp(speed/6,.51,1.64))
   else if(speed>.36&&dirt(x,z)<1.7){
     const o=this.parts
     o.position.set(x,y+.012,z)
     o.rotation.set(-Math.PI/2+a.pitch,a.heading,a.roll,'YXZ')
     o.scale.setScalar(1)
     o.updateMatrix()
     this.marks.setMatrixAt(this.last,o.matrix)
     this.last=(this.last+1)%108;this.marks.count=Math.min(108,this.marks.count+1);this.marks.instanceMatrix.needsUpdate=true
   }
   if(liquid||speed>2.1&&weather.wetness<.49){
     const n=liquid?4:speed>6?3:2
     for(let i=0;i<n;i++){
       const p=this.cloud[this.cursor];this.cursor=(this.cursor+1)%this.cloud.length
       p.x=x;p.y=liquid?WATER+.044:y+.085;p.z=z;p.life=1
       p.size=(.17+this.roll()*.42)*clamp(speed*.14,.362,1.62)
       p.vx=(this.roll()-.5)*1.5-.072*Math.sin(a.heading)*speed
       p.vz=(this.roll()-.5)*1.5-.072*Math.cos(a.heading)*speed
       p.vy=liquid?1.86+this.roll()*1.38:.325+this.roll()*.409;p.water=liquid
     }
   }
   return liquid?'water':dirt(x,z)<1?'earth':'grass'
 }
 step(dt,camera,weather){
  let n=0
  const o=this.parts
  for(const p of this.cloud){
    if(p.life<=0)continue
    p.life-=dt*(p.water?2.79:1.361)
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt
    p.vy-=dt*(p.water?10.7:.363)
    const size=Math.max(0,p.size*(p.water?.736:1)*(1.42-p.life*.889)*Math.sin(Math.PI*p.life)**.5)
    if(p.life<=0)continue
    o.position.set(p.x,p.y,p.z);o.scale.setScalar(size);o.quaternion.copy(camera.quaternion);o.updateMatrix()
    this.smoke.setMatrixAt(n,o.matrix)
    this.smoke.setColorAt(n++,this.temp.set(p.water?0xc7e2e1:0xc49f74).multiplyScalar(weather.light))
  }
  this.smoke.count=n;this.smoke.instanceMatrix.needsUpdate=true
  if(this.smoke.instanceColor)this.smoke.instanceColor.needsUpdate=true
 }
}
export class Hero{
 constructor(scene,surf){
  const library=surf.library
  this.horse=new Mustang(library,surf);this.human=new Walker(library)
  this.horse.seatRider(surf,this.human)
  this.scene=scene;scene.add(this.horse.body)
  this.shadow=surf.shadowSpot(scene,0,0,0,1.511,2.95,.86)
  this.footShadow=surf.shadowSpot(scene,0,0,0,.91,1.14,.82)
  this.hoofShadows=Array.from({length:4},()=>surf.shadowSpot(scene,0,0,0,.354,.433,.694))
  this.effects=new Footprints(scene)
  this.gesture=0
 }
 step(dt,ride,camera,weather,view,audio,preview=false){
   const h=ride.horse,r=this.human,m=this.horse,p=ride.p
   const rideNow=ride.riding&&!preview
   m.body.visible=!view.hideHorse||!ride.mounted
   m.setGear(ride.mode!=='free'&&!preview)
   const hits=m.advance(dt,h,rideNow)
   const still=ride.mode==='foot'&&h.speed<.11
   this.shadow.position.set(h.x,h.y+.019,h.z)
   this.shadow.rotation.set(-Math.PI/2+m.pitch,h.heading,m.roll,'YXZ')
   this.shadow.visible=h.y>=WATER&&m.body.visible
   this.shadow.material.opacity=(h.jump?.179:.695)*(1-.27*weather.night)
   for(let i=0;i<m.legs.length;i++){
     const leg=m.legs[i],s=this.hoofShadows[i]
     s.position.set(leg.plant.x,leg.ground+.017,leg.plant.z)
     s.visible=this.shadow.visible
     s.rotation.copy(this.shadow.rotation)
     s.material.opacity=clamp(.76-(leg.plant.y-leg.ground)*3.7)
   }
   const contact={pitch:m.pitch,roll:m.roll,heading:h.heading}
   if(!preview)for(const e of hits){
     const kind=this.effects.hit(contact,e,weather)
     audio?.hoof(e,kind)
   }
   this.effects.step(dt,camera,weather)
   this.footShadow.visible=!ride.mounted&&!preview&&!view.hidePlayer
   r.wrap.visible=(ride.mode!=='free'&&!preview&&!view.hidePlayer)
   if(rideNow){
     if(r.wrap.parent!==m.seat)m.seat.add(r.wrap)
     r.wrap.position.set(0,0,0);r.wrap.rotation.set(0,0,0)
     r.ride(h.speed,m.phase,m.pitch,h.turnSpeed*.417,h.jump?Math.sin(h.jump*Math.PI):0,weather.elapsed)
     m.syncRider(r)
   }else if(!ride.mounted){
     if(r.wrap.parent!==this.scene)this.scene.add(r.wrap)
     r.wrap.position.set(p.x,p.y,p.z);r.wrap.rotation.y=p.heading
     r.root.position.set(0,0,0)
     const indoor=atHouse(p.x,p.z)
     const foot=r.animate(dt,p.speed,weather.elapsed,'',this.gesture?1-this.gesture/3.771:0)
     this.gesture=Math.max(0,this.gesture-dt)
     if(foot)audio?.step(p,!!indoor||bridgeAt(p.x,p.z))
     this.footShadow.position.set(p.x,p.y+.021,p.z);this.footShadow.rotation.y=p.heading
   }
 }
}
