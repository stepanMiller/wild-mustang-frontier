import * as T from 'three'
import {TAU,clamp,mix,smooth,ease,rng,fract} from './core.js'
import {Reflection} from './reflection.js'
import {WATER,river,riverWidth,ground,creek,creekWidth,shore} from './land.js'

const color=hex=>new T.Color(hex)
const sunDay=color(0xffeed2),sunDusk=color(0xffad62),moon=color(0xbddaff)
const skyDay=color(0xe2edff),skyDusk=color(0xffdec3),skyDark=color(0xb4c9ff)
const fogDay=color(0xc6d3d4),fogDusk=color(0xf2ba88),fogDark=color(0x1f304a),fogRain=color(0x98a9b1)
export const weatherNames=['Солнечно','Переменная облачность','Дождь','Утренняя дымка']
const skyShader=`
uniform sampler2D panorama;
uniform vec3 sunDir;
uniform vec4 skyTime;
uniform float solarYaw;
uniform float now;
uniform float clouds;
uniform vec3 horizon;
vec3 vault(vec3 d) {
 float h=clamp(asin(clamp(d.y,0.,.99999))*.63661977,.001,.999);
 vec2 st=vec2(.598+atan(d.x,-d.z)*.15915494-solarYaw*.15915494,(1.-h)*.249+.0005);
 vec3 day=texture2D(panorama,st+vec2(now*.000064,0.)).rgb;
 vec3 late=texture2D(panorama,st+vec2(0.,.25)).rgb;
 vec3 night=texture2D(panorama,vec2(st.x+now*.000033,st.y+.5)).rgb;
 vec3 above=texture2D(panorama,st+vec2(now*.00029,.75)).rgb;
 vec3 air=mix(day*vec3(.83,1.04,1.19),late*vec3(1.25,.93,.78),skyTime.z);
 air=mix(air,above*vec3(.71,.8,.86),clouds);
 air=mix(air,night*vec3(.076,.139,.26),skyTime.y);
 air*=skyTime.w;
 float facing=clamp(dot(d,sunDir),0.,1.);
 float sunny=(1.-clouds)*(1.-skyTime.y);
 vec3 sunset=mix(vec3(1.,.84,.62),vec3(1.,.49,.19),skyTime.z);
 float flare=pow(facing,16.)*.26+pow(facing,360.)*.53+pow(facing,2300.)*2.3;
 air+=sunny*(flare*sunset+smoothstep(.999890,.999969,facing)*vec3(7.,6.5,5.));
 float lunar=clamp(dot(d,-sunDir),0.,1.);
 air+=skyTime.y*(1.-clouds)*(pow(lunar,150.)*.062+smoothstep(.99987,.99991,lunar)*vec3(.93,1.2,1.8));
 return mix(horizon,air,smoothstep(-.022,.087,d.y)*.71+.29);
}
`
export class Climate{
 constructor(scene,library,opts){
   this.scene=scene
   this.hour=opts.hour??16.6;this.day=opts.day??1;this.rate=opts.rate??1
   this.mode=opts.weather??-1
   this.active=0;this.weatherAge=0;this.elapsed=0
   this.wetness=0;this.rain=0;this.clouds=.08;this.haze=0
   this.random=rng(1898);this.quality=opts.quality
   scene.fog=new T.FogExp2(0xc4d1d1,.0016)
   scene.background=scene.fog.color
   this.lamp=new T.DirectionalLight(0xffe0ac,3.25)
   this.hemi=new T.HemisphereLight(0xfff5ec,0xd1af94,1.52)
   this.fill=new T.DirectionalLight(0xffd2a0,.58)
   scene.add(this.lamp,this.hemi,this.lamp.target,this.fill)
   this.lamp.castShadow=true
   const s=this.lamp.shadow
   s.mapSize.setScalar(opts.quality>=2?2048:opts.quality===1?1536:1024)
   const radius=opts.quality>=2?42:32
   Object.assign(s.camera,{left:-radius,right:radius,top:radius,bottom:-radius,near:2,far:237})
   s.camera.updateProjectionMatrix()
   s.bias=-.000105;s.normalBias=.024;s.radius=1.55
   this.uniforms={
     panorama:{value:library.textures.skies},sunDir:{value:new T.Vector3()},solarYaw:{value:0},
     skyTime:{value:new T.Vector4()},now:{value:0},clouds:{value:0},
     horizon:{value:new T.Color()},wetness:{value:0},wind:{value:0}
   }
   const material=new T.ShaderMaterial({uniforms:this.uniforms,side:T.BackSide,depthWrite:false,
     vertexShader:`varying vec3 ray;
     void main(){ray=position;vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position=p.xyww;}`,
     fragmentShader:skyShader+`varying vec3 ray;
     void main(){
        vec3 d=normalize(ray);
        gl_FragColor=vec4(vault(d),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
     }`})
   this.sky=new T.Mesh(new T.SphereGeometry(10,40,20),material)
   this.sky.renderOrder=20;this.sky.frustumCulled=false
   scene.add(this.sky)
   this.rainField=this.createRain(opts.quality>0?1560:720)
   scene.add(this.rainField)
   this.stamps=[]
   this.wake=new T.Vector4(0,0,0,-1)
   this.ripples=Array.from({length:8},()=>new T.Vector4(0,0,-50,0))
   this.reflection=new Reflection(this.quality)
   this.stream=this.createWater()
   scene.add(this.stream)
   this.step(0,new T.Vector3())
 }
 configure(q){
   this.quality=q
   this.reflection.configure(q)
   const sh=this.lamp.shadow
   const size=[1024,1536,2048][q],radius=q===2?42:32
   if(sh.mapSize.width!==size){
     sh.mapSize.setScalar(size)
     sh.map?.dispose();sh.map=null
     Object.assign(sh.camera,{left:-radius,right:radius,top:radius,bottom:-radius})
     sh.camera.updateProjectionMatrix()
     sh.needsUpdate=true
   }
 }
 get label(){return weatherNames[this.active]}
 get clock(){const t=Math.floor(this.hour*60);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
 changeWeather(i,immediate=false){
   this.mode=i
   if(i>=0)this.active=i
   this.weatherAge=0
   if(immediate)this.environment(99)
 }
 environment(dt){
   this.weatherAge+=dt
   if(this.mode>=0)this.active=this.mode
   else if(this.weatherAge>126){
     const t=this.random()
     this.active=this.active===2?1:this.hour<9&&t<.23?3:this.active===1&&t<.55?2:t<.54?0:1
     this.weatherAge=0
   }
   const a=this.active
   this.clouds=ease(this.clouds,[.025,.46,.96,.55][a],.095,dt)
   this.rain=ease(this.rain,a===2?1:0,a===2?.126:.22,dt)
   this.haze=ease(this.haze,a===3?1:0,.078,dt)
   this.wetness=ease(this.wetness,this.rain,this.rain>.4?.045:.011,dt)
 }
 step(dt,focus){
   const depth=WATER-focus.y
   if(depth>-.05)this.wake.set(focus.x,focus.z,focus.heading||0,Math.abs(focus.speed||0)+.03)
   else this.wake.w=-1
   this.elapsed+=dt
   this.hour+=dt*this.rate/60
   if(this.hour>=24){this.hour-=24;this.day++}
   this.environment(dt)
   const t=(this.hour-6)*TAU/24
   const dir=this.uniforms.sunDir.value.set(Math.cos(t),.88*Math.sin(t)+.04,.36*Math.sin(t)-.29*Math.sin(2*t)).normalize()
   const sun=smooth(-.08,.2,dir.y),mid=smooth(.1,.67,dir.y)
   const twilight=1-smooth(.095,.6,Math.abs(dir.y))
   const night=1-smooth(-.24,.11,dir.y)
   this.sun=sun;this.night=night
   const occlusion=1-this.clouds*.79-this.rain*.19
   this.light=mix(.175,1,1-night)
   const k=this.uniforms
   k.solarYaw.value=Math.atan2(dir.x,-dir.z)
   k.now.value=this.elapsed
   k.skyTime.value.set(sun,night,twilight,mix(1.04,1.64,mid)*mix(1,.6,this.rain))
   k.clouds.value=this.clouds;k.wind.value=.25+.15*Math.sin(this.elapsed*.48)+.91*this.rain
   k.wetness.value=this.wetness
   const l=this.lamp
   l.color.copy(sunDusk).lerp(sunDay,mid).lerp(moon,night)
   l.intensity=(sun*(2.7+mid*.93)+night*.58)*occlusion
   const target=l.target.position
   target.set(Math.round(focus.x*2)*.5,Math.round(focus.y*2)*.5,Math.round(focus.z*2)*.5)
   l.position.copy(dir).multiplyScalar(night>.77?-1:1);l.position.y=Math.max(.2,l.position.y)
   l.position.normalize().multiplyScalar(110).add(target)
   this.fill.position.set(-dir.x,.55,-dir.z)
   this.fill.intensity=.24*(1-night)*occlusion
   this.hemi.color.copy(skyDay).lerp(skyDusk,twilight*.64).lerp(skyDark,night)
   this.hemi.intensity=(mix(1.45,1.78,mid)+this.clouds*.58)*mix(1,.29,this.rain*.33)*mix(1,.21,night)
   this.hemi.groundColor.set(0xc49b77).lerp(skyDark,night*.72)
   const fog=this.scene.fog
   fog.color.copy(fogDay).lerp(fogDusk,twilight*.9).lerp(fogRain,this.clouds*.86).lerp(fogDark,night)
   fog.density=.00116+.00037*twilight+.00055*this.clouds+.0023*this.rain+.0063*this.haze+.0003*night
   k.horizon.value.copy(fog.color).multiplyScalar(1.26)
   this.rainField.visible=this.rain>.018
   this.rainField.material.uniforms.fade.value=this.rain
 }
 frame(camera,inside=false){
   this.sky.position.copy(camera.position)
   this.rainField.position.copy(camera.position)
   this.rainField.visible=this.rain>.018&&!inside
 }
 splash(x,z,power=1){
   const a=this.ripples.shift()
   this.ripples.push(a.set(x,z,this.elapsed,power))
 }
 createWater(){
   // Cull by reach. The old single river mesh crossed the entire frustum.
   const geometries=[]
   const strip=(lo,hi,fn,side)=>{
     const count=side?10:6
     for(let start=lo;start<hi;start+=120){
       const verts=[],ids=[],depth=[],end=Math.min(start+120,hi)
       let off=0
       for(let i=start;i<=end;i+=2){
         const c=fn(i),wide=side?riverWidth(i)+5:creekWidth(i)+5.7
         for(let j=0;j<=count;j++){
           const across=wide*(j/count*2-1)
           const x=side?c+across:i,z=side?i:c+across
           verts.push(x,WATER,z)
           depth.push(clamp(-shore(x,z)/7))
           if(i<end&&j<count){
             const a=off+j,b=off+j+count+1
             ids.push(a,b,a+1,b,b+1,a+1)
           }
         }
         off+=count+1
       }
       const g=new T.BufferGeometry()
       g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
       g.setAttribute('depth',new T.Float32BufferAttribute(depth,1))
       g.setIndex(ids);g.computeBoundingSphere()
       geometries.push(g)
     }
   }
   strip(-1552,1552,river,true);strip(136,1552,creek,false)
   const material=new T.ShaderMaterial({
     uniforms:{...this.uniforms,bankView:this.reflection.view,bankMap:this.reflection.texture,bankWeight:this.reflection.strength,wake:{value:this.wake},events:{value:this.ripples},fogDensity:{value:0},fogColor:{value:new T.Color()}},
     fog:true,side:T.DoubleSide,
     vertexShader:`attribute float depth;varying float shoreDistance;varying vec3 point;
     void main(){point=position;shoreDistance=depth;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
     fragmentShader:skyShader+`
       varying vec3 point;
       varying float shoreDistance;
       uniform vec4 events[8];
       uniform vec4 wake;
       uniform sampler2D bankMap;
       uniform mat4 bankView;
       uniform float bankWeight;
       uniform float fogDensity;
       uniform vec3 fogColor;
       uniform float wind;
       float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
       float noise(vec2 p){
         vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
         return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
       }
       void main(){
         vec3 view=normalize(cameraPosition-point);
         float dist=distance(point,cameraPosition);
         vec2 p=point.xz;
         float n=noise(vec2(p.x*1.45,p.y*2.95-now*1.17));
         float small=noise(vec2(p.x*6.+now*.27,p.y*11.7-now*2.));
         vec2 slope=vec2(noise(p*vec2(.95,2.5)-now*.61)-.5,n-.5)*.144+vec2(.042,.102)*(small-.5);
         float foam=0.;
         if(dist<46.) for(int i=0;i<8;i++){
            float t=now-events[i].z;
            vec2 v=p-events[i].xy;
            float radius=length(v);
            float ring=abs(radius-1.4*t);
            float amp=(1.-smoothstep(0.,1.3,t))*(1.-smoothstep(.01,.21,ring))*events[i].w;
            slope+=normalize(v+vec2(.0001))*.35*amp;
            foam+=amp;
         }
         if(wake.w>0.&&dist<46.){
           vec2 dir=vec2(sin(wake.z),cos(wake.z));
           vec2 local=p-wake.xy;
           float x=abs(dot(local,vec2(dir.y,-dir.x)));
           float z=-dot(local,dir);
           float away=length(vec2(x,z*.57));
           float wave=dist<24.?1.:.5;
           float crest=sin(away*23.-now*4.22+n*3.);
           float moving=smoothstep(.08,2.75,wake.w);
           slope+=local*crest*.074*(1.-smoothstep(.24,1.75,away));
           float track=abs(x-.363-.39*(z+.34));
           float rim=1.-smoothstep(.03,.195+.089*max(0.,z),track);
           float len=smoothstep(-.82,-.19,z)*(1.-smoothstep(.43,4.33,z));
           float chop=len*rim*moving*wave;
           slope+=dir*.183*chop*crest;
           foam+=chop*(.08+.573*small*n)+.14*max(0.,crest)*(1.-smoothstep(.295,.594,away));
         }
         slope*=(1.-smoothstep(15.,180.,dist)*.88)*(1.+wind*.34);
         vec3 normal=normalize(vec3(slope.x,1.,slope.y));
         vec3 refl=reflect(-view,normal);
         refl.y=abs(refl.y);
         float f=.132+.747*pow(1.-clamp(dot(normal,view),0.,1.),3.26);
         vec3 bed=mix(vec3(.172,.142,.073),vec3(.014,.078,.085),shoreDistance);
         float ribbons=noise(p*vec2(3.45,4.63)+vec2(.17,-.33)*now);
         bed*=.72+.25*small+.26*n+.36*ribbons;
         vec3 reflected=vault(refl)*vec3(.523,.619,.682);
         if(bankWeight>.001){
           vec4 uvw=bankView*vec4(point,1.);
           vec2 st=.5+.5*uvw.xy/max(.001,uvw.w);
           st+=vec2(slope.x*.064,slope.y*.211)*(1.34-.73*smoothstep(4.,53.,dist));
           vec2 border=min(st,1.-st);
           float fade=smoothstep(.0,.026,min(border.x,border.y));
           vec4 bank=texture2D(bankMap,clamp(st,.001,.999));
           float weight=fade*bank.a*bankWeight*(1.-smoothstep(53.,133.,dist));
           reflected=mix(reflected,bank.rgb*vec3(.76,.84,.85),weight);
           f=mix(f,max(f,.36+.192*shoreDistance),weight);
         }
         float glint=pow(max(.0,dot(refl,sunDir)),750.)*(1.-skyTime.y)*(1.-clouds);
         vec3 c=mix(bed*(1.-skyTime.y*.93),reflected,f)+vec3(1.,.75,.42)*glint*1.8;
         vec3 penumbra=mix(vec3(.694,.653,.561),vec3(1.),smoothstep(.0,.22,shoreDistance));
         c*=penumbra;
         c+=foam*vec3(.46,.493,.481)*(1.-skyTime.y*.86);
         c=mix(c,fogColor,1.-exp(-fogDensity*fogDensity*dist*dist));
         gl_FragColor=vec4(c,1.);
         #include <tonemapping_fragment>
         #include <colorspace_fragment>
       }`
   })
   const surface=new T.Group()
   this.waterMaterial=material
   for(const g of geometries){
     const mesh=new T.Mesh(g,material)
     mesh.name='River bend'
     surface.add(mesh)
   }
   surface.name='The Copper / Willow Creek'
   return surface
 }
 createRain(n){
   const p=[],r=this.random
   for(let i=0;i<n;i++){
     const x=(r()-.5)*35,z=(r()-.5)*35,y=r()*20
     p.push(x,y,z,x-.024,y+.32,z-.052)
   }
   const geo=new T.BufferGeometry()
   geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...this.uniforms,fade:{value:0}},
     vertexShader:`uniform float now;
     void main(){
       vec3 p=position;
       float tail=mod(float(gl_VertexID),2.);
       p.y=mod(p.y-tail*.32-now*13.,20.)-9.+tail*.32;
       p.x=mod(p.x+now*1.1+tail*.024+17.5,35.)-17.5-tail*.024;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
     fragmentShader:`uniform float fade;void main(){gl_FragColor=vec4(.83,.9,.95,.23*fade);}`})
   const o=new T.LineSegments(geo,mat);o.frustumCulled=false
   return o
 }
}
