import * as T from 'three'
import {rng,TAU} from './core.js'

function star(c,x,y,r,points){
 c.beginPath()
 for(let i=0;i<points*2;i++){
   const t=i*TAU/(points*2),s=i%2?.41*r:r
   c.lineTo(x+Math.sin(t)*s,y-Math.cos(t)*s)
 }
 c.closePath();c.fill()
}
const size=1024,line=120
export class Letterpress{
 constructor(){
  this.paper=document.createElement('canvas')
  this.paper.width=2048;this.paper.height=2048
  this.c=this.paper.getContext('2d')
  this.c.fillStyle='#2c2319';this.c.fillRect(0,0,2048,2048)
  this.map=new T.CanvasTexture(this.paper);this.map.colorSpace=T.SRGBColorSpace
  this.map.anisotropy=4
  this.material=new T.MeshStandardMaterial({map:this.map,roughness:.86})
  this.cache=new Map()
 }
 paint(title,light,small){
   if(this.cache.has(title))return this.cache.get(title)
   const n=this.cache.size
   const c=this.c,cx=(n%2)*size,cy=Math.floor(n/2)*line
   const r=rng(7251+n)
   const ink=light?'#482e20':'#f3dc9c',wood=light?'#d8bd86':n%3===1?'#503326':n%3===2?'#713725':'#2d4342'
   c.save();c.translate(cx,cy);c.fillStyle=wood;c.fillRect(0,0,size,line)
   for(let i=0;i<710;i++){
     c.fillStyle=r()>.54?'rgba(255,239,194,.052)':'rgba(21,9,4,.087)'
     c.fillRect(r()*size,r()*line,2+r()*154,.4+r()*1.81)
   }
   c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(8,8,size-16,line-16)
   c.lineWidth=1;c.strokeRect(12,12,size-24,line-24)
   c.fillStyle=ink
   for(const x of [48,size-48]){
      star(c,x,line*.5,17,small?4:5)
      for(const y of [24,line-24]){
        c.beginPath();c.arc(x,y,3,0,TAU);c.fill()
      }
   }
   c.translate(size*.5,line*.51)
   c.font=small?'600 81px Oswald, sans-serif':'80px Rye,Georgia,serif'
   c.textAlign='center';c.textBaseline='middle'
   c.scale(Math.min(1.44,(size-160)/c.measureText(title).width),1)
   c.fillStyle=light?'#b18f68':'#140e0b';c.fillText(title,3,5)
   c.fillStyle=ink;c.fillText(title,0,0)
   c.restore();c.save();c.translate(cx,cy)
   c.globalAlpha=.35;c.fillStyle=wood
   for(let i=0;i<920;i++)c.fillRect(r()*size,r()*line,r()*7+1,r()*1.31+.61)
   c.restore();this.map.needsUpdate=true
   const g=new T.PlaneGeometry(1,1)
   const uv=g.attributes.uv
   for(let i=0;i<uv.count;i++)uv.setXY(i,(cx+3+uv.getX(i)*(size-6))/2048,1-(cy+3+(1-uv.getY(i))*(line-6))/2048)
   this.cache.set(title,g);return g
 }
 place(parent,x,y,z,w,h,title,light=false,angle=0,small=false){
   const mesh=new T.Mesh(this.paint(title,light,small),this.material)
   mesh.position.set(x,y,z);mesh.scale.set(w,h,1);mesh.rotation.y=angle
   mesh.receiveShadow=true;parent.add(mesh)
   return mesh
 }
}
