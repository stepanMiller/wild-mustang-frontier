import {grassMap} from './meadow.js'
import * as T from 'three'
export const WOOD=4, BOARDS=5, PLANK=6, LOG=7, PAINT=8, IRON=9, PLASTER=10, BARK=11, DARK=12, SAND=13, MOSS=14, STONE=15
const fn=`
uniform float wetness;
vec3 tile(sampler2D atlas,float idx,vec2 p){
  vec2 cell=vec2(mod(floor(idx+.5),4.),floor((idx+.5)*.25));
  vec2 u=(cell+.015625+.96875*fract(p))*.25;
  vec2 a=dFdx(p)*.2421875,b=dFdy(p)*.2421875;
  return textureGrad(atlas,u,clamp(a,-.008,.008),clamp(b,-.008,.008)).rgb;
}
`
function insert(code,token,block){return code.replace(token,token+'\n'+block)}
const bump=`
 vec2 slope=(nr.rg*2.-1.)*normalScale;
 vec3 normalTex=vec3(slope,sqrt(max(.06,1.-dot(slope,slope))));
 normal=normalize(tbn*normalTex);
`
export class Surfaces{
 constructor(library,climate){
  this.library=library;this.uniforms=climate.uniforms
  this.town=this.pbr(false);this.terrain=this.pbr(true)
  this.branches=this.leaves(false);this.grass=this.leaves(true)
  this.timber=this.town
  this.simple=new T.MeshStandardMaterial({roughness:.82,vertexColors:true})
  this.light=new T.MeshBasicMaterial({vertexColors:true})
  this.dark=new T.MeshStandardMaterial({roughness:.62,metalness:.53,vertexColors:true})
  this.glass=new T.MeshStandardMaterial({roughness:.18,metalness:.16,vertexColors:true,transparent:true,opacity:.209,side:T.DoubleSide,depthWrite:false})
  this.shadow=this.contact()
 }
 pbr(ground){
  const t=this.library.textures
  const m=new T.MeshStandardMaterial({map:t.earth,normalMap:t.surface,normalScale:new T.Vector2(ground?.72:.69,ground?-.72:-.69),vertexColors:true,roughness:.93})
  m.customProgramCacheKey=()=>ground?'grassland':'frontage'
  m.onBeforeCompile=s=>{
    s.uniforms.wetness=this.uniforms.wetness
    const props=ground?'attribute vec4 blend; varying vec4 vMix; varying vec3 prairie;':'attribute float plank; varying float vIndex;'
    s.vertexShader=insert(s.vertexShader,'#include <common>',props)
    s.vertexShader=insert(s.vertexShader,'#include <begin_vertex>',ground?'vMix=blend; prairie=position;':'vIndex=plank;')
    s.fragmentShader=insert(s.fragmentShader,'#include <common>',fn+(ground?'varying vec4 vMix; varying vec3 prairie;':'varying float vIndex;'))
    if(ground){
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
       vec2 baseUV=vMapUv;
       float track=clamp(vMix.x,0.,1.);
       float shale=clamp(vMix.y,0.,1.);
       float forest=clamp(vMix.z,0.,1.);
       float ochre=clamp(vMix.w,0.,1.);
       vec3 grass=tile(map,0.,baseUV);
       vec3 humus=tile(map,1.,baseUV*1.24);
       vec3 rock=tile(map,2.,baseUV*1.65);
       vec3 soil=tile(map,3.,baseUV*1.15);
       float dots=dot(soil,vec3(.23,.65,.12));
       float edge=smoothstep(.08,.91,track+.66*(dots-.18)+.42*(grass.g-.38));
       vec2 worldXZ=prairie.xz;
       float ballast=(1.-smoothstep(1.12,2.56,abs(worldXZ.x+59.32)))*step(-283.,worldXZ.y)*step(worldXZ.y,137.);
       float yard=(1.-smoothstep(36.,42.,abs(worldXZ.x+149.)))*(1.-smoothstep(26.,34.,abs(worldXZ.y+114.)));
       float streak=smoothstep(.65,.9,sin(worldXZ.x*.776+.55*sin(worldXZ.y*.76))+rock.g-.43);
       float db=length(worldXZ-vec2(-147.,-118.));
       float arc=1.-smoothstep(.07,.47,abs(fract((db+.15*sin(worldXZ.x*.878))*.23)-.5));
       float parade=yard*(.41+.27*arc+.12*streak);
       edge=max(edge,parade);
       float rut=abs(fract((worldXZ.x+.13*sin(worldXZ.y*.34)+.07*sin(worldXZ.y*1.53))*.19)-.5);
       float twin=1.-smoothstep(.01,.055,abs(rut-.177));
       float wheel=twin*(1.-smoothstep(3.,7.,abs(worldXZ.x)))*(1.-smoothstep(39.,58.,abs(worldXZ.y)));
       soil=mix(soil,vec3(dots)*vec3(1.11,.76,.52),.35)*(1.-wheel*.195);
       float grainWind=.5+.31*sin(worldXZ.y*.31+.83*sin(worldXZ.x*.226))+.19*sin(worldXZ.x*.91+3.*grass.g);
       vec3 pasture=mix(vec3(.622,.617,.436),vec3(.8,.788,.496),grainWind);
       vec3 turf=mix(grass*pasture,humus*vec3(.89,1.081,.746),forest);
       turf=mix(turf,turf.bgr*vec3(.946,1.16,.544),.088+.117*grainWind);
       vec3 stone=mix(rock*vec3(.95,.94,.87),soil*vec3(1.38,1.16,1.16),ochre);
       vec3 earth=mix(mix(turf,stone,shale),soil*vec3(1.64,1.91,2.21),edge);
       float crag=shale*ochre;
       float h=prairie.y+.619*sin(prairie.x*.136+prairie.z*.149)+.124*sin(prairie.x*.371)+.12*rock.g;
       float seam=1.-smoothstep(.011,.134,abs(fract(h*.211)-.37));
       float grain=.93+.064*sin(h*2.37)+.042*sin(h*6.37)+.079*sin(h*.665)-.094*seam;
       vec3 sediment=mix(vec3(.194,.062,.029),vec3(.469,.204,.107),smoothstep(.32,.91,grain*.73));
       float fracture=smoothstep(.524,.98,sin(prairie.z*.897+prairie.x*1.913)+sin(prairie.z*.174+prairie.x*.466)*.69);
       earth=mix(earth,sediment*grain*(.833+.22*fracture)*(.662+.917*rock.g),crag*.876);
       earth=mix(earth,rock*vec3(.726,.706,.681),ballast);
       vec3 nr=mix(tile(normalMap,0.,baseUV),tile(normalMap,3.,baseUV*1.15),max(edge,forest));
       nr=mix(nr,tile(normalMap,2.,baseUV*1.65),shale*(1.-edge));
       diffuseColor.rgb*=earth*(1.-wetness*.38);
      `)
    }else{
      s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
        vec3 paint=tile(map,vIndex,vMapUv);
        float grain=dot(paint,vec3(.30,.57,.13));
        if(vIndex<8.5)paint=mix(paint,vec3(grain),.57)*2.9;
        else if(vIndex<9.5)paint=mix(paint,vec3(grain),.89)*3.55;
        else paint=mix(paint,vec3(grain),.57)*2.35;
        vec3 nr=tile(normalMap,vIndex,vMapUv);
        diffuseColor.rgb*=paint*(1.-wetness*.21);
      `)
    }
    s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=clamp(roughness*(.58+.53*nr.b)-wetness*.34,.29,1.);
    `).replace('#include <normal_fragment_maps>',bump)
  }
  return m
 }
 leaves(grass){
  const m=new T.MeshLambertMaterial({map:grass?grassMap():this.library.textures.leaves,alphaTest:grass?.207:.345,alphaToCoverage:true,side:T.DoubleSide,vertexColors:true})
  m.customProgramCacheKey=()=>grass?'seedheads':'needles'
  m.onBeforeCompile=s=>{
    const u=this.uniforms
    s.uniforms.now=u.now;s.uniforms.wind=u.wind
    s.vertexShader=insert(s.vertexShader,'#include <common>',`
      attribute float flex;
      uniform float now;
      uniform float wind;
      varying float edge;
    `)
    s.vertexShader=insert(s.vertexShader,'#include <begin_vertex>',`
      vec3 world=(modelMatrix*vec4(position,1.)).xyz;
      float phase=world.x*.38+world.z*.25;
      float sway=(sin(now*1.7+phase)*.6+sin(now*2.9-.7*phase)*.35+.46)*wind;
      transformed.xz+=abs(flex)*sway*vec2(.185,.11);
      edge=length(cameraPosition.xz-world.xz);
    `+(grass?'if(flex<0.){transformed.y+=flex*(smoothstep(85.,141.,edge)+1.-smoothstep(16.,45.,edge));edge=-edge;}else transformed.y-=flex*smoothstep(26.,54.,edge)*.99;':''))
    s.fragmentShader=insert(s.fragmentShader,'#include <common>','varying float edge;')
    s.fragmentShader=insert(s.fragmentShader,'#include <map_fragment>',grass?
      'diffuseColor.rgb*=vec3(1.19,1.28,1.22);diffuseColor.a*=edge<0.?1.26*smoothstep(16.,37.,-edge)*(1.-smoothstep(88.,131.,-edge)):1.-smoothstep(37.,61.,edge);':
      'diffuseColor.rgb*=vec3(1.84,1.71,1.88);diffuseColor.a*=(1.+smoothstep(16.,118.,edge)*.88)*smoothstep(.965,2.441,vViewPosition.z);')
    s.fragmentShader=insert(s.fragmentShader,'#include <normal_fragment_begin>','normal=normalize(mix(normal,viewMatrix[1].xyz,.76));')
  }
  return m
 }
 contact(){
   const c=document.createElement('canvas');c.width=c.height=128
   const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,1,64,64,64)
   g.addColorStop(0,'rgba(20,13,10,.85)');g.addColorStop(.41,'rgba(26,19,13,.52)');g.addColorStop(1,'rgba(28,22,13,0)')
   ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace
   return new T.MeshBasicMaterial({map:tex,transparent:true,opacity:.85,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2})
 }
 shadowSpot(parent,x,y,z,w,l,strength=1){
   const mesh=new T.Mesh(new T.PlaneGeometry(w,l),strength===1?this.shadow:this.shadow.clone())
   mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y+.018,z)
   if(strength!==1)mesh.material.opacity*=strength
   mesh.renderOrder=1;parent.add(mesh)
   return mesh
 }
}
