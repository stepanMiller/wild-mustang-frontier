import * as T from 'three'
import {storyPerson,perform} from './faces.js'
import {offer,nuzzle} from './sharing.js'
import {Rig} from './rig.js'
import {Mustang} from './horse.js'
import {height,ground,WATER,wet} from './land.js'
import {clamp,smooth,dist,mix,fract,TAU} from './core.js'

// Visible company. Logic lives in the plain objects used by story and patrols.
// Characters with a schedule can become film actors without a duplicate model.
class Part{
 constructor(scene,surf,state){
   this.surf=surf;this.scene=scene;this.state=state
   const lib=surf.library
   const {id,kind}=state
   if(kind==='person'){
     this.walker=storyPerson(lib,surf,id)
     this.obj=this.walker.wrap
     if(id==='nora'){
       const fruit=this.apple=new T.Group()
       const pulp=new T.Mesh(new T.SphereGeometry(.065,16,9),new T.MeshStandardMaterial({color:0xc13513,roughness:.479}))
       pulp.scale.y=.934
       const leaf=new T.Mesh(new T.SphereGeometry(.028,8,6),new T.MeshLambertMaterial({color:0x637a1e}))
       leaf.scale.set(1.39,.21,.64);leaf.position.set(-.017,.058,0);leaf.rotation.z=-.392
       fruit.add(pulp,leaf);fruit.position.set(0,-.065,.051)
       this.walker.bones.RightHand.add(fruit)
     }
     this.obj.scale.setScalar(state.size??1)
   }else if(kind==='willow'){
     this.mount=new Mustang(lib,null,'willow')
     this.obj=this.mount.body
   }else{
     this.wild=new Rig(lib,kind)
     this.obj=this.wild.root
     this.obj.scale.setScalar(state.size||1)
     if(state.color)this.obj.traverse(m=>{
       if(m.isMesh){m.material=m.material.clone();m.material.color.set(state.color)}
     })
   }
   scene.add(this.obj);this.obj.name=id
   this.shade=surf.shadowSpot(scene,0,0,0,this.walker?.92:1.513,this.walker?1.13:2.88,.788)
   this.spare=0
 }
 riding(yes){
  if(!this.walker)return
  if(yes){
    if(!this.mount){
      const m=this.mount=new Mustang(this.surf.library,this.surf,'uniform')
      this.scene.add(m.body)
      m.seatRider(this.surf,this.walker)
      m.root.traverse(c=>{
        if(!c.isMesh)return
        c.material=c.material.clone();c.material.color.set(this.state.id==='ward'?0x715139:0x393133)
      })
      m.setGear(true)
    }
    if(this.obj.parent!==this.mount.seat)this.mount.seat.add(this.obj)
    this.mount.body.visible=true
    this.obj.position.set(0,0,0);this.obj.rotation.y=0
    this.shade.scale.set(1.77,2.57,1)
    for(const f of this.walker.fittings)f.visible=true
  }else if(this.mount){
    if(this.obj.parent!==this.scene)this.scene.add(this.obj)
    this.mount.body.visible=false
    for(const f of this.walker.fittings)f.visible=false
    this.walker.root.position.set(0,0,0)
    this.shade.scale.set(1,1,1)
  }
 }
 show(visible){
   this.obj.visible=visible;this.shade.visible=visible
   if(this.mount)this.mount.body.visible=visible&&(!this.walker||this.state.riding)
 }
 step(dt,p,climate){
   const a=this.state,d=dist(p,a),clock=a.clock||climate.elapsed
   const h=a.heading||0,speed=a.speed||0
   this.show(true)
   const casts=d<(a.riding?47:36)
   if(this.casting!==casts||this.saddle!==a.riding){
      this.saddle=a.riding;this.casting=casts
      const update=o=>{if(o.isSkinnedMesh)o.castShadow=casts}
      this.obj.traverse(update)
      if(this.mount&&this.walker)this.mount.body.traverse(update)
   }
   this.spare+=dt
   if(d>38&&this.spare<(d>85?.167:.069)&&dt>0)return
   const flow=this.spare;this.spare=0
   if(this.walker)this.riding(a.riding)
   if(this.apple)this.apple.visible=!!a.apple
   const mounted=this.mount&&(!this.walker||a.riding)
   let pitch=0
   if(mounted){
      const m=this.mount
      if(dt===0){m.rate=speed;m.phase=a.phase||0;m.clock=clock}
      m.advance(flow,a,!!this.walker)
      pitch=m.pitch
      if(this.walker){
        this.walker.ride(speed,m.phase,pitch,(a.turnSpeed||0)*.44,0,clock)
        perform(this.walker,clock,a.mouth||0,'',a.look||0)
        m.syncRider(this.walker)
      }
   }else{
      if(this.walker){
        this.walker.animate(flow,speed,clock,a.task||'',a.gesture||0)
        perform(this.walker,clock,a.mouth||0,a.mood||'',a.look||0,a.nod||0)
        if(a.offer){
          this.walker.bones.Chest.rotation.y-=a.offer*.332
          this.walker.bones.Head.rotation.y+=a.offer*.376
          this.walker.bones.Head.rotation.x+=a.offer*.214
        }
      }else{
        const r=this.wild
        const s=Math.sin(h),c=Math.cos(h)
        pitch=clamp(-Math.atan(ground(a.x+s*.5,a.z+c*.5)-ground(a.x-s*.5,a.z-c*.5)),-.37,.37)
        r.pose('idle',fract(clock/(r.moves.idle?.duration||3.6)))
        r.pose('eat',fract(clock/(r.moves.eat?.duration||5.6)),clamp(a.bow||0))
        r.pose('lookaround',fract(clock/(r.moves.lookaround?.duration||4.17)),clamp(a.call||0))
        const t=a.phase||0
        r.pose('walk',t,smooth(.05,1,speed));r.pose('trot',t,smooth(1.78,3.04,speed));r.pose('run',t,smooth(3.7,7.3,speed))
      }
      let up=this.walker?0:Math.max(0,WATER-a.y-(a.size||1)*.964)
      if(a.jump)up+=Math.sin(a.jump*Math.PI)*1.152
      this.obj.position.set(a.x,a.y+up,a.z);this.obj.rotation.set(pitch,h,0,'YXZ')
   }
   this.shade.visible=d<64&&a.y>=WATER
   this.shade.position.set(a.x,a.y+.027,a.z)
   this.shade.rotation.set(-Math.PI/2+pitch,h,0,'YXZ')
   this.shade.material.opacity=(1-climate.night*.411)*(a.jump?.19:.783)
 }
}
export class Company{
 constructor(scene,surf){
   this.scene=scene;this.surf=surf;this.parts=new Map();this.track=new Set()
 }
 step(dt,p,climate,all,mustang){
   const active=this.track
   active.clear()
   for(const actor of all){
     if(!actor.active||dist(actor,p)>(actor.kind==='person'?125:163))continue
     const id=actor.id
     if(!this.parts.has(id))this.parts.set(id,new Part(this.scene,this.surf,actor))
     const part=this.parts.get(id)
     part.state=actor
     active.add(id)
     part.step(dt,p,climate)
     if(part.apple){
       part.apple.position.set(0,-.065,.051)
       part.apple.scale.setScalar(actor.pulp??1)
       offer(part,mustang)
     }
   }
   if(p.nuzzle&&active.has('willow'))nuzzle(mustang,this.parts.get('willow').mount,p.nuzzle)
   for(const [id,part] of this.parts)if(!active.has(id))part.show(false)
 }
}
