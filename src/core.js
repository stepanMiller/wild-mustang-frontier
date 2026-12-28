export const TAU=Math.PI*2
export const clamp=(x,min=0,max=1)=>x<min?min:x>max?max:x
export const mix=(a,b,t)=>a+(b-a)*t
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const ease=(a,b,k,t)=>mix(a,b,1-Math.exp(-k*t))
export const fract=x=>x-Math.floor(x)
export const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a))
export const approach=(x,target,step)=>x<target?Math.min(x+step,target):Math.max(x-step,target)
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const sq=(x,z)=>x*x+z*z
export function rng(seed){
 let state=seed|0
 return ()=>{state=state+0x6D2B79F5|0
   let n=state;n=Math.imul(n^n>>>15,n|1);n^=n+Math.imul(n^n>>>7,n|61)
   return ((n^n>>>14)>>>0)/4294967296
 }
}
const ntable=new Float32Array(512*512)
const roll=rng(18830717)
for(let i=0;i<ntable.length;i++)ntable[i]=roll()*2-1
export function noise(x,z){
 const a=Math.floor(x),b=Math.floor(z)
 let u=x-a,v=z-b;u*=u*(3-2*u);v*=v*(3-2*v)
 const x1=a&511,x2=(a+1)&511,z1=(b&511)<<9,z2=((b+1)&511)<<9
 return mix(mix(ntable[z1|x1],ntable[z1|x2],u),mix(ntable[z2|x1],ntable[z2|x2],u),v)
}
export function makePath(points,width,loop=false){
 const lines=[]
 for(let i=1;i<points.length+(loop?1:0);i++){
   const [x,z]=points[i-1],p=points[i%points.length],dx=p[0]-x,dz=p[1]-z
   lines.push({x,z,dx,dz,inv:1/(dx*dx+dz*dz),a:Math.min(x,p[0])-width-9,b:Math.max(x,p[0])+width+9,c:Math.min(z,p[1])-width-9,d:Math.max(z,p[1])+width+9})
 }
 return {points,width,lines}
}
export function lineDistance(x,z,s){
 const dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)*s.inv)
 return Math.sqrt(sq(dx-t*s.dx,dz-t*s.dz))
}
export function pathDistance(x,z,path,max=1e4){
 let a=max
 for(const l of path.lines){if(x<l.a||x>l.b||z<l.c||z>l.d)continue
   a=Math.min(a,lineDistance(x,z,l))
 }
 return a
}
export function nearestPoint(a,b,x,z){
 const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))
 return {x:a.x+dx*t,z:a.z+dz*t}
}
