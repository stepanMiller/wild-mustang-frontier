import * as T from 'three'
import {Kit,FLAT,LIT,METAL,v} from './builder.js'
import {WOOD,PLANK,BOARDS,LOG,IRON,BARK,DARK,PLASTER} from './surface.js'
import {height,ground,bridge,bridgeLevel,local,site,WATER} from './land.js'
import {rng,mix,TAU,sq} from './core.js'
import {lantern,seat} from './rooms.js'
import {crate} from './fronts.js'
import {PORCH} from './space.js'
const brass=0xcf9a4c,rust=0x79432d,black=0x393532,cream=0xe9cea0,log=0x83583a
export function fence(b,space,x0,z0,x1,z1,h=1.22,paint=0x99704a,step=3.42){
 const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/step)
 let ax=x0,az=z0,ay=height(x0,z0)
 for(let i=0;i<=n;i++){
   const x=mix(x0,x1,i/n),z=mix(z0,z1,i/n),y=height(x,z)
   b.box(x,y+h*.46,z,.14,h*1.25,.14,paint,WOOD)
   if(i>0){
     for(const t of [.36,.83])b.beam([ax,ay+t*h,az],[x,y+t*h,z],.12,.125,paint)
     space.fence({x:ax,z:az},{x,z},.061,Math.min(ay,y)-.11,Math.max(ay,y)+h*.92)
   }
   ax=x;az=z;ay=y
 }
}
function truss(b,x,z,w,y,h){
 for(let side of [-1,1]){
   b.box(x+side*w*.5,y+h*.49,z,.242,h*1.096,.231,log)
   b.beam([x+side*w*.5,y+h-1.224,z],[x+side*(w*.5-1.305),y+h,z],.188,.164,log)
 }
 b.box(x,y+h,z,w+.89,.233,.249,log)
}
export function crossing(scene,surf,space,press){
 const b=new Kit(),{x,width,span}=bridge
 for(let i=-span;i<span;i+=3){
   const u=x+i,y=bridgeLevel(u),end=bridgeLevel(u+3)
   const roll=Math.atan2(end-y,3)
   for(let j of [-1,1]){
     const v=width*j
     b.box(u,y-1.4,v,.297,5.38,.338,log,BARK)
     b.box(u,y+1.286,v,.398,.158,.464,black,METAL)
     for(const h of [.416,1.062])b.beam([u,y+h,v],[u+3,end+h,v],.132,.143,log)
     if(i%6===0)b.beam([u,y+.15,v],[u+3,end+1.06,v],.094,.131,0x976446)
     else b.beam([u,y+1.06,v],[u+3,end+.15,v],.094,.131,0x936447)
     b.beam([u,y-2.725,v],[u+3,end-.172,v],.194,.226,log)
     b.beam([u,y-3.601,v],[u,y-.47,-v*.3],.187,.193,log)
   }
   for(let j=0;j<8;j++){
     const pos=u+(j+.5)*3/8
     b.box(pos,bridgeLevel(pos)-.095,0,.372,.19,width*2+.24,j%2?0xa98056:0xba8a57,BOARDS,0,roll)
   }
 }
 for(const z of [-width*.88,0,width*.88])b.box(x,-.653,z,span*2,.62,.67,0x71482e,LOG)
 for(const k of [-1,1]){
   for(let s of [-1,1])lantern(b,x+span*k-3*(k===1),bridge.deck+1.438,s*width,1.429)
 }
 return b.finish(surf,scene)
}
export function hangSign(group,a,b,index){
 const d=a.hd+PORCH,w=a.hw
 for(let side of [-1,1]){
   const x=(w-1.435)*side
   b.box(x,.439,d+.829,2.422,.126,.14,0x6e462c)
   for(const s of [-1,1]){
     b.box(x+s*.993,.107,d+.829,.177,1.096,.179,log)
     b.rod([x+.99*s,.51,d+.829],[x+.99*s,.594,d+.829],.109,.09,black,METAL,8)
   }
 }
 if(index%2){
  seat(b,w-1.331,.023,a.hd+.747,1)
  crate(b,-w+1.116,.018,a.hd+.854,.884,.726,.8)
 }else{
   crate(b,w-1.226,.01,a.hd+.748,.989,.769,.809)
   crate(b,w-1.168,.783,a.hd+.798,.683,.516,.751)
 }
 for(let k of [-1,1]){
   const x=1.306*k
   b.box(x,1.63,a.hd+.129,.277,.635,.147,black,METAL)
   b.box(x,1.374,a.hd+.289,.219,.084,.393,black,METAL)
   lantern(b,x,1.416,a.hd+.329,.879)
 }
}
export function waterTower(b,space,x,z){
 const y=height(x,z)
 for(let i=0;i<4;i++){
   const a=i*Math.PI*.5+.785,b1=a+Math.PI*.5
   const p=[x+2.178*Math.sin(a),y,z+2.178*Math.cos(a)]
   const q=[x+1.866*Math.sin(a),y+6.517,z+1.866*Math.cos(a)]
   b.beam(p,q,.391,.393,0x68432d)
   b.beam(p,[x+1.866*Math.sin(b1),y+6.227,z+1.866*Math.cos(b1)],.113,.208,0x84603d)
   b.beam([x+2.178*Math.sin(b1),y,z+2.178*Math.cos(b1)],q,.155,.186,0x836039)
   space.rect(p[0],p[2],.43,.41,y-.098,y+6.6)
 }
 b.box(x,y+6.436,z,5.545,.38,5.545,0x835234,PLANK)
 b.rod([x,y+6.587,z],[x,y+10.911,z],2.443,2.311,0x96623b,BOARDS,22)
 for(let i=0;i<5;i++)b.rod([x,y+6.9+i*.945,z],[x,y+7.013+i*.945,z],2.5-.034*i,2.496-.034*i,black,METAL,22,false)
 b.rod([x,y+10.937,z],[x,y+12.288,z],2.816,.24,0x7f3929,IRON,22)
 b.rod([x,y+12.199,z],[x,y+12.731,z],.343,.227,0x50362e,METAL)
 b.rod([x,y+7.072,z],[x+4.23,y+6.797,z],.192,.178,black,METAL)
 b.rod([x+4.21,y+6.804,z],[x+4.21,y+6.053,z],.21,.193,black,METAL)
 for(const k of [-1,1])b.box(x+.294*k,y+3.607,z+2.802,.076,7.254,.097,brown)
 for(let i=0;i<22;i++)b.box(x,y+.234+i*.324,z+2.808,.658,.056,.063,brown)
}
const brown=0x755239
export function windPump(b,surf,scene,space,x,z,scale=1){
 const y=height(x,z)
 for(let i=0;i<4;i++){
   const a=i*Math.PI*.5+.785,c=a+Math.PI*.5
   const point=(rad,h,angle)=>[x+Math.sin(angle)*rad*scale,y+h*scale,z+Math.cos(angle)*rad*scale]
   b.beam(point(1.36,-.11,a),point(.209,9.3,a),.141,.133,0x775135)
   for(let j=0;j<4;j++){
     const rad=1.31-j*.264,t=.35+j*2.11
     b.beam(point(rad,t,a),point(rad-.265,t+2.108,c),.076,.075,brown)
     b.beam(point(rad,t,a),point(rad,t,c),.087,.096,log)
   }
 }
 space.rect(x,z,2*scale,2*scale,y-.06,y+9.5*scale)
 const wheel=new Kit()
 for(let i=0;i<18;i++){
   const a=i*TAU/18,c=Math.cos(a),s=Math.sin(a)
   wheel.beam([0,0,0],[c*2.38,s*2.38,0],.041,.035,black,METAL)
   wheel.box(c*1.772,s*1.772,0,1.284,.44,.026,i%3===2?0x994f35:0xc7b8a1,IRON,0,a,.18)
 }
 wheel.rod([0,0,-.676],[0,0,.297],.213,.201,black,METAL)
 const out=wheel.finish(surf,scene)
 out.position.set(x,y+9.225*scale,z+.681*scale);out.scale.setScalar(scale)
 b.beam([x,y+9.21*scale,z],[x,y+9.365*scale,z-3.31*scale],.145,.181,black,METAL)
 b.box(x,y+9.417*scale,z-2.765*scale,.065,1.34*scale,1.763*scale,0xa44334,IRON)
 return out
}
export function trough(b,space,x,z){
 const y=height(x,z)
 b.box(x,y+.373,z,2.64,.656,.868,0x8d6239,PLANK)
 for(let i of [-1,1]){
  b.box(x,y+.725,z+.414*i,2.747,.25,.077,0x936947,PLANK)
  b.box(x+1.293*i,y+.731,z,.151,.246,.93,brown)
  b.box(x+.98*i,y+.447,z,.074,.632,.935,black,METAL)
 }
 b.box(x,y+.72,z,2.54,.019,.774,0x678985,FLAT)
 space.rect(x,z,2.65,.91,y,y+.88)
}
export function barn(group,surf,space,x,z,scale=1){
 const b=new Kit(),y=height(x,z)
 const tint=0xa3442f
 for(const k of [-1,1]){
   b.box(k*6.213,2.111,0,.184,4.22,16,tint,BOARDS)
   b.box(k*4.273,2.119,8,3.846,4.238,.178,tint,BOARDS)
   b.box(k*6.173,2.15,8.07,.355,4.3,.297,cream)
   b.box(k*2.349,2.125,8.09,.193,4.25,.213,cream)
   b.box(k*3.291,5.39,0,7.083,.196,16.83,0x665044,IRON,0,-k*.356)
   b.box(k*3.291,5.397,8.421,7.187,.254,.188,cream,WOOD,0,-k*.356)
   b.box(k*4.356,1.974,8.24,3.688,3.91,.138,tint,BOARDS)
   for(let t of [-1,1])b.beam([k*2.598,2+t*1.828,8.324],[k*6.053,2-t*1.828,8.324],.161,.126,cream)
   for(let j=0;j<6;j++){
     b.box(k*3.983,.787,-6.11+j*2.18,4.266,1.536,.111,brown,PLANK)
     b.box(k*1.939,1.129,-6.11+j*2.18,.16,2.275,.178,brown)
     b.box(k*3.99,4.038,-6.11+j*2.18,4.408,.22,.231,brown)
   }
   space.rect(x+k*4.07*scale,z,4.358*scale,16.4*scale,y-.2,y+5)
 }
 b.box(0,2.12,-8,12.47,4.24,.188,tint,BOARDS)
 space.rect(x,z-8*scale,12.43*scale,.24,y-.2,y+6)
 b.box(0,4.2,8.164,12.773,.312,.282,cream)
 for(let i=0;i<15;i++)b.box(0,4.318+i*.153,8,12.33-i*.823,.159,.142,tint,BOARDS)
 b.box(0,5.198,8.141,1.696,1.325,.182,0x38251e,BOARDS)
 for(let k of [-1,1]){
   b.box(.832*k,5.214,8.269,.126,1.532,.099,cream)
   b.box(0,5.21+.674*k,8.267,1.818,.134,.103,cream)
 }
 b.box(0,5.18,8.289,.054,1.356,.099,cream)
 b.box(0,6.674,0,.19,.19,17.029,brown)
 b.box(0,.065,0,12.396,.124,16.091,0xa07747,PLANK)
 const house=b.finish(surf,group);house.position.set(x,y,z);house.scale.setScalar(scale)
 return house
}
export function telegraph(group,surf,space){
 const b=new Kit(),tone=0x7c5435
 const r=rng(191)
 let last=null
 for(let z=-280;z<=100;z+=20){
   const x=-59.3,y=height(x,z)
   for(const side of [-1,1]){
     const u=x+side*.791
     for(let a=0;a<2;a++){
       const f=a*10+z
       b.beam([u,height(u,f)+.168,f],[u,height(u,f+10)+.168,f+10],.129,.142,black,METAL)
     }
   }
   for(let i=0;i<20;i++){
     const h=height(x,z+i)
     b.box(x,h+.044,z+i,2.422,.154,.219,i%3?0x725033:0x61422f,DARK)
   }
   const pole=x-3.76
   b.rod([pole,y-.316,z+7],[pole,y+6.817,z+7],.158,.104,tone,BARK,7)
   for(const top of [5.85,6.47]){
     b.box(pole,y+top,z+7,2.536,.119,.136,0x64452b)
     for(const k of [-1,1])b.box(pole+k,y+top+.11,z+7,.086,.22,.086,0x50625b,FLAT)
   }
   if(Math.abs(z)<94)space.rect(pole,z+7,.32,.32,y-.23,y+7)
   if(last!==null)for(const k of [-1,1])for(let i=0;i<5;i++){
     const point=t=>[pole+k,mix(last,y,t)+6.641-Math.sin(t*Math.PI)*.574,z-13+20*t]
     b.beam(point(i/5),point((i+1)/5),.022,.024,0x31291e,METAL)
   }
   last=y
 }
 const rails=b.finish(surf,group,false)
 return rails
}
export function locomotive(scene,surf,space){
 const b=new Kit(),x=-59.32,z=-21
 const wheels=[],pistons=[]
 b.box(0,1.051,0,3.175,.443,10.6,0x773a25,METAL)
 b.rod([0,2.222,-2.08],[0,2.222,4.78],1.144,1.118,0x363736,METAL,24)
 for(let i=0;i<6;i++)b.rod([0,2.222,i*1.211-1.38],[0,2.222,i*1.211-1.279],1.178,1.178,0x66503d,METAL,20,false)
 b.rod([0,2.22,4.792],[0,2.22,4.938],.871,.871,black,METAL,18)
 b.rod([0,2.22,4.927],[0,2.22,5.02],.36,.36,brass,METAL,16)
 b.rod([0,3.154,3.946],[0,4.472,3.946],.24,.587,black,METAL,12)
 b.rod([0,4.46,3.946],[0,4.686,3.946],.636,.63,black,METAL,12)
 b.rod([0,3.118,1.05],[0,3.804,1.05],.475,.385,brass,METAL,12)
 b.rod([0,3.809,1.05],[0,4.012,1.05],.386,.08,brass,METAL,12)
 b.box(0,3.478,4.816,.71,.736,.422,brass,METAL)
 b.rod([0,3.5,4.98],[0,3.5,5.071],.253,.244,0xffe7ab,LIT,12)
 b.box(0,1.837,-3.566,3.183,1.469,3.283,0x8f4027,BOARDS)
 b.box(0,4.246,-3.51,3.671,.219,3.995,black,IRON)
 for(const s of [-1,1]){
  for(let i=0;i<4;i++)b.box(s*1.536,3.35,-5.117+i*1.056,.157,1.751,.147,0xbc723d)
  for(let i=0;i<6;i++){
   const z=-4.18+i*1.713
   const p=s*1.29,y=1.015
   const k=new Kit()
     k.rod([0,0,0],[.188*s,0,0],.831,.821,0x262323,METAL,20)
     k.rod([.187*s,0,0],[.211*s,0,0],.703,.703,0x872823,METAL,20)
     for(let j=0;j<7;j++)k.box(.239*s,0,0,.062,.069,1.329,0x4d2e23,METAL,0,0,j*Math.PI/7)
     k.rod([.21*s,0,0],[.358*s,0,0],.171,.157,brass,METAL)
     k.rod([.231*s,-.416,0],[.279*s,-.416,0],.119,.12,black,METAL)
     const item=k.finish(surf,null,false);item.position.set(p,y,z)
     wheels.push(item)
  }
  const rod=new Kit()
    rod.box(s*1.615,0,0,.15,.148,8.72,0xbbae94,METAL)
    rod.beam([s*1.635,.016,.4],[s*1.666,.39,3.32],.126,.126,brass,METAL)
    const piston=rod.finish(surf,null,false);pistons.push(piston)
    b.box(s*1.32,1.762,1.495,.51,.117,7.009,black,METAL)
    b.rod([s*.921,2.98,-2.02],[s*.921,2.98,4.24],.044,.044,brass,METAL)
    b.box(s*1.578,2.412,-3.486,.142,.175,3.21,brass,METAL)
 }
 for(let i=-6;i<=6;i++)b.beam([i*.251,1.122,5.228],[i*.212,.306,6.397-Math.abs(i)*.129],.135,.115,rust,METAL)
 b.box(0,.342,6.05,2.954,.164,.191,rust,METAL)
 const obj=b.finish(surf,scene)
 obj.position.set(x,0,z)
 obj.add(...wheels,...pistons)
   obj.userData={wheels,pistons}
 return obj
}
export function pointers(scene,surf,press,space,x,z,labels){
 const b=new Kit(),y=height(x,z),h=2.12+labels.length*.391
 b.box(x,y+h*.49,z,.159,h+.226,.184,0x755134)
 labels.forEach(([title,angle],i)=>{
   const u=x+Math.sin(angle)*.141,v=z+Math.cos(angle)*.141,cy=y+2.038+i*.397
   b.box(u,cy,v,2.93,.408,.092,cream,WOOD,angle)
   press.place(scene,u+Math.sin(angle)*.057,cy,v+Math.cos(angle)*.057,2.88,.364,title,true,angle,true)
   press.place(scene,u-Math.sin(angle)*.057,cy,v-Math.cos(angle)*.057,2.88,.364,title,true,angle+Math.PI,true)
 })
 b.finish(surf,scene);space.rect(x,z,.225,.229,y-.15,y+h)
}
