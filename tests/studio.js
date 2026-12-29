import * as T from 'three'
import {Mustang} from '../src/horse.js'
import {Walker} from '../src/rig.js'
import {Space} from '../src/space.js'
import {Company} from '../src/company.js'
import {Frontier} from '../src/frontier.js'
import {Settlement} from '../src/town.js'
import {Library} from '../src/resources.js'
import {ground,START,river} from '../src/land.js'
import {Climate} from '../src/climate.js'
import {Surfaces} from '../src/surface.js'
import {Terrain} from '../src/terrain.js'
import {Ecology} from '../src/ecology.js'

async function boot(){
 const start=performance.now()
 const time=label=>console.log(label,Math.round(performance.now()-start))
 const quality=Number(new URLSearchParams(location.search).get('q')??1)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,innerWidth/innerHeight,.09,4000)
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.setSize(innerWidth,innerHeight);document.body.append(renderer.domElement)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const lib=new Library()
 await Promise.all([lib.prepare(),lib.wild(),lib.people()]);time('models')
 const p=new T.Vector3(START.x,ground(START.x,START.z),START.z)
 const climate=new Climate(scene,lib,{quality,hour:16.7});time('air')
 const surf=new Surfaces(lib,climate)
 const terrain=new Terrain(scene,surf,quality);terrain.warm(p);time('land')
 const eco=new Ecology(scene,surf,quality);eco.warm(p);time('foliage')
 const space=new Space();space.ecology=eco;await document.fonts.ready
 const town=new Settlement(scene,surf,space);time('town')
 const frontier=new Frontier(town);time('fort')
 const actors=new Company(scene,surf)
 let state={}
 const mustang=new Mustang(lib,surf),horse=mustang.body,rider=new Walker(lib);scene.add(horse);mustang.seatRider(surf,rider)
 const willow=new Mustang(lib,null,'willow')
 scene.add(willow.body)
 const mareShade=surf.shadowSpot(scene,0,0,0,1.58,3,.81)
 const shadow=surf.shadowSpot(scene,0,0,0,1.58,3,.81)
 function frame(){
   climate.step(1/60,p);climate.frame(camera);town.step(p,1/60,climate);frontier.step(1/60,p,climate,state,[],true)
   terrain.update(p,climate);eco.update(p)
   renderer.render(scene,camera)
 }
 window.shot=async({x=p.x,z=p.z,hour=16.8,weather=0,yaw=2.5,course=0,d=5,up=1.54,fov=40,shift=0,aim=1,visible=true,n=3,ride=false,speed=0,phase=.2,jump=0,look=0,bow=0,clock=0,mother,front=0,story={},cast=[]})=>{
   if(p.x!==x||p.z!==z){
     p.set(x,ground(x,z),z);terrain.warm(p);eco.warm(p)
   }
   state=story
   actors.step(0,p,climate,cast.map(([id,dx,dz,h=0,mood='',pose={}])=>({id,active:true,x:x+dx,z:z+dz,y:ground(x+dx,z+dz),heading:h,mood,speed:0,clock,kind:'person',...pose})))
   horse.visible=shadow.visible=visible
   mustang.clock=clock
   willow.body.visible=mareShade.visible=!!mother
   if(mother){
     const mx=x+mother[0],mz=z+mother[1],my=ground(mx,mz),angle=mother[2]
     willow.clock=clock+.71;willow.rate=speed;willow.phase=phase+.19
     willow.advance(0,{x:mx,y:my,z:mz,heading:angle,speed,bow:mother[3]||0,look:mother[4]||0})
     mareShade.position.set(mx,my+.021,mz);mareShade.rotation.set(-Math.PI/2,angle,0,'YXZ')
   }
   mustang.rate=speed;mustang.phase=phase;mustang.setGear(ride);rider.wrap.visible=ride;mustang.advance(0,{x,y:p.y,z,heading:course,speed,jump,look,bow});if(ride)rider.ride(speed,phase,mustang.pitch,0,Math.sin(jump*Math.PI),1);mustang.syncRider(rider)
   shadow.position.copy(p);shadow.position.y+=.019;shadow.rotation.set(-Math.PI/2,course,0,'YXZ')
   camera.position.set(x+Math.sin(yaw)*d,p.y+up,z+Math.cos(yaw)*d)
   camera.lookAt(x+shift,p.y+aim,z+front);camera.fov=fov;camera.updateProjectionMatrix()
   town.step(p,1,climate);climate.hour=hour;climate.changeWeather(weather,true)
   const before=performance.now()
   for(let i=0;i<n;i++){frame();await new Promise(requestAnimationFrame)}
   return {ms:Math.round((performance.now()-before)/n),...renderer.info.render,mem:renderer.info.memory}
 }
 window.image=()=>renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]
 await window.shot({})
 time('first frame');window.ready=true
}
boot().catch(e=>{console.error(e.stack);window.failure=e.message})
