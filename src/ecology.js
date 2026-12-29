import {addGrass,swath} from './meadow.js'
import * as T from 'three'
import {Kit,instance,discard,v,METAL,LEAF,FLAT} from './builder.js'
import {BARK,WOOD} from './surface.js'
import {TAU,noise,clamp,mix,rng,sq,smooth} from './core.js'
import {height,forest,reserved,dirt,shore,townArea,river,WATER,bridgeAt} from './land.js'

const deciduous=[[.015,.11,.159,.236],[.188,.004,.492,.225]]
// Inset each twig from the neighbouring bark strips and sawed-off twigs.
// The lower right corner of the fir tile contains an opaque cut end.
const fronds=[[.156,.198,.318,.394],[.103,.023,.209,.16],[.314,.015,.472,.194],[.319,.211,.443,.386]]
const leaves=[[.623,.006,.998,.214],[.505,.164,.677,.312],[.634,.279,.948,.493]]
const clumps=[[.097,.87,.251,.941],[.288,.872,.414,.934],[.115,.94,.248,.999],[.286,.938,.41,.998]]
const grasses=[0xf4d995,0xcaa961,0xd9b66d,0xffe5ae,0xd1c082]
const hash=(ix,iz)=>Math.imul(ix,73856093)^Math.imul(iz,19349663)
const random=(r,a)=>a[Math.floor(r()*a.length)]
function pine(b,p,h,r,lod,quality){
 const full=quality===2
 const spread=h*(.155+r()*.068),tip=p.clone().add(v(r()*.43-.2,h,r()*.43-.2))
 b.rod(p,tip,h*.022,.018,0x68472f,BARK,lod?5:8,false)
 const layers=lod?(full?6:5):9
 const tone=random(r,[0x869988,0x749298,0x7b9a96,0x869e82,0x759587])
 for(let j=0;j<layers;j++){
   const t=j/layers,rad=spread*(1.1-t*.86)
   const centre=p.clone().lerp(tip,.145+t*.83)
   const branches=lod?(full?4:3):6
   for(let i=0;i<branches;i++){
     const a=TAU*(i+r()*.24)/branches+j*2.4
     const dir=v(Math.sin(a),0,Math.cos(a))
     const end=dir.clone().multiplyScalar(rad*(.74+r()*.56))
     end.y=h*(-.08+t*.116+r()*.048)
     const across=v(dir.z,0,-dir.x)
     across.multiplyScalar(rad*(.89+r()*.55))
     across.y=r()*.75-.375
     if(!lod&&j%2===0&&(full||j<5))b.rod(centre,centre.clone().addScaledVector(end,.78),.032,.006,0x755e44,BARK,4,false)
     if(!lod){
       b.card(centre,across,end,tone,random(r,fronds),.26,false,1+t*.43)
       const dr=centre.clone().addScaledVector(end,.61);dr.y-=rad*.378
       const upright=dir.clone().multiplyScalar(.239*rad)
       upright.y=rad*.975
       b.card(dr,across.clone().multiplyScalar(1.086),upright,tone,fronds[(i+j)%3],.31,false,1.286+t*.36)
       if(j<layers-2&&(full||(i+j)%2===0)){
         const fan=dr.clone().addScaledVector(across,((i+j)%2?.26:-.22))
         fan.y+=.11*rad
         const tangent=across.clone().multiplyScalar(.784).addScaledVector(dir,(i%2?-.436:.461)*rad)
         b.card(fan,tangent,v(.11,rad*.643,-.073),tone,fronds[(i+2)%3],.27,false,1.17+t*.42)
       }
     }else{
       const foot=centre.clone().addScaledVector(end,.65);foot.y-=h*.11
       b.card(foot,across.multiplyScalar(full?1.57:1.616),v(0,h*.31,0),tone,fronds[2],.24,false,1.15+t*.41)
     }
   }
 }
 for(let i=0;i<3;i++){
   const a=i*1.047,w=h*.23
   b.card(tip.clone().add(v(0,-h*.23,0)),v(Math.cos(a)*w,0,Math.sin(a)*w),v(0,h*.3,0),tone,fronds[1],.33,false,1.54)
 }
}
function cottonwood(b,p,h,r,lod,seed){
 const centre=p.clone().add(v(h*(r()-.5)*.18,h*.31,h*(r()-.5)*.14))
 b.rod(p,centre,h*.039,h*.0235,0x896f51,BARK,8,false)
 const tone=seed<.26?0xfdb354:seed<.43?0xc3b959:seed<.71?0xacaa84:0xc6c88b
 const limbs=lod?5:8
 for(let j=0;j<limbs;j++){
   const a=j*2.399,dir=v(Math.sin(a),0,Math.cos(a))
   const base=p.clone().lerp(centre,.72+r()*.28)
   const arm=centre.clone().addScaledVector(dir,h*(.091+r()*.107))
   arm.y+=h*(.08+r()*.19)
   const joint=base.clone().lerp(arm,.5).add(v(-.13,h*.065,.15))
   b.rod(base,joint,h*.021,h*.014,0x766049,BARK,5,false)
   b.rod(joint,arm,h*.015,h*.009,0x856347,BARK,5,false)
   for(let k=0;k<(lod?2:4);k++){
     const branch=arm.clone().addScaledVector(dir,h*(r()-.24)*.29)
     branch.x+=h*(r()-.5)*.22;branch.z+=h*(r()-.5)*.22
     branch.y+=h*(.032+.27*r()+.15*(j/limbs))
     if(!lod)b.rod(arm,branch,h*.009,.009,0x79573b,BARK,4,false)
     for(let m=0;m<(lod?3:6);m++){
       const angle=a+k+m*1.31
       const w=h*(lod?.47:.32)*(.78+.61*r())
       const anchor=branch.clone().add(v((r()-.5)*.27*w,-w*.36,(r()-.5)*w*.27))
       const across=v(Math.sin(angle)*w,(r()-.5)*.58*w,Math.cos(angle)*w)
       const up=v(Math.cos(angle)*w*(r()-.5),w*.78,-Math.sin(angle)*w*.33)
       b.card(anchor,across,up,tone,random(r,leaves),.57,false,.74+.46*r()+.1*k)
     }
   }
 }
}
function buildFarAtlas(){
 const img=document.createElement('canvas')
 img.width=1024;img.height=512
 const c=img.getContext('2d'),r=rng(325)
 c.lineCap='round'
 for(let i=0;i<4;i++){
   c.save();c.translate(i*256+128,507)
   const branch=(x,y,dx,dy,w,col)=>{
     c.lineWidth=w;c.strokeStyle=col
     c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke()
   }
   branch(0,0,0,-356,10,'#53452e')
   if(i<2){
     for(let level=0;level<42;level++){
       const f=level/42,h=65+f*415
       branch(0,-h,0,-15,Math.max(1,10*(1-f)),'#53432c')
       for(let side of [-1,1]){
         const rad=side*(92-86*f)*(.48+.82*r())
         const dy=32-53*f+30*r()
         branch(0,-h,rad,dy,3,'#473f2e')
         for(let j=0;j<24;j++){
           const x=rad*j/24,y=-h+dy*j/24
           const col=random(r,['#3f5139','#536247','#627557','#455d45','#66714c'])
           for(let k=0;k<4;k++)branch(x,y,side*(3+r()*23),-28+r()*45,1+r()*5,col)
         }
       }
     }
   }else{
     for(let j=0;j<22;j++){
       const x=(r()-.5)*156,y=-183-r()*223
       branch(0,-107,x,y+107,4+r()*5,'#655139')
       for(let k=0;k<189;k++){
         const a=r()*TAU,rad=Math.sqrt(r())
         c.fillStyle=random(r,i===2?['#8c883c','#bec362','#536831','#79913d']:['#c4963f','#d5b454','#a57b36','#976f38'])
         c.beginPath();c.ellipse(x+35*rad*Math.cos(a),y+69*rad*Math.sin(a),r()*6+1.2,r()*8+2,0,0,TAU);c.fill()
       }
     }
   }
   c.restore()
 }
 const tex=new T.CanvasTexture(img);tex.flipY=false;tex.colorSpace=T.SRGBColorSpace
 const mat=new T.MeshLambertMaterial({map:tex,alphaTest:.32,vertexColors:true,side:T.DoubleSide})
 mat.onBeforeCompile=s=>{
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float spread;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=vec3(viewMatrix[0].x,0.,viewMatrix[2].x)*spread;')
 }
 return mat
}
function farTreeBatch(trees,mat,group){
 const coord=[],norm=[],col=[],uv=[],delta=[],idx=[]
 for(const {x,z,y,h,seed,pine} of trees){
   const j=pine?(seed>.5?1:0):seed<.26?3:2,w=h*(pine?.245:.48)
   const u=coord.length/3
   for(let k=0;k<4;k++){
     const top=k>=2,right=k===1||k===2
     coord.push(x,y+(top?h:-.6),z)
     norm.push(0,1,0);delta.push(right?w:-w)
     const shade=(top?.95:.49)*(.78+.4*seed);col.push(shade,shade,shade)
     uv.push((j+(right?.998:.002))*.25,top?.002:.998)
   }
   idx.push(u,u+1,u+2,u,u+2,u+3)
 }
 if(!idx.length)return
 const g=new T.BufferGeometry();g.setIndex(idx)
 for(const [name,arr,size] of [['position',coord,3],['normal',norm,3],['color',col,3],['uv',uv,2],['spread',delta,1]])g.setAttribute(name,new T.Float32BufferAttribute(arr,size))
 const mesh=new T.Mesh(g,mat);mesh.userData.generated=true;group.add(mesh)
}
const special=[
 [-28,20,10],[-35,27,8.6],[-26,-21,11],[28,32,11.6],[41,22,9.4],[30,-10,12],
 [-15,48,9.6],[17,48,8.3],[36,45,10.8],[-41,-34,12.6],[-33,56,8.7],
 [-22,-55,11.5],[14,-54,10.3],[24,69,9.7],[-20,84,10.4],[-11,103,8.9],
 [40,-128,9.43],[68,-99,11.66],[66,-123,10],[43,-98,7.8],[34,-104,8.9],[-185,-106,12.2],[-128,-85,8.66],[-177,-90,9.4],
 [-201,171,12.4],[-212,177,8.6],[-248,177,12.6],[369,-335,13],[420,290,11]
]
export function scatter(ix,iz){
 const trees=[],rocks=[],r=rng(hash(ix,iz)+9382)
 const side=64
 for(let i=0;i<95;i++){
   const x=(ix+r())*side,z=(iz+r())*side
   if(reserved(x,z,1)||dirt(x,z)<2||Math.abs(x+50)<6)continue
   const f=forest(x,z),riverEdge=shore(x,z),y=height(x,z)
   if(riverEdge<1.6||y<WATER+.27)continue
   const slope=Math.max(Math.abs(height(x+1,z)-y),Math.abs(height(x,z+1)-y))
   const near=riverEdge<15
   const seed=r()
   if(y>37&&Math.hypot(x,z)<695)continue
   if(slope>.28&&y>39)continue
   if(seed<(near?.42:.004+.63*smooth(.59,1.08,f))&&slope<.65&&Math.abs(height(x,z+1)-y)<.8){
     if(trees.some(t=>sq(t.x-x,t.z-z)<15))continue
     const pineTree=!near&&f>.56&&r()>.13
     const h=(pineTree?7.1:5.4)+r()*(pineTree?11:6.7)
     trees.push({x,y:y-.24,z,pine:pineTree,h,seed:r()})
   }else if(r()<(near?.21:slope>.27?.53:.053)){
     const size=(slope>.23?3.2:near?1.08:.64)*(.35+r()**2*2.15)
     const shape=r()>.57,rot=r()*TAU
     if(slope>1.15)continue
     const bed=Math.min(y,height(x-size*.34,z),height(x+size*.34,z),height(x,z-size*.34),height(x,z+size*.34))
     rocks.push({x,y:bed,z,size,rot,shape})
   }
 }
 for(const [x,z,h] of special)if(Math.floor(x/side)===ix&&Math.floor(z/side)===iz)trees.push({x,z,y:height(x,z)-.24,h,pine:false,seed:r()})
 return {trees,rocks}
}
export class Ecology{
 constructor(scene,surf,quality){
  this.scene=scene;this.surf=surf;this.quality=quality
  this.wood=new Map();this.fields=new Map();this.material=buildFarAtlas()
  this.queue=[];this.last={x:1e9,z:1e9};this.near=[]
 }
 configure(quality){
   if(quality===this.quality)return
   this.quality=quality
   for(const tile of this.fields.values())discard(tile.group)
   this.fields.clear()
   for(const tile of this.wood.values())if(tile.level<2)tile.level=-1
   this.last.x=1e9
 }
 locate(ix,iz,level,grass){
   const key=ix+4096*iz,cache=grass?this.fields:this.wood
   const prev=cache.get(key)
   if(prev&&prev.level===level)return
   if(prev)discard(prev.group)
   const group=new T.Group(),b=new Kit()
   if(grass){
     addGrass(b,ix,iz,this.quality);b.finish(this.surf,group,false)
     cache.set(key,{ix,iz,level,group})
   }else{
     const data=prev?.data||scatter(ix,iz)
     if(level===2)farTreeBatch(data.trees,this.material,group)
     else{
       for(const t of data.trees){
         const seed=rng(t.x*8813)
         if(t.pine)pine(b,v(t.x,t.y,t.z),t.h,seed,level,this.quality)
         else cottonwood(b,v(t.x,t.y,t.z),t.h,seed,level,t.seed)
       }
       swath(b,ix,iz,this.quality)
       b.finish(this.surf,group,level===0)
     }
     if(level<2){
       for(const shape of [true,false]){
         const transforms=[],tints=[]
         for(const a of data.rocks){
           if(a.shape!==shape||level===1&&a.size<1.65)continue
           const s=a.size*(a.shape?.65:1)
           const m=new T.Matrix4().compose(v(a.x,a.y-.22*a.size,a.z),new T.Quaternion().setFromEuler(new T.Euler(.09,a.rot,.12)),v(s,s*(.52+.34*Math.abs(Math.sin(a.rot))),s))
           transforms.push(m);tints.push(new T.Color(a.shape?0xd8a989:0xd2b697))
         }
         instance(shape?'outcrop':'granite',this.surf.library,transforms,group,!level,tints)
       }
     }
     cache.set(key,{ix,iz,level,group,data})
   }
   group.traverse(m=>{if(m.material===this.surf.grass)m.layers.set(1)})
   this.scene.add(group)
 }
 schedule(p,force=false){
   if(!force&&sq(p.x-this.last.x,p.z-this.last.z)<6**2)return
   this.last={x:p.x,z:p.z}
   this.queue=[]
   for(const grass of [false,true]){
     const cache=grass?this.fields:this.wood,side=grass?24:64
     const limit=grass?(this.quality===0?46:64):this.quality===2?589:this.quality?494:380
     const r=Math.ceil(limit/side)
     const next=new Set()
     for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++){
       const ix=Math.floor(p.x/side)+dx,iz=Math.floor(p.z/side)+dz
       const d=Math.sqrt(sq((ix+.5)*side-p.x,(iz+.5)*side-p.z))
       if(d>limit)continue
       const key=ix+4096*iz
       next.add(key)
       const level=grass?0:d<(this.quality===2?80:68)?0:d<(this.quality===0?96:137)?1:2
       const prev=cache.get(key)
       if(prev&&prev.level===level)continue
       if(prev&&prev.level>=0&&level>prev.level&&d<(level===2?151:88))continue
       this.queue.push({ix,iz,d:grass?d:d*.81,grass,level})
     }
     for(const [key,t] of cache)if(!next.has(key)){discard(t.group);cache.delete(key)}
   }
   this.queue.sort((a,b)=>a.d-b.d)
 }
 colliders(x,z,r=1.3){
   this.near.length=0
   for(let ix=Math.floor((x-r-5)/64);ix<=Math.floor((x+r+5)/64);ix++)
    for(let iz=Math.floor((z-r-5)/64);iz<=Math.floor((z+r+5)/64);iz++){
      const tile=this.wood.get(ix+iz*4096)
      if(!tile)continue
      for(const tree of tile.data.trees)if(sq(x-tree.x,z-tree.z)<(r+.94)**2)this.near.push({x:tree.x,z:tree.z,r:tree.h*.027,base:tree.y,top:tree.y+tree.h*.825})
      for(const rock of tile.data.rocks)if(rock.size>.74&&sq(x-rock.x,z-rock.z)<(r+rock.size)**2)this.near.push({x:rock.x,z:rock.z,r:.52*rock.size,base:rock.y-.22*rock.size,top:rock.y+rock.size*(rock.shape?.562:.738)})
    }
   return this.near
 }
 warm(p){this.schedule(p,true);while(this.queue.length){const a=this.queue.shift();this.locate(a.ix,a.iz,a.level,a.grass)}}
 update(p){
   this.schedule(p)
   const start=performance.now()
   for(let i=0;i<4&&this.queue.length&&performance.now()-start<2.2;i++){
     const a=this.queue.shift();this.locate(a.ix,a.iz,a.level,a.grass)
   }
 }
}
