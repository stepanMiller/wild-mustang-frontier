import * as T from 'three'
import {noise,smooth,clamp,mix,TAU,sq} from './core.js'
import {forest,height,shore,dirt,WATER,BORDER} from './land.js'
const TILE=80
const id=(ix,iz)=>ix+4096*iz
function classify(x,z,h,dx,dz,attr,c,k,rough){
 const bank=shore(x,z)
 const trail=dirt(x,z)
 const thicket=forest(x,z)
 const broad=noise(x*.019,z*.019)
 const patch=noise(x*.095,z*.094)
 const flecks=noise(x*.31,z*.31)
 const b=1-smooth(-1.33,1.42,trail+patch*.91+flecks*.54)
 const slope=smooth(.32,1.24,Math.sqrt(sq(dx,dz)))
 const stones=1-smooth(1.96,7.7,bank+patch*2+flecks)
 const woods=smooth(.38,1.08,thicket+patch*.17)
 const field=clamp(.17+.48*broad+patch*.21+.15*flecks+woods*.74)
 attr.push(b,Math.max(stones,slope),field,slope*(1-stones))
 const shade=(1-b*.05)*(.93+patch*.124+broad*.18+flecks*.094)*(1-rough*.23)*(1-stones*.23)
 const green=clamp(field*.6+woods*.6+stones*.69)*(1-b)
 const size=mix(1.15,1.0,slope)
 c.push(shade*mix(1.07,.48,green)*size,shade*mix(1.03,.88,green),shade*mix(.95,.55,green))
}
function groundPatch(ix,iz,steps,material){
 const span=TILE/steps,coord=[],uv=[],norm=[],colors=[],attr=[],indices=[]
 const stride=steps+3,grid=new Float32Array(stride*stride)
 const gx=ix*TILE,gz=iz*TILE
 for(let j=-1;j<=steps+1;j++)for(let i=-1;i<=steps+1;i++)grid[i+1+(j+1)*stride]=height(gx+i*span,gz+j*span)
 for(let j=0;j<=steps;j++)for(let i=0;i<=steps;i++){
   const x=gx+i*span,z=gz+j*span,index=i+1+(j+1)*stride,h=grid[index]
   const dx=(grid[index+1]-grid[index-1])*.5/span,dz=(grid[index+stride]-grid[index-stride])*.5/span
   const f=1/Math.sqrt(1+dx*dx+dz*dz)
   coord.push(x,h,z);norm.push(-dx*f,f,-dz*f);uv.push((x+h*.47)*.195,(z+h*.31)*.195)
   const rough=clamp((grid[index+1]+grid[index-1]+grid[index+stride]+grid[index-stride]-4*h)/span)
   classify(x,z,h,dx,dz,attr,colors,index,rough)
   if(j<steps&&i<steps){
     const u=j*(steps+1)+i,v=u+steps+1
     indices.push(u,v,u+1,v,v+1,u+1)
   }
 }
 // Lower the four outside strips. Adjacent resolutions share endpoints.
 const border=[]
 for(let i=0;i<steps;i++)border.push(i)
 for(let j=0;j<steps;j++)border.push((steps+1)*j+steps)
 for(let i=steps;i>0;i--)border.push((steps+1)*steps+i)
 for(let j=steps;j>0;j--)border.push((steps+1)*j)
 const offset=coord.length/3
 for(let k=0;k<border.length;k++){
   const a=border[k],b=border[(k+1)%border.length]
   for(const [array,stride] of [[coord,3],[norm,3],[uv,2],[colors,3],[attr,4]])for(let j=0;j<stride;j++)array.push(array[a*stride+j])
   coord[coord.length-2]-=Math.max(.75,span*1.62)
   const u=offset+k,v=offset+(k+1)%border.length
   indices.push(a,b,u,u,b,v)
 }
 const g=new T.BufferGeometry()
 for(const [name,data,size] of [['position',coord,3],['normal',norm,3],['uv',uv,2],['blend',attr,4],['color',colors,3]])g.setAttribute(name,new T.Float32BufferAttribute(data,size))
 g.setIndex(indices);g.computeBoundingSphere()
 const mesh=new T.Mesh(g,material)
 mesh.receiveShadow=true;mesh.name='Prairie '+ix+' '+iz+' / '+steps
 return mesh
}
function mountainRange(layer){
 const sides=600,rows=12
 const points=[],colors=[],indices=[]
 const rgb=new T.Color()
 for(let j=0;j<=rows;j++)for(let i=0;i<=sides;i++){
   const a=i/sides*TAU,dx=Math.sin(a),dz=Math.cos(a)
   const ring=1350+layer*470
   const x=dx*ring,z=dz*ring
   const scale=layer?.64:1
   const broad=noise(x*.0015+layer*70,z*.0015)
   const crest=1-Math.abs(noise(x*.006,z*.006)+.36*noise(x*.015,z*.015))
   const ridge=101+layer*128+broad*125+crest*104+noise(x*.037,z*.037)*12
   const t=j/rows
   const r=ring+460*t+110*noise(x*.004,t*2+z*.003)
   const rock=noise(x*.03+t*2,z*.03+t*1.1)*.6+noise(x*.012+t*1.1,z*.012)*.53
   const h=mix(-80,ridge,t**1.48)+rock*t*54
   points.push(dx*r,h,dz*r)
   const snow=smooth(225,412,h+rock*81-32*layer)
   rgb.set(0x4a5662).lerp(new T.Color(0xd7e1e4),snow).multiplyScalar(1+rock*.66)
   colors.push(rgb.r*scale,rgb.g*scale,rgb.b*scale)
   const v=j*(sides+1)+i
   if(i<sides&&j<rows)indices.push(v,v+sides+1,v+1,v+1,v+sides+1,v+sides+2)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(indices);g.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
 mat.onBeforeCompile=s=>{
   s.uniforms.hazeColor={value:new T.Color()}
   s.uniforms.veil={value:layer?.62:.37}
   mat.userData.program=s
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 hazeColor;uniform float veil;').replace('#include <opaque_fragment>','outgoingLight=mix(outgoingLight,hazeColor,veil);\n#include <opaque_fragment>')
 }
 const obj=new T.Mesh(g,mat);obj.name='Continental Divide';return obj
}
export class Terrain{
 constructor(scene,surfaces,quality){
   this.scene=scene;this.material=surfaces.terrain;this.quality=quality
   this.tiles=new Map();this.queue=[];this.point=new T.Vector2(1e6,1e6)
   this.ranges=[mountainRange(0),mountainRange(1)]
   scene.add(...this.ranges)
   this.ok=false;this.created=0;this.evicted=0
 }
 schedule(p,force=false){
   if(!force&&sq(p.x-this.point.x,p.z-this.point.y)<16**2)return
   this.point.set(p.x,p.z)
   const next=new Map(),r=14
   for(let z=-r;z<=r;z++)for(let x=-r;x<=r;x++){
     const ix=Math.floor(p.x/TILE)+x,iz=Math.floor(p.z/TILE)+z
     const dist=Math.sqrt(sq((ix+.5)*TILE-p.x,(iz+.5)*TILE-p.z))
     if(dist>1090||Math.abs(ix)>19||Math.abs(iz)>19)continue
     const n=dist<102?48:dist<152?32:dist<248?16:dist<457?10:dist<711?6:4
     const key=id(ix,iz),current=this.tiles.get(key)
     // Hysteresis keeps a little extra detail behind the rider for a quick look back.
     const steps=this.quality===0?Math.min(n,40):n
     const keep=current&&current.steps>steps&&dist<(current.range||0)+38
     const range=n>=48?102:n>=32?152:n>=16?248:n>=10?457:n>=6?711:1090
     next.set(key,{ix,iz,key,steps:keep?current.steps:steps,dist,range})
   }
   this.queue=[]
   for(const tile of next.values())if(this.tiles.get(tile.key)?.steps!==tile.steps)this.queue.push(tile)
   this.queue.sort((a,b)=>a.dist-b.dist)
   for(const [k,t] of this.tiles)if(!next.has(k))this.drop(t)
 }
 drop(tile){
   this.scene.remove(tile.mesh);tile.mesh.geometry.dispose()
   this.tiles.delete(tile.key);this.evicted++
 }
 build(tile){
   const ext=this.tiles.get(tile.key);if(ext)this.drop(ext)
   tile.mesh=groundPatch(tile.ix,tile.iz,tile.steps,this.material)
   this.scene.add(tile.mesh);this.tiles.set(tile.key,tile);this.created++
 }
 warm(p){
   this.schedule(p,true)
   while(this.queue.length)this.build(this.queue.shift())
   this.ok=true
 }
 update(p,climate){
   this.schedule(p)
   const begin=performance.now()
   let n=0
   while(this.queue.length&&++n<=8&&performance.now()-begin<2.6)this.build(this.queue.shift())
   for(const [i,range] of this.ranges.entries()){
     range.position.set(p.x*.89,0,p.z*.89)
     const shader=range.material.userData.program
     if(shader){
       shader.uniforms.hazeColor.value.copy(this.scene.fog.color)
       shader.uniforms.veil.value=mix(i?.62:.37,.99,Math.max(climate.rain,climate.haze))
     }
   }
 }
}
