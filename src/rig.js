import * as T from 'three'
import {clamp,smooth,fract,mix,TAU} from './core.js'
const aim=new T.Vector3(),source=new T.Vector3(),turn=new T.Quaternion(),current=new T.Quaternion()
export function direct(bone,target){
 bone.quaternion.setFromUnitVectors(source.copy(bone.children.find(x=>x.isBone).position).normalize(),aim.copy(target).normalize())
}
export const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const tmpQuat=new T.Quaternion(),tmpVec=new T.Vector3()
export class Rig{
 constructor(lib,key){
   this.root=lib.spawn(key)
   this.key=key;this.bones={};this.bind=[]
   this.root.traverse(n=>{
     if(n.isBone){
       this.bones[n.name]=n
       this.bind.push({node:n,p:n.position.clone(),q:n.quaternion.clone(),s:n.scale.clone()})
     }
   })
   this.moves={}
   for(const clip of lib.models[key].animations){
     const list=[]
     for(const track of clip.tracks){
       const [name,prop]=track.name.split('.')
       const node=this.bones[name]
       if(!node||prop==='scale')continue
       list.push({target:node[prop],quat:prop==='quaternion',sample:track.createInterpolant()})
     }
     this.moves[clip.name]={duration:clip.duration,list}
   }
 }
 reset(){
   for(const {node,p,q} of this.bind){node.position.copy(p);node.quaternion.copy(q)}
 }
 pose(name,t,weight=1){
   const clip=this.moves[name]
   if(!clip||weight<=.00001)return
   const time=clip.duration*clamp(t)
   for(const {target,sample,quat} of clip.list){
     if(weight>=.99999)target.fromArray(sample.evaluate(time))
     else if(quat)target.slerp(tmpQuat.fromArray(sample.evaluate(time)),weight)
     else target.lerp(tmpVec.fromArray(sample.evaluate(time)),weight)
   }
 }
}
export class Walker extends Rig{
 constructor(lib,key='rider',tint=null){
  super(lib,key)
  this.phase=0
  this.height=lib.models[key].box.max.y
  this.wrap=new T.Group()
  this.wrap.add(this.root)
  if(tint)this.root.traverse(m=>{
   if(!m.isMesh)return
   m.material=m.material.clone()
   m.material.color.set(tint)
  })
 }
 animate(dt,speed,clock,task='',gesture=0){
   const j=smooth(1.83,3.25,Math.abs(speed))
   const next=this.phase+dt*Math.abs(speed)/mix(1.27,2.76,j)
   const hit=Math.floor(this.phase*2)!==Math.floor(next*2)
   this.phase=fract(next)
   this.reset()
   this.pose('idle-subtle',fract(clock/3.55))
   this.pose('walk',this.phase,smooth(.07,.85,speed))
   this.pose('jog',this.phase,j)
   this.pose('sprint',this.phase,smooth(3.65,5.75,speed))
   const bones=this.bones
   if(gesture>0)this.pose('greeting',clamp(gesture),smooth(0,.13,gesture)*(1-smooth(.75,1,gesture)))
   else if(speed<.1){
     bones.Head.rotation.y+=.21*Math.sin(clock*.706)
     if(task==='hammer'){
       bones.RightUpperArm.rotation.x-=.947+.578*Math.sin(clock*5.3)
       bones.RightLowerArm.rotation.x-=.66
       bones.Chest.rotation.x+=.244+.13*Math.sin(clock*5.3+.76)
     }else if(task==='work'||task==='read'){
       bones.Head.rotation.x+=.31
       bones.Chest.rotation.x+=.083
       for(const k of ['Left','Right']){
         bones[k+'UpperArm'].rotation.x-=.41
         bones[k+'LowerArm'].rotation.x-=1.024+.13*Math.sin(clock*2.66)
         bones[k+'UpperArm'].rotation.z-=.52*(k==='Left'?1:-1)
       }
     }else if(task==='look'){
       bones.RightUpperArm.rotation.x-=1.25
       bones.RightLowerArm.rotation.x-=1.371
       bones.Chest.rotation.y+=.09*Math.sin(clock)
       bones.Head.rotation.y+=.31*Math.sin(clock*.65)
     }
   }
   return hit
 }
 ride(speed,phase,pitch,bend,jump,clock){
   this.reset()
   const b=this.bones,fast=smooth(1.8,12,speed),beat=phase*TAU
   const follow=.065+fast*.28+.305*jump-.38*pitch
   const bob=(.019+.026*fast)*Math.sin(beat*2-.357)*smooth(.2,2.3,speed)
   b.Hips.rotation.z=-bend*.064
   b.Spine.rotation.x=follow*.6+bob
   b.Chest.rotation.x=follow*.42-.4*bob
   b.Chest.rotation.z=bend*.12
   b.Neck.rotation.x=-follow*.51-.36*pitch
   b.Head.rotation.x=-follow*.42+Math.sin(clock*1.835)*.021
   b.Head.rotation.y=bend*.47+.068*Math.sin(clock*1.743)
   for(const side of [-1,1]){
      const label=side===1?'Left':'Right'
      const thigh=b[label+'UpperLeg'],shin=b[label+'LowerLeg'],boot=b[label+'Foot']
      direct(thigh,vec(side*.247,-.22,.237))
      direct(shin,vec(side*.021,-.393,-.094-jump*.12))
      shin.quaternion.premultiply(tmpQuat.copy(thigh.quaternion).invert())
      boot.quaternion.copy(shin.quaternion).invert().multiply(tmpQuat.copy(thigh.quaternion).invert())
      boot.rotateY(side*.136);boot.rotateX(-.076-bob)
      const arm=b[label+'UpperArm'],elbow=b[label+'LowerArm'],hand=b[label+'Hand']
      direct(arm,vec(side*.047,-.22,.246+fast*.043))
      direct(elbow,vec(-side*.099,.036+.04*Math.sin(beat),.136))
      elbow.quaternion.premultiply(tmpQuat.copy(arm.quaternion).invert())
      hand.rotation.x=.186
   }
   this.root.position.set(0,-.821+bob*.87+.06*fast+.077*jump,-.053-.021*fast)
   this.root.rotation.set(0,0,0)
 }
}
export function attachItem(bone,object,position,rotation=[0,0,0]){
  bone.add(object);object.position.set(...position);object.rotation.set(...rotation)
  return object
}
