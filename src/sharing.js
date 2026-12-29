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
 if(state.pulp<1&&state.pulp>0){
   const bite=1-state.pulp
   apple.getWorldPosition(goal).addScaledVector(forward,-.079*bite)
   goal.y+=.012*bite
   apple.position.copy(hand.worldToLocal(goal))
 }
}
