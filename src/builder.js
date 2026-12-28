import * as T from 'three'
import {TAU,mix} from './core.js'
import {WOOD,PLANK,BOARDS,BARK} from './surface.js'
export const FLAT=-1, METAL=-2, LIT=-3, GLASS=-4, LEAF=-5, TUFT=-6
export function v(x=0,y=0,z=0){return new T.Vector3(x,y,z)}
const UP=v(0,1,0),X=v(1,0,0)
function vec(a){return a.isVector3?a:new T.Vector3(...a)}
const cross=(a,b)=>new T.Vector3().crossVectors(a,b)
const tints=new Map()
const color=c=>{
 if(c.isColor)return c
 if(!tints.has(c))tints.set(c,new T.Color(c))
 return tints.get(c)
}
// Geometry for every fixed prop in the same block is appended to one buffer per material.
export class Kit{
 constructor(){
  this.lists=new Map()
  this.shift=null
 }
 list(tile){
   const key=tile<0?tile:0
   if(!this.lists.has(key))this.lists.set(key,{coord:[],index:[],tint:[],uv:[],norm:[],tile:[],flex:[]})
   return this.lists.get(key)
 }
 point(g,p,c,n,u,w,t,f,shade=1){
   if(this.shift)p=p.clone().applyMatrix4(this.shift)
   g.coord.push(p.x,p.y,p.z);g.tint.push(c.r*shade,c.g*shade,c.b*shade)
   g.norm.push(n.x,n.y,n.z);g.uv.push(u,w);g.tile.push(t);g.flex.push(f)
 }
 quad(a,b,c,d,tint,tile=WOOD,uw=1,vh=1,shade=1,offset=0){
   a=vec(a);b=vec(b);c=vec(c);d=vec(d)
   const normal=cross(b.clone().sub(a),d.clone().sub(a)).normalize()
   const g=this.list(tile),n=g.coord.length/3,col=color(tint)
   const flip=tile===WOOD||tile===BOARDS||tile===BARK
   const tex=(p,u,w,k)=>this.point(g,p,col,normal,flip?w+offset:u,flip?u:offset+w,tile,0,shade*k)
   tex(a,0,vh,.945);tex(b,uw,vh,.945);tex(c,uw,0,1);tex(d,0,0,1)
   g.index.push(n,n+1,n+2,n,n+2,n+3)
 }
 card(base,across,rise,tint,region,flex=1,grass=false,lit=1,skew=0){
   const [l,t,r,b]=region
   const tile=grass?TUFT:LEAF,g=this.list(tile),i=g.coord.length/3
   const a=base.clone().addScaledVector(across,-.5),z=base.clone().addScaledVector(across,.5)
   const h=rise.clone().addScaledVector(across,skew)
   const c=color(tint),axis=cross(across,rise).normalize()
   axis.y=Math.abs(axis.y)+.55;axis.normalize()
   this.point(g,a,c,axis,l,b,tile,flex*.09,lit*.68)
   this.point(g,z,c,axis,r,b,tile,flex*.09,lit*.69)
   this.point(g,z.add(h),c,axis,r,t,tile,flex,lit)
   this.point(g,a.add(h),c,axis,l,t,tile,flex,lit)
   g.index.push(i,i+1,i+2,i,i+2,i+3)
 }
 box(x,y,z,w,h,d,c,t=WOOD,yaw=0,roll=0,pitch=0,freq=1){
   const rot=(yaw||roll||pitch)?new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll,'YXZ')):null
   return this.block(v(x,y,z),w,h,d,c,t,rot,freq)
 }
 block(o,w,h,d,c,t,q=null,freq=1){
   const p=[]
   for(let i=0;i<8;i++){
     const a=v(i&1?w/2:-w/2,i&2?h/2:-h/2,i&4?d/2:-d/2)
     if(q)a.applyQuaternion(q)
     p.push(a.add(o))
   }
   const f=freq*(t===PLANK||t===BOARDS?.46:.55)
   const s=(o.x*.31+o.z*.21+o.y*.13)%1
   const emit=(a,b,e,g,x,y,sun)=>this.quad(p[a],p[b],p[e],p[g],c,t,x*f,y*f,sun,s)
   emit(4,5,7,6,w,h,1);emit(1,0,2,3,w,h,.97)
   emit(5,1,3,7,d,h,.93);emit(0,4,6,2,d,h,.96)
   emit(6,7,3,2,w,d,1.03);emit(0,1,5,4,w,d,.66)
   return this
 }
 beam(a,b,w,d,c,t=WOOD,twist=0){
   const x=vec(a),y=vec(b),axis=y.clone().sub(x)
   const len=axis.length();if(len<1e-5)return
   const q=new T.Quaternion().setFromUnitVectors(UP,axis.normalize())
   if(twist)q.multiply(new T.Quaternion().setFromAxisAngle(UP,twist))
   return this.block(x.clone().lerp(y,.5),w,len,d,c,t,q)
 }
 rod(a,b,r,rt,c,t=WOOD,sides=8,cap=true){
   const p=vec(a),q=vec(b),axis=q.clone().sub(p)
   const h=axis.length()
   if(h<.0001)return
   axis.normalize()
   const side=cross(Math.abs(axis.y)>.97?X:UP,axis).normalize(),front=cross(axis,side)
   const g=this.list(t),col=color(c),first=g.coord.length/3
   for(let k=0;k<=sides;k++){
     const a=TAU*k/sides,n=side.clone().multiplyScalar(Math.cos(a)).addScaledVector(front,Math.sin(a))
     const base=p.clone().addScaledVector(n,r),top=q.clone().addScaledVector(n,rt)
     n.addScaledVector(axis,(r-rt)/h).normalize()
     this.point(g,base,col,n,k/sides*Math.max(r*2.6,.5),h*.54,t,0,.83)
     this.point(g,top,col,n,k/sides*Math.max(r*2.6,.5),0,t,0)
     if(k<sides){
       const u=first+k*2
       g.index.push(u,u+2,u+3,u,u+3,u+1)
     }
   }
   if(cap){
     const s=g.coord.length/3
     for(const [center,radius,sign] of [[p,r,-1],[q,rt,1]]){
       for(let i=0;i<sides;i++){
         const a=TAU*i/sides*sign
         const u=Math.cos(a),w=Math.sin(a)
         const pos=center.clone().addScaledVector(side,radius*u).addScaledVector(front,radius*w)
         this.point(g,pos,col,axis.clone().multiplyScalar(sign),.5+u*.5,.5+w*.5,t,0,sign>0?1:.62)
       }
       const start=sign>0?s+sides:s
       for(let i=1;i<sides-1;i++)g.index.push(start,start+i,start+i+1)
     }
   }
 }
 finish(surf,parent=null,shadow=true){
   const group=new T.Group()
   for(const [key,g] of this.lists){
     if(g.index.length===0)continue
     const geo=new T.BufferGeometry()
     geo.setIndex(g.index)
     for(const [label,array,size] of [['position',g.coord,3],['normal',g.norm,3],['color',g.tint,3],['uv',g.uv,2]])geo.setAttribute(label,new T.Float32BufferAttribute(array,size))
     if(key===0)geo.setAttribute('plank',new T.Float32BufferAttribute(g.tile,1))
     if(key===LEAF||key===TUFT)geo.setAttribute('flex',new T.Float32BufferAttribute(g.flex,1))
     geo.computeBoundingSphere()
     const mat=[surf.town,surf.simple,surf.dark,surf.light,surf.glass,surf.branches,surf.grass][-key]
     const mesh=new T.Mesh(geo,mat)
     mesh.castShadow=shadow&&(key>=METAL||key===LEAF)
     mesh.receiveShadow=key!==LIT&&key!==GLASS
     mesh.userData.generated=true
     group.add(mesh)
   }
   if(parent)parent.add(group)
   this.lists.clear()
   return group
 }
}
export function discard(group){
 group.removeFromParent()
 group.traverse(n=>{if(n.userData.generated)n.geometry.dispose();if(n.isInstancedMesh)n.dispose()})
}
export function instance(name,library,matrices,parent,shadow=false,tints=null){
 if(!matrices.length)return
 const model=library.models[name]
 const center=model.box.getCenter(v())
 const shift=new T.Matrix4().makeTranslation(-center.x,-model.box.min.y,-center.z)
 model.scene.updateMatrixWorld(true)
 model.scene.traverse(source=>{
   if(!source.isMesh)return
   const mesh=new T.InstancedMesh(source.geometry,source.material,matrices.length)
   const local=shift.clone().multiply(source.matrixWorld)
   matrices.forEach((m,i)=>{
     mesh.setMatrixAt(i,m.clone().multiply(local))
     if(tints)mesh.setColorAt(i,tints[i])
   })
   mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.computeBoundingSphere()
   parent.add(mesh)
 })
}
