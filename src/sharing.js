import * as T from 'three'
import {clamp} from './core.js'

// Match the live deformed muzzle. The two links use their measured lengths
// in world space, including each performer's scale. Preserve wrist roll.
const V=()=>new T.Vector3()
const wrist=V(),shoulder=V(),elbow=V(),goal=V(),tip=V(),off=V(),axis=V(),bend=V(),mark=V()
const forward=V(),right=V(),local=V(),rest=V(),to=V()
const q=new T.Quaternion(),sub=new T.Quaternion(),palm=new T.Quaternion()
function aim(bone,child,destination,amount){
   const from=bone.getWorldPosition(local)
   child.getWorldPosition(rest).sub(from).normalize()
   to.subVectors(destination,from).normalize()
   bone.getWorldQuaternion(q)
   sub.setFromUnitVectors(rest,to).multiply(q)
   bone.parent.getWorldQuaternion(q)
   q.invert().multiply(sub)
   bone.quaternion.slerp(q,amount)
}
export function offer(part,mustang){
 const {apple,walker,state}=part,k=state.offer
 if(!apple||!k||!mustang)return
 const {RightUpperArm:arm,RightLowerArm:forearm,RightHand:hand}=walker.bones
 const yaw=mustang.body.rotation.y
 forward.set(Math.sin(yaw),0,Math.cos(yaw))
 right.set(-forward.z,0,forward.x)
 // The tip of the upper lip is in the head bone's frame of reference.
 tip.set(.001,-.061,.188)
 mustang.bones.head.localToWorld(tip)
 hand.getWorldQuaternion(palm)
 hand.getWorldPosition(wrist)
 apple.getWorldPosition(off).sub(wrist)
 arm.getWorldPosition(shoulder)
 forearm.getWorldPosition(elbow)
 const upper=shoulder.distanceTo(elbow),lower=elbow.distanceTo(wrist)
 goal.copy(tip).addScaledVector(forward,.024+state.sniff).sub(off)
 goal.y-=.018+.42*state.sniff
 axis.subVectors(goal,shoulder)
 const length=clamp(axis.length(),Math.abs(upper-lower)+.007,upper+lower-.003)
 axis.normalize()
 goal.copy(shoulder).addScaledVector(axis,length)
 const along=(length*length+upper*upper-lower*lower)/(2*length)
 const drop=Math.sqrt(Math.max(0,upper*upper-along*along))
 bend.set(0,-1,0).addScaledVector(right,-.58)
 bend.addScaledVector(axis,-axis.dot(bend)).normalize()
 mark.copy(shoulder).addScaledVector(axis,along).addScaledVector(bend,drop)
 aim(arm,forearm,mark,k)
 aim(forearm,hand,goal,k)
 forearm.getWorldQuaternion(q)
 hand.quaternion.slerp(q.invert().multiply(palm),k)
 // A relaxed palm can still roll the fruit forward with the fingertips,
 // even when the straightened elbow has reached the end of its arc.
 if(k>.93){
   apple.getWorldPosition(goal)
   const d=goal.distanceTo(tip)
   const shift=clamp(d-.039-state.sniff,0,.022)
   if(shift>0)apple.position.copy(hand.worldToLocal(goal.lerp(tip,shift/d)))
 }
 if(state.pulp<1&&state.pulp>0){
   const bite=1-state.pulp
   apple.getWorldPosition(goal).addScaledVector(forward,-.079*bite)
   goal.y+=.012*bite
   apple.position.copy(hand.worldToLocal(goal))
 }
}

const young=V(),mare=V(),gap=V(),pivot=V(),before=V(),desired=V(),error=V()
const empty=new T.Quaternion()
// Angle the two necks together instead of sliding a horse's feet to hit a mark.
// Limit each correction to keep the look and the source motion intact.
function bendNeck(horse,tip,sign){
 const joint=horse.bones.neck_01
 joint.getWorldPosition(pivot)
 before.copy(tip).sub(pivot)
 desired.copy(before).addScaledVector(error,sign)
 q.setFromUnitVectors(before.normalize(),desired.normalize())
 const radians=q.angleTo(empty)
 if(radians>.046)q.slerp(empty,1-.046/radians)
 joint.getWorldQuaternion(sub)
 q.multiply(sub)
 joint.parent.getWorldQuaternion(sub).invert()
 joint.quaternion.copy(sub).multiply(q)
 joint.updateMatrixWorld(true)
}
function lip(horse,dest){
 dest.set(0,-.061,.188)
 return horse.bones.head.localToWorld(dest)
}
export function nuzzle(amber,willow,weight){
 if(!amber||!willow||weight<.003)return
 lip(amber,young);lip(willow,mare)
 if(young.distanceToSquared(mare)>.23)return
 const t=amber.clock
 gap.subVectors(young,mare).lerp(desired.set(.030+.002*Math.sin(t*3.6),.008+.016*Math.sin(4.06*t),.015+.017*Math.sin(t*2.67)),weight)
 for(let i=0;i<8;i++){
   error.subVectors(young,mare).sub(gap)
   if(error.lengthSq()<.0000035)break
   bendNeck(amber,young,-.693)
   bendNeck(willow,mare,.649)
   lip(amber,young);lip(willow,mare)
 }
}
