import {print} from './prints.js'
import {Kit,FLAT,METAL,LIT} from './builder.js'
import {WOOD,BOARDS,PLANK,PLASTER,DARK,BARK} from './surface.js'
import {LEVEL} from './space.js'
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
function horseshoe(b,x,y,z,s,metal=iron){
 const pos=j=>[x+Math.cos(j)*s,y+Math.sin(j)*s*1.13,z]
 for(let i=0;i<14;i++){
   const t=2.387+i*.333
   b.beam(pos(t),pos(t+.347),s*.23,s*.152,metal,METAL)
   if(i%3===0){
     const [u,v]=pos(t)
     b.rod([u,v,z+s*.08],[u,v,z+s*.092],s*.064,s*.052,copper,METAL,5)
   }
 }
}
function bench(b,x,z){
 for(const s of [-1,1]){
   b.box(x+s*1.16,.243,z,.117,.48,.44,brown)
   b.box(x+s*1.16,.52,z-.23,.112,1.04,.109,brown)
   b.box(x+s*1.16,.685,z,.121,.083,.61,brown)
 }
 for(let i=0;i<3;i++){
    b.box(x,.462,z-.12+i*.183,2.78,.082,.173,0xb0743e,PLANK)
    b.box(x,.67+i*.174,z-.242,2.78,.154,.078,0x875537,PLANK)
 }
}
function trunk(b,x,y,z,w=.88){
 b.box(x,y+.225,z,w,.45,.523,0x6a412a,DARK)
 b.box(x,y+.424,z,w+.009,.087,.545,0xa36636)
 for(const s of [-1,1])b.box(x+s*w*.336,y+.225,z,.061,.482,.549,0x402b23,FLAT)
 for(const s of [-1,1])b.box(x+s*w*.336,y+.346,z+.28,.071,.078,.014,copper,METAL)
 b.box(x,y+.292,z+.304,w*.263,.058,.097,brown)
}
function keg(b,x,y,z,scale=1){
 const turn=(h,k,s,t,col,tile)=>b.rod([x,y+scale*h,z],[x,y+scale*k,z],scale*s,scale*t,col,tile,11)
 turn(0,.427,.253,.323,0xa27242,BOARDS);turn(.427,.821,.323,.253,0x975d33,BOARDS)
 for(const v of [.091,.33,.67]){
   const r=.343-Math.abs(v-.425)*.164
   turn(v,v+.061,r,r,iron,METAL)
 }
}
function apothecary(b,x,y,z,k=1){
 const tone=[0x3b6862,0x783f26,0x394f3a,0xab6438][k%4],v=.112+.042*(k%3)
 b.rod([x,y,z],[x,y+v,z],.064,.067,tone,METAL)
 b.rod([x,y+.043,z],[x,y+v-.026,z],.067,.069,paper,FLAT)
 b.rod([x,y+v,z],[x,y+v+.054,z],.067,.032,tone,METAL)
 b.rod([x,y+v+.054,z],[x,y+v+.099,z],.031,.031,tone,METAL)
 b.rod([x,y+v+.099,z],[x,y+v+.132,z],.034,.036,copper,METAL)
}
function basket(b,x,y,z,r){
 b.rod([x,y,z],[x,y+.152,z],.205,.273,0x9f7035,BARK,12)
 for(let i=0;i<3;i++)b.rod([x,y+.026+i*.059,z],[x,y+.041+i*.059,z],.228+i*.026,.229+i*.026,oat,BARK,12)
 for(let j=0;j<12;j++){
    const t=j*TAU/9,d=j<9?.182:.078,u=x+Math.cos(t)*d,v=z+Math.sin(t)*d,h=y+(j<9?.166:.228)
    const color=r()<.7?0xa72b18:0xd2a139
    b.rod([u,h-.043,v],[u,h+.017,v],.043,.068,color,FLAT)
    b.rod([u,h+.017,v],[u,h+.053,v],.068,.038,color,FLAT)
    b.rod([u,h+.053,v],[u-.016,h+.084,v],.008,.004,0x526237,FLAT,4)
 }
}
function leather(b,x,y,z){
 // Bridle, reins, brass bits and two loops of hemp rope on a wooden rack.
 b.box(x,y,z,2.144,.187,.178,0x78452a,PLANK)
 for(const [i,dx] of [-.734,-.148,.501].entries()){
   const u=x+dx,rope=i===2
   b.rod([u,y,z],[u,y+.042,z+.237],.035,.029,copper,METAL)
   for(let l=0;l<(rope?4:1);l++){
      const m=.19+l*.023,n=(rope?.341:.524)+l*.025
      const point=t=>[u+Math.sin(t)*m,y+.046-n+n*Math.cos(t),z+.159+l*.017]
      for(let j=0;j<19;j++)b.beam(point(TAU*j/19),point(TAU*(j+1.032)/19),rope?.029:.063,.038,rope?oat:0x462720,rope?BARK:FLAT)
   }
   if(!rope){
     for(const s of [-1,1]){
       b.box(u+s*.186,y-.539,z+.199,.089,.117,.031,copper,METAL)
       b.box(u+s*.186,y-.539,z+.213,.058,.078,.018,brown,FLAT)
     }
     b.box(u,y-.714,z+.183,.47,.104,.076,i?0xa24b2c:brown)
   }
 }
}
function scale(b,x,y,z){
 b.rod([x,y,z],[x,y+.115,z],.19,.106,iron,METAL)
 b.rod([x,y,z],[x,y+.597,z],.031,.019,copper,METAL)
 b.box(x,y+.57,z,.701,.042,.034,copper,METAL)
 for(const s of [-1,1]){
   const u=x+s*.309
   for(const a of [0,2.09,4.19])b.rod([u,y+.573,z],[u+.163*Math.cos(a),y+.222,z+.163*Math.sin(a)],.006,.006,iron,METAL,4)
   b.rod([u,y+.157,z],[u,y+.222,z],.075,.178,copper,METAL,13)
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
 const prints=[],contact=[]
 const solid=(u,v,w,d,h,level=0)=>{
    space.furniture(a,u,v,w,d,h,level)
    if(h>.55)contact.push([u,level+.011,v,w*1.57+.57,d*1.49+.69,.86])
 }
 const frame=(x,y,z,w,h,kind='art')=>{
   b.box(x,y,z,w,.99*h,.076,0x462f22)
   for(const k of [-1,1]){
     b.box(x+w*.445*k,y,z+.066,.041,h*.876,.046,copper,METAL)
     b.box(x,y+h*.428*k,z+.066,w*.927,.046,.042,copper,METAL)
     b.box(x,y+h*.48*k,z+.049,w+.054,.069,.056,brown)
   }
   prints.push([kind,index+prints.length*17+1,x,y,z,w,h])
 }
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
     frame(2.52,2.038,-d+.217,id==='hotel'?2.341:1.996,1.253)
     lantern(b,.36,2.5,end-.117,.67)
     horseshoe(b,-w+1.85,2.49,end+.416,.253,copper)
     basket(b,-w*.461+.342,.883,.56,r)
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
     if(id==='forge'){
       b.box(1.183,2.37,-d+.213,3.062,.231,.127,0x935934,PLANK)
       for(let i=0;i<5;i++)horseshoe(b,.03+i*.566,2.17,-d+.342,.171+(i%2)*.044,i%2?iron:copper)
     }else frame(1.21,2.255,-d+.242,2.13,1.28)
     for(let i=0;i<6;i++){
       const x=.09+i*.405
       b.box(x,1.1,end,.075,.586,.057,iron,METAL,0,-.255)
       b.box(x+.043,1.321,end,.25,.074,.073,0x67503c)
     }
     if(id==='forge'){
       b.rod([-1.192,0,-.43],[-1.192,.66,-.43],.422,.366,brown,BARK,11)
       b.box(-1.192,.728,-.43,.815,.147,.392,iron,METAL)
       b.rod([-1.192,.736,-.43],[-1.192,.934,-.43],.169,.213,0x413b39,METAL)
       b.box(-1.192,.956,-.43,.674,.153,.33,0x4c4743,METAL)
       b.rod([-.856,.95,-.43],[-.499,1.011,-.43],.106,.015,0x675c55,METAL)
       b.box(-1.509,1.041,-.43,.273,.058,.158,0xe4723e,LIT)
       solid(-1.192,-.43,1.39,.714,1.14)
       keg(b,-3.71,0,.356,1.27);keg(b,-3.449,0,1.236)
       solid(-3.58,.795,1.112,1.873,1.09)
     }else{
       const x=-1.992,z=-.21
       b.box(x,.32,z,1.527,.62,1.53,0xad7746,BOARDS)
       for(let i=0;i<2;i++)b.rod([x,.64+i*.272,z],[x,.889+i*.272,z],.831,.834,i?0xb09171:0x897865,PLASTER,19)
       b.rod([x,1.138,z],[x,3.119,z],.099,.099,brown,BARK,9)
       b.box(x,1.36,z,1.91,.145,.158,0x986039)
       solid(x,z,1.679,1.67,2.23)
       keg(b,2.639,0,-1.1,1.16)
       solid(2.638,-1.1,.741,.741,1.05)
     }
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
   if(['store','doctor'].includes(id)){
     scale(b,x0-.913,1.16,deskZ)
     for(let k=0;k<5;k++)apothecary(b,x0-.29+k*.205,1.16,deskZ-.079,k)
   }else if(id==='saddles'){
     leather(b,w-1.674,2.572,-d+.195)
     leather(b,x0,1.068,deskZ+.477)
     horseshoe(b,x0-1.917,.67,deskZ+.504,.172,copper)
   }else{
     for(let k=0;k<5;k++){
       const dx=x0-.781
       b.box(dx,1.186+k*.048,deskZ-.117,.54,.044,.357,k%2?paper:oat,FLAT,.171*r())
     }
     apothecary(b,x0-.165,1.16,deskZ-.218)
     b.rod([x0-.165,1.381,deskZ-.218],[x0-.042,1.723,deskZ-.283],.007,.021,0xe8d1a2,FLAT,6)
   }
   // A poster in each shop. Keep the boarding times in sight of the entrance.
   if(id==='depot'){
     frame(.827,1.914,-d+.214,2.734,1.812,id)
     bench(b,3.798,.565);solid(3.798,.565,2.78,.679,1.077)
     trunk(b,2.562,0,1.358);trunk(b,2.483,.493,1.34,.69)
     solid(2.558,1.36,.934,.627,1.021)
     lantern(b,x0+width*.454,1.164,deskZ)
   }else if(id!=='saddles')frame(id==='store'?3.039:w-1.65,1.923,-d+.214,2.057,1.524,id)
   if(id==='store'){
      table(b,-w+3.361,0,1.833,2.301,1.14)
      solid(-w+3.361,1.833,2.38,1.18,1.24)
      for(let i=0;i<3;i++)basket(b,-w+2.669+i*.681,.872,1.821,r)
      keg(b,-w+4.091,0,2.788,1.03)
      solid(-w+4.091,2.788,.712,.712,.97)
   }
   if(id==='post'){
      for(let j=0;j<3;j++)trunk(b,2.782+(j%2)*1.066,j===2?.498:0,.82-j*.073)
      solid(3.316,.756,2.026,.705,.994)
      carpet(b,-.02,0,1.828,2.63,1.947,0x775745)
   }
   if(id==='office'||id==='doctor'){
      seat(b,2.29,0,.12);solid(2.29,.12,.575,.553,1.07)
      carpet(b,0,0,1.56,2.917,1.99,id==='doctor'?0x526753:0x934d32)
   }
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
   frame(-w+1.579,y+1.959,-d+.18,1.54,.99)
   table(b,-.177,y,-d+1.16,2.164,.846)
   solid(-.177,-d+1.16,2.201,.96,1.24,y)
   lantern(b,.526,y+.88,-d+1.161)
   seat(b,-.649,y,-d+2.05,-1)
   carpet(b,-.852,y,.533,3.771,2.591,0x764441)
   cabinet(b,-w+1.479,y,d-1.62,1.987,r,'books')
   solid(-w+1.479,d-1.62,2.12,.668,2.52,y)
 }
 const room=b.finish(surf,group,false)
 if(surf.library?.textures){
   for(const info of prints)print(room,...info)
   for(const size of contact)surf.shadowSpot(room,...size)
 }
 room.name='Inside / '+a.title
 return room
}
