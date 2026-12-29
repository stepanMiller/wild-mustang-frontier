import {clamp,sq,mix,nearestPoint} from './core.js'
import {byId,addresses,ground,height,local,relative,BORDER,bridge,bridgeAt,bridgeLevel,WATER} from './land.js'
export const FLOOR=.39,LEVEL=3.41,DOOR=1.06,PORCH=2.32
export const buildings=addresses.map(a=>Object.assign(a,{y:height(a.x,a.z)+FLOOR,hw:a.w/2,hd:a.d/2}))
export function stair(a){
 return {u:a.hw-1.19,half:.884,top:-a.hd+1.58,bottom:a.hd-1.88}
}
export function atHouse(x,z,pad=0){
 for(const a of buildings){
   if(Math.abs(x-a.x)>16+pad||Math.abs(z-a.z)>16+pad)continue
   const {u,v}=relative(a,x,z)
   if(Math.abs(u)<a.hw+pad&&Math.abs(v)<a.hd+pad)return a
 }
 return null
}
export function floorAt(x,z,prevY=0,mounted=false){
 if(!mounted)for(const a of buildings){
   if(Math.abs(x-a.x)>15||Math.abs(z-a.z)>15)continue
   const {u,v}=relative(a,x,z)
   if(Math.abs(u)>a.hw+.06||v< -a.hd||v>a.hd+PORCH+1.24)continue
   if(v>a.hd+PORCH)return Math.abs(u)<1.81?mix(a.y,ground(x,z),clamp((v-a.hd-PORCH)/1.07)):ground(x,z)
   if(a.stories===2){
     const s=stair(a)
     if(Math.abs(u-s.u)<s.half+.1&&v<s.bottom&&v>s.top-.38)return a.y+LEVEL*clamp((s.bottom-v)/(s.bottom-s.top))
     if(prevY>a.y+LEVEL-.62&&v<a.hd+(a.balcony?PORCH:0))return a.y+LEVEL
   }
   return a.y
 }
 return ground(x,z)
}
export class Space{
 constructor(){
  this.map=new Map()
  this.structures=[]
  this.ecology=null
  this.dynamic=[]
  for(const a of buildings)this.house(a)
  for(const side of [-1,1])this.rect(bridge.x,side*(bridge.width-.03),bridge.span*2,.21,-4,1.33)
 }
 register(shape){
  for(let x=Math.floor(shape.x0/18);x<=Math.floor(shape.x1/18);x++)
   for(let z=Math.floor(shape.z0/18);z<=Math.floor(shape.z1/18);z++){
     const key=x+4096*z
     if(!this.map.has(key))this.map.set(key,[])
     this.map.get(key).push(shape)
   }
  this.structures.push(shape)
  return shape
 }
 moving(x,z,w,d,min,max){
   const shape={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,min,max,mode:'all'}
   this.dynamic.push(shape)
   return shape
 }
 rect(x,z,w,d,min=-2,max=4,mode='all'){
  return this.register({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,min,max,mode})
 }
 fence(a,b,thickness=.13,min=-2,max=1.38){
  return this.register({a,b,x0:Math.min(a.x,b.x)-thickness,x1:Math.max(a.x,b.x)+thickness,z0:Math.min(a.z,b.z)-thickness,z1:Math.max(a.z,b.z)+thickness,thickness,min,max,mode:'all'})
 }
 furniture(a,u,v,w,d,h=1,level=0){
  const p=local(a,u,v),y=a.y+level
  return this.rect(p.x,p.z,a.face?d:w,a.face?w:d,y-.08,y+h)
 }
 house(a){
  const range=(u,v,w,d,y0,y1,mode)=>{
   const p=local(a,u,v)
   this.rect(p.x,p.z,a.face?d:w,a.face?w:d,a.y+y0,a.y+y1,mode)
  }
  const w=a.hw,d=a.hd,high=LEVEL*a.stories
  for(const k of [-1,1]){
   range(k*w,0,.22,a.d+.2,-.8,high)
   range(k*(w+DOOR)/2,d,w-DOOR,.22,-.5,high)
   range(k*(w-.12),d+PORCH*.5,.24,PORCH,-.6,1.1)
   range(k*(w+1.74)/2,d+PORCH,w-1.74,.19,-.6,1.0)
  }
  range(0,-d,a.w,.22,-.8,high)
  range(0,1.1,a.w+.16,a.d+2.54,-.86,high,'horse')
  if(a.stories===2){
   const s=stair(a)
   range(s.u-s.half-.07,(s.bottom+s.top)/2,.13,s.bottom-s.top+.2,.01,LEVEL+1)
   range(s.u,s.bottom+.04,s.half*2,.14,LEVEL-.44,LEVEL+1.04)
   if(a.balcony){
     range(0,d+PORCH,a.w,.21,LEVEL-.3,LEVEL+1.02)
     for(const side of [-1,1])range(side*(w-.09),d+PORCH*.5,.21,PORCH,LEVEL-.4,LEVEL+1.04)
   }else range(0,d,DOOR*2,.21,LEVEL-.6,high)
  }
 }
 around(x,z,r,fn){
  for(const s of this.dynamic)if(!s.off&&s.x0-r<x&&s.x1+r>x&&s.z0-r<z&&s.z1+r>z)fn(s)
  for(let i=Math.floor((x-r)/18);i<=Math.floor((x+r)/18);i++)
   for(let j=Math.floor((z-r)/18);j<=Math.floor((z+r)/18);j++){
     const list=this.map.get(i+j*4096)
     if(list)for(let k=0;k<list.length;k++)fn(list[k])
   }
 }
 solve(next,prevY,mounted=false,radius=mounted?.63:.285,jump=0){
  let x=next.x,z=next.z
  const f=floorAt(x,z,prevY,mounted)
  const push=(ax,az,r)=>{
    const dx=x-ax,dz=z-az,d2=dx*dx+dz*dz
    if(d2>=r*r)return
    if(d2<1e-8){x+=r;return}
    const add=r/Math.sqrt(d2)-1
    x+=dx*add;z+=dz*add
  }
  const test=b=>{
    if(!mounted&&b.mode==='horse')return
    if(f+jump>b.max+.01||f+(mounted?2.5:1.68)<b.min)return
    if(x<b.x0-radius||x>b.x1+radius||z<b.z0-radius||z>b.z1+radius)return
    if(b.a){
       const a=nearestPoint(b.a,b.b,x,z)
       if(b.crest&&f+jump>mix(b.crest[0],b.crest[1],clamp((a.z-b.a.z)/(b.b.z-b.a.z)))+.01)return
       push(a.x,a.z,radius+b.thickness)
    }else if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1){
       const sel=Math.min(x-b.x0,b.x1-x,z-b.z0,b.z1-z)
       if(x-b.x0===sel)x=b.x0-radius
       else if(b.x1-x===sel)x=b.x1+radius
       else if(z-b.z0===sel)z=b.z0-radius
       else z=b.z1+radius
    }else push(clamp(x,b.x0,b.x1),clamp(z,b.z0,b.z1),radius)
  }
  for(let i=0;i<2;i++)this.around(x,z,radius+.3,test)
  if(this.ecology)for(const obj of this.ecology.colliders(x,z,radius+1.2))push(obj.x,obj.z,radius+obj.r)
  const circle=Math.hypot(x,z)
  if(circle>BORDER){x*=BORDER/circle;z*=BORDER/circle}
  next.x=x;next.z=z
  next.y=floorAt(x,z,prevY,mounted)
  return next
 }
 camera(a,b){
   const dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,len=Math.sqrt(dx*dx+dy*dy+dz*dz)
   // Gather the streamed trees and boulders once for the whole camera arm.
   // A branch passing the lens fades independently in the foliage shader.
   const natural=this.ecology?.colliders((a.x+b.x)*.5,(a.z+b.z)*.5,len*.5+.24)
   const steps=Math.max(1,Math.ceil(len*6.2))
   for(let i=1;i<=steps;i++){
     const t=i/steps,x=a.x+dx*t,z=a.z+dz*t,y=a.y+dy*t
     if(ground(x,z)+.25>=y)return Math.max(.03,(i-1)/steps)
     if(natural)for(const c of natural){
       if(y<c.base||y>c.top+.14)continue
       if(sq(x-c.x,z-c.z)<(c.r+.198)**2)return Math.max(.039,(i-1)/steps)
     }
     let block=false
     this.around(x,z,.15,s=>{
       if(s.mode==='horse'||y>s.max+.08||y<s.min||s.a||s.max-s.min<1.42)return
       if(x>s.x0-.125&&x<s.x1+.125&&z>s.z0-.125&&z<s.z1+.125)block=true
     })
     if(block)return Math.max(.04,(i-1)/steps)
   }
   return 1
 }
}
