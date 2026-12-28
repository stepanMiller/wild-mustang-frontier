import {Kit,FLAT,METAL,LIT,GLASS} from './builder.js'
import {WOOD,BOARDS,PLANK,LOG,PLASTER,IRON,DARK,BARK} from './surface.js'
import {LEVEL,PORCH} from './space.js'
import {crate} from './fronts.js'
import {rng,TAU} from './core.js'

const iron=0x352c27,copper=0xbe813f,brown=0x69402c,oat=0xd4b580,paper=0xf2deae
const canvas=[0x934735,0x976533,0x88532f,0x6a7b65,0x464d50,0xab8c61,0x636148,0x7d3030]
export function lantern(b,x,y,z,s=1){
 const pole=(v,t,r,rt,c,m)=>b.rod([x,y+v*s,z],[x,y+t*s,z],r*s,rt*s,c,m,9)
 pole(0,.062,.153,.139,iron,METAL)
 pole(.062,.121,.124,.086,copper,METAL)
 pole(.12,.28,.089,.109,0xffd18b,LIT)
 pole(.28,.361,.109,.07,0xffe4ae,LIT)
 pole(.36,.421,.168,.072,iron,METAL)
 pole(.42,.46,.069,.062,copper,METAL)
 for(let i of [-1,1])b.box(x+i*.122*s,y+.238*s,z,.016*s,.315*s,.026*s,iron,METAL)
}
export function seat(b,x,y,z,side=1,tint=0x8c5733){
 b.box(x,y+.47,z,.51,.069,.496,tint,PLANK)
 for(let i of [-1,1]){
   b.box(x+i*.209,y+.227,z+.178*side,.069,.458,.066,tint)
   b.box(x+i*.209,y+.506,z-.196*side,.068,1.02,.067,tint)
 }
 for(const h of [.699,.922])b.box(x,y+h,z-.199*side,.43,.124,.053,tint)
}
export function table(b,x,y,z,w=1.46,d=.84,tint=0x916241){
 b.box(x,y+.813,z,w,.113,d,tint,PLANK)
 b.box(x,y+.729,z,w-.119,.121,d-.112,brown)
 for(const side of [-1,1])for(const f of [-1,1]){
  const u=x+side*(w/2-.114),v=z+f*(d/2-.103)
  b.rod([u,y,v],[u,y+.72,v],.048,.067,tint,WOOD,7)
  b.box(u,y+.618,v,.15,.15,.16,brown)
 }
}
function carpet(b,x,y,z,w,d,tone){
 b.box(x,y+.018,z,w,.031,d,tone,FLAT)
 for(let side of [-1,1]){
   b.box(x+side*(w*.5-.164),y+.037,z,.067,.012,d-.21,oat,FLAT)
   b.box(x,y+.037,z+side*(d*.5-.158),w-.246,.012,.074,oat,FLAT)
 }
 for(let i=-1;i<2;i++){
   const u=x+i*w*.25
   b.box(u,y+.041,z,.305,.014,.305,0xc99455,FLAT,.785)
   b.box(u,y+.052,z,.203,.014,.203,0x403733,FLAT,.785)
   for(let side of [-1,1])b.box(u,y+.041,z+side*d*.25,.152,.014,.152,oat,FLAT,.785)
 }
}
function frame(b,x,y,z,w,h,seed){
 b.box(x,y,z,w,.99*h,.076,0x462f22)
 b.box(x,y,z+.042,w*.87,h*.84,.026,0x8eadae,FLAT)
 b.box(x,y-.165*h,z+.065,w*.87,h*.49,.023,0xb79161,FLAT)
 for(let i=0;i<4;i++){
    const s=h*(.18+.21*seed())
    b.box(x+(i-1.5)*w*.17,y-h*.033,z+.084,s,.032,s,0x6c796a,FLAT,0,.79,1.57)
 }
 for(let k of [-1,1]){
  b.box(x+w*.445*k,y,z+.066,.041,h*.876,.046,copper,METAL)
  b.box(x,y+h*.428*k,z+.066,w*.927,.046,.042,copper,METAL)
 }
}
function cabinet(b,x,y,z,w,r,style){
 const top=2.47
 b.box(x,y+top*.5,z-.226,w,top,.098,0x482f22,BOARDS)
 b.box(x,y+.257,z,w,.51,.544,0x875738,DARK)
 for(let i of [-1,1])b.box(x+i*(w-.087)*.5,y+top*.5,z,.084,top,.51,brown)
 for(let i=0;i<=4;i++){
   const high=y+.54+i*.462
   b.box(x,high,z,w+.079,.078,.57,0x966639)
   if(i===4)continue
   let from=x-w*.5+.15
   while(from<x+w*.5-.23){
     const width=.085+r()*.109,col=canvas[Math.floor(r()*canvas.length)],h=.162+r()*.178
     if(style==='books'){
       b.box(from,high+.034+h*.5,z,width,h,.287,col,FLAT)
       for(let side of [-1,1])b.box(from,high+.037+h*.5+side*h*.31,z+.152,width*.972,.018,.009,copper,FLAT)
       from+=width+.014
     }else if(style==='mail'){
       b.box(from,high+.21,z,.04,.419,.509,brown)
       for(let j=0;j<Math.floor(r()*8);j++)b.box(from+.181,high+.057+j*.031,z+.063,.248,.021,.248,paper,FLAT,.31*r())
       from+=.35
     }else{
       const foot=high+.04
       if(r()<.44){
         b.rod([from,foot,z],[from,foot+h,z],.08,.07,col,FLAT)
         b.rod([from,foot+h,z],[from,foot+h+.044,z],.081,.081,copper,METAL)
         b.rod([from,foot+.03,z],[from,foot+h*.52,z],.083,.08,paper,FLAT)
       }else{
         b.box(from,foot+h/2,z,width,h,.245,col,FLAT)
         b.box(from,foot+h*.571,z+.126,width*.84,h*.43,.009,paper,FLAT)
       }
       from+=.243
     }
   }
 }
 b.box(x,y+2.449,z,w+.165,.096,.64,brown)
}
function bed(b,x,y,z,color){
 b.box(x,y+.31,z,1.43,.272,2.18,0x875632,PLANK)
 b.box(x,y+.527,z,1.39,.184,2.17,0xeaeadc,FLAT)
 b.box(x,y+.632,z+.256,1.439,.114,1.71,color,FLAT)
 b.box(x,y+.67,z-.808,1.069,.164,.429,0xefdbc0,FLAT)
 b.box(x,y+.64,z-1.134,1.42,.639,.114,0x925f36,BOARDS)
 for(let i of [-1,1])for(let j of [-1,1]){
   const top=j<0?1.1:.634
   b.box(x+i*.686,y+top*.5,z+1.08*j,.136,top,.121,brown)
   b.rod([x+i*.686,y+top,z+j*1.08],[x+i*.686,y+top+.08,z+j*1.08],.11,.059,copper,METAL)
 }
 for(let j=0;j<4;j++)b.box(x,y+.693,z+.498+j*.113,1.448,.014,.041,oat,FLAT)
}
function pressMachine(b,x,y,z){
 b.box(x,y+.12,z,1.22,.233,.823,iron,METAL)
 b.box(x,y+.669,z,1.053,.864,.724,0x394143,METAL)
 b.box(x,y+.96,z,1.29,.128,1.05,iron,METAL)
 b.box(x,y+1.045,z+.152,.786,.065,.693,paper,FLAT)
 b.rod([x-.664,y+1.29,z-.126],[x+.664,y+1.29,z-.126],.22,.218,0x262627,METAL,14)
 for(const k of [-1,1])b.box(x+k*.61,y+1.15,z-.076,.124,.469,.159,iron,METAL)
 b.beam([x+.676,y+1.258,z-.118],[x+.804,y+1.743,z+.119],.06,.063,iron,METAL)
 b.box(x+.808,y+1.788,z+.128,.224,.074,.08,brown)
}
export function furnace(b,x,y,z){
 b.box(x,y+1.32,z-.249,2.19,2.62,.707,0x894b32,PLASTER)
 b.box(x,y+.327,z,2.27,.65,1.19,0x775441,PLASTER)
 b.box(x,y+1.245,z+.12,1.741,.94,.086,0x2c211a,FLAT)
 for(const s of [-1,1])b.box(x+s*.889,y+1.19,z+.214,.413,1.276,.84,0x874e3a,PLASTER)
 b.box(x,y+1.754,z+.181,2.179,.446,.94,0x8b563d,PLASTER)
 b.box(x,y+2.047,z+.162,2.43,.14,1.12,brown)
 b.box(x,y+2.621,z,1.196,1.137,.804,0x74402e,PLASTER)
 b.box(x,y+.713,z+.257,1.211,.127,.484,0xff8a37,LIT)
 for(let j=0;j<5;j++)b.box(x+(j-2)*.193,y+.755,z+.451,.137,.102,.578,0x533423,BARK,0,.058,-.123)
}
function dinner(b,x,y,z){
 table(b,x,y,z,1.56,.959)
 for(let side of [-1,1]){
   seat(b,x+side*.13,y,z-.755*side,side)
   const pos=x+side*.274,v=z-side*.215
   b.rod([pos,y+.874,v],[pos,y+.911,v],.114,.156,0xeee3cc,FLAT,12)
   b.rod([pos+.211,y+.875,v],[pos+.211,y+1.017,v],.053,.061,0xafbfbc,FLAT)
 }
 lantern(b,x,y+.88,z,.81)
}
export function interiors(a,group,surf,space,index){
 const {hw:w,hd:d,id}=a,b=new Kit(),r=rng(747+index)
 const solid=(u,v,w,d,h,level=0)=>space.furniture(a,u,v,w,d,h,level)
 const end=-d+.607,deskZ=-.52
 const lodge=['hotel','ranch','cabin'].includes(id)
 const special=id==='forge'||id==='mill'
 const kind=id==='post'||id==='depot'?'mail':id==='office'||id==='print'?'books':'trade'
 for(let j=0;j<a.stories;j++){
   const floor=j*LEVEL
   for(let k of [-1,1]){
     for(const z of [-d*.75,0,d*.75]){
       b.box(k*(w-.131),floor+1.64,z,.144,3.21,.199,0x76543b)
       b.box(k*(w-.167),floor+.188,z,.23,.32,.23,brown)
     }
     b.box(k*(w-.121),floor+.124,0,.167,.219,a.d,brown)
   }
   for(let i=-1;i<=1;i++){
     const end=a.stories===2&&!j?w-2.04:w-.055
     b.box((end-w)*.5,floor+3.204,d*i*.57,end+w,.189,.187,0x6e4a2d)
   }
   const lightLevel=floor+2.35
   b.rod([-.22,lightLevel+.42,.456],[-.22,floor+3.31,.456],.019,.019,iron,METAL)
   lantern(b,-.22,lightLevel,.456,1.021)
 }
 if(lodge||special){
   furnace(b,-w+1.85,0,end+.154);solid(-w+1.85,end+.154,2.35,1.31,2.46)
   if(lodge){
     dinner(b,-w*.461,0,.5);solid(-w*.461,.5,1.65,1.84,1.08)
     carpet(b,-w*.415,0,.6,3.226,2.684,0x8b4535)
     cabinet(b,.316,0,end-.127,2.13,r,'books');solid(.316,end,2.3,.63,2.44)
     frame(b,-w*.14,2.13,-d+.217,1.676,.945,r)
     if(id==='hotel'){
       table(b,1.505,0,-1.402,2.257,.741)
       solid(1.505,-1.402,2.26,.741,.92)
       for(let i=0;i<5;i++)b.box(1.201,.899+i*.063,-1.403,.522,.061,.285,canvas[i],FLAT,r()*.18)
     }else{
       bed(b,w-1.376,0,-d+2.063,0x5b6363)
       solid(w-1.376,-d+2.063,1.53,2.32,1.06)
     }
   }else{
     table(b,1.27,0,end+.109,3.06,.913);solid(1.27,end+.109,3.09,1,1.12)
     for(let i=0;i<6;i++){
       const x=.09+i*.405
       b.box(x,1.1,end,.075,.586,.057,iron,METAL,0,-.255)
       b.box(x+.043,1.321,end,.25,.074,.073,0x67503c)
     }
     b.rod([-1.192,0,-.43],[-1.192,.66,-.43],.422,.366,brown,BARK)
     b.box(-1.192,.746,-.43,.664,.19,.388,iron,METAL)
     b.box(-1.192,.941,-.43,1.038,.192,.463,0x47464a,METAL)
     solid(-1.192,-.43,1.19,.714,1.14)
     for(let j=0;j<3;j++)crate(b,w-1.266,.008,d-1.22-j,1.03,.68+.1*j,.92)
     solid(w-1.266,d-2.22,1.08,3.168,1)
   }
 }else{
   const width=w*1.17,x0=-w+.59+width*.5
   const storage=Math.min(2.7,(a.w-(a.stories===2?3:1))*.41)
   for(let i=0;i<2;i++){
     const x=-w+.55+storage*.5+i*(storage+.38)
     cabinet(b,x,0,end-.125,storage,r,kind);solid(x,end-.125,storage+.13,.677,2.5)
   }
   b.box(x0,.55,deskZ,width,1.097,.748,0x8d5635,BOARDS)
   b.box(x0,1.087,deskZ,width+.17,.143,.91,0xa87849,PLANK)
   b.box(x0,.212,deskZ,width+.167,.153,.872,0x58361f)
   for(let i=0;i<5;i++){
     const x=x0+width*(i-2)/5
     b.box(x,.649,deskZ+.394,width*.161,.55,.042,0x633c26,WOOD)
     b.box(x,.649,deskZ+.42,width*.135,.433,.029,0x97623d,BOARDS)
   }
   solid(x0,deskZ,width+.166,.941,1.155)
   lantern(b,x0-width*.389,1.16,deskZ)
   b.box(x0+width*.33,1.18,deskZ,.63,.066,.38,0xd3ba8d,FLAT,.17)
   for(let k=0;k<4;k++){
     b.box(x0-1.1+k*.18,1.247,deskZ-.075,.128,.176,.125,canvas[k],FLAT)
     b.box(x0-1.1+k*.18,1.354,deskZ-.075,.061,.042,.06,copper,METAL)
   }
   frame(b,w-1.786,1.88,-d+.214,1.945,1.415,r)
   if(id==='print'){pressMachine(b,-w+1.319,0,1.968);solid(-w+1.319,1.968,1.45,1.174,1.68)}
   else if(id==='doctor'){bed(b,-w+1.27,0,1.9,0xa5b4a4);solid(-w+1.27,1.9,1.58,2.354,1.16)}
   else{
     for(let j=0;j<2;j++)crate(b,-w+1.007,0,1.28+j*1.103,.949,.769,1)
     crate(b,-w+1.005,.778,1.3,.804,.658,.85)
     solid(-w+1.015,1.84,1.145,2.185,1.53)
   }
 }
 if(a.stories>1){
   const y=LEVEL
   bed(b,-w+1.565,y,-d+2.16,canvas[index%7]);solid(-w+1.565,-d+2.16,1.58,2.29,.94,y)
   frame(b,-w+1.579,y+1.959,-d+.18,1.54,.99,r)
   table(b,-.177,y,-d+1.16,2.164,.846)
   solid(-.177,-d+1.16,2.201,.96,1.24,y)
   lantern(b,.526,y+.88,-d+1.161)
   seat(b,-.649,y,-d+2.05,-1)
   carpet(b,-.852,y,.533,3.771,2.591,0x764441)
   cabinet(b,-w+1.479,y,d-1.62,1.987,r,'books')
   solid(-w+1.479,d-1.62,2.12,.668,2.52,y)
 }
 const room=b.finish(surf,group,false)
 room.name='Inside / '+a.title
 return room
}
