import * as T from 'three'
import {clamp,TAU,smooth,mix} from './core.js'
import {Kit,METAL,FLAT} from './builder.js'
import {WOOD,BOARDS,PLASTER,PLANK} from './surface.js'
import {addPortrait} from './portrait.js'
import {Walker} from './rig.js'
const styleIndex={ward:1,ned:2,nora:3,rose:4,may:5,isaac:6,clay:7,ben:8,watch:1,deputy:2,farrier:1}
const facePlaces={
 // centre of mouth and eyes in the local, unposed space
 rider:[1.571,1.655],rancher:[1.481,1.545],foreman:[1.595,1.642],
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
        float chin=(1.-smoothstep(1.548,1.598,y))*smoothstep(-.013,.048,z);
        float pepper=sin(1127.*q.x+227.*q.y)*.039+cos(1634.*q.x-68.*y)*.054;
        float beard=(1.-smoothstep(.048,.257,level))*chin;
        if(speaker<1.5){
           diffuseColor.rgb+=vec3(.149,.119,.101)*beard*(1.+pepper);
           diffuseColor.rgb*=1.-.062*(1.-smoothstep(.0,.002,abs(y-1.638+u*.076)))*smoothstep(.01,.032,u);
        }else{
           float warm=smoothstep(.025,.21,level);
           diffuseColor.rgb*=vec3(1.06,1.14,1.18);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.316,.159,.1)*(.68+.591*warm+pepper),.88*beard);
           float mantle=smoothstep(.046,.063,u)*(1.-smoothstep(.066,.086,u))*smoothstep(1.576,1.609,y);
           diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.212,.081,.039)*(.77+.41*warm+pepper),mantle*(1.-warm)*.74);
        }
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
     if(y>1.431||(y>1.391&&u<.044&&z<.053&&z>-.046)){
       diffuseColor.rgb=(rose?vec3(.403,.134,.071):vec3(.493,.182,.094))*(.81+.16*smoothstep(1.42,1.471,y));
     }else if(y>.974||(y>.818&&u>.242)){
       float weave=1.-.072*sin(463.*q.x)*sin(451.*y);
       vec3 wool=rose?vec3(.339,.075,.033):vec3(.028,.182,.205);
       float trim=1.-smoothstep(.004,.008,abs(y-(1.316-.259*u)));
       float trim2=1.-smoothstep(.007,.012,abs(y-(1.341-.264*u)));
       float trim3=1.-smoothstep(.008,.014,abs(y-1.079));
       float neckline=y-1.365-.71*u;
       if(y>1.367&&u<.079&&abs(neckline)<.008)wool=rose?vec3(.843,.357,.123):vec3(.637,.194,.079);
       if(y>1.375&&u<.054&&z>.0&&z<.066&&albedo.r>albedo.b*1.55)wool=(rose?vec3(.426,.15,.085):vec3(.49,.211,.129));
       float centre=1.-smoothstep(.074,.122,u);
       float shape=abs(fract(q.x*23.)-.5)*.031+abs(y-1.251+.214*u);
       float bead=(1.-smoothstep(.013,.018,shape))*centre;
       float dots=step(.391,fract(q.x*127.))*step(.56,fract(y*126.));
       vec3 edging=rose?vec3(.857,.594,.283):vec3(.91,.717,.399);
       float flash=.6*(1.-smoothstep(.002,.0046,abs(shape-.01)));
       wool=mix(wool,edging,min(1.,trim+.63*trim2+trim3));
       wool=mix(wool,rose?vec3(.139,.418,.418):vec3(.583,.129,.048),bead);
       wool=mix(wool,vec3(.932,.768,.473),bead*flash*(1.+.47*dots));
       diffuseColor.rgb=wool*weave*(.425+1.296*level);
     }else if(y<.72)diffuseColor.rgb*=vec3(.773,.612,.493);
     if(y<.885&&u>.241)diffuseColor.rgb=albedo*vec3(.823,.721,.641);
   }else if (speaker>5.5 && speaker<6.5 && y>1.662){
     diffuseColor.rgb*=vec3(.39,.48,.56);
   }
   if(z>.064&&u<.052&&y>1.412&&y<1.671){
      float lip=1.-smoothstep(.004,.013,abs(y-mouth)+.395*u);
      diffuseColor.rgb*=mix(vec3(1.),vec3(.907,.731,.715),lip*.72);
   }
   float spread=length(vec2(q.x/.024,(y-mouth)/(.0021+.0038*uMotion.x)));
   if(z>.046 && spread<1.)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.036,.008,.005),.86*(1.-smoothstep(.561,1.,spread))*uMotion.x);
   float eyelid=1.-smoothstep(.664,1.,length(vec2((u-.032)/.018,(y-eyes)/.0106)));
   if(z>.04){
     float lashes=1.-smoothstep(.001,.0028,abs(y-eyes+.0017));
     vec3 skin=mix(vec3(.356,.161,.081),vec3(.055,.031,.016),.85*lashes);
     diffuseColor.rgb=mix(diffuseColor.rgb,skin,uMotion.y*eyelid*.98);
   }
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
 transformed.y+=uDesign.w*(-.011*uMotion.x*jaw+.0048*uMotion.z*lowerLip*faceSide*front*smoothstep(.007,.03,dx)-.002*eyes*front*uMotion.y*faceSide+.004*uMotion.w*brow*faceSide);
 transformed.z+=uDesign.w*.00194*jaw*uMotion.x;
`
const rigid=new T.Matrix4()
function personGeometry(obj,tag,key){
 const old=obj.geometry
 if(!fields.has(old))fields.set(old,new Map())
 const by=fields.get(old)
 const role=(tag==='rose'||tag==='nora')?tag:(tag==='ned'||tag==='deputy')?'cap':'regular'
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
    if(role==='rose'||role==='nora'||role==='cap'){
      const woman=role!=='cap'
      const l=Math.hypot(x,z-.004)
      if(woman){
        // Leave the neck on the body, and seat the face above it on Head.
        if(y>1.434){
          const into=smooth(1.434,1.446,y)
          if(l>.033){
            const k=mix(1,.033/l,into)
            p.x*=k;p.z=(z-.004)*k+.004
          }
          p.y=Math.min(1.516,p.y)
        }
        if(y>1.369&&z<-.069)p.z=Math.max(-.064,p.z)
      }else if(y>=1.681||u>.09&&y>1.603||z<-.105&&y>1.583||z<-.078&&y>1.605&&u>.051){
        const rad=.077
        if(l>rad){p.x=x*rad/l;p.z=.004+(z-.004)*rad/l}
        p.y=Math.max(1.692,Math.min(y,1.739-.019*Math.max(0,l/.092-.97)))
      }
      if(!woman&&y>1.519&&y<1.676&&z>.026&&u<.083){
        const jaw=(1-smooth(1.558,1.639,y))*smooth(1.505,1.538,y)
        p.x*=1-.137*jaw
        p.y+=.009*jaw
        p.z-=.009*jaw+.0047*smooth(.029,0,u)
      }
      if(woman&&y>.172&&y<.97&&u<.233){p.x*=.686;p.z*=.746}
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
function makeHair(surf,walker,older,small=false){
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
 const dark=older?0x3b2720:0x291a17
 const part=(x,y,z)=>new T.Vector3(x,y-.006,z-.018)
 // Part the hair along the crown. Hairline opens over the forehead and
 // sweeps behind the ears, with thinner strands among the braids.
 function scalp(angle,f,side,radius=1){
    const front=Math.cos(angle)
    const edge=-.061+.148*smooth(-.45,1,front)-.005*Math.exp(-angle*angle*36)+.002*Math.sin(angle*6)
    const limit=Math.acos(clamp((edge-.048)/.113,-.975,.975))
    const u=f*limit
    const z=.115*Math.cos(angle)*Math.sin(u)-.023
    const x=.08*Math.sin(angle)*Math.sin(u)
    return new T.Vector3(side*x*radius,.048+.113*Math.cos(u)*radius,z)
 }
 for(const s of [-1,1]){
   const start=pos.length/3,columns=small?16:41,rows=small?9:20
   const tint=new T.Color(dark)
   for(let k=0;k<=rows;k++)for(let j=0;j<=columns;j++){
     const t=j/columns,f=k/rows
     const q=scalp(t*Math.PI,f,s,1+.015*Math.sin(7*t)*f)
     const shade=(1.47-.72*f)*(.992+.168*Math.sin(t*149)+.161*Math.cos(t*129))
     const m=start+k*(columns+1)+j
     pos.push(q.x,q.y,q.z)
     color.push(tint.r*shade,tint.g*shade,tint.b*shade)
     if(k&&j){
       if(s>0)inds.push(m,m-1,m-columns-2,m,m-columns-2,m-columns-1)
       else inds.push(m-columns-2,m-1,m,m-columns-1,m-columns-2,m)
     }
   }
   if(!small)for(let i=0;i<37;i++){
     const u=(i+.33)/37,front=u<.58
     const angle=u*Math.PI
     const start=front?u*.169:.154
     const point=t=>scalp(angle*(.23+.77*t)-.098*Math.sin(Math.PI*t),mix(start,1.013,t),s,1.013+.018*Math.sin(i*4.23))
     const color=older&&i%9===0?0x786558:i%3===0?0x482920:dark
     lock(point,t=>(.0033+.0015*Math.sin(t*Math.PI))*(1-.921*smooth(.811,1,t)),color,16,6)
   }
   if(!small)for(let i=0;i<7;i++){
      const centre=t=>part(s*(.075+.005*Math.sin(i+t*3.55)+.012*t),.074-.121*t-i*.003,.041-.012*i-.027*t+.017*Math.sin(t*6.+i*.06))
      lock(centre,t=>.0017*(1.-t*.8),i%2?dark:0x614236,11,4)
   }
   if(!small)for(let i=0;i<17;i++){
      const u=i/17
      const point=t=>scalp(.158+u*1.103+.371*t,.65+.367*t+.021*Math.sin(i),s,1.026+.018*Math.cos(i*8.27))
      lock(point,t=>.00123*(1-t*.956),i%4?dark:0x5b392b,9,4)
   }
   const end=older?.296:.357
   const braid=t=>part(s*(.074+.018*Math.sin(t*3.93)),.074-t*end,-.009+.147*smooth(.039,.796,t))
   for(let i=0;i<3;i++)lock(t=>{
     const a=t*35.5+TAU*i/3,r=.0096-.003*t
     const centre=braid(t)
     centre.x+=r*Math.sin(a);centre.z+=r*Math.cos(a)
     return centre
   },t=>.0112-.00467*t*t,i===2?(older?0x60473b:0x37201b):dark,small?18:54,small?4:6)
   lock(t=>braid(.866+.084*t),()=>.0173,older?0x3c9092:0xb44221,3,8)
   for(const p of [.874,.942])lock(t=>braid(p+.012*t),()=>.0179,0xdfad63,2,8)
   lock(t=>braid(.958+.155*t),t=>.014*(1-t*.94),dark,6)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3))
 g.setIndex(inds);g.computeVertexNormals()
 const hair=new T.Mesh(g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.651}))
 hair.castShadow=hair.receiveShadow=true
 if(small)return hair
 const lod=new T.LOD()
 lod.addLevel(hair,0).addLevel(makeHair(surf,walker,older,true),6.57,.113)
 head.add(lod)
}
function skirt(walker,older){
 const rig=walker.root.getObjectByProperty('isSkinnedMesh',true).skeleton.bones
 const keys=Object.fromEntries(rig.map((b,i)=>[b.name,i]))
 const pos=[],uv=[],index=[],tints=[],joints=[],weights=[]
 const levels=[1.034,1.006,.991,.976,.954,.905,.817,.746,.692,.618,.546,.469,.401,.341,.302,.28,.24,.207,.177]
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
   const tint=i===1||i===3||i===14||i===17?decor:i===2?new T.Color(older?0x554232:0x533728):base
   const mult=.864+.056*Math.cos(13*a)+.12*sk+.041*Math.sin(57*a+y*1.391)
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
 const material=new T.MeshStandardMaterial({roughness:.937,vertexColors:true,side:T.DoubleSide})
 material.onBeforeCompile=program=>{
   program.vertexShader='varying vec2 stitchUV;\n'+program.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n stitchUV=uv;')
   program.fragmentShader='varying vec2 stitchUV;\n'+program.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     float grain=sin(stitchUV.x*401.)*sin(stitchUV.y*702.);
     diffuseColor.rgb*=1.+.055*grain;
     float hem=1.-smoothstep(.005,.009,abs(stitchUV.y-.8231)+abs(fract(stitchUV.x*31.)-.5)*.016);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.552,.252,.101),hem*.66);
   `)
 }
 const d=new T.SkinnedMesh(geo,material)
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
   b.rod([0,.067,0],[0,.15,-.014],.107,.109,navy,FLAT,24)
   b.rod([0,.055,0],[0,.079,0],.108,.107,0x14161a,FLAT,22)
   b.rod([0,.052,.067],[0,.064,.067],.1,.097,0x23222b,METAL,22)
   b.rod([0,.102,.085],[0,.102,.111],.019,.019,0xd09e42,METAL,14)
   for(const k of [-1,1]){
     b.rod([.017*k,.085,.114],[-.018*k,.12,.113],.0021,.0026,0xfbca6a,METAL,6)
     b.rod([.018*k,.081,.113],[.019*k,.092,.113],.0031,.0033,0xb18a46,METAL,6)
   }
   const cap=b.finish(surf,walker.bones.Head);cap.position.y=.045
 }
}
export function storyPerson(lib,surf,id){
 const civilian=id==='nora'||id==='rose'
 const r=new Walker(lib,civilian?'rancher':'rider')
 expression(r,id)
 if(civilian){
   addPortrait(r,id==='rose')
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
 if(rig.gaze)rig.gaze.value=clamp(look*4.36+.51*Math.sin(clock*1.621),-2.99,2.99)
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
