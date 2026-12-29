import * as T from 'three'
import {clamp,TAU,smooth,mix} from './core.js'
import {Kit,METAL,FLAT} from './builder.js'
import {WOOD,BOARDS,PLASTER,PLANK} from './surface.js'
import {Walker} from './rig.js'
const styleIndex={ward:1,ned:2,nora:3,rose:4,may:5,isaac:6,clay:7,ben:8,watch:1,deputy:2,farrier:1}
const facePlaces={
 // centre of mouth and eyes in the local, unposed space
 rider:[1.573,1.625],rancher:[1.481,1.531],foreman:[1.595,1.642],
 grower:[1.49,1.54],hay:[1.585,1.638],porter:[1.611,1.672]
}
const fields=new WeakMap()
const p=new T.Vector3()
const shirt=`
   vec3 q=portrait.xyz;
   float u=abs(q.x),y=q.y,z=q.z;
   vec3 albedo=diffuseColor.rgb;
   float level=dot(albedo,vec3(.26,.61,.13));
   float lightness=clamp(.211+level*3.66,.23,1.246);
   float speaker=uDesign.x;
   float mouth=uDesign.y;
   float eyes=uDesign.z;
   if (speaker<2.5) {
     if (y>1.661 && length(vec2(q.x,(z-.007)*.958))>.11 || y>1.709) {
        diffuseColor.rgb=mix(vec3(.017,.013,.01),vec3(.226,.141,.075),smoothstep(.06,.636,level));
     } else if (y>1.444 && y<1.562 && albedo.r>.155 && albedo.r>3.1*albedo.g){
        diffuseColor.rgb=vec3(.777,.434,.051)*lightness;
     } else if (y>1.515) {
        if (y<1.595 && z>.01 && level<.136 && speaker<1.5) diffuseColor.rgb+=vec3(.143,.129,.111)*(1.-smoothstep(1.537,1.585,y));
        if(speaker>1.5 && y<1.595 && z>.01)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.32,.142,.094)*(.72+1.167*level),.63*(1.-smoothstep(1.546,1.596,y)));
     } else if (y>1.344+1.216*u && u<.124 && y<1.504 && albedo.r>albedo.b*2.){
        diffuseColor.rgb=vec3(.769,.402,.047)*lightness;
     } else if (y>.937 && y<1.511 && !(u>.274 && y<1.034)){
        vec3 jacket=mix(vec3(.012,.036,.085),vec3(.028,.086,.186),speaker-1.);
        float piping=1.-smoothstep(.004,.01,abs(u-.029));
        float button=1.-smoothstep(.009,.016,length(vec2(q.x,mod(y-.035,.078)-.039)));
        float stitch=step(.0,z)*step(u,.167);
        diffuseColor.rgb=mix(jacket,vec3(.54,.336,.079),min(1.,stitch*(.19*piping+button)))*lightness;
        if(u>.205 && y>1.199 && y<1.231)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.532,.303,.048),.77);
     } else if(y<.813&&y>.397&&u<.276){
        diffuseColor.rgb=vec3(.068,.133,.207)*lightness;
        if(abs(u-.221)<.009)diffuseColor.rgb=vec3(.538,.338,.087)*lightness;
     }
   }else if(speaker<4.5){
     bool rose=speaker>3.5;
     if(y>1.436){
       if(y>1.576||z<-.012||u>.074) diffuseColor.rgb=mix(vec3(.013,.008,.005),vec3(.071,.051,.032),float(rose))*lightness;
       else{
          // Recover the small patch of indirect light formerly occluded by the hat brim.
          float veil=smoothstep(1.523,1.556,y);
          diffuseColor.rgb*=vec3(.929,.863,.769)*(.956+.45*veil);
          if(rose)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(level*.959,level*.613,level*.452),.29);
       }
     }else if(y>.974||(y>.818&&u>.242)){
       float weave=1.-.072*sin(463.*q.x)*sin(451.*y);
       vec3 wool=rose?vec3(.339,.075,.033):vec3(.028,.182,.205);
       float trim=1.-smoothstep(.004,.008,abs(y-(1.316-.259*u)));
       float trim2=1.-smoothstep(.007,.012,abs(y-(1.341-.264*u)));
       float trim3=1.-smoothstep(.008,.014,abs(y-1.079));
       if(y>1.388&&u<.064&&albedo.r>albedo.b*1.558)wool=albedo*vec3(.823,.779,.663);
       diffuseColor.rgb=mix(wool,vec3(.772,.496,.204),trim+.63*trim2+trim3)*weave*(.36+1.58*level);
     }else if(y<.72)diffuseColor.rgb*=vec3(.773,.612,.493);
     if(y<.885&&u>.241)diffuseColor.rgb=albedo*vec3(.823,.721,.641);
   }else if (speaker>5.5 && speaker<6.5 && y>1.662){
     diffuseColor.rgb*=vec3(.39,.48,.56);
   }
   float spread=length(vec2(q.x/.024,(y-mouth)/(.0021+.0038*uMotion.x)));
   if(z>.046 && spread<1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.008,.005),.86*(1.-smoothstep(.561,1.,spread))*uMotion.x);
   float eyelid=1.-smoothstep(.664,1.,length(vec2((u-.032)/.018,(y-eyes)/.0106)));
   if(z>.04)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.385,.192,.101),uMotion.y*eyelid*.74);
`
const shape=`
 #include <begin_vertex>
 portrait=person;
 float dx=abs(person.x);
 float front=smoothstep(.025,.071,person.z);
 float jaw=(1.-smoothstep(.022,.057,dx))*(1.-smoothstep(uDesign.y-.013,uDesign.y+.011,person.y))*smoothstep(uDesign.y-.077,uDesign.y-.027,person.y)*front;
 float lowerLip=1.-smoothstep(0.,.017,abs(person.y-uDesign.y));
 float eyes=1.-smoothstep(.004,.019,abs(person.y-uDesign.z));
 float faceSide=1.-smoothstep(.045,.068,dx);
 float brow=(1.-smoothstep(.001,.021,abs(person.y-uDesign.z-.024)))*front;
 transformed.y+=uDesign.w*(-.011*uMotion.x*jaw+.0048*uMotion.z*lowerLip*faceSide*front*smoothstep(.007,.03,dx)-.008*eyes*front*uMotion.y*faceSide+.004*uMotion.w*brow*faceSide);
 transformed.z+=uDesign.w*.00194*jaw*uMotion.x;
`
const rigid=new T.Matrix4()
function personGeometry(obj,tag,key){
 const old=obj.geometry
 if(!fields.has(old))fields.set(old,new Map())
 const by=fields.get(old)
 const role=(tag==='rose'||tag==='nora')?'braid':(tag==='ned'||tag==='deputy')?'cap':'regular'
 if(by.has(role))return by.get(role)
 const g=old.clone(),position=g.attributes.position
 const rest=rigid.identity()
 if(obj.isSkinnedMesh){
    const a=obj.skeleton
    rest.copy(a.bones[0].matrixWorld).multiply(a.boneInverses[0])
 }
 const inv=rest.clone().invert(),unit=inv.elements[5]
 const pos=new Float32Array(position.count*3),attr=new Float32Array(position.count*3)
 for(let i=0;i<position.count;i++){
    p.fromBufferAttribute(position,i).applyMatrix4(rest)
    const {x,y,z}=p,u=Math.abs(x)
    p.toArray(attr,3*i)
    if(role==='braid'||role==='cap'){
      const woman=role==='braid'
      const y0=woman?1.562:1.661
      const l=Math.hypot(x,z-.004)
      if(y>=y0||woman&&y>1.552&&z>.108||u>(woman?.091:.109)&&y>y0-.043||z<-.115&&y>y0-.059){
        const f=clamp((y-y0)*13+.647)
        const reach=(woman?.061:.077)*(.922-.154*f)
        if(l>reach){p.x=x*reach/l;p.z=.004+(z-.004)*reach/l}
        p.y=Math.max(y0+.014,Math.min(y,y0+.071-(woman?.05:.02)*Math.max(0,l/.092-.97)))
      }
      if(woman&&y>.172&&y<.97&&u<.233){p.x*=.686;p.z*=.746}
      if(woman&&y>1.432&&y<1.552&&z>.05){
        p.x*=1.006+.067*smooth(1.438,1.488,y)
        p.z+=.002*clamp(1-u*14)
      }
    }
    p.applyMatrix4(inv).toArray(pos,3*i)
 }
 g.setAttribute('person',new T.BufferAttribute(attr,3))
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 const pair={g,unit}
 by.set(role,pair)
 return pair
}
export function expression(rig,tag,source=rig.key,custom=null){
 if(!styleIndex[tag])return
 const mesh=custom||rig.root.getObjectByProperty('isSkinnedMesh',true)
 if(!mesh)return
 rig.root.updateMatrixWorld(true)
 const {g,unit}=personGeometry(mesh,tag,source)
 mesh.geometry=g
 const mat=mesh.material=mesh.material.clone()
 mat.color.set(0xffffff)
 const motion=rig.motion=new T.Vector4()
 const design=new T.Vector4(styleIndex[tag],...facePlaces[source]||facePlaces.rider,unit)
 mat.onBeforeCompile=s=>{
   s.uniforms.uMotion={value:motion}
   s.uniforms.uDesign={value:design}
   const head='uniform vec4 uMotion;uniform vec4 uDesign;varying vec3 portrait;\n'
   s.vertexShader=head+'attribute vec3 person;\n'+s.vertexShader.replace('#include <begin_vertex>',shape)
   s.fragmentShader=head+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+shirt)
 }
 mat.customProgramCacheKey=()=> 'frontier-actor-v3'
}
function makeHair(surf,walker,older){
 const head=walker.bones.Head,inds=[],pos=[],color=[]
 // Different locks share a buffer but have independent helices and tapered ends.
 function lock(at,rad,hex,n=15,sides=7){
   const tint=new T.Color(hex),u=new T.Vector3(),w=new T.Vector3(),normal=new T.Vector3(.03,.04,1)
   for(let j=0;j<=n;j++){
     const t=j/n,pt=at(t),dir=at(t+.00001).sub(pt).normalize()
     u.crossVectors(normal,dir).normalize()
     w.crossVectors(dir,u).normalize()
     normal.copy(w)
     const first=pos.length/3
     for(let i=0;i<sides;i++){
       const a=i*TAU/sides
       const k=.625+.243*Math.sin(6*a)+.119*t
       const q=pt.clone().addScaledVector(u,Math.sin(a)*rad(t)).addScaledVector(w,Math.cos(a)*rad(t))
       pos.push(q.x,q.y,q.z)
       color.push(tint.r*k,tint.g*k,tint.b*k)
       if(j){
         const m=first+i,l=first+(i+1)%sides
         inds.push(m,l,m-sides,m-sides,l,l-sides)
       }
     }
   }
 }
 const dark=older?0x39251f:0x211816
 const part=(x,y,z)=>new T.Vector3(x,y-.006,z-.018)
 for(const s of [-1,1]){
   for(let i=0;i<18;i++){
     const t=i/17
     const point=f=>part(s*(.005+.083*Math.sin(f*1.788))*(1-.24*t),.171-.136*(f**1.89)-.057*t*t,.049-.122*t-.034*f+.025*f*t)
     lock(point,v=>.0091+.0047*v,older&&i%3===0?0x584039:i%5===0?0x382720:dark,9)
   }
   const end=older?.287:.365
   const braid=t=>part(s*(.077+.009*Math.sin(t*4.82)),.084-t*end,-.01+.123*smooth(.07,.852,t))
   for(let i=0;i<3;i++)lock(t=>{
     const a=t*35.5+TAU*i/3,r=.0096-.003*t
     const centre=braid(t)
     centre.x+=r*Math.sin(a);centre.z+=r*Math.cos(a)
     return centre
   },t=>.0112-.00467*t*t,i===2?(older?0x60473b:0x37201b):dark,54,6)
   lock(t=>braid(.889+.067*t),()=>.0167,older?0x48978d:0xaf4f2c,3,8)
   lock(t=>braid(.958+.155*t),t=>.014*(1-t*.94),dark,6)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(inds);g.computeVertexNormals()
 const hair=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.651}))
 head.add(hair)
 const crown=new T.Mesh(new T.SphereGeometry(1,28,18),new T.MeshStandardMaterial({color:dark,roughness:.721}))
 crown.scale.set(.089,.107,.098);crown.position.set(0,.074,-.043);head.add(crown)
}
function skirt(walker,older){
 const rig=walker.root.getObjectByProperty('isSkinnedMesh',true).skeleton.bones
 const keys=Object.fromEntries(rig.map((b,i)=>[b.name,i]))
 const pos=[],uv=[],index=[],tints=[],joints=[],weights=[]
 const levels=[1.011,.954,.905,.817,.746,.692,.618,.546,.469,.401,.341,.302,.28,.24,.207,.177]
 const parts=40
 const base=new T.Color(older?0x773a31:0x264347),decor=new T.Color(0xbf843c)
 for(const [i,y] of levels.entries())for(let k=0;k<=parts;k++){
   const a=k*TAU/parts,sk=smooth(1.01,.23,y),wave=Math.sin(a*15)*(.004+sk*.014)
   const u=(.198+.049*sk+wave)*Math.sin(a)
   const front=Math.cos(a)
   const z=-.006+(.147+.111*sk+wave)*front
   const j=i*(parts+1)+k
   pos.push(u,y+.009*sk*Math.sin(3*a),z)
   uv.push(k/parts,i/levels.length)
   const tint=i===11||i===14?decor:base
   const mult=.814+.076*Math.cos(13*a)+.12*sk
   tints.push(tint.r*mult,tint.g*mult,tint.b*mult)
   const hip=smooth(.714,.98,y),shin=(1-smooth(.34,.69,y))*(1-hip),side=smooth(-.112,.112,u)
   const up=1-hip-shin
   joints.push(keys.Hips,keys.LeftUpperLeg,keys.RightUpperLeg,keys[u>0?'LeftLowerLeg':'RightLowerLeg'])
   weights.push(hip,side*up,(1-side)*up,shin)
   if(k<parts&&i)index.push(j,j-parts-1,j+1,j+1,j-parts-1,j-parts)
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(index)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
 geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
 geo.computeVertexNormals()
 const d=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({roughness:.937,vertexColors:true,side:T.DoubleSide}))
 d.bind(new T.Skeleton(rig),new T.Matrix4())
 d.castShadow=d.receiveShadow=true
 d.boundingSphere=new T.Sphere(new T.Vector3(0,.89,0),1.42);walker.root.add(d)
}
function uniform(surf,walker,officer){
 const b=new Kit(),gold=0xd2a252,navy=0x212c40
 for(const k of [-1,1]){
   b.box(k*.149,.113,-.033,.112,.014,.079,navy,FLAT,0,k*-.396)
   b.box(k*.149,.125,-.033,.078,.008,.066,gold,METAL,0,k*-.396)
 }
 b.finish(surf,walker.bones.Chest)
 if(!officer){
   b.rod([0,.067,0],[0,.166,-.019],.106,.109,navy,FLAT,24)
   b.rod([0,.055,0],[0,.079,0],.108,.107,0x14161a,FLAT,22)
   b.rod([0,.052,.067],[0,.064,.067],.1,.097,0x23222b,METAL,22)
   b.rod([0,.102,.086],[0,.102,.106],.021,.021,gold,METAL,8)
   const cap=b.finish(surf,walker.bones.Head);cap.position.y=.037
 }
}
export function storyPerson(lib,surf,id){
 const civilian=id==='nora'||id==='rose'
 const r=new Walker(lib,civilian?'rancher':'rider')
 expression(r,id)
 if(civilian){
   makeHair(surf,r,id==='rose')
   skirt(r,id==='rose')
 }else if(['ward','ned','deputy','watch','farrier'].includes(id))uniform(surf,r,id!=='ned'&&id!=='deputy')
 else if(id==='worker'||id==='teamster'){
    const k=new Kit(),wood=0x704124
    if(id==='worker'){
       k.box(0,-.044,.139,.055,.052,.559,wood)
       k.box(0,-.046,.362,.228,.099,.131,0x3d3630,METAL)
    }else{
       k.box(.023,0,.021,.074,.069,1.471,wood)
    }
    k.finish(surf,r.bones.RightHand)
    r.root.traverse(o=>{
       if(o.isSkinnedMesh){o.material=o.material.clone();o.material.color.set(id==='worker'?0xd9bbb1:0x979cbf)}
    })
 }
 return r
}
export function perform(rig,clock,voice=0,mood='',look=0,nod=0){
 const bones=rig.bones
 const emph=voice*(.74+.26*Math.sin(clock*7.55))
 if(rig.motion)rig.motion.set(voice,1-smooth(.031,.128,Math.abs((clock+1.34)%4.212-2.106)),mood==='kind'?.857:0,emph)
 bones.Head.rotation.x+=.13*nod+.071*emph*Math.cos(clock*5.2)
 bones.Head.rotation.y+=look+.053*Math.sin(clock*2.04)
 bones.Head.rotation.z+=.059*Math.sin(clock*.771)+.041*emph
 bones.Chest.rotation.x+=.021*Math.sin(clock*2.2)+.049*nod
 if(!mood)return
 const amt=mood==='reach'?1:mood==='speak'?.37+emph*.19:mood==='point'?.81:mood==='kind'?.62:mood==='wait'?.46:0
 const side=mood==='point'?'Left':'Right'
 if(amt>0){
    const arm=bones[side+'UpperArm'],forearm=bones[side+'LowerArm']
    arm.rotation.x-=amt*(1.118+.126*Math.sin(clock*3.02))
    arm.rotation.z-=amt*(side==='Left'?.56:-.56)
    forearm.rotation.x-=amt*(mood==='reach'?.287:.898+.237*Math.sin(clock*4.71))
    bones[side+'Hand'].rotation.y+=amt*.44
    bones.Chest.rotation.y+=.165*amt*(side==='Right'?1:-1)
 }
}
