import * as T from 'three'
import {Kit,FLAT,LIT,METAL,GLASS,v} from './builder.js'
import {WOOD,PLANK,BOARDS,LOG,IRON,BARK,DARK,PLASTER,STONE,MOSS} from './surface.js'
import {height,ground,site,FORT,CAMP,PLATFORM} from './land.js'
import {ease,TAU,rng,mix,smooth,clamp,dist,sq} from './core.js'
import {waterTower,trough,windPump,fence} from './props.js'
import {crate} from './fronts.js'
import {lantern,seat} from './rooms.js'
import {Letterpress} from './lettering.js'
const wood=0x80573a, dark=0x513320, iron=0x373234, brass=0xca9344, cream=0xf0d6a8
const navy=0x263a4b, ochre=0xbb7641, brick=0x934633, tar=0x42372f
const both=[-1,1],PI=Math.PI
export const gates={
 paddock:{x:-158,z:-111,n:4,angle:0},
 latch:{x:-147,z:-102,n:3.65,angle:PI/2},
 release:{x:-79,z:16,n:5,angle:0}
}
export const railBell={x:-52.6,z:1.7}
export const logs=[{x:-89,z:-114,r:.29,w:11.4},{x:-6,z:-114,r:.31,w:12.56}]
const box=(x,z,y,halfW,halfD,h,space)=>space.rect(x,z,halfW*2,halfD*2,y-.25,y+h)
// Gates pivot visibly on the hinge. The moving panel is also a barrier for
// the player, the film camera and the horses following the player.
class YardGate{
 constructor(scene,surf,space,{x,z,n,angle},reverse=false){
   this.x=x;this.z=z;this.y=height(x,z)
   this.n=n;this.angle=angle;this.shut=angle;this.sign=reverse?-1:1
   this.ax=x-n*.5*Math.cos(angle);this.az=z+n*.5*Math.sin(angle)
   const b=new Kit()
   for(const u of [0,n*.5,n])b.box(u,.99,0,.156,1.743,.142,0x885e3c)
   for(const v of [.37,.815,1.265,1.712])b.box(n*.5,v,0,n+.188,.181,.148,0xb68958,PLANK)
   b.beam([0,.342,.133],[n,1.739,.133],.146,.138,0x7f5130)
   b.beam([n,.342,-.133],[0,1.739,-.133],.16,.124,0x754523)
   for(const y of [.436,1.434]){
     b.rod([0,y-.185,0],[0,y+.165,0],.138,.138,iron,METAL,9)
     b.box(.309,y,0,.676,.082,.182,iron,METAL)
     b.box(n-.221,y,0,.535,.085,.182,iron,METAL)
   }
   for(const d of both){
     const end=n-.43,t=d*.188
     b.box(end,1.258,t,.416,.216,.095,0x695136,METAL)
     b.rod([end,1.277,t],[end,1.277,t+d*.09],.059,.054,brass,METAL)
     const knot=q=>[end+.148*Math.sin(q),1.123+.155*Math.cos(q),t+d*.096]
     for(let j=0;j<14;j++)b.rod(knot(TAU*j/14),knot(TAU*(j+1)/14),.018,.018,brass,METAL,5,false)
     b.box(end,1.50,t,.146,.632,.023,0x924337,FLAT,0,-.093)
   }
   this.node=b.finish(surf,scene)
   this.node.position.set(this.ax,this.y,this.az)
   this.shape=space.moving(x,z,1,1,this.y-.4,this.y+1.831)
   Object.assign(this.shape,{a:{x:this.ax,z:this.az},b:{},thickness:.169})
   this.open=0;this.position(0)
   this.ring={x:x+Math.cos(angle)*(n*.5-.435),z:z-Math.sin(angle)*(n*.5-.435),y:this.y+1.126}
 }
 position(q){
   this.open=q
   const angle=this.angle+this.sign*q*1.495
   this.node.rotation.y=angle
   const {a,b}=this.shape
   b.x=a.x+this.n*Math.cos(angle);b.z=a.z-this.n*Math.sin(angle)
   Object.assign(this.shape,{x0:Math.min(a.x,b.x)-.153,x1:Math.max(a.x,b.x)+.153,z0:Math.min(a.z,b.z)-.153,z1:Math.max(a.z,b.z)+.153})
 }
 step(dt,open,instant=false){
   const target=open?1:0
   if(this.open===target)return
   const val=instant?target:ease(this.open,target,3.55,dt)
   this.position(Math.abs(val-target)<.002?target:val)
 }
}
function gable(b,x,y,z,w,d,rise,material=IRON,color=0x754d3b){
 const h=d*.5+.394
 const slant=Math.atan2(rise,h),len=Math.hypot(h,rise)
 for(const k of both){
   b.box(x,y+rise*.5,z+k*h*.5,w+.95,.162,len+.042,color,material,0,0,k*slant)
   b.box(x,y-.082,z+k*h,w+1.02,.223,.119,0x4f3524)
   for(const s of both){
     const xx=x+s*(w*.5+.368)
     b.beam([xx,y-.07,z+k*h],[xx,y+rise,z],.158,.239,0xe2c698)
   }
 }
 b.box(x,y+rise+.061,z,w+1.11,.12,.19,0x403632,METAL)
}
function windows(b,x,y,z,wide=1,high=1.58){
 b.box(x,y,z,wide+.2,high+.188,.111,cream,PLANK)
 b.box(x,y,z+.066,wide,high,.099,0x25343a,FLAT)
 b.box(x,y,z+.122,.061,high,.069,cream)
 b.box(x,y,z+.118,wide,.071,.061,cream)
 b.box(x,y-high*.5-.088,z+.058,wide+.343,.132,.37,0xe7d3ad)
 b.box(x,y+high*.5+.136,z+.058,wide+.36,.134,.246,0x6a4431)
 for(const side of both){
   const xx=x+side*(wide*.749+.129)
   b.box(xx,y,z,wide*.44,high+.16,.113,0x465048,BOARDS)
   for(const k of both)b.box(xx,y+high*k*.35,z+.079,wide*.445,.101,.108,0x343735)
 }
}
function windowsSide(b,x,s,y,z){
 b.box(x,y,z,.164,1.731,1.186,cream,PLANK)
 b.box(x+.096*s,y,z,.096,1.511,.968,0x29343a,FLAT)
 b.box(x+.156*s,y,z,.071,.086,.976,cream)
 b.box(x+.153*s,y,z,.073,1.565,.072,cream)
 b.box(x+.147*s,y-.875,z,.332,.141,1.416,wood)
}
function quarters(world,x,z,w,d,h,angle,label,color,levels=1){
 const {surf,space,press,fort}=world,b=new Kit(),hh=h*levels
 const parent=new T.Group();fort.add(parent)
 parent.position.set(x,height(x,z),z);parent.rotation.y=angle
 const horiz=Math.abs(Math.cos(angle))>.5
 box(x,z,parent.position.y,(horiz?w:d)*.505,(horiz?d:w)*.51,hh+1.31,space)
 const fd=d*.5
 b.box(0,.133,0,w+.42,.773,d+.44,0x9d856b,STONE)
 b.box(0,hh*.5+.284,0,w,hh,d,color,PLASTER)
 for(const sign of both){
   b.box(sign*(w/2-.164),hh*.5+.245,fd,.217,hh+.077,.262,0xb29667)
   for(let j=0;j<22;j++){
     const dz=fd*((j+.5)/11-1),rise=1.819*(1-Math.abs(dz)/(fd+.39))
     b.box(sign*(w*.5+.033),hh+.213+rise*.49,dz,.151,rise+.1,fd/11+.009,0xb79567,BOARDS)
   }
   b.box(sign*w*.5,hh+.264,0,.284,.198,d+.24,0xe1c28e)
   for(let j=0;j<3;j++)windowsSide(b,sign*w*.5,sign,1.991,(j-1)*d*.29)
   if(levels>1)for(let j=0;j<3;j++)windowsSide(b,sign*w*.5,sign,h+1.991,(j-1)*d*.29)
   for(let j=-1;j<=1;j++)b.box(sign*(w*.5+.163),hh+.97,j*.308,.064,.514,.145,0x382c25,FLAT)
 }
 gable(b,0,hh+.243,0,w,d,1.817,BOARDS,0x544338)
 for(const side of both){
   const u=side*(w*.5-1.33)
   b.box(u,hh+1.502,-.82,.845,2.928,.741,0x9f7151,PLASTER)
   b.box(u,hh+2.963,-.82,.963,.267,.852,0x62412e)
 }
 const bays=Math.floor(w/6.41)
 for(let j=0;j<levels;j++){
   const y=j*h+.36
   for(let i=-bays;i<=bays;i++){
     const u=i*w/(2*bays+1)
     if(!i){
       b.box(0,y+1.228,fd+.019,1.593,2.547,.19,cream)
       b.box(0,y+1.167,fd+.132,1.287,2.335,.122,0x4a4034,BOARDS)
       for(const k of both)for(const v of [.619,1.704])b.box(k*.293,y+v,fd+.222,.435,.851,.08,v>.9?navy:0x664733,PLANK)
       b.box(.497,y+1.12,fd+.241,.103,.131,.13,brass,METAL)
     }else windows(b,u,y+1.598,fd)
   }
   b.box(0,y-.066,fd+1,w+.51,.228,2.501,wood,PLANK)
   for(let s=0;s<=bays*2+1;s++){
     const u=-w*.5+s*w/(bays*2+1)
     b.box(u,y+h*.485,fd+2.016,.192,h+.06,.194,cream)
     for(const side of both)b.beam([u,y+h-.976,fd+2.014],[u+side*.59,y+h-.451,fd+2.009],.114,.114,0xc79863)
     if(j&&s<2*bays+1){
       const span=w/(bays*2+1)
       for(let k=1;k<10;k++)b.box(u+k*span/10,y+.53,fd+2.01,.062,1.056,.066,0xcca879)
       b.box(u+span*.5,y+1.121,fd+2.01,span,.162,.133,cream)
     }
   }
   for(const sign of both)lantern(b,sign*1.229,y+1.634,fd+.193,1.11)
 }
 b.box(0,hh+.139,fd+1.021,w+.837,.184,2.923,0x796349,IRON,0,0,.157)
 b.box(0,hh-.089,fd+2.461,w+.917,.246,.171,0xe4c696)
 for(let i=0;i<3;i++)b.box(0,.047+i*.109,fd+3.011-.309*i,3.52,.121,.383,wood,PLANK)
 if(label)press.place(parent,0,hh-.126,fd+2.577,5.851,.795,label,false,0,true)
 seat(b,-w*.313,.419,fd+1.34,1)
 b.finish(surf,parent)
 surf.shadowSpot(parent,0,.039,.62,w*1.91,d*2.82,.928)
}
// Horse-height, fully enterable stables with a central aisle, open stalls and hay racks.
function stable(world){
 const {surf,fort,space,press}=world
 const y=height(-158,-86),b=new Kit()
 const w=28,d=11,x=-158,z=-88,door=3.147
 const post=(x,z,h=3.744)=>{
   b.box(x,y+h*.5-.09,z,.233,h+.21,.22,wood,LOG)
   space.rect(x,z,.235,.237,y-.318,y+h)
 }
 for(const s of both){
   const xx=x+s*(w*.5+door)*.5,span=w*.5-door
   b.box(xx,y+1.71,z-d*.5,span,3.54,.184,0xaa7149,BOARDS)
   b.box(xx,y+1.691,z+d*.5,span,3.521,.17,0x97613e,BOARDS)
   for(const k of both){
     space.rect(xx,z+d*.5*k,span,.171,y-.193,y+3.66)
     for(const j of [1.7,3.11])b.box(xx,y+j,z+d*.5*k+.121*k,span,.162,.14,dark)
     post(x+s*door,z+k*d*.5)
     for(const dz of [0,1.473]){
       if(dz===0)b.box(x+s*(door+1.45),y+1.416,z+k*(d*.5+.23),2.663,2.933,.173,0x854f35,PLANK)
       b.box(x+s*(door+1.45),y+.195+dz*1.706,z+k*(d*.5+.348),2.672,.147,.126,0xe6bf82)
     }
     b.beam([x+s*(door+.112),y+.24,z+k*(d*.5+.36)],[x+s*(door+2.799),y+2.703,z+k*(d*.5+.36)],.166,.122,cream)
   }
   b.box(x+s*w*.5,y+1.827,z,.217,3.832,d,0x8f5d3b,PLANK)
   space.rect(x+s*w*.5,z,.22,d,y-.22,y+4.33)
   for(let i=0;i<4;i++){
     const u=x+s*(4.88+i*2.988)
     for(const k of both){
       post(u,z+k*2.097)
       const a=z+k*2.07,edge=z+k*5.437
       for(const h of [.334,.832,1.3])b.box(u,y+h,(a+edge)*.5,.111,.206,3.426,0xca9664)
       space.fence({x:u,z:a},{x:u,z:edge},.084,y-.21,y+1.57)
       b.beam([u,y+2.765,a],[u,y+4.876,z],.176,.166,wood)
     }
     b.box(u,y+3.496,z,.224,.256,d+.24,wood)
     if(i%2){
       b.rod([u,y+3.7,z],[u,y+3.08,z],.022,.022,iron,METAL)
       lantern(b,u,y+2.683,z,1.221)
     }
   }
 }
 for(const k of both){
   b.box(x,y+3.353,z+k*5.525,w+.41,.474,.292,0x805133,LOG)
   b.box(x,y+2.988,z+k*5.888,6.29,.697,.129,dark)
   press.place(fort,x,y+2.986,z+k*5.977,6.159,.607,'CAVALRY   STABLES',false,k<0?PI:0,true)
 }
 for(let k=-7;k<=7;k++){
   b.box(x+2*k,y+3.637,z,.136,.211,d+.389,0x754529)
   for(const s of both)b.beam([x+2*k,y+3.694,z+s*d*.5],[x+2*k,y+5.66,z],.194,.166,wood)
 }
 gable(b,x,y+3.62,z,w,d,2.081,BOARDS,0x765039)
 for(const s of both)for(let j=0;j<6;j++)for(let k of both)b.box(x+s*w*.5,y+3.57+(6-j)*.174,z+k*(j+.5)*.917,.203,(6-j)*.342,.935,wood,PLANK)
 b.box(x,y+5.752,z,13.76,1.29,1.89,0xab8556,BOARDS)
 for(let i=-8;i<=8;i++)b.box(x+i*.76,y+5.986,z-.96,.437,.49,.113,0x382e28,FLAT)
 gable(b,x,y+6.341,z,14,2.01,.598,BOARDS,0x584532)
 b.finish(surf,fort)
 surf.shadowSpot(fort,x,y+.03,z,w*1.78,d*2.3,.96)
}
function pennant(parent,x,y,z){
 const cloth=new T.PlaneGeometry(3.44,1.81,16,5)
 const mat=new T.MeshStandardMaterial({color:0x344457,side:T.DoubleSide,roughness:.84,vertexColors:true})
 const a=cloth.attributes.position,c=[]
 for(let i=0;i<a.count;i++){
   const t=a.getX(i),k=a.getY(i)
   const stripe=Math.abs(k)<.32||t<-1.51
   c.push(stripe?5.1:.764,stripe?3.28:.89,stripe?1.16:.91)
 }
 cloth.setAttribute('color',new T.Float32BufferAttribute(c,3))
 const flag=new T.Mesh(cloth,mat)
 flag.frustumCulled=false;flag.position.set(x+1.721,y,z);parent.add(flag)
 const raw=a.array.slice()
 return (t,speed)=>{
   for(let i=0;i<a.count;i++){
     const u=raw[i*3],h=raw[i*3+1],k=(u+1.72)/3.44
     const pulse=Math.sin(t*4.2-5.16*k+.5*h)+.397*Math.sin(t*7.217-12*k+.51*h)
     a.setXYZ(i,u-.113*k*(1+Math.cos(t*4.2-5.16*k)),h-.29*k+.094*k*pulse,.369*k*pulse*(.73+.24*speed))
   }
   a.needsUpdate=true;cloth.computeVertexNormals()
 }
}
function yard(world){
 const {fort,surf,space,press}=world,b=new Kit(),y=height(FORT.x,FORT.z)
 quarters(world,-183,-131,16.7,9,3.43,PI/2,'HEADQUARTERS',0xd9c696,2)
 quarters(world,-183,-112,11.4,8.27,3.342,PI/2,'OFFICERS',0xdab488)
 quarters(world,-183,-96,13.5,8.1,3.384,PI/2,'POST  HOSPITAL',0xe0c99c)
 quarters(world,-154,-144,32,10,3.522,0,'COMPANY   B',0xc69568,2)
 quarters(world,-126,-143,15.41,8,3.482,0,'QUARTERMASTER',0xcb996d)
 quarters(world,-116,-129,10.2,8,3.37,-PI/2,'GUARDHOUSE',0xad7b52)
 quarters(world,-115,-94,15.24,9,3.51,-PI/2,'FORAGE',0xb08057)
 stable(world)
 const rails=[
  [-172,-111,-160,-111],[-156,-111,-134,-111],
  [-172,-111,-172,-93.5],[-172,-82.5,-172,-79],[-172,-79,-144,-79],[-144,-79,-144,-82.5],
  [-147,-111,-147,-103.825],[-147,-100.175,-147,-93.5],
  [-144,-93.5,-134,-93.5],[-134,-111,-134,-93.5],
  [-191,-149,-191,-79],[-191,-79,-173,-79],[-144,-79,-105,-79],
  [-191,-149,-171,-149],[-137,-149,-106,-149],[-106,-149,-106,-118.5],[-106,-109.5,-106,-79]
 ]
 for(const line of rails)fence(b,space,...line,1.78,0xa8805c,3.17)
 world.gates.paddock=new YardGate(fort,surf,space,gates.paddock)
 world.gates.latch=new YardGate(fort,surf,space,gates.latch,true)
 for(const side of both){
   const z=FORT.z+side*4.52
   b.box(-106,y+2.49,z,.486,5.338,.464,wood,LOG)
   b.beam([-106,y+3.112,z],[-106,y+4.735,z-side*1.905],.241,.246,0x976236)
   b.box(-106,y+4.34,z,.565,.114,.51,iron,METAL)
   lantern(b,-105.517,y+2.841,z,1.42)
   space.rect(-106,z,.542,.542,y-.3,y+5.46)
   press.place(fort,-106+side*.275,y+5.181,FORT.z,7.951,1.081,'FORT   RED   BANK',false,PI*.5*side)
 }
 b.box(-106,y+5.16,-114,.501,1.33,10.314,dark,LOG)
 b.box(-106,y+5.891,-114,.787,.254,10.53,0xac7749)
 const poleX=-157,poleZ=-123
 b.box(poleX,y+.12,poleZ,1.142,.556,1.148,0x6e6353,STONE)
 b.rod([poleX,y+.4,poleZ],[poleX,y+14.13,poleZ],.159,.067,cream,WOOD,11)
 b.rod([poleX,y+14.11,poleZ],[poleX,y+14.384,poleZ],.178,.036,brass,METAL)
 b.beam([poleX+.22,y+.55,poleZ],[poleX+.044,y+13.993,poleZ],.024,.03,wood)
 world.flag=pennant(fort,poleX,y+12.932,poleZ)
 space.rect(poleX,poleZ,.557,.557,y-.5,y+14.1)
 trough(b,space,-168,-108.6);trough(b,space,-136.5,-96.4);trough(b,space,-141,-128)
 waterTower(b,space,-133,-85)
 for(let i=0;i<8;i++){
   const x=-127+(i%4)*1.346,z=-134+Math.floor(i/4)*1.085
   crate(b,x,y,z,1.277,.976,1.011)
   if(i%3===1)crate(b,x,y+.976,z,.961,.83,.826)
 }
 box(-125,-133.55,y,2.823,1.131,1.816,space)
 for(const [x,z] of [[-170,-96],[-149,-96],[-169,-85],[-148,-85],[-144,-97],[-121,-89]]){
   for(let i=0;i<3;i++){
     const u=x+.87*(i%2)+.25*Math.floor(i/2),h=y+.295+.59*Math.floor(i/2)
     b.box(u,h,z,.844,.577,1.33,0xd9a243,MOSS)
     for(const s of both)b.box(u,h,z+s*.446,.851,.588,.041,0x694225)
   }
   box(x+.429,z,y,.882,.697,1.217,space)
 }
 for(const [x,z] of [[-167,-116],[-139,-125],[-126,-117],[-155.7,-112],[-144,-108],[-161,-91.5]]){
   b.rod([x,y-.2,z],[x,y+3.43,z],.094,.084,wood,LOG)
   b.beam([x,y+3.36,z],[x+.813,y+3.36,z],.091,.084,iron,METAL)
   lantern(b,x+.614,y+2.78,z,1.3)
   world.town.flames.push({x:x+.614,y:y+3.014,z})
   space.rect(x,z,.18,.18,y-.17,y+3.31)
 }
 b.finish(surf,fort)
}
// A family repairing harness is staying here on the way back from town.
function lodge(b,x,y,z,r,h,phase){
 const p=(i,radius,up)=>[x+radius*Math.sin(i)+.61*up/h,y+up,z+radius*Math.cos(i)-.49*up/h]
 const n=24,cloth=[0xdbc39c,0xd6bc92,0xe5cca4,0xd8c096]
 for(let i=0;i<n;i++){
   const a=i*TAU/n,t=(i+1)*TAU/n
   for(const [j,k] of [[0,.074],[.074,.36],[.36,.88]]){
     if((i===0||i===n-1)&&k<.4)continue
     const pt=(v,s)=>p(v,r*(1-s*.978),h*s)
     b.quad(pt(a,j),pt(t,j),pt(t,k),pt(a,k),j===0?0xa37151:cloth[(i+phase)%4],PLASTER,.418,(k-j)*1.287)
     if(i%3===0)b.beam(pt(a,j),pt(a,k),.029,.037,0xb59c71)
   }
   if(i%2) b.rod(p(a,r*1.072,-.105),p(a,-.201*r,h+1.113+.18*Math.sin(i)),.062,.033,wood,BARK,7)
 }
 for(const s of both){
   const t=s*.126
   b.beam(p(t,r*.654,h*.36),p(t,.32,h*.88),.045,.041,0xb38c6e)
   b.quad(p(t,.293,h*.872),p(t,.796,h*.73),[x+s*1.076+.537,y+h*.93,z+.371],[x+s*.702+.537,y+h+.09,z-.04],0xc9a37a,PLASTER)
   b.beam(p(t*2.017,r,.032),p(t*2.017,r*.66,h*.366),.056,.049,wood)
 }
}
function camp(world){
 const {surf,space,hearth}=world,b=new Kit()
 for(const [i,x,z,r] of [[0,49,-123,3.157],[1,59,-121,2.49]]){
   const y=height(x,z)
   lodge(b,x,y-.058,z,r,r*1.63,i)
   box(x,z,y,r*.811,r*.812,r*1.5,space)
   surf.shadowSpot(hearth,x,y+.012,z,r*4.059,r*4.056,.93)
 }
 const y=ground(51,-114)
 for(let k=0;k<15;k++){
   const a=k*TAU/15
   b.box(51.8+.906*Math.sin(a),y+.127,-110+.906*Math.cos(a),.39,.331,.377,k%2?0x83736a:0x807365,STONE,a,.111)
   if(k%3===1)b.rod([51.8+.61*Math.sin(a),y+.143,-110+.61*Math.cos(a)],[51.8,y+.667,-110],.094,.053,0x412c21,BARK)
 }
 box(51.8,-110,y,.834,.862,.794,space)
 const rack=(x,z)=>{
   for(const k of both){
     for(const s of both)b.rod([x+k*1.56,y-.21,z+s*.62],[x+k*1.56,y+1.83,z-s*.19],.054,.041,wood,LOG)
   }
   b.rod([x-1.84,y+1.434,z],[x+1.84,y+1.434,z],.072,.058,wood,LOG)
   for(let i=0;i<7;i++){
     const a=1.433-i*.142
     for(const k of both)b.box(x-.45,y+a,z+k*.088,1.45,.154,.04,[0xa24730,0xf6deb0,navy,0xa64d38,navy,0xf6deb0,0x984731][i],PLASTER)
   }
   box(x,z,y,1.61,.43,1.68,space)
 }
 rack(43,-117);rack(60,-111)
 for(let k=0;k<4;k++)crate(b,53+k%2*.937,y,-120+Math.floor(k/2)*.92)
 box(53.5,-119.55,y,1,.96,1,space)
 for(const k of both)b.rod([49+k*1.226,y+.167,-107],[49+k*1.477,y+.189,-104.3],.197,.223,0x704b30,BARK)
 const a=world.town.flames
 a.push({x:51.8,y:y+.91,z:-110})
 b.finish(surf,hearth)
 const light=new T.PointLight(0xff9138,0,7.7,1.792)
 light.position.set(51.8,y+.78,-110);hearth.add(light);world.fireLight=light
 const fire=[]
 for(let i=0;i<9;i++){
   const f=new T.Mesh(new T.ConeGeometry(.144,.941,6),new T.MeshBasicMaterial({color:i%2?0xffb342:0xffeb9b,transparent:true,opacity:.712,depthWrite:false}))
   f.position.set(51.8+Math.sin(i*1.439)*.268,y+.535,-110+.28*Math.cos(i*1.439))
   hearth.add(f);fire.push(f)
 }
 world.fire=fire
}
function railWorks(world){
 const {surf,space,press,works}=world,b=new Kit()
 const y=ground(-79,30)
 for(const a of [[-91,16,-81.5,16],[-76.5,16,-67,16],[-91,16,-91,44],[-67,16,-67,44],[-91,44,-67,44]])fence(b,space,...a,1.72,0xa9815b)
 world.gates.release=new YardGate(works,surf,space,gates.release)
 trough(b,space,-87,21)
 for(const k of both){
   b.box(-78+k*5.9,y+1.97,40,.294,4.52,.29,wood,LOG)
   b.box(-78+k*5.9,y+1.97,35,.294,4.52,.29,wood,LOG)
   b.beam([-78+k*5.9,y+2.44,35],[-78+k*4.11,y+3.82,35],.212,.206,dark)
 }
 b.box(-78,y+4.096,37.87,13.6,.19,7.33,0x8d7357,BOARDS,0,0,.153)
 b.box(-78,y+4.353,34.31,13.739,.419,.183,wood)
 for(const x of [-67.85,-86.03]){
   for(let j=0;j<4;j++){
     const z=5.772+j*1.279
     const gy=ground(x,z)
     for(let k=0;k<=j;k++)b.box(x,gy+.134+k*.26,z,3.224,.24,1.144,k%2?wood:0x885c39,PLANK)
   }
   box(x,8.03,ground(x,8),1.66,2.388,1.5,space)
 }
 for(let j=0;j<16;j++){
   const z=121+j*1.06,y=height(-59.32,z)
   b.box(-59.32,y+.02,z,2.648,.186,.236,0x6e4729,DARK,.047*Math.sin(j),0)
   if(j<7)for(const k of both)b.box(-59.32+k*.788,y+.183,z,.136,.181,1.077,iron,METAL)
 }
 for(let i=0;i<5;i++){
   const z=119+i*6.31,x=-64.7-i%2
   for(let j=0;j<=i;j++)b.box(x+j*.188,height(x,z)+.13+j*.061,z,.171,.201,6.047,iron,METAL)
   for(const k of both)b.box(x,height(x,z)+.054,z+1.88*k,1.625,.241,.341,dark)
 }
 for(let i=0;i<4;i++)crate(b,-54.68,height(-54.68,124),123+i*1.05)
 for(const k of both)b.box(-59.32+k*1.739,height(-59.32,138)+1.23,138,.235,2.845,.243,wood)
 for(const k of both)b.box(-59.32,height(-59.32,138)+1.347,138+k*.078,4.524,.189,.166,k>0?cream:brick,WOOD,0,k*.294)
 space.rect(-59.32,138,4.13,.31,-1.43,2.15)
 const x=railBell.x,z=railBell.z,hy=height(x,z)
 for(const k of both){
   b.box(x+.688*k,hy+1.606,z,.201,3.4,.187,0x693a25)
   b.beam([x+.681*k,hy+2.043,z],[x+.16*k,hy+2.91,z],.114,.114,ochre)
 }
 b.box(x,hy+3.041,z,1.912,.304,.252,0xb18a53)
 b.box(x,hy+3.439,z,2.879,.52,.094,wood)
 for(const k of both)press.place(works,x,hy+3.437,z+.062*k,2.8,.437,'SIGNAL',true,k>0?0:PI,true)
 const bell=new Kit()
 for(const [i,l,r,d] of [[0,.115,.116,.193],[.115,.249,.193,.243],[.249,.573,.243,.323],[.573,.706,.323,.449],[.706,.758,.449,.452]]){
   bell.rod([0,-i,0],[0,-l,0],r,d,brass,METAL,16)
 }
 bell.rod([0,-.736,0],[0,-1.72,0],.027,.033,0x733b21,LOG)
 bell.rod([0,-1.59,0],[0,-1.82,0],.089,.079,0xe05432,FLAT)
 world.bell=bell.finish(surf,works)
 world.bell.position.set(x,hy+2.954,z)
 box(x,z,hy,.734,.165,3.684,space)
 world.arm=new T.Group();works.add(world.arm)
 const arm=new Kit()
 arm.box(1.048,0,0,2.636,.454,.088,0xb23627,PLANK)
 arm.box(1.736,0,0,.362,.461,.112,cream,FLAT)
 arm.rod([0,0,-.133],[0,0,.139],.28,.26,iron,METAL)
 arm.finish(surf,world.arm)
 world.arm.position.set(-62.19,4.875,3.495)
 b.box(-62.19,2.636,3.286,.224,5.533,.226,cream)
 space.rect(-62.19,3.28,.229,.228,-.32,5.56)
 b.finish(surf,works)
}
// The engine moves along the same grade as the track. A moving envelope
// brakes it ahead of any horse. Story signals can hold it at the depot.
class Engine {
 constructor(world){
   const {surf,town,space,press}=world
   this.obj=town.engine
   this.x=PLATFORM.x;this.z=-28;this.speed=0;this.clock=0;this.steam=[]
   this.body=space.moving(this.x,this.z,3.64,23.2,-3,13)
   const b=new Kit(),sides=[-1,1]
   b.box(0,.892,-9.678,3.25,.387,6.92,iron,METAL)
   b.box(0,1.803,-9.772,3.121,1.477,6.464,0x853521,BOARDS)
   b.box(0,2.6,-9.782,3.256,.182,6.58,iron,METAL)
   for(let i=0;i<27;i++)b.box(Math.sin(i*13.62)*.986,2.647+.22*Math.cos(i*40.57),-12.1+(i%10)*.525,.643,.412,.672,0x242222,STONE,.69*i,0,.37*i)
   for(const k of sides){
     for(const z of [-12,-10.84,-8.55,-7.226])b.rod([k*.699,.691,z],[k*1.44,.691,z],.527,.525,iron,METAL,14)
     b.box(1.578*k,1.853,-9.923,.076,.98,5.18,iron,METAL)
     press.place(this.obj,1.625*k,1.849,-9.923,4.958,.841,'COPPER   BEND',false,k*PI/2,true)
     b.box(1.62*k,1.92,-3.62,.071,.653,1.943,ochre,PLANK)
     press.place(this.obj,1.675*k,1.92,-3.62,1.881,.57,'27',true,k*PI/2,true)
     b.rod([k*.61,4.321,4.028],[k*.61,4.321,3.887],.05,.068,brass,METAL,8)
   }
   b.box(0,.871,-6.003,1.129,.324,1.521,iron,METAL)
   b.finish(surf,this.obj)
   this.smoke=[]
   if(typeof document!=='undefined'){
     const c=document.createElement('canvas');c.width=c.height=96
     const t=c.getContext('2d'),g=t.createRadialGradient(48,48,0,48,48,48)
     g.addColorStop(0,'#fff');g.addColorStop(.46,'rgba(240,240,255,.58)');g.addColorStop(1,'rgba(240,246,255,0)')
     t.fillStyle=g;t.fillRect(0,0,96,96)
     const map=new T.CanvasTexture(c)
     for(let i=0;i<18;i++){
       const a=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,color:i<14?0x716965:0xe4e4de}))
       this.smoke.push(a);this.obj.add(a)
     }
   }
 }
 step(dt,p,clock,order,actors){
   this.clock+=dt
   const target=order==='wait'?-23:order==='approach'?-10:order==='hold'?-9:
     order==='leave'?73:this.clock%96<38?-23:this.clock%96<66?69:-118
   const delta=target-this.z
   let wish=Math.sign(delta)*Math.min(6.75,Math.sqrt(4.1*Math.abs(delta)),Math.abs(delta)*1.7)
   // Coast to a normal stop at a crossing. Also bound the actual displacement,
   // including the few frames of inertia after the timetable changes direction.
   let front=Infinity,back=Infinity
   const check=a=>{
     const dx=a.x-this.x
     const approaching=Math.sin(a.heading||0)*(a.speed||0)
     if(Math.abs(dx)>6.3&&Math.abs(dx+approaching*.64)>6.3)return
     const nose=a.z-this.z-6.47,tail=this.z-13.244-a.z
     if(nose>-.96)front=Math.min(front,nose)
     if(tail>-.96)back=Math.min(back,tail)
   }
   check(p);for(const a of actors)if(a.active!==false)check(a)
   wish*=smooth(3.98,17.25,delta>0?front:back)
   this.speed+=clamp(wish-this.speed,-dt*5.25,dt*4.78)
   const room=(this.speed>0?front:back)-1.55
   if(room<5.6){
     const stop=room<=0?0:Math.sqrt(21.6*room+(10.8*dt)**2)-10.8*dt
     this.speed=clamp(this.speed,-stop,stop)
   }
   const dz=this.speed*dt
   this.z+=dz
   const y=height(this.x,this.z)
   this.y=y;this.obj.position.set(this.x,y,this.z)
   this.obj.rotation.x=-Math.atan((height(this.x,this.z+2)-height(this.x,this.z-2))*.25)
   Object.assign(this.body,{z0:this.z-13.244,z1:this.z+6.47,min:y-1.29,max:y+5.2})
   for(const w of this.obj.userData.wheels)w.rotation.x=this.z/.83
   for(const a of this.obj.userData.pistons)a.position.set(0,1.015-.414*Math.cos(this.z/.83),.104-.414*Math.sin(this.z/.83))
   for(let i=0;i<this.smoke.length;i++){
     const item=this.smoke[i],main=i<14
     const t=(clock.elapsed*(main?.492:.931)+i/(main?14:4))%1
     const r=main?.76+t*4.546:.61+t*1.82
     item.scale.set(r,r,1);item.material.opacity=(main?.628:.355)*(1-t)
     item.position.set(main?Math.sin(t*3.22)*.634+t*t*1.819:(i%2===1?-1:1)*(1.3+t),main?4.715+t*6.32:1.17+t*.573,3.94-this.speed*t*(main?1.22:.361))
   }
 }
}
export class Frontier{
 constructor(town){
   this.town=town;this.scene=town.scene;this.space=town.space;this.surf=town.surf
   this.press=new Letterpress()
   this.fort=town.cluster(FORT.x,FORT.z,421)
   this.hearth=town.cluster(CAMP.x,CAMP.z,253)
   this.works=town.cluster(-63,25,311)
   this.gates={};this.ring=0;this.clock=0
   yard(this);camp(this);railWorks(this);this.train=new Engine(this)
   this.hurdles=town.cluster(-56,-114,245)
   const b=new Kit()
   for(const {x,z,r,w} of logs){
     const p=[x,height(x,z-w*.5)+r*.84,z-w*.5],q=[x,height(x,z+w*.5)+r*.841,z+w*.5]
     b.rod(p,q,r,r*.842,0x5e4024,BARK,11)
     b.rod([x,p[1],z-w*.5-.017],p,r*.82,r*.816,0xb38b55,WOOD,10)
     b.rod(q,[x,q[1],z+w*.5+.017],r*.742,r*.744,0xca985b,WOOD,10)
     b.rod([x,p[1],z-w*.34],[x-.72,p[1]+.416,z-w*.29],.091,.046,0x65452c,BARK,7)
     b.rod([x,q[1],z+w*.37],[x+.827,q[1]+.328,z+w*.43],.129,.069,wood,BARK,6)
     const shape=this.space.fence({x,z:z-w*.5},{x,z:z+w*.5},.168,Math.min(p[1],q[1])-1,Math.max(p[1],q[1])+r)
     shape.crest=[p[1]+r,q[1]+r*.842]
   }
   b.finish(this.surf,this.hurdles)
 }
 step(dt,p,climate,state={},actors=[],instant=false){
   this.clock+=dt
   for(const [k,g] of Object.entries(this.gates))g.step(dt,state[k]??true,instant)
   if(this.fort.visible)this.flag(this.clock,climate.uniforms.wind.value)
   if(this.hearth.visible){
     const u=climate.elapsed
     this.fireLight.intensity=2+climate.night*4.11+.384*Math.sin(7.21*u)+.516*Math.sin(15.51*u)
     for(const [i,f] of this.fire.entries()){
       f.scale.y=.676+.235*Math.sin(i*5+u*9.072)+.226*Math.sin(i*6+u*14)
       f.rotation.z=.166*Math.sin(u*8.31+i)
     }
   }
   this.train.step(dt,p,climate,state.train,actors)
   this.ring=Math.max(0,this.ring-dt)
   this.bell.rotation.z=Math.sin(this.ring*12)*this.ring*.761
   this.arm.rotation.z=ease(this.arm.rotation.z,state.train==='hold'||state.train==='wait'?0:-1.016,5.93,dt)
 }
}
