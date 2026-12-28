import * as T from 'three'
import {Kit,METAL,GLASS,FLAT,LIT} from './builder.js'
import {WOOD,BOARDS,PLANK,LOG,PAINT,IRON,PLASTER,DARK,BARK} from './surface.js'
import {FLOOR,LEVEL,DOOR,PORCH,stair} from './space.js'
import {rng} from './core.js'
const steel=0x39332e,pine=0x99693f,brass=0xb2884e,mortar=0x887769
export function railing(b,x0,z0,x1,z1,y,h,tint,thin=false){
 const len=Math.hypot(x1-x0,z1-z0),n=Math.ceil(len/(thin?.215:.46))
 for(let j=0;j<=n;j++){
   const t=j/n,col=j===0||j===n||j%10===0,w=col?.116:thin?.049:.073
   const x=x0+(x1-x0)*t,z=z0+(z1-z0)*t
   b.box(x,y+h*.5,z,w,h,w,tint,WOOD)
   if(thin)b.box(x,y+h*.63,z,w*1.42,.094,w*1.42,tint,WOOD)
 }
 for(const dy of [h,.12])b.beam([x0,y+dy,z0],[x1,y+dy,z1],.085,dy>.5?.125:.079,tint,WOOD)
}
export function crate(b,x,y,z,w=.86,h=.72,d=.82,tint=0xbe945d){
 b.box(x,y+h/2,z,w,h,d,tint,PLANK,0,0,0,1.66)
 for(const side of [-1,1]){
  for(const dy of [.072,h-.072])b.box(x,y+dy,z+side*d*.5,w+.028,.107,.045,0x865b34,WOOD)
  for(const dx of [-w*.425,w*.425])b.box(x+dx,y+h*.5,z+side*d*.5,.09,h,.066,0xaf7f49,WOOD)
 }
 b.beam([x-w*.414,y+.12,z+d*.5+.027],[x+w*.414,y+h-.12,z+d*.5+.027],.092,.042,0xcaa06a)
}
function windowFrames(b,x,y,z,w,h,tint,trim,shutters=false){
 b.box(x,y,z,w,h,.032,0x8da7ae,GLASS)
 for(const s of [-1,1]){
   b.box(x+s*w*.5,y,z,.134,h+.13,.197,trim)
   b.box(x,y+s*h*.5,z,w+.21,s>0?.156:.109,.237,trim)
   if(shutters){
    const dx=x+s*(w*.69+.103)
    b.box(dx,y,z+.025,.34*w,h+.04,.105,tint,BOARDS)
    for(let sign of [-1,1])b.box(dx,y+h*.31*sign,z+.11,.37*w,.095,.088,trim)
   }
 }
 b.box(x,y-h*.5-.12,z+.054,w+.36,.11,.318,trim)
 b.box(x,y+h*.5+.12,z+.065,w+.41,.095,.281,trim)
 b.box(x,y,z+.032,.049,h,.071,trim)
 for(let j of [-1,1])b.box(x,y+h*.173*j,z+.034,w,.048,.078,trim)
}
function doorLeaf(surf,w,color,left){
 const b=new Kit(),x=left?w*.5:-w*.5
 b.box(x,1.225,0,w,2.45,.089,color,BOARDS)
 for(const side of [-1,1]){
   for(const y of [.532,1.69]){
     const h=y<1?.73:1.14
     b.box(x,y,side*.045,w*.68,h,.023,0x76513b,DARK)
     b.box(x,y,side*.054,w*.55,h*.85,.035,color,PLANK)
     for(const k of [-1,1]){
       b.box(x+k*w*.343,y,side*.063,.034,h,.042,pine)
       b.box(x,y+k*h*.49,side*.063,w*.695,.04,.042,pine)
     }
   }
   const handle=x*1.76
   b.box(handle,1.05,side*.061,.12,.23,.041,brass,METAL)
   b.rod([handle,1.05,side*.056],[handle,1.05,side*.14],.042,.072,brass,METAL,10)
   for(const h of [.29,2.06])b.box(x*.27,h,side*.056,w*.25,.069,.039,steel,METAL)
 }
 return b.finish(surf)
}
function frontWall(a,b,group,surf,level,doors){
 const w=a.hw,z=a.hd,y=level*LEVEL
 const trim=a.trim,tint=a.paint
 const gap=level&& !a.balcony
 const wall=(x0,x1,base,high)=>{
   if(x1-x0<.01)return
   b.box((x0+x1)/2,y+(base+high)/2,z,x1-x0,high-base,.2,tint,PLANK)
 }
 if(gap)wall(-DOOR,DOOR,0,LEVEL)
 else{
   wall(-DOOR,DOOR,2.5,LEVEL)
   b.box(0,y+2.739,z+.104,DOOR*2.23,.22,.199,trim)
   for(let s of [-1,1]){
     b.box(s*DOOR,y+1.26,z,.174,2.62,.307,trim)
     b.box(s*DOOR,y+.172,z+.011,.222,.341,.344,trim)
     const door=doorLeaf(surf,DOOR-.079,a.id==='hotel'?0x764238:0xaa7441,s<0)
     door.position.set(s*(DOOR-.074),y,z)
     group.add(door);doors.push({door,side:s,level})
   }
 }
 for(const k of [-1,1]){
   const count=w>5.9?2:1
   const area=(w-DOOR)/count,ww=Math.min(level?1.36:2.24,area-(level?.87:.79))
   const lo=level?.62:.69,high=level?2.48:2.58
   for(let i=0;i<count;i++){
     const centre=DOOR+(i+.5)*area
     const win=k*centre
     wall(win-ww*.5,win+ww*.5,0,lo)
     wall(win-ww*.5,win+ww*.5,high,LEVEL)
     wall(win-area*.5,win-ww*.5,0,LEVEL)
     wall(win+ww*.5,win+area*.5,0,LEVEL)
     windowFrames(b,win,y+(lo+high)/2,z+.02,ww,high-lo,tint,trim,level&&area-ww>1.05)
   }
   b.box(k*(w-.06),y+LEVEL/2,z+.076,.212,LEVEL,.22,trim)
 }
}
function exterior(a,b,group,surf,doors,press,index){
 const z=a.hd,w=a.hw,h=LEVEL*a.stories,p=a.paint,trim=a.trim,roof=a.id==='hotel'||a.id==='store'?0x6f4f3d:0x765143
 const porch=z+PORCH
 b.box(0,-.3,0,a.w+.12,.48,a.d+.2,mortar,PLASTER)
 b.box(0,-.094,0,a.w+.23,.185,a.d+.16,0xb58a59,PLANK)
 b.box(0,-.077,z+PORCH*.5,a.w+.31,.154,PORCH+.14,0xcc9c62,PLANK)
 b.box(0,-.24,porch-.02,a.w+.17,.24,.178,0x72533e,WOOD)
 for(let i=0;i<3;i++){
   const top=-(i+1)*.098
   b.box(0,top-.056,porch+.2+i*.342,3.42+.114*i,.111,.36,0xb2895c,BOARDS)
 }
 for(let k of [-1,1]){
   b.beam([1.54*k,-.09,porch+.03],[1.54*k,-.407,porch+1.03],.14,.105,pine)
   b.box(k*w,h*.5,0,.206,h,a.d,0x93744f,LOG)
   b.box(k*(w+.11),h*.5,-z+.033,.155,h,.18,trim)
   b.box(k*(w+.11),h*.5,z-.033,.155,h,.18,trim)
   b.box(k*(w+.108),.181,0,.133,.344,a.d,0x58412d)
   for(let layer=0;layer<a.stories;layer++){
     b.box(k*(w+.124),LEVEL*(layer+1)-.21,0,.14,.22,a.d+.16,trim)
     for(let n=0;n<3;n++)b.box(k*(w+.12),LEVEL*layer+1.63,(n-1)*a.d*.29,.125,3.25,.129,0x966947)
   }
 }
 b.box(0,h*.5,-z,a.w,h,.19,0x735433,LOG)
 b.box(0,h-.069,0,a.w,.14,a.d,0x815d3a,DARK)
 for(let layer=0;layer<a.stories;layer++)frontWall(a,b,group,surf,layer,doors)
 // Upper gallery and a staircase with an actual opening in the ceiling.
 if(a.stories>1){
   const s=stair(a),x=s.u-s.half
   b.box((x-w)*.5,LEVEL-.102,0,x+w,.2,a.d,0xb6915a,PLANK)
   for(const [v0,v1] of [[-z,s.top],[s.bottom,z]])b.box((w+x)*.5,LEVEL-.102,(v0+v1)/2,w-x,.2,v1-v0,0xa57948,PLANK)
   const count=18
   for(let i=0;i<count;i++){
     const run=(s.bottom-s.top)/count,rise=LEVEL/count
     b.box((x+w)*.5,(i+.5)*rise,s.bottom-(i+.5)*run,w-x,rise+.006,run+.05,0x976c3f,PLANK)
     b.box((x+w)*.5,(i+1)*rise,s.bottom-i*run,w-x,.041,.066,0xdaab6a)
     if(i%2===0)b.box(x,(i+1)*rise+.456,s.bottom-(i+.5)*run,.071,.91,.073,0x926137)
   }
   b.beam([x,.93,s.bottom],[x,LEVEL+.99,s.top],.096,.129,0x6c492d)
   railing(b,x,s.top,x,s.bottom,LEVEL,.96,0x925f3c)
   railing(b,x,s.bottom,w,s.bottom,LEVEL,.96,0x925f3c)
 }
 const deck=a.balcony?LEVEL:3.06
 const span=2*Math.ceil(w/3.5)
 b.box(0,deck-.104,z+PORCH*.5,a.w+.41,.20,PORCH+.47,0x885b3a,PLANK)
 b.box(0,deck-.1,porch+.18,a.w+.62,.271,.213,trim)
 b.box(0,deck+.031,porch+.219,a.w+.69,.084,.269,0x77553b)
 for(let i=0;i<=span;i++){
   const x=(i/span*2-1)*(w-.095)
   if(i===span/2)continue
   b.box(x,deck*.5,porch,.19,deck,.196,trim)
   b.box(x,.32,porch,.262,.64,.261,pine)
   b.box(x,.697,porch,.293,.087,.309,trim)
   for(let k of [-1,1]){
     if(i===0&&k===-1||i===span&&k===1)continue
     b.beam([x,deck-.806,porch],[x+k*.66,deck-.17,porch],.109,.119,trim)
   }
   b.beam([x,deck-.71,porch],[x,deck-.154,porch-.57],.109,.11,trim)
   b.box(x,deck-.377,porch,.23,.217,.24,trim)
   b.box(x,.043,porch,.32,.127,.33,steel,METAL)
 }
 for(let k of [-1,1]){
   railing(b,1.85*k,porch,(w-.1)*k,porch,0,.922,trim)
   railing(b,k*(w-.108),z,k*(w-.108),porch,0,.907,trim)
   if(a.balcony)railing(b,k*(w-.11),z,k*(w-.11),porch,LEVEL,.992,trim,true)
 }
 if(a.balcony)railing(b,-w+.1,porch,w-.1,porch,LEVEL,.99,trim,true)
 // Metal roof with an explicit ridge, rafters and a projecting false front.
 for(let k of [-1,1]){
   const half=(w+.53)*.5,rise=w*.258
   const pitch=Math.atan2(rise,2*half)
   b.box(k*half,h+rise*.5-.04,-.276,Math.hypot(half*2,rise),.152,a.d+.42,roof,IRON,0,-k*pitch,0,.72)
   b.box(k*(w+.45),h-.104,-.287,.11,.26,a.d+.454,trim)
   b.beam([0,h+rise,-z-.28],[k*(w+.4),h-.09,-z-.28],.19,.21,pine)
   b.quad([k*w,h,-z],[k*w,h+.04,-z],[0,h+rise,-z],[0,h,-z],p,PLANK,w*.43,rise*.46)
 }
 b.box(0,h+w*.255,-.24,.21,.16,a.d+.418,0x634c36,IRON)
 const signHeight=h+(a.stories>1?.7:.78)
 const cap=signHeight+.69
 b.box(0,h+.656,z+.167,a.w+.12,1.68,.26,p,PLANK)
 const colors=[trim,0x634137,trim,0x916641]
 for(let i=0;i<4;i++)b.box(0,cap-.069+i*.108,z+.215,a.w+.17+i*.172,.112,.26+i*.114,colors[i])
 for(let k of [-1,1]){
   b.box(k*(w-.077),cap-.682,z+.29,.253,1.562,.345,trim)
   b.box(k*(w-.077),cap+.256,z+.29,.47,.187,.49,trim)
   if(index%3===1){
      b.rod([k*(w-.077),cap+.31,z+.29],[k*(w-.077),cap+.68,z+.29],.132,.06,trim,WOOD)
      b.box(k*(w-.077),cap+.654,z+.29,.236,.132,.239,trim)
   }
 }
 const count=Math.round(a.w/.405)
 for(let i=0;i<count;i++)b.box(-w+.29+i*(a.w-.58)/(count-1),cap-.18,z+.395,.091,.15,.14,trim)
 if(index%3===0){
   b.box(0,cap+.455,z+.155,a.w*.56,.72,.23,p,PLANK)
   b.box(0,cap+.85,z+.155,a.w*.59,.14,.43,trim)
   b.box(0,cap+.974,z+.155,a.w*.48,.11,.37,trim)
 }
 if(index%3===2){
   for(let s of [-1,1])b.beam([s*w*.91,cap+.192,z+.23],[0,cap+1.14,z+.23],.21,.34,trim)
   b.box(0,cap+.48,z+.22,a.w*.54,.49,.26,p)
 }
 const sw=Math.min(a.w-1.04,Math.max(6.41,a.title.length*.731))
 b.box(0,signHeight,z+.35,sw+.21,1.016,.113,trim)
 press.place(group,0,signHeight,z+.414,sw,.88,a.title,index%4===1)
 const labelWidth=Math.max(3.02,Math.min(4.88,a.tag.length*.29))
 b.box(0,2.789,z+.206,labelWidth+.1,.374,.081,0x432d20)
 press.place(group,0,2.789,z+.254,labelWidth,.336,a.tag,index%2===1,0,true)
 // Brick flue, cap, narrow chimney pipe.
 const chimney=w*.58
 for(let i=0;i<8;i++)b.box(chimney,h+.254+i*.273,-z*.54,.72,.257,.76,i%2?0xb66f48:0x8c4937,PLASTER)
 b.box(chimney,h+2.292,-z*.54,.935,.214,.959,0x714e3d,PLASTER)
 b.rod([-w*.57,h,-z*.48],[-w*.57,h+2.374,-z*.48],.12,.12,steel,METAL,9)
 b.rod([-w*.57,h+2.335,-z*.48],[-w*.57,h+2.489,-z*.48],.24,.07,steel,METAL)
}
export function frontage(a,group,surf,press,index){
 const b=new Kit(),doors=[]
 exterior(a,b,group,surf,doors,press,index)
 const shell=b.finish(surf,group)
 shell.name='Street / '+a.title
 return doors
}
