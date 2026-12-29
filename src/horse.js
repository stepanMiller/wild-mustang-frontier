import * as T from 'three'
import {Rig,vec} from './rig.js'
import {clamp,mix,fract,smooth,TAU,ease} from './core.js'
import {saddle,bridle,stirrups,LineStraps} from './tack.js'
import {dress} from './coat.js'
import {ground,WATER} from './land.js'
const V=()=>new T.Vector3()
const Q=()=>new T.Quaternion()
const q1=Q(),q2=Q(),q3=Q(),a=V(),b=V(),c=V(),goal=V(),contact=V()
const temp=new T.Matrix4()
const forward=new T.Vector3(0,0,1)
const footRows=[
 ['front','L',.697,.841,.918],
 ['front','R',.197,.341,.782],
 ['rear','L',.54,.341,.482],
 ['rear','R',.04,.841,.642]
]
function phaseBlend(a,b,f){return a+(fract(b-a+.5)-.5)*f}
export function gait(speed){
 const v=Math.abs(speed)
 const walk=smooth(0,.92,v),trot=smooth(1.83,3.05,v),gallop=smooth(4.51,7.46,v)
 const stride=mix(mix(1.76,2.723,trot),mix(3.75,5.71,smooth(5,13.7,v)),gallop)
 const duty=mix(mix(.575,.311,trot),.202,gallop)
 return {walk,trot,gallop,stride,duty,pace:v/stride}
}
function buildLeg(rig,[prefix,side,walk,trot,gallop],index){
 const list=[]
 for(let n=rig.bones[prefix+'Foot'+side];n;n=n.parent){
   list.unshift(n)
   if(n.name===prefix+'Upr'+side)break
 }
 const length=list.length,points=Array.from({length},V),qs=Array.from({length},Q)
 return {prefix,side,front:index<2,sign:index%2===0?1:-1,walk,trot,gallop,index,
   nodes:list,points,qs,lengths:new Float32Array(length),pivot:V(),plant:V(),toe:rig.bones[prefix+'Toe'+side],
   sole:list.at(-1).getWorldPosition(V()).y,
   hit:false,contact:0,initial:true,ground:0}
}
// FABRIK with the source knee and hock as the initial solution. Corrected joint
// rotations retain the source twist. Small reach deficits are taken up at the shoulder.
function solveLeg(leg,target,weight,bodyQuat){
 const {nodes,points,qs,lengths}=leg
 const last=nodes.length-1
 let len=0
 for(let i=0;i<=last;i++){
   const bone=nodes[i]
   points[i].setFromMatrixPosition(bone.matrixWorld)
   bone.matrixWorld.decompose(c,qs[i],b)
   if(i){const v=points[i].distanceTo(points[i-1]);lengths[i]=v;len+=v}
 }
 const pivot=leg.pivot.copy(points[0])
 const reach=pivot.distanceTo(target)
 if(reach>len-.006)pivot.lerp(target,clamp((reach-len+.007)/reach,0,.132))
 for(let k=0;k<5;k++){
   points[last].copy(target)
   for(let i=last-1;i>=0;i--){
     const l=lengths[i+1]
     a.subVectors(points[i],points[i+1]).normalize().multiplyScalar(l)
     points[i].copy(points[i+1]).add(a)
   }
   points[0].copy(pivot)
   for(let i=1;i<=last;i++){
     a.subVectors(points[i],points[i-1]).normalize().multiplyScalar(lengths[i])
     points[i].copy(points[i-1]).add(a)
   }
   if(points[last].distanceToSquared(target)<.000004)break
 }
 const delta=b.subVectors(target,points[last])
 if(delta.length()>.001)for(let i=0;i<=last;i++)points[i].addScaledVector(delta,.45+.55*i/last)
 const start=nodes[0]
 temp.copy(start.parent.matrixWorld).invert()
 start.position.copy(points[0]).applyMatrix4(temp)
 start.parent.matrixWorld.decompose(a,q1,c)
 for(let i=0;i<last;i++){
   const node=nodes[i]
   a.copy(nodes[i+1].position).applyQuaternion(qs[i]).normalize()
   b.subVectors(points[i+1],points[i]).normalize()
   q2.setFromUnitVectors(a,b).multiply(qs[i])
   node.quaternion.copy(q1).invert().multiply(q2).normalize()
   q1.copy(q2)
 }
 q3.copy(qs[last]).slerp(bodyQuat,weight)
 nodes[last].quaternion.copy(q1).invert().multiply(q3).normalize()
 start.updateMatrixWorld(true)
}
export class Mustang extends Rig{
 constructor(lib,surf=null,role='amber'){
   super(lib,'silver')
   this.body=new T.Group();this.body.add(this.root)
   this.body.updateMatrixWorld(true)
   this.role=role
   this.size=role==='amber'?.908:1
   if(role==='amber'||role==='willow')this.expression=dress(this,role==='willow')
   this.root.scale.setScalar(this.size)
   this.body.updateMatrixWorld(true)
   this.tail=this.bind.filter(({node})=>node.name.startsWith('tail')).map(({node})=>({node,q:Q(),p:V()}))
   this.legs=footRows.map((row,i)=>buildLeg(this,row,i))
   this.seat=new T.Group();this.body.add(this.seat)
   if(surf){
     this.tack=saddle(surf);this.seat.add(this.tack)
     this.headstall=bridle(surf,this.bones.head)
     this.reins=new LineStraps(this.body)
   }
   this.phase=0;this.clock=0;this.pitch=0;this.roll=0;this.lean=0;this.rate=0
   this.events=[];this.geared=false;this.jumping=false
   this.localSeat=new T.Vector3()
   this.trailHeight=ground
 }
 seatRider(surf,rider){
   this.seat.add(rider.wrap)
   rider.fittings=stirrups(surf,rider)
 }
 syncRider(rider){
   rider.wrap.updateMatrixWorld(true)
   if(this.geared)this.reins?.update(this.body,this.bones.head,this.seat,this.clock,false,rider.bones)
 }
 setGear(worn){
   this.geared=worn
   if(!this.tack)return
   this.tack.visible=this.headstall.visible=this.reins.mesh.visible=worn
 }
 advance(dt,state,ridden=true){
   const {x,y,z,heading,speed,turnSpeed=0,jump=0}=state
   this.events.length=0
   this.clock+=dt;this.rate=ease(this.rate,Math.abs(speed),13,dt)
   const stride=gait(this.rate)
   const {walk,trot,gallop}=stride
   this.phase=fract(this.phase+dt*stride.pace)
   const phase=this.phase,clock=this.clock,fn=this.trailHeight
   const fw=Math.cos(heading),side=Math.sin(heading)
   const front=fn(x+.65*side,z+.65*fw),rear=fn(x-.65*side,z-.65*fw)
   const left=fn(x+fw*.36,z-side*.36),right=fn(x-fw*.36,z+side*.36)
   const k=dt===0?1:1-Math.exp(-dt*11.8)
   this.lean=mix(this.lean,clamp(turnSpeed*speed*.019,-.174,.174),k)
   this.pitch=mix(this.pitch,clamp(-Math.atan2(front-rear,1.3),-.398,.398),k)
   this.roll=mix(this.roll,clamp(Math.atan2(left-right,.72),-.219,.219),k)
   const water=Math.max(0,WATER-y)
   const swim=smooth(.432,.967,water)
   const rise=Math.max(0,water-1.036)
   const buoyancy=swim*(.016+.027*Math.sin(clock*2.695)+.018*Math.sin(phase*TAU*2))
   this.pitch=mix(this.pitch,-.046+.028*Math.sin(phase*TAU),swim)
   this.roll=mix(this.roll,.027*Math.cos(phase*TAU),swim)
   const jumpBlend=smooth(0,.16,jump)*(1-smooth(.79,1,jump))
   const jumpHeight=jump>0?Math.sin(jump*Math.PI):0
   this.jumping=jump>0
   this.body.position.set(x,y+rise+buoyancy+.53*jumpHeight*jumpHeight,z)
   this.body.rotation.set(this.pitch,heading,this.roll-this.lean,'YXZ')
   this.reset()
   this.pose('idle',fract(clock*.312))
   // Keep the dock elastic when the pelvis rotates through a full stride.
   const settle=.87*smooth(1.82,6.9,this.rate)*(1-.4*jumpBlend)
   if(settle)for(const {node,q,p} of this.tail){q.copy(node.quaternion);p.copy(node.position)}
   this.pose('walk',phase,walk)
   this.pose('canter',phase,trot)
   this.pose('run',phase,gallop)
   if(jump>0)this.pose('jump',jump,jumpBlend)
   if(settle)for(const {node,q,p} of this.tail){node.quaternion.slerp(q,settle);node.position.lerp(p,settle)}
   const back=mix(mix(.148*walk,0,trot),.207,gallop)
   const drop=mix(mix(.026,.093,walk),mix(.012,.104,gallop),trot)
   this.root.position.set(-.004,-drop*(1-jumpBlend),-back*(1-jumpBlend))
   const bones=this.bones
   const headLook=Math.sin(clock*.784)*.066+Math.sin(clock*.306)*.071
   bones.neck_02.rotateY(turnSpeed*.064+(1-walk)*headLook)
   bones.neck_04.rotateY(turnSpeed*.054+(1-walk)*headLook*.41)
   bones.neck_01.rotateX(.036*Math.sin(clock*1.86)+.055*gallop)
   // Let the dock fall at rest. Counter-rotate the lower joints to hang
   // under their own weight, then carry the tail higher when accelerating.
   const flutter=Math.sin(clock*1.98)
   const flowing=smooth(1.11,10.7,this.rate)
   const relaxed=(this.expression?.516:.397)*(1-.869*flowing)*(1-.574*jumpBlend)
   const lift=gallop*(.385+.139*Math.sin((phase-.084)*TAU))
   bones.tail_01.rotateX(-relaxed+lift*.17)
   bones.tail1.rotateX(relaxed*.11)
   bones.tail_03.rotateX(relaxed*.414+lift*.41)
   bones.tail2.rotateX(relaxed*.312+lift*.42)
   bones.tail3.rotateX(relaxed*.109)
   bones.tail1.rotateY(.104*flutter+clamp(turnSpeed*.105,-.279,.279))
   bones.tail3.rotateZ((.142+.039*flowing)*Math.sin(clock*2.923-.47*Math.sin(phase*TAU)*walk)-this.lean*.831)
   bones.tail4.rotateZ(.162*Math.sin(clock*3.176-.598))
   const affection=(state.bow||0)*(1-swim*.964),glance=state.look||0,ears=state.ears||0
   const response=state.call||0
   bones.neck_01.rotateX(.062+.385*affection-.127*response-.162*swim)
   bones.neck_02.rotateX(.082+.474*affection-.096*response)
   bones.neck1.rotateY(.45*glance)
   bones.neck_04.rotateY(.28*glance)
   bones.neck2.rotateX(-.32*affection-.042+.081*response)
   bones.head.rotateY(.27*glance)
   bones.head.rotateX(-.114*affection-.095*response)
   bones.head.rotateZ(.068*glance+.024*Math.sin(clock*1.88)*(1-walk))
   this.expression?.set(Math.sin(clock*4.55),smooth(1,11,speed),clock,ears)
   this.body.updateMatrixWorld(true)
   for(const leg of this.legs)this.adjust(leg,state,stride,phase,jumpBlend,rise,swim)
   const base=bones.spine_04.matrixWorld
   temp.copy(this.body.matrixWorld).invert()
   this.localSeat.set(.0,.097,-.159).applyMatrix4(base).applyMatrix4(temp)
   this.seat.position.copy(this.localSeat)
   this.seat.rotation.set(.035*Math.sin(phase*2*TAU)*walk+.23*jumpHeight*(2*jump-1),.013*Math.sin(phase*TAU),.026*Math.sin(phase*TAU)*walk)
   this.seat.updateMatrixWorld(true)
   if(this.geared&&this.reins&&!ridden)this.reins.update(this.body,bones.head,this.seat,clock,!ridden)
   return this.events
 }
 adjust(leg,state,g,phase,jumpBlend,rise,swim){
   const {walk,trot,gallop,duty,stride}=g
   const foot=leg.nodes.at(-1)
   const start=phaseBlend(phaseBlend(leg.walk,leg.trot,trot),leg.gallop,gallop)
   const progress=fract(phase-start),planted=progress<duty
   const swing=clamp((progress-duty)/(1-duty))
   const crest=planted?0:Math.sin(Math.PI*swing)**1.4
   const h=state.heading,cam=Math.cos(h),sin=Math.sin(h)
   const cx=leg.sign*(leg.front?.216:.257)*this.size
   const mid=(leg.front?.531:-.612)*this.size
   const standby=leg.front?(leg.sign>0?.578:.494):(leg.sign>0?-.672:-.54)
   const step=planted?stride*(duty*.5-progress):mix(-.5,.5,smooth(0,1,swing))*duty*stride
   const reach=mix(standby*this.size,mid+step*this.size,walk)
   const footPosition=contact.setFromMatrixPosition(foot.matrixWorld)
   const fx=state.x+cam*cx+sin*reach,fz=state.z-sin*cx+cam*reach
   const blend=(1-jumpBlend)*(1-.79*crest)
   const x=mix(footPosition.x,fx,blend),z=mix(footPosition.z,fz,blend)
   const floor=this.trailHeight(x,z)
   // As the body floats, fold the knees under the water instead of
   // stretching the fetlocks down to an uneven riverbed.
   const y=mix(floor,Math.max(floor,state.y+.09+.23*crest),swim)+leg.sole-.006+rise
   const wanted=crest*mix(mix(.144,.215,trot),.355,gallop)*walk
   const height=mix(y+wanted,Math.max(y,footPosition.y),clamp(crest*.71+jumpBlend))
   goal.set(x,height,z)
   solveLeg(leg,goal,blend,this.body.quaternion)
   leg.plant.setFromMatrixPosition(foot.matrixWorld)
   leg.ground=y-leg.sole+.006
   leg.plant.y-=leg.sole
   if(planted&&!leg.hit&&!leg.initial&&walk>.14&&jumpBlend<.18){
      this.events.push({x:leg.plant.x,y:leg.ground,z:leg.plant.z,leg:leg.index,speed:this.rate})
   }
   leg.hit=planted;leg.initial=false;leg.contact=planted?1:0
 }
}
