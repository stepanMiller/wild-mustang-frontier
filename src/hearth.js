import * as T from 'three'
import {TAU,rng} from './core.js'
import {BARK,STONE} from './surface.js'
import {LIT} from './builder.js'
import {ground} from './land.js'

// One draw for a fire and smoke column. The dancing inner tongues, floating
// cinders and wood smoke travel at different rates. Their sizes are in metres.
const vertex=`
 varying vec2 uvFire;
 varying float fade;
 uniform float wind;
 void main(){
   vec4 base=modelViewMatrix*vec4(0.,0.,0.,1.);
   uvFire=uv;
   fade=1.-smoothstep(29.,73.,-base.z);
   vec3 at=position;
   at.x+=wind*.342*uv.y*uv.y;
   base.xyz+=at;
   gl_Position=projectionMatrix*base;
 }
`
const fragment=`
 varying vec2 uvFire;
 varying float fade;
 uniform float clock;
 uniform float rain;
 uniform float dusk;
 uniform float wind;
 float hash(vec2 q){
    vec3 p=fract(q.xyx*vec3(.1031,.103,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
 }
 float drift(vec2 q){
   vec2 a=floor(q),f=fract(q);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
 }
 void main(){
   vec2 uv=uvFire;
   float h=uv.y;
   float x=(uv.x-.5)*2.;
   float t=clock;
   float ht=h*(1.+rain*.93);
   float shift=drift(vec2(1.07-t*.448,h*4.73-t*.75));
   float swirl=drift(vec2(x*3.22+shift*1.14,ht*6.97-t*.958));
   float rising=x+(shift-.55)*(.18+.46*h)-.342*h*h;
   vec2 space=vec2(rising*5.72,ht*12.76-t*2.787);
   float billow=drift(space+swirl*1.57);
   float curl=drift(space*1.88-vec2(billow,t*.31));
   float cloud=(swirl*.467+billow*.33+curl*.203);
   float w=(.69-.44*h);
   float smoke=smoothstep(.218,.698,cloud-abs(rising)*w)*smoothstep(.051,.312,h)*(1.-smoothstep(.384,.972,h));
   smoke*=.337*(1.-.536*dusk);
   vec3 haze=vec3(.372,.338,.316)*(.98-.61*dusk);
   float f=.564-(abs(rising)*.821+ht*1.986)+.411*(billow-.434)+.231*(curl-.573);
   float tongue=smoothstep(-.036,.081,f)*(1.-smoothstep(.186,.304,ht*abs(rising)+ht*.596));
   float hot=smoothstep(.025,.49,f);
   float fadeBase=smoothstep(.0,.038,h);
   vec3 glow=mix(vec3(1.46,.065,.003),vec3(3.19,.842,.057),smoothstep(0.,.68,hot));
   glow=mix(glow,vec3(3.35,2.105,.735),smoothstep(.48,.96,hot));
   float ember=.234*exp(-26.*(rising*rising*.35+pow(abs(ht-.081),2.)))*(.52+.62*dusk);
   float ash=0.;
   vec2 grid=vec2((x-.06*sin(t*2.+h*23.))*16.,h*6.93-t*1.39);
   vec2 cell=floor(grid);
   float seed=hash(cell);
   vec2 spark=fract(grid)-vec2(.12+.721*seed,.53);
   ash=(1.-smoothstep(.076,.212,length(spark*vec2(1.,.711))))*step(.824,seed);
   ash*=(1.-smoothstep(.23,.777,abs(rising)))*(1.-smoothstep(.167,.596,ht));
   float lit=min(1.,tongue+ember+ash);
   vec3 flame=mix(vec3(1.26,.136,.012),glow,tongue);
   float alpha=(smoke*(1.-lit)+lit);
   if(fade*alpha*fadeBase<.008)discard;
   vec3 shade=mix(haze,flame,lit/max(alpha,.0001));
   gl_FragColor=vec4(shade,fade*alpha*fadeBase*(1.-.262*rain));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }
`
// A shared light pool already selects the two closest lanterns each frame.
export function hearth(town,parent,kit,x,z,scale=1){
 const y=ground(x,z),random=rng(14374),tone=[0x56443b,0x706858,0x766555,0x4d4642]
 const place=(radius,angle,above=0)=>[x+Math.sin(angle)*scale*radius,y+above*scale,z+Math.cos(angle)*scale*radius]
 const count=15
 for(let i=0;i<count;i++){
    const angle=TAU*i/count+.037*random()
    const r=.839+.079*random()
    const foot=place(r,angle,-.057)
    const top=place(r+.088*random(),angle,.147+random()*.137)
    kit.rod(foot,top,(.222+random()*.053)*scale,(.156+random()*.052)*scale,tone[i%4],STONE,5+i%3)
 }
 kit.rod(place(0,0,-.079),place(0,0,.034),.879*scale,.872*scale,0x34251c,STONE,19)
 for(let i=0;i<49;i++){
   const phi=random()*TAU,r=Math.sqrt(random())*.627
   const lit=random()>.689
   const high=.087+random()*.059
   const rad=scale*(.047+random()*.077)
   kit.rod(place(r,phi,.027),place(r,phi,high),rad*1.185,rad,lit?0xe45920:0x332321,lit?LIT:STONE,6)
 }
 for(let i=0;i<7;i++){
   const a=i*2.513+.46*random()
   const source=place(.677,a,.123),top=place(.244,a+2.53,.322+i*.045)
   kit.rod(source,top,.078*scale,.056*scale,i%2?0x452b1e:0x342119,BARK,8)
 }
 town.surf.shadowSpot(parent,x,y+.012,z,3.61*scale,3.65*scale,.728)
 const light={x,y:y+.863*scale,z,hearth:true}
 town.flames.push(light)
 const uniforms={clock:{value:0},dusk:{value:0},rain:{value:0},wind:{value:0}}
 const plane=new T.PlaneGeometry(1.951*scale,3.76*scale).translate(0,1.88*scale,0)
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms,transparent:true,depthWrite:false})
 const column=new T.Mesh(plane,material)
 column.position.set(x,y+.058,z)
 parent.add(column)
 return {
   x,y,z,
   step(climate,p){
      column.visible=parent.visible&&Math.abs(p.x-x)<73&&Math.abs(p.z-z)<73
      if(!column.visible)return
      uniforms.clock.value=climate.elapsed
      uniforms.dusk.value=climate.night
      uniforms.rain.value=climate.rain
      uniforms.wind.value=climate.uniforms.wind.value
   }
 }
}
