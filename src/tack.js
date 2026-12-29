import * as T from 'three'
import {Kit,METAL,FLAT,v} from './builder.js'
import {TAU} from './core.js'
const leather=0x592d19,pommel=0x763c1d,hide=0x985531,brass=0xbf8b48
export function saddle(surf){
 const b=new Kit()
 // Wool blanket over a curved wooden tree with two rolled edges, cantle, horn and fenders.
 const cape=(angle,z,r,h,cy)=>v(Math.sin(angle)*r,Math.cos(angle)*h+cy,z)
 function panel(a,z,r,h,cy){
   const end=Math.abs(z)
   const sz=1+.12*Math.cos(z*6)
   const p=cape(a,z,r*sz,h,cy)
   p.y+=.066*(z<0?1:.67)*Math.pow(end/.43,2)
   return p
 }
 function arc(lo,hi,r,h,cy,c,span,pieces=16){
  for(let i=0;i<pieces;i++){
    const a=span*(i/pieces*2-1),u=span*((i+1)/pieces*2-1)
    const p=(x,z)=>panel(x,z,r,h,cy)
    b.quad(p(a,lo),p(a,hi),p(u,hi),p(u,lo),c,FLAT)
  }
 }
 arc(-.429,.373,.312,.302,-.261,0x673d2d,1.775)
 for(let [z,w,tint] of [[-.409,.029,0xddb674],[-.368,.039,0x944129],[-.317,.014,0xe6b46f],[.317,.039,0xbb7352]])arc(z,z+w,.317,.308,-.261,tint,1.775)
 arc(-.282,.297,.307,.339,-.239,leather,1.325)
 arc(-.239,.153,.274,.32,-.202,hide,.934)
 for(const side of [-1,1]){
   for(let j=0;j<8;j++){
     const t=j/8,from=[side*.348,-.242,-.423+t*.784],to=[side*.351,-.312,-.421+t*.784]
     b.beam(from,to,.014,.02,0xefc784,FLAT)
   }
   b.beam([side*.255,.004,.076],[side*.386,-.49,.054],.081,.047,pommel,FLAT)
   b.rod([side*.249,-.135,-.301],[side*.341,-.135,-.301],.129,.127,leather,FLAT,12)
   b.box(side*.317,-.207,-.271,.144,.198,.287,pommel,FLAT)
   b.box(side*.393,-.158,-.27,.038,.124,.31,hide,FLAT)
   b.box(side*.412,-.179,-.27,.012,.055,.047,brass,METAL)
   b.beam([side*.275,-.28,.155],[side*.234,-.475,.147],.063,.066,leather,FLAT)
   b.beam([side*.234,-.475,.147],[side*.049,-.612,.14],.063,.054,leather,FLAT)
 }
 b.rod([-.318,.092,-.337],[.318,.092,-.337],.084,.085,0x50594c,FLAT,12)
 for(const x of [-.212,.155])b.rod([x,.092,-.337],[x+.033,.092,-.337],.091,.091,leather,FLAT)
 b.rod([-.197,.15,-.237],[.197,.15,-.237],.058,.059,pommel,FLAT)
 b.rod([-.171,.119,.164],[.171,.119,.164],.063,.064,leather,FLAT)
 b.rod([0,.116,.161],[0,.239,.198],.052,.033,hide,FLAT)
 b.rod([0,.224,.199],[0,.261,.201],.059,.064,pommel,FLAT)
 return b.finish(surf)
}
export function bridle(surf,head){
 const b=new Kit()
 for(const side of [-1,1]){
   const k=side*.122
   b.beam([k,.21,-.171],[k,-.026,-.051],.021,.025,leather,FLAT)
   b.beam([k,-.026,-.051],[k,-.073,.095],.019,.026,leather,FLAT)
   b.beam([k,.21,-.171],[0,.261,-.185],.017,.031,pommel,FLAT)
   b.beam([k,.138,-.103],[0,.183,.018],.028,.02,hide,FLAT)
   b.beam([k,-.066,.084],[0,.017,.139],.024,.026,leather,FLAT)
   b.rod([k,-.064,.083],[k*1.148,-.065,.081],.033,.034,brass,METAL)
 }
 return b.finish(surf,head)
}
export function stirrups(surf,rider){
 const fittings=[]
 for(const side of [-1,1]){
   const boot=rider.bones[side===1?'LeftFoot':'RightFoot']
   const b=new Kit()
   b.box(0,-.124,.073,.168,.023,.098,brass,METAL)
   for(const k of [-1,1]){
     b.beam([k*.079,-.12,.074],[k*.079,-.017,.067],.019,.031,brass,METAL)
     b.beam([k*.079,-.017,.067],[0,.071,.062],.023,.034,brass,METAL)
   }
   b.box(0,.097,.059,.079,.082,.047,pommel,FLAT)
   fittings.push(b.finish(surf,boot))
 }
 return fittings
}
export class LineStraps{
 constructor(parent){
   const v=new Float32Array(3*6*2*2)
   const g=new T.BufferGeometry()
   this.coords=new T.BufferAttribute(v,3);this.coords.setUsage(T.DynamicDrawUsage)
   g.setAttribute('position',this.coords)
   const index=[]
   for(const start of [0,12])for(let j=0;j<5;j++){
     const i=start+j*2;index.push(i,i+1,i+2,i+1,i+3,i+2)
   }
   g.setIndex(index)
   this.mesh=new T.Mesh(g,new T.MeshBasicMaterial({color:0x482619,side:T.DoubleSide}))
   this.mesh.frustumCulled=false;parent.add(this.mesh)
 }
 update(root,head,seat,clock,slack,hands=null){
   const inverse=new T.Matrix4().copy(root.matrixWorld).invert()
   for(const [sign,start] of [[-1,0],[1,12]]){
     const a=v(.124*sign,-.062,.074).applyMatrix4(head.matrixWorld).applyMatrix4(inverse)
     const hand=hands?.[sign===1?'LeftHand':'RightHand']
     const b=hand?v(0,-.041,.023).applyMatrix4(hand.matrixWorld).applyMatrix4(inverse):v(.122*sign,slack?.123:.27,slack?.074:.375).applyMatrix4(seat.matrixWorld).applyMatrix4(inverse)
     for(let i=0;i<6;i++){
       const t=i/5,curve=Math.sin(Math.PI*t)
       const x=a.x+(b.x-a.x)*t+sign*curve*.128
       const y=a.y+(b.y-a.y)*t-curve*((slack?.179:.102)+.027*Math.sin(clock*3.4))
       const z=a.z+(b.z-a.z)*t
       this.coords.setXYZ(start+2*i,x,y,z);this.coords.setXYZ(start+2*i+1,x,y+.013,z+.006)
     }
   }
   this.coords.needsUpdate=true
 }
}
