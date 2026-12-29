import * as T from 'three'
import {clamp,mix,smooth} from './core.js'

// Positions in the unposed rig. Hair, socks and blaze stay put as skin moves.
// This coordinate system comes from the bind matrices, including dequantisation.
const variants=new WeakMap()
function refit(mesh,mare){
 const src=mesh.geometry
 if(!variants.has(src))variants.set(src,[])
 const cache=variants.get(src)
 if(cache[Number(mare)])return cache[Number(mare)]
 const geom=src.clone(),{position,skinIndex,skinWeight}=geom.attributes
 const data=new Float32Array(position.count*4),raw=new Float32Array(position.count*3)
 const rest=mesh.skeleton.bones[0].matrixWorld.clone().multiply(mesh.skeleton.boneInverses[0])
 const inv=rest.clone().invert()
 const p=new T.Vector3()
 const tail=mesh.skeleton.bones.map(b=>b.name.startsWith('tail'))
 for(let i=0;i<position.count;i++){
   p.fromBufferAttribute(position,i).applyMatrix4(rest)
   const {x,y,z}=p
   let fan=0
   for(let j=0;j<4;j++)if(tail[skinIndex.getComponent(i,j)])fan+=skinWeight.getComponent(i,j)
   fan=clamp(fan)
   data.set([x,y,z,fan],4*i)
   if(fan>.0001){
     const end=clamp((-z-.681)*4.39)
     const drop=(1-smooth(.73,1.65,y))*end
     p.y-=fan*(.312*end+.034*drop+.046*(end-drop))
     p.z+=fan*(.046*end+.016*drop)
     p.x+=fan*.026*end
   }
   const trunk=smooth(.674,1.1,y)*(1-smooth(1.46,1.78,y))
   p.x*=1+(mare?.072:.038)*trunk*(1-fan)
   // Straighter profile and wider forehead, away from the base Arabian shape.
   const face=smooth(.731,.941,z)*smooth(1.454,1.698,y)
   p.z+=.025*face*(1-smooth(1.725,1.868,y))
   p.x*=1+face*(mare?.067:.113)
   p.y+=.012*face*smooth(1.87,1.995,y)
   p.applyMatrix4(inv)
   p.toArray(raw,i*3)
 }
 geom.setAttribute('position',new T.BufferAttribute(raw,3))
 geom.setAttribute('coat',new T.BufferAttribute(data,4))
 geom.computeBoundingSphere()
 cache[Number(mare)]=geom
 return geom
}

const colour=`
  vec3 pc = vCoat.xyz;
  float x = abs(pc.x);
  float y = pc.y;
  float z = pc.z;
  float lum = dot(diffuseColor.rgb,vec3(.224,.676,.1));
  float fleck = sin(z*183.+pc.x*25.)*.0022+sin(y*107.+pc.x*89.)*.0027;
  float glow = .746+.332*lum+.09*smoothstep(.92,1.4,y);
  float tail = smoothstep(.25,.74,vCoat.w);
  float face = smoothstep(.796,.929,z);
  float bone = smoothstep(.7,1.08,y)*(1.-smoothstep(1.28,1.515,y));
  float under = (1.-smoothstep(.81,1.095,y))*bone*(1.-smoothstep(.236,.53,abs(z+.04)));
  float dorsal = (1.-smoothstep(.011,.066,x))*smoothstep(1.253,1.41,y)*(1.-smoothstep(.328,.52,z));
  float crest = 1.475+.798*(z-.165)+.055*sin(5.*(z-.064));
  float mane = smoothstep(.102,.196,z)*(1.-smoothstep(.726,.86,z))*smoothstep(crest-.035,crest+.015,y+fleck);
  // Long locks fall across the left side of the neck.
  float accent = smoothstep(.1,.143,pc.x)*smoothstep(.18,.28,z)*(1.-smoothstep(.702,.773,z));
  float longHair = accent*smoothstep(1.209+.502*z,1.244+.561*z,y)*smoothstep(.258,.417,lum);
  float streak=sin(452.*pc.z+233.*pc.y+9.*sin(38.*pc.y)+21.*sin(pc.x*31.+pc.z*4.));
  if(pc.x>0.) longHair=max(longHair,accent*smoothstep(1.22+.605*z,1.276+.56*z,y));
  float fringe = smoothstep(.827,.909,z)*smoothstep(1.855+fleck*4.,1.885+fleck*4.,y)*(1.-smoothstep(.038,.076,x))*(1.-smoothstep(1.985,2.012,y));
  float hair = max(max(mane,longHair),max(fringe,tail));
  float hoof = 1.-smoothstep(.072,.108,y);
  float boot = (1.-smoothstep(.404,.738,y+.055*sin(pc.x*8.+z*4.)))*(1.-tail);
  float muzzle = smoothstep(1.073,1.18,z+.18*(1.68-y));
  float eye = length((vCoat.xyz-vec3(sign(pc.x)*.119,1.844,.957))*vec3(12.,13.,11.));
  float shade = max((1.-smoothstep(.013,.148,lum))*(.15+.85*face),.88*(1.-smoothstep(.19,.875,eye)));
  float roan=sin(pc.y*27.+pc.z*2.)*sin(pc.x*21.+pc.z*17.)*.006;
  vec3 leather=vec3(.033,.019,.016)*(.64+.89*lum);
  vec3 silk=vec3(.014,.009,.009)*(.24+1.47*lum);
  vec3 cream=vec3(.844,.754,.594)*(.68+.46*lum);
  vec3 body;
  float sock;
  float blaze;
  if (uMare>.5) {
    body=mix(vec3(.285,.067,.029),vec3(.48,.144,.059),smoothstep(.114,.78,lum));
    body=mix(body,vec3(.544,.271,.128),.41*under);
    silk=mix(vec3(.104,.039,.017),vec3(.643,.388,.152),smoothstep(.075,.811,lum));
    sock=(1.-smoothstep(.196,.221,y+roan+.096*step(0.,pc.x))) * (1.-tail);
    blaze=1.-smoothstep(.032,.037,length(vec2((pc.x+.013)*1.15,(y-1.839)*.64))+fleck);
  } else {
    body=mix(vec3(.523,.194,.047),vec3(.682,.311,.077),smoothstep(.062,.776,lum));
    body=mix(body,vec3(.774,.511,.242),.75*under);
    body*=1.-.41*dorsal;
    sock=(1.-smoothstep(.284,.317,y+roan+.021*sin(z*34.)))*(1.-tail)*step(0.,pc.x*z);
    float stripe=abs(pc.x-.009*sin(29.*y+.4)-.009);
    float blazeWidth=.011+.025*smoothstep(1.697,1.86,y)+.02*(1.-smoothstep(1.619,1.675,y));
    blaze=(1.-smoothstep(blazeWidth-.003,blazeWidth+.001,stripe+fleck))*smoothstep(1.594,1.627,y)*(1.-smoothstep(1.864,1.933,y));
  }
  blaze*=smoothstep(1.000,1.031,z+(y-1.827)*.63);
  vec3 dyed=mix(body*glow,leather,max(max(boot,muzzle),shade*.89));
  dyed=mix(dyed,cream,max(blaze,sock));
  dyed=mix(dyed,silk*(1.+.16*streak),hair);
  dyed=mix(dyed,vec3(.055,.043,.035)*(.56+lum),hoof);
  dyed=mix(dyed,diffuseColor.rgb,1.-smoothstep(.001,.016,lum));
  // Wet cornea, horizontal pupil, moving highlight and a closing upper lid.
  vec2 e=vec2(z-.969,y-1.83);
  e.y+=.26*e.x;
  vec2 coord=e/vec2(.0252,.0148);
  float outline=length(coord);
  float blinking=1.-smoothstep(.009,.126,abs(mod(uSoul.z+uMare*1.843+1.535,4.815)-2.405));
  float lid=smoothstep(-.18,.102,coord.y-.834+2.03*blinking);
  float visible=(1.-smoothstep(.955,1.113,outline))*smoothstep(.094,.108,x);
  float iris=1.-smoothstep(.671,1.,length(coord*vec2(1.19,.943)));
  float pupil=1.-smoothstep(.86,1.,length(coord*vec2(1.45,2.966)));
  vec3 cornea=mix(vec3(.011,.005,.004),vec3(.129,.051,.013),iris*(1.-pupil));
  cornea+=vec3(.035,.055,.08)*smoothstep(.075,.614,coord.y);
  vec3 cover=mix(vec3(.036,.016,.011),body*.516,1.-smoothstep(.724,1.,outline));
  dyed=mix(dyed,mix(cornea,cover,lid),visible);
  float dotEye=1.-smoothstep(.045,.19,length((coord-vec2(.238+.052*uSoul.x,.282))*vec2(1.56,.88)));
  float pinEye=1.-smoothstep(.019,.087,length((coord-vec2(.403,.103))*vec2(1.41,1.)));
  float wetEye=visible*(1.-lid)*(dotEye+.56*pinEye);
  diffuseColor.rgb=dyed;
`
export function dress(rig,mare=false){
 const mesh=rig.root.getObjectByProperty('isSkinnedMesh',true)
 if(!mesh)return
 mesh.geometry=refit(mesh,mare)
 const mat=mesh.material=mesh.material.clone()
 mat.roughness=.689
 const state={value:new T.Vector4(0,0,0,0)}
 mat.onBeforeCompile=s=>{
   s.uniforms.uMare={value:mare?1:0}
   s.uniforms.uSoul=state
   s.vertexShader='attribute vec4 coat; varying vec4 vCoat; uniform vec4 uSoul;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vCoat=coat;
      float ear=smoothstep(1.981,2.068,coat.y)*smoothstep(.795,.89,coat.z);
      transformed.z+=ear*(.018+.03*uSoul.x-.095*uSoul.w);
      transformed.x+=ear*sign(coat.x)*(.011+.032*uSoul.w);
      float tailEnd=coat.w*(1.-smoothstep(.774,1.513,coat.y));
      transformed.z-=tailEnd*.326*uSoul.y;
      transformed.x+=sin(coat.y*6.+uSoul.z*3.53)*(.031+.041*uSoul.y)*tailEnd;
      transformed.y+=tailEnd*.102*uSoul.y;
   `)
   s.fragmentShader='varying vec4 vCoat; uniform vec4 uSoul; uniform float uMare;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n'+colour).replace('#include <opaque_fragment>', 'outgoingLight+=vec3(.707,.844,.973)*wetEye;\n#include <opaque_fragment>')
 }
 mat.customProgramCacheKey=()=> 'sorrel-v1'
 return state.value
}
