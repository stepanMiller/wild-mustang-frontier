import * as T from 'three'
import {rng,TAU,smooth,noise} from './core.js'
import {height,reserved,shore,dirt,bridgeAt,forest,townArea} from './land.js'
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
   const tuft=k%4===2,flowers=k>=6
   for(let j=0;j<(tuft?152:298);j++){
     const q=(r()-.5)*2
     const spread=tuft?48:151
     const x=q*spread,y=16-r()*32
     const full=tuft?1.1:1-.45*Math.abs(q)**5
     const seed=r()<.073
     const h=(69+r()*164+(seed?68:0))*full
     const bend=q*(tuft?106:24)*r()+(r()-.39)*h*.51
     const tipX=x+bend,tipY=y-h,midX=x+bend*.16-(r()-.5)*h*.19,midY=y-h*(.54+r()*.32)
     const value=94+r()*112
     const rgb=b=>'rgb('+Math.round(value*b*1.03)+','+Math.round(value*b)+','+Math.round(value*b*.87)+')'
     const gradient=ctx.createLinearGradient(x,6,tipX,tipY)
     gradient.addColorStop(0,rgb(.32));gradient.addColorStop(.54,rgb(.86));gradient.addColorStop(1,rgb(1.13))
     ctx.strokeStyle=ctx.fillStyle=gradient
     ctx.lineWidth=seed?1.9:3.25
     ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(midX,midY,tipX,tipY)
     if(!seed){ctx.quadraticCurveTo(midX+r()*8,midY,x+2,y);ctx.fill()}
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
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace
 return texture
}
const straw=new T.Color(0xae8c55),oat=new T.Color(0xdec184),green=new T.Color(0x8c9f54),sage=new T.Color(0x98a66c)
export function addGrass(b,ix,iz,quality){
 const r=rng(Math.imul(ix,73856093)^Math.imul(iz,19349663)^626)
 const side=24,count=quality===2?720:quality?503:310
 for(let i=0;i<count;i++){
   const x=(ix+r())*side,z=(iz+r())*side
   if((Math.abs(x)<23&&Math.abs(z)<43)||reserved(x,z,-6)&&!townArea(x,z))continue
   const bank=shore(x,z)
   if(Math.abs(x+59.32)<3.068&&z>-282&&z<143)continue
   if(bank<.56||bridgeAt(x,z,2.62))continue
   const track=dirt(x,z)
   if(track<-.16+r()*.42)continue
   const patch=noise(x*.195,z*.195)*.44+noise(x*.062,z*.062)*.45+noise(x*.031,z*.031)*.52
   const y=height(x,z)
   if(patch<-.62&&i%5||Math.abs(height(x+.9,z)-y)>.61)continue
   const greenZone=smooth(.46,1.06,forest(x,z))*.92+(1-smooth(5,18,bank))*.86+smooth(.2,.7,patch)*.23
   const scale=(.91+patch*.57+.5*r())*(.37+.63*smooth(.14,1.84,track))
   if(scale<.26)continue
   const h=(.47+.26*(1-smooth(3,13,bank)))*scale*(.76+r()*.92)
   const tuft=i%7===0
   const w=(tuft?.82:1.7+r()*.44)*h*(quality===0?1.36:1)
   const color=straw.clone().lerp(oat,r()).lerp(i%4?green:sage,Math.min(1,greenZone*.89)).multiplyScalar(.64+r()*.76)
   let k=tuft?2:i%13===1?6+i%2:[0,1,3,4,5][Math.floor(5*r())]
   const sx=k%4/4,sy=k>3?.5:0
   const uv=[sx+.002,sy+.003,sx+.248,sy+.497]
   const yaw=TAU*r()
   for(let j=0;j<2;j++){
     const a=yaw+j*1.58,dx=Math.cos(a)*w,dz=Math.sin(a)*w
     const dy=height(x+dx*.48,z+dz*.48)-height(x-dx*.48,z-dz*.48)
     b.card(v(x,y-.07,z),v(dx,dy,dz),v((r()-.5)*.18,h,0),color,uv,h*.87,true,1.12+r()*.18)
   }
 }
}
