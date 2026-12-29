import * as T from 'three'
import {rng,TAU,smooth,noise} from './core.js'
import {height,reserved,shore,dirt,bridgeAt,forest,townArea} from './land.js'
import {atHouse} from './space.js'
import {v,TUFT} from './builder.js'

// Eight seed heads and bunch grasses drawn once, not rebuilt per frame.
export function grassMap(){
 const c=document.createElement('canvas')
 c.width=1536;c.height=768
 const ctx=c.getContext('2d'),r=rng(731)
 ctx.lineCap='round'
 for(let k=0;k<8;k++){
   ctx.save();ctx.translate((k%4)*384+192,Math.floor(k/4)*384+381)
   ctx.beginPath();ctx.rect(-190,-378,380,378);ctx.clip()
   const tuft=k===2||k===6,flowers=k>=6,brush=k===0||k===3
   for(let j=0;j<(tuft?99:brush?211:127);j++){
     const q=(r()-.5)*2
     const spread=tuft?42:107
     const x=q*spread,y=22-r()*51
     const full=(tuft?1.02:.92)-.34*Math.abs(q)**1.5
     const seed=r()<(flowers?.153:brush?.037:.117)
     const h=(seed?277+r()*74:59+r()**1.5*203)*full
     const bend=q*(tuft?117:56)*r()+((r()-.48)*.37+.12)*h
     const tipX=x+bend,tipY=y-h,midX=x+bend*.16-(r()-.5)*h*.19,midY=y-h*(.54+r()*.32)
     const value=(seed?162:121)+r()*(seed?77:118)
     const rgb=b=>'rgb('+Math.round(value*b*1.03)+','+Math.round(value*b)+','+Math.round(value*b*.87)+')'
     const gradient=ctx.createLinearGradient(x,6,tipX,tipY)
     gradient.addColorStop(0,rgb(.616));gradient.addColorStop(.54,rgb(.934));gradient.addColorStop(1,rgb(1.144))
     ctx.strokeStyle=ctx.fillStyle=gradient
     ctx.lineWidth=seed?1.64:2.18
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(midX,midY,tipX,tipY)
     if(!seed){ctx.quadraticCurveTo(midX+r()*5,midY,x+2,y);ctx.fill()}
     ctx.stroke()
     if(!seed)continue
     ctx.save();ctx.translate(tipX,tipY);ctx.rotate((tipX-midX)/h*.78)
     if(flowers&&r()>.66){
       ctx.fillStyle=k===6?'#fbc24b':'#8270e2'
       for(let m=0;m<6;m++){
         ctx.rotate(TAU/6);ctx.beginPath();ctx.ellipse(4,0,5,2,0,0,TAU);ctx.fill()
       }
       ctx.fillStyle='#976039';ctx.beginPath();ctx.arc(0,0,2,0,TAU);ctx.fill()
     }else{
       ctx.strokeStyle=ctx.fillStyle=rgb(1.09)
       for(let t=0;t<8;t++){
         const spread=(1-t/9)*((k%2)?2:3.4)
         ctx.beginPath();ctx.ellipse(t%2?spread:-spread,-t*2.7,1.45,4.5,t%2?.37:-.37,0,TAU);ctx.fill()
       }
       ctx.lineWidth=1.27;ctx.beginPath();ctx.moveTo(0,1);ctx.lineTo(0,-32);ctx.stroke()
     }
     ctx.restore()
   }
   ctx.restore()
 }
 const texture=new T.CanvasTexture(c)
 texture.anisotropy=2
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace
 return texture
}
const straw=new T.Color(0xb99756),oat=new T.Color(0xd2b870),green=new T.Color(0x859857),sage=new T.Color(0xa7a75e)
export function addGrass(b,ix,iz,quality){
 const r=rng(Math.imul(ix,73856093)^Math.imul(iz,19349663)^626)
 const side=24,count=quality===2?1110:quality?856:494
 for(let i=0;i<count;i++){
   const x=(ix+r())*side,z=(iz+r())*side
   if((Math.abs(x)<23&&Math.abs(z)<43)||reserved(x,z,-6)&&!townArea(x,z))continue
   if(atHouse(x,z,1.44))continue
   const bank=shore(x,z)
   if(Math.abs(x+59.32)<3.068&&z>-282&&z<143)continue
   if(bank<.56||bridgeAt(x,z,2.62))continue
   const track=dirt(x,z)
   if(track<-.16+r()*.42)continue
   const patch=noise(x*.195,z*.195)*.44+noise(x*.062,z*.062)*.45+noise(x*.031,z*.031)*.52
   const y=height(x,z)
   if(patch<-.76&&i%3||Math.abs(height(x+.9,z)-y)>.61)continue
   const greenZone=smooth(.46,1.06,forest(x,z))*.92+(1-smooth(5,18,bank))*.86+smooth(.2,.7,patch)*.23
   const scale=(.86+patch*.419+.47*r())*(.31+.69*smooth(.14,2.47,track))
   if(scale<.26)continue
   const h=(.56+.24*(1-smooth(3,13,bank))+.049*noise(z*.13,x*.23))*scale*(.75+r()*.749)
   const tuft=i%7===0
   const w=(tuft?1.21:1.83+r()*.811)*h*(quality===0?1.21:1)
   const color=straw.clone().lerp(oat,r()).lerp(i%4?green:sage,Math.min(1,greenZone*.91+.071)).multiplyScalar(.73+r()*.54)
   let k=tuft?2:i%13===1?6+i%2:[0,1,3,4,5][Math.floor(5*r())]
   const sx=k%4/4,sy=k>3?.5:0
   const uv=[sx+.002,sy+.003,sx+.248,sy+.497]
   const yaw=TAU*r()
   for(let j=0;j<(i%5?2:1);j++){
     const a=yaw+j*1.58,dx=Math.cos(a)*w,dz=Math.sin(a)*w
     const dy=height(x+dx*.48,z+dz*.48)-height(x-dx*.48,z-dz*.48)
     b.card(v(x,y-.079,z),v(dx,dy,dz),v((r()-.5)*.18,h,0),color,uv,h*.68,true,.995+r()*.161)
   }
 }
}


// Broader clumps on the second ring of streamed tiles. Negative flex marks
// the transition band in the existing turf shader, sharing its texture.
export function swath(b,ix,iz,quality){
 if(!quality)return
 const r=rng(Math.imul(ix+767,18427)^Math.imul(iz-197,47339)^4382)
 const count=quality===2?911:632
 for(let i=0;i<count;i++){
   const x=(ix+r())*64,z=(iz+r())*64
   if((Math.abs(x)<23&&Math.abs(z)<43)||reserved(x,z,-6)||dirt(x,z)<1.26||atHouse(x,z,2.35))continue
   const bank=shore(x,z)
   if(bank<1.83||bridgeAt(x,z,3.29))continue
   const patch=.743*noise(x*.079,z*.079)+.427*noise(x*.241,z*.24)+.484*noise(x*.016,z*.02)
   if(patch<-.49||Math.abs(height(x+1,z)-height(x,z))>.475)continue
   const shade=green.clone().lerp(sage,r())
   const greenZone=smooth(.58,1.21,forest(x,z))*.85+(1-smooth(7,18,bank))*.76+smooth(.12,.7,patch)*.24
   const tint=straw.clone().lerp(oat,r()).lerp(shade,Math.min(1,greenZone+.097)).multiplyScalar(.731+r()*.46)
   const h=(.854+r()*.366)*(.84+.383*patch),w=h*(3.871+r()*2.827)
   const scale=smooth(.07,1.23,patch)
   const k=[0,1,3,4,5][Math.floor(r()*5)],sx=k%4/4,sy=k>3?.5:0
   const uv=[sx+.002,sy+.005,sx+.248,sy+.493]
   const a=TAU*r(),dx=Math.cos(a)*w,dz=Math.sin(a)*w
   const y=height(x,z),dy=height(x+.42*dx,z+.42*dz)-height(x-.42*dx,z-.42*dz)
   if(Math.abs(dy)>2.07)continue
   b.card(v(x,y-.135,z),v(dx,dy*1.141,dz),v(.28*scale,h,0),tint,uv,-h*.813,true,1.114)
 }
}
