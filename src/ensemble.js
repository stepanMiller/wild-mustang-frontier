import {ground,WATER,wet} from './land.js'
import {clamp,dist,turn,approach,mix,ease,smooth,TAU,fract} from './core.js'
import {bearing} from './dialogue.js'
import {straight,detour} from './trail.js'
import {logs} from './frontier.js'

export const point=(x,z)=>({x,z})
export const behind=(p,n,k=0)=>({x:p.x-Math.sin(p.heading)*n+Math.cos(p.heading)*k,z:p.z-Math.cos(p.heading)*n-Math.sin(p.heading)*k})
const stride=v=>v<2.2?mix(1.94,2.23,v/2.2):v<5.62?mix(2.34,3.56,(v-2.2)/3.42):mix(3.71,5.56,smooth(5.62,13,v))
export const people=['ben','clay','isaac','may']
export const horses=['willow','mist','jet','copper','fern','dust','smoke']
export const pack=['willow','jet','copper']
const kinds={willow:'willow',mist:'bay',jet:'black',copper:'dun',fern:'dun',dust:'bay',smoke:'black',pepper:'bay',moss:'dun',buck:'bay'}
const sizes={mist:.672,jet:1.018,copper:.977,fern:.968,dust:.89,smoke:.971,rose:.952,nora:1.034,ward:1.066,ned:.986,watch:1.028,pepper:.981,moss:.936,worker:.966,teamster:1.04}
const colors={mist:0xb7afaa,fern:0xf4f5de,dust:0xcbaa94,pepper:0xeadaaf,buck:0xb59782}
export function makeCast(){
 const roles={}
 for(const [i,id] of [...Object.keys(kinds),'ward','ned','watch','deputy','nora','rose','worker','teamster',...people].entries()){
   roles[id]={id,kind:kinds[id]||'person',resident:people.includes(id),size:sizes[id]||1,color:colors[id],
     active:false,x:0,z:0,y:0,heading:0,turnSpeed:0,clock:i*3.341,phase:i*.365%1,speed:0,jump:0}
 }
 return roles
}
export function place(a,x,z,heading=0,extra={}){
 Object.assign(a,{x,z,y:ground(x,z),heading,speed:0,turnSpeed:0,active:true,jump:0,bow:0,call:0,ears:0,
   look:0,riding:false,posture:'',task:'',aim:null,stance:0,trail:[],planTime:0},extra)
 return a
}
export function gaze(a,b,k=1){
 return clamp(turn(a.heading,bearing(a,b)),-.64,.64)*k
}
export function face(a,b,dt,speed=4){
 a.heading+=turn(a.heading,bearing(a,b))*(1-Math.exp(-speed*dt))
}
export function strideTo(a,target,speed=1.4,gap=.2,plan=false){
 if(!a.active)return
 a.aim=target;a.cruise=speed;a.gap=gap;a.plan=plan
}
export function arrive(a,target,speed=1.4,gap=.24,plan=false){
 if(dist(a,target)<=gap+.13)return true
 strideTo(a,target,speed,gap,plan)
 return false
}
export function circuit(a,points,speed,clock,dwell=2){
 const n=a.index||0
 if(a.rest>clock)return
 const target=points[n%points.length]
 if(arrive(a,target,speed,.32,true)){
    a.index=(n+1)%points.length;a.rest=clock+dwell
 }
}
export function stepActor(a,dt,space,listener,onSound){
 if(!a.active)return
 a.clock+=dt
 let target=a.aim
 const animal=a.kind!=='person'||a.riding
 const x=a.x,z=a.z
 if(target&&a.plan&&space){
   a.planTime=(a.planTime||0)-dt
   const path=a.trail||(a.trail=[])
   while(path.length&&dist(a,path[0])<1.1)path.shift()
   if(a.planTime<=0){
     const d=Math.max(.01,dist(a,target)),q=Math.min(1,12/d)
     const v=point(mix(x,target.x,q),mix(z,target.z,q))
     a.planTime=.67+Math.min(2,dist(a,listener)*.013)
     if(!a.jump&&straight(space,a,v,animal))path.length=0
     else if(!path.length&&dist(a,listener)<90){
       const block=logs.find(l=>Math.abs(l.x-x)<8&&Math.abs(l.z-z)<l.w*.6)
       if((!block||!animal)&&d>2.5)path.push(...detour(space,a,target,animal))
     }
   }
   if(path.length)target=path[0]
 }
 let wish=0,toward=0
 if(target){
    const gap=target===a.aim?a.gap:.1
    const r=Math.max(0,dist(a,target)-gap)
    if(r>.02){
       toward=turn(a.heading,bearing(a,target))
       const max=dt*(animal?mix(5.1,2.38,smooth(1,10,a.speed)):6.52)
       a.heading+=clamp(toward,-max,max)
       wish=Math.min(a.cruise,r*3.4,Math.sqrt(14*r))*clamp(.01+Math.cos(toward)*1.07,.04,1)
       if(animal&&wet(a.x,a.z)>.16)wish=Math.min(wish,4)
    }
 }
 a.turnSpeed=ease(a.turnSpeed||0,clamp(toward*3,-2.57,2.57),7,dt)
 if(!a.jump)a.speed=approach(a.speed,wish,dt*(wish>a.speed?animal?5.35:3.8:9.53))
 const sin=Math.sin(a.heading),cos=Math.cos(a.heading)
 if(a.jump)a.jump+=dt*.966
 if(a.jump>=1)a.jump=0
 if(animal&&!a.jump&&a.speed>1.2&&Math.abs(sin)>.556){
   for(const l of logs){
     const k=(l.x-x)/sin
     if(k>.11&&k<Math.max(1.63,.54*a.speed)&&Math.abs(z+k*cos-l.z)<l.w*.5+.625){
       a.jump=.014;a.speed=Math.max(a.speed,4.171);break
     }
   }
 }
 if(a.speed>.001){
   const step=a.speed*dt,dest={x:x+sin*step,z:z+cos*step}
   if(space)space.solve(dest,a.y,animal,animal?.498*a.size:.248,1.43*Math.sin(Math.PI*a.jump))
   const moved=dist(a,dest)
   if(moved<step*.39)a.speed*=.681
   a.x=dest.x;a.z=dest.z;a.y=dest.y??ground(a.x,a.z)
   const old=a.phase
   a.phase=fract(old+moved/(stride(a.speed)*a.size))
   if(animal&&dist(a,listener)<21&&a.speed>.9&&!a.jump&&((old<.5&&a.phase>=.5)||a.phase<old)){
      onSound('hoof',a.id,a)
   }
 }
 if(a.kind!=='person'){
    a.bow=ease(a.bow||0,(a.stance||0)*(1-smooth(.8,3.2,a.speed)),3.86,dt)
    a.call=ease(a.call||0,a.voice>0?1:0,a.voice>0?6.94:2.53,dt)
    a.look=ease(a.look||0,a.glance||0,3.69,dt)
    a.ears=ease(a.ears||0,clamp((a.alert||0)+a.call),5.14,dt)
 }
 a.voice=Math.max(0,(a.voice||0)-dt)
 a.aim=null;a.stance=0;a.glance=0;a.alert=0
}
export function graze(a,p,near=5){
 if(a.speed>.27)return
 a.stance=dist(a,p)>near?.91*smooth(-.82,.189,Math.sin(a.clock*.543)):0
 if(!a.stance)a.glance=gaze(a,p,.77)
}
export class Tracks{
 constructor(){this.list=[]}
 reset(p){this.list=[point(p.x,p.z)];this.total=0}
 remember(p){
    const a=this.list.at(-1)
    if(!a){this.reset(p);return}
    const d=dist(a,p)
    if(d>18){this.reset(p);return}
    if(d>.48){
      this.list.push(point(p.x,p.z))
      if(this.list.length>136)this.list.shift()
      this.total+=d
    }
 }
 follow(a,p,gap,side=0){
    let end=p,left=gap,yaw=p.heading
    for(let i=this.list.length-1;i>=0;i--){
       const b=this.list[i],d=dist(end,b)
       if(d>0){
          yaw=bearing(b,end)
          if(d>=left){
             const u=left/d
             end=point(mix(end.x,b.x,u),mix(end.z,b.z,u));left=0;break
          }
          left-=d
       }
       end=b
    }
    const offset=side*smooth(5,17,this.total)
    const target=behind({...end,heading:yaw},0,offset)
    const d=dist(a,target)
    if(d<.78||dist(a,p)<1.62&&gap>=2.19&&p.speed<.6)return
    strideTo(a,target,Math.min(14.64,Math.max(d*1.37,p.speed+.7)),.51,true)
 }
}

// A horse is longer than it is wide. Two circles give shoulder and hindquarter
// clearance while still allowing two noses to touch. Keep the child-controlled
// horse responsive and move the other animals into available space.
export function giveRoom(actors,p,space,dt){
 const nearby=[p]
 for(const a of actors)if(a.active&&dist(a,p)<53&&(a.kind!=='person'||a.riding))nearby.push(a)
 for(let j=1;j<nearby.length;j++){
   const b=nearby[j]
   let fx=0,fz=0
   const scale=b.size||1,bx=.523*scale*Math.sin(b.heading),bz=.523*scale*Math.cos(b.heading)
   for(let i=0;i<j;i++){
     const a=nearby[i]
     const dx=b.x-a.x,dz=b.z-a.z
     if(dx*dx+dz*dz>5.71)continue
     const unit=a.size||.951
     const ax=.529*unit*Math.sin(a.heading),az=.529*unit*Math.cos(a.heading)
     const gap=.552*(scale+unit)
     for(let k=-1;k<=1;k+=2)for(let l=-1;l<=1;l+=2){
       const x=dx+bx*k-ax*l,z=dz+bz*k-az*l
       if(x*x+z*z>=gap*gap)continue
       const d=Math.max(.00001,Math.hypot(x,z))
       const add=(gap-d)/d
       fx+=x*add;fz+=z*add
       if(d<.001)fx+=j%2?.32:-.32
     }
   }
   let strength=Math.hypot(fx,fz)
   if(strength<.001)continue
   const step=Math.min(2.89*dt,strength*(1-Math.exp(-10.7*dt)))/strength
   const q=space.solve({x:b.x+fx*step,z:b.z+fz*step},b.y,true,.512*scale,b.jump?Math.sin(b.jump*Math.PI)*1.38:0)
   b.x=q.x;b.z=q.z;b.y=q.y
 }
}
