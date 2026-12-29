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
function groundPatch(ix,iz,steps,material,units=1){
 const span=TILE*units/steps,coord=[],uv=[],norm=[],colors=[],attr=[],indices=[]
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
// Two broken escarpments behind the traversable foothills. Their relief and
// ambient occlusion are baked once. The sun and the valley mist still move.
function mountainRange(layer,surfaces,quality){
 const sides=(layer?826:1136)*(quality===0?.75:1)|0,rows=layer?12:17
 const points=[],colors=[],indices=[],uv=[]
 const ring=layer?1692:1145
 const slope=(x,z,t)=>{
   const pass=noise(x*.00143+70*layer,z*.0015)
   const stream=noise(x*.005,z*.005)
   const worn=1-Math.abs(noise(x*.0093+2,z*.0098)+.31*noise(x*.027,z*.028))
   const crack=1-Math.abs(noise(x*.041+39.2,z*.046))
   const range=noise(.000866*x,.000866*z-17)
   const ridge=52+layer*103+pass*91+stream*31+worn*(layer?55:49)+crack*11+range*92
   const folds=(1-Math.abs(noise(x*.025,z*.021+7)))**2*23+noise(x*.083,z*.079)*5
   return -64+(Math.max(44,ridge)+53)*t**1.59+(folds-6)*t
 }
 for(let i=0;i<=sides;i++){
   const a=i/sides*TAU,dx=Math.sin(a),dz=Math.cos(a)
   const x=dx*ring,z=dz*ring
   const ledge=noise(x*.0031+12,z*.0031)*118
   for(let j=0;j<=rows;j++){
     const t=j/rows,wobble=1-t
     const bend=wobble*(noise(x*.004,z*.004+t)*73+noise(x*.019,z*.022+t*2)*26)
     const u=x+bend*dz,v=z-bend*dx
     const facet=noise(u*.018+t*1.94,v*.018+t*1.69)
     const r=ring+ledge+465*t+facet*31+noise(x*.006-t,z*.008)*71
     const h=slope(u,v,t)+facet*19*t
     points.push(dx*r,h,dz*r)
     uv.push(i/sides*131,h*.0168+noise(x*.014,z*.014)*.41)
     const snow=smooth(243,352,h+facet*55+23*noise(u*.059,v*.042))
     const seam=clamp(.73+facet*.44+.29*noise(u*.033,v*.029)+.13*noise(u*.104,v*.091),.32,1.35)
     const base=layer?[.158,.184,.238]:[.146,.155,.149]
     colors.push(mix(base[0]*seam,.76,snow),mix(base[1]*seam,.83,snow),mix(base[2]*seam,.91,snow))
     const k=i*(rows+1)+j
     if(i<sides&&j<rows)indices.push(k,k+1,k+rows+1,k+rows+1,k+1,k+rows+2)
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(points,3))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(indices);g.computeVertexNormals()
 const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,fog:false})
 mat.onBeforeCompile=s=>{
   s.uniforms.hazeColor={value:new T.Color()}
   s.uniforms.rockMap={value:surfaces.library.textures.earth}
   s.uniforms.veil={value:layer?.336:.147}
   s.uniforms.sunDir=surfaces.uniforms.sunDir
   s.uniforms.skyTime=surfaces.uniforms.skyTime
   mat.userData.program=s
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 cut;').replace('#include <begin_vertex>','#include <begin_vertex>\ncut=vec3(uv,position.y);')
   s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
     uniform vec3 hazeColor;
     uniform float veil;
     uniform vec3 sunDir;
     uniform vec4 skyTime;
     uniform sampler2D rockMap;
     varying vec3 cut;`).replace('#include <opaque_fragment>',`
      vec2 v=vec2(cut.x+.71*cut.y,cut.y*.753);
      vec2 grainUV=vec2(.501,.001)+.248*fract(v);
      vec3 stratum=textureGrad(rockMap,grainUV,.248*dFdx(v),.248*dFdy(v)).rgb;
      float detail=clamp(.68+1.24*stratum.g+.061*sin(v.y*41.+stratum.r*7.),.44,1.45);
      float footing=1.-smoothstep(8.,215.,cut.z+51.*stratum.r);
      float haze=min(.995,veil+(1.-veil)*.46*footing);
      vec3 sky=hazeColor*mix(vec3(.62,.745,.887),vec3(.94,.98,1.0),max(footing,veil));
      float toward=pow(max(0.,dot(normalize(-vViewPosition),normalize(mat3(viewMatrix)*sunDir))),5.);
      vec3 light=outgoingLight*detail;
      sky+=vec3(.271,.118,.045)*skyTime.z*toward*skyTime.x;
      outgoingLight=mix(light,sky,haze);
      #include <opaque_fragment>`)
 }
 const group=new T.Group()
 group.userData.rock=mat
 const count=16
 for(let part=0;part<count;part++){
   const lo=Math.floor(part*sides/count),hi=Math.floor((part+1)*sides/count)
   const unit=new T.BufferGeometry(),start=lo*(rows+1)
   for(const [name,att] of Object.entries(g.attributes)){
      const size=att.itemSize
      unit.setAttribute(name,new T.Float32BufferAttribute(att.array.subarray(start*size,(hi+1)*(rows+1)*size),size))
   }
   unit.setIndex(indices.slice(lo*rows*6,hi*rows*6).map(k=>k-start))
   unit.computeBoundingSphere()
   const obj=new T.Mesh(unit,mat);obj.name='Continental Divide';group.add(obj)
 }
 return group
}
export class Terrain{
 constructor(scene,surfaces,quality){
   this.scene=scene;this.material=surfaces.terrain;this.quality=quality
   this.tiles=new Map();this.queue=[];this.point=new T.Vector2(1e6,1e6)
   this.ranges=[0,1].map(i=>mountainRange(i,surfaces,quality))
   scene.add(...this.ranges)
   this.ok=false;this.created=0;this.evicted=0
 }
 schedule(p,force=false){
   if(!force&&sq(p.x-this.point.x,p.z-this.point.y)<16**2)return
   this.point.set(p.x,p.z)
   const next=new Map()
   // A distant parcel uses a single continuous grid instead of 16 draw calls.
   // Keep the outgoing parcels until their replacements are present.
   for(let gx=-20;gx<20;gx+=4)for(let gz=-20;gz<20;gz+=4){
      const dx=(gx+2)*TILE-p.x,dz=(gz+2)*TILE-p.z
      const d=Math.hypot(Math.max(0,Math.abs(dx)-TILE*2),Math.max(0,Math.abs(dz)-TILE*2))
      if(d>1040)continue
      const coarseKey=1000000+id(gx,gz)
      if(d>(this.tiles.has(coarseKey)?241:311)){
        const center=Math.hypot(dx,dz)
        const steps=center<651?33:center<870?21:15
        next.set(coarseKey,{ix:gx,iz:gz,key:coarseKey,steps,dist:center,span:4})
        continue
      }
      for(let ix=gx;ix<gx+4;ix++)for(let iz=gz;iz<gz+4;iz++){
        const dist=Math.sqrt(sq((ix+.5)*TILE-p.x,(iz+.5)*TILE-p.z))
        const n=dist<102?48:dist<152?32:dist<248?16:dist<457?10:7
        const key=id(ix,iz),current=this.tiles.get(key)
        const steps=this.quality===0?Math.min(n,40):n
        const keep=current&&current.steps>steps&&dist<(current.range||0)+38
        const range=n>=48?102:n>=32?152:n>=16?248:n>=10?457:711
        next.set(key,{ix,iz,key,steps:keep?current.steps:steps,dist,range})
      }
   }
   this.wanted=next
   this.queue=[]
   for(const tile of next.values())if(this.tiles.get(tile.key)?.steps!==tile.steps)this.queue.push(tile)
   this.queue.sort((a,b)=>a.dist-b.dist)
   this.cleanup=true
 }
 retire(){
   if(!this.cleanup||this.queue.length)return
   for(const [k,t] of this.tiles)if(!this.wanted.has(k))this.drop(t)
   this.cleanup=false
 }
 drop(tile){
   this.scene.remove(tile.mesh);tile.mesh.geometry.dispose()
   this.tiles.delete(tile.key);this.evicted++
 }
 build(tile){
   const ext=this.tiles.get(tile.key);if(ext)this.drop(ext)
   tile.mesh=groundPatch(tile.ix,tile.iz,tile.steps,this.material,tile.span)
   this.scene.add(tile.mesh);this.tiles.set(tile.key,tile);this.created++
 }
 warm(p){
   this.schedule(p,true)
   while(this.queue.length)this.build(this.queue.shift())
   this.retire();this.ok=true
 }
 update(p,climate){
   this.schedule(p)
   const begin=performance.now()
   let n=0
   while(this.queue.length&&++n<=8&&performance.now()-begin<2.6)this.build(this.queue.shift())
   this.retire()
   for(const [i,range] of this.ranges.entries()){
     range.position.set(p.x*.89,0,p.z*.89)
     const shader=range.userData.rock.userData.program
     if(shader){
       shader.uniforms.hazeColor.value.copy(this.scene.fog.color)
       shader.uniforms.veil.value=mix(i?.445:.263,.993,Math.max(.186*climate.clouds,.93*climate.rain,climate.haze))
     }
   }
 }
}
