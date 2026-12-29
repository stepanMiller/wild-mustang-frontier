import * as T from 'three'
import {mix,smooth} from './core.js'

// A small parametric portrait in head-joint space. Each cross section is
// [elevation, half breadth, face plane, rear, roundness], in millimetres.
// Use separate sections at the shelf of the chin and the base of the nose.
const profile=[
 [-52,1,55,53,2],[-51,12,66,32,2],[-48,21,72,15,2],[-43,30,75,2,2.05],
 [-37,37,76,-20,2.11],[-31,42,75.1,-39,2.12],[-27,45,74,-56,2.17],
 [-19,49,75.6,-76,2.28],[-12,52,76.2,-86,2.31],[-6,54.3,76,-94,2.35],
 [2,58,76.1,-100,2.38],[11,61.2,75,-105,2.5],[22,64.2,74,-108,2.64],
 [29,65.55,72.4,-109,2.68],[38,65.91,71.2,-110,2.65],
 [47,66.1,72.5,-110,2.65],[55,66,74,-109,2.53],[67,67.1,73.1,-108,2.38],
 [81,67.9,70,-104,2.25],[94,66.7,64,-99,2.2],[101,64.7,59,-95,2.16],
 [114,59,48,-85,2.12],[126,50,34,-73,2.03],[136,38,19,-58,2],
 [145,20,3,-42,2],[149,.5,-18,-21,2]
]
const soft=x=>Math.exp(-x*x)
const interval=(j,k)=>Math.max(.2,profile[j][0]-profile[k][0])
function sample(y){
   let i=1
   while(i<profile.length-1&&y>profile[i][0])i++
   const len=interval(i,i-1),t=(y-profile[i-1][0])/len
   const a=Math.max(0,i-2),b=Math.min(profile.length-1,i+1)
   const at=k=>{
     const lo=profile[i-1][k],hi=profile[i][k]
     const d0=(hi-profile[a][k])*len/interval(i,a)
     const d1=(profile[b][k]-lo)*len/interval(b,i-1)
     return (1-t)*(1-t)*((1+2*t)*lo+t*d0)+t*t*((3-2*t)*hi+(t-1)*d1)
   }
   return [at(1),at(2),at(3),at(4)]
}
const headMeshes=new Map()
function portrait(older,small=false){
 const key=Number(older)+2*Number(small)
 if(headMeshes.has(key))return headMeshes.get(key)
 const pos=[],index=[],colors=[],landmark=[]
 const steps=small?32:80,back=small?10:24,cols=steps+back
 const rows=[]
 for(let y=-52;y<149;y+=small?(y>=66?7.5:3.65):(y< -31||y>=63)?(y< -46?1:3):1.15)rows.push(y)
 rows.push(149)
 const skin=new T.Color(older?0xad6a51:0xba7a5a)
 for(const [i,y] of rows.entries()){
   const [width,front,rear,expo]=sample(y)
   for(let j=0;j<cols;j++){
     const theta=Math.PI*((j<=steps?j/steps:1+(j-steps)/back)-.5)
     const dx=Math.sin(theta)
     const side=Math.abs(dx)
     const centre=mix(front,rear,.435)
     const x=width*dx
     const u=Math.abs(x)
     let depth=j<=steps?centre+(front-centre)*Math.pow(Math.max(0,1-side**expo),1/expo):centre+(centre-rear)*Math.cos(theta)
     let breadth=x
     let pitch=y
     let warmth=0,shadow=1
     if(j<=steps){
       const softAt=(cx,cy,w,h)=>soft((u-cx)/w)*soft((y-cy)/h)
       const bone=softAt(42,18,19,16)
       const planes=softAt(31,6,28,26)
       const jaw=softAt(39,-22,21,19)
       const socket=softAt(30,35,18,13)
       const eye=softAt(30,35.3,13,6.57)
       const brow=softAt(28,48+.104*u,21,6)
       const under=softAt(29,25.5,15,3.4)
       depth+=3.37*bone+(older?1.04:2.43)*planes-3.36*socket+3.17*eye+2.23*brow
       depth-=jaw*(older?2.31:1.35)
       depth-=under*(older?1.355:.44)
       breadth*=1+(older?.118:.015)*jaw+.019*bone
       // Dorsum, alae, columella, cupid's bow and chin.
       const ridge=softAt(0,16,8.34,21)
       const tip=softAt(0,11.25,9,6.61)
       const wing=softAt(11.33,8.13,6.2,5.27)
       const naris=softAt(8.88,5.11,3.75,1.66)
       depth+=(older?13.76:10.36)*ridge+8.6*tip+5.41*wing
       depth+=softAt(0,37,9.1,15)*5.264
       depth+=1.72*softAt(0,4.8,3,4.108)-1.716*naris
       depth-=1.93*softAt(0,1.92,7.13,2.185)
       depth+=.66*softAt(4,-3.47,2.51,4.66)-.42*softAt(0,-3.45,2.7,5.22)
       const fold=softAt(16+(5-y)*.401, -5, 2.3,13)
       depth-=(older?1.417:.289)*fold
       const seam=-13.82+.772*soft((u-6)/4)+.00666*u*u
       depth+=3.05*softAt(4,seam+3.03,13,3.75)+3.14*softAt(0,seam-3.8,14.53,3.743)
       depth-=1.17*softAt(0,seam,20,1.52)+1.48*softAt(20,-11,4,4)
       depth+=1.73*softAt(0,-36,17,9)-1.02*softAt(0,-24,14,4)
       shadow-=(older?.21:.124)*socket+.094*brow+.517*naris+.08*wing+.24*softAt(0,4,16,3)
       shadow-=.134*softAt(0,-23,16,4)+.21*softAt(19,-11,4.27,2.66)+.041*fold
       warmth=.36*bone+.156*planes+.216*tip+.186*wing
       pitch+=(older?-3.81:-.46)*smooth(17,-37,y)+.53*Math.sin(x*.051)
       // Smooth out the section to a low jaw line below each ear.
       pitch+=6.34*smooth(-52,-24,y)*(1-smooth(-26,9,y))*side*side
     }else{
       pitch+=7.22*smooth(-52,-24,y)*(1-smooth(-26,9,y))
     }
     const rim=smooth(.72,.98,side)
     shadow*=1-.126*rim-.128*smooth(65,105,y)-.174*(1-smooth(-52,-30,y))
     pos.push(breadth*.001-.0018,pitch*.001036,depth*.001)
     landmark.push(x,y,j<=steps?1:0)
     colors.push(skin.r*shadow*(1+warmth*.159),skin.g*shadow*(1-warmth*.263),skin.b*shadow*(1-warmth*.127))
     if(i>0){
       const m=i*cols+j,n=i*cols+(j+1)%cols
       index.push(m-cols,n-cols,m,m,n-cols,n)
     }
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.setAttribute('contour',new T.Float32BufferAttribute(landmark,3))
 geo.setIndex(index)
 geo.computeVertexNormals()
 geo.computeBoundingSphere()
 headMeshes.set(key,geo)
 return geo
}
// Millimetre coordinates stay attached to the moving jaw, lids and brows.
// Shade all of them with the same light as the body.
const lids=`
#include <begin_vertex>
vFace=contour;
float ux=abs(contour.x), vy=contour.y;
float lipMove=1.-smoothstep(12.,30.,ux);
float jaw=(1.-smoothstep(-24.,-6.,vy))*contour.z;
float corner=(1.-smoothstep(0.,14.,abs(ux-18.)))*(1.-smoothstep(0.,17.,abs(vy+12.)));
float brow=(1.-smoothstep(4.,14.,abs(vy-51.)))*smoothstep(5.,18.,ux)*(1.-smoothstep(39.,57.,ux));
transformed.y+=.001*(-9.3*uMood.x*jaw*(.44+.56*lipMove)+3.7*corner*uMood.z*contour.z+1.64*brow*contour.z*uMood.w);
transformed.z+=.001*(-.87*uMood.x*jaw+uMood.z*corner);
`
const features=`
#include <color_fragment>
if(vFace.z>.5){
 vec3 base=diffuseColor.rgb;
 float x=vFace.x,y=vFace.y,u=abs(x);
 float px=clamp(.46*fwidth(y),.264,2.1);
 float age=uAge;
 // Brow line, waterline, lids and iris.
 float bx=u-30.2;
 float ey=35.57+bx*.068;
 float browY=ey+14.18+2.79*cos((bx-4.)*.094)-.128*bx-2.26*age;
 float fullness=1.-smoothstep(7.,21.,abs(bx));
 float hair=1.-smoothstep(.1,1.3+px,abs(y-browY)-(1.43-.044*bx)*fullness);
 float shading=1.-smoothstep(1.,8.,abs(y-browY+1.7));
 base*=1.-.157*shading*fullness;
 float stroke=.81+.113*sin(x*3.376+y*1.984)+.058*cos(x*.971-y*1.69);
 base=mix(base,vec3(.039,.017,.013),hair*stroke*(1.-smoothstep(15.,23.,abs(bx))));
 float ex=abs(bx)/14.28;
 float lid=max(0.,1.-ex*ex);
 float squint=(1.-uMood.y)*(1.-.145*uMood.z-.132*age);
 float top=ey+lid*(8.16*squint-3.12);
 float bottom=ey-lid*(3.12+.716*squint);
 float arc=1.-smoothstep(12.67,15.+px,abs(bx));
 float inside=(1.-smoothstep(top-px,top+px,y))*smoothstep(bottom-px,bottom+px,y)*arc*smoothstep(0.,.37,squint);
 float fold=1.-smoothstep(.1,1.12+px,abs(y-top-3.36));
 float rim=1.-smoothstep(.1,1.673+px,abs(y-top));
 float tear=(1.-smoothstep(.1,1.064+px,abs(y-bottom)))*squint;
 base*=1.-arc*(.197*fold+.146*tear);
 base+=vec3(.046,.026,.015)*arc*(1.-smoothstep(.1,2.86+px,abs(y-top-1.63)))*squint;
 vec3 white=mix(vec3(.506,.411,.367),vec3(.321,.162,.116),smoothstep(.44,1.,ex));
 float side=sign(x);
 vec2 pupil=vec2(bx+.54-uGaze*side,y-ey-.61);
 float rad=length(pupil);
 vec3 brown=mix(vec3(.112,.043,.018),vec3(.038,.014,.006),smoothstep(2.4,5.47,rad));
 brown*=.925+.087*sin(17.*atan(pupil.x,pupil.y)+.23*rad);
 brown=mix(vec3(.004,.002,.002),brown,smoothstep(2.58,4.275,rad));
 brown*=1.-.61*smoothstep(4.96,5.57,rad);
 vec3 eye=mix(white,brown,1.-smoothstep(5.89-px,5.89+px,rad));
 eye*=.442+.474*smoothstep(.036,4.1,top-y);
 eye+=vec3(.046,.051,.058)*(1.-smoothstep(.17,1.02+px,abs(pupil.y-1.99)));
 float gleam=1.-smoothstep(.42,1.27+px,length(pupil-vec2(1.8*side,1.11)));
 eye+=vec3(1.13,1.012,.925)*gleam;
 base=mix(base,eye,inside);
 base=mix(base,vec3(.026,.009,.006),rim*arc*.899);
 base*=1.-.124*arc*(1.-smoothstep(.4,1.17+px,abs(y-bottom+4.5+.044*abs(bx))))*age;
 // Lower nose, philtrum. Keep the nostrils soft in oblique light.
 float nostril=1.-smoothstep(1.,2.11+px,length(vec2(.71*(u-9.012),1.23*(y-5.64-.098*(u-9.)))));
 base=mix(base,vec3(.066,.016,.009),nostril*.567);
 // The lip contour follows the smile. Expose a small sliver of the upper
 // teeth with strong vowels, behind the near edge of the top lip.
 float open=uMood.x;
 float mx=u/21.9;
 float lip=max(0.,1.-mx*mx);
 float bow=exp(-pow(abs((u-6.)/4.),2.));
 float seam=-13.82+.772*bow+.00666*u*u;
 float edge=3.01*open*lip;
 float tint=1.-smoothstep(.22,1.919+px,abs(y-seam)-(edge+(y>seam?3.4+1.63*bow:5.91))*lip);
 vec3 flesh=y>seam?vec3(.246,.049,.037):vec3(.336,.077,.06);
 float corner=1.-smoothstep(13.,22.+px,u);
 base=mix(base,flesh,tint*(1.-smoothstep(18.,23.,u))*.863);
 float split=(1.-smoothstep(.24,1.114+px,abs(y-seam)-edge))*(1.-smoothstep(17.,22.,u));
 float teeth=smoothstep(.413,.965,open)*smoothstep(.49,1.36+px,y-seam)*corner;
 base=mix(base,mix(vec3(.036,.004,.006),vec3(.433,.291,.214),teeth),split*(.789+.211*open));
 base+=vec3(.054,.028,.018)*(1.-smoothstep(.37,1.71+px,abs(y-seam+edge+3.7)))*corner;
 float crease=1.-smoothstep(.07,1.14+px,abs(u-16.-(5.-y)*.401));
 base*=1.-.099*age*crease*(1.-smoothstep(3.,14.,abs(y+6.)));
 float crows=1.-smoothstep(.27,.91+px,abs((ey-y)-.38*(u-42.)));
 float crows2=1.-smoothstep(.18,.78+px,abs((ey-y)-.02*(u-42.)+.73));
 float ageLines=smoothstep(42.,49.,u)*(1.-smoothstep(49.,56.,u));
 base*=1.-age*.231*max(crows,crows2)*ageLines;
 float laugh=smoothstep(12.,17.,u)*(1.-smoothstep(19.,25.,u));
 base*=1.-.136*age*laugh*(1.-smoothstep(.21,1.2+px,abs(u-17.+y*.397)))*(1.-smoothstep(.0,16.,abs(y+7.)));
 float pores=sin(x*2.+y*3.508)*sin(y*5.926-x*.424);
 diffuseColor.rgb=base*(1.+.043*pores/(1.+px));
}
`
export function addPortrait(walker,older){
 const bone=walker.bones.Head
 const mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.727})
 const gaze=walker.gaze={value:0}
 mat.onBeforeCompile=s=>{
   const h='uniform vec4 uMood;uniform float uGaze;uniform float uAge;varying vec3 vFace;\n'
   s.uniforms.uMood={value:walker.motion}
   s.uniforms.uAge={value:older?1:0}
   s.uniforms.uGaze=gaze
   s.vertexShader=h+'attribute vec3 contour;\n'+s.vertexShader.replace('#include <begin_vertex>',lids)
   s.fragmentShader=h+s.fragmentShader.replace('#include <color_fragment>',features)
 }
 mat.customProgramCacheKey=()=>'frontier-portrait-v1'
 const lod=new T.LOD()
 for(const small of [false,true]){
   const head=new T.Mesh(portrait(older,small),mat)
   head.castShadow=head.receiveShadow=true
   head.name=small?'portrait • distant':'portrait'
   lod.addLevel(head,small?5.88:0,.096)
 }
 bone.add(lod)
}
