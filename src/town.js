import {hearth} from './hearth.js'
import * as T from 'three'
import {Kit,FLAT,LIT,METAL,v} from './builder.js'
import {WOOD,PLANK,BOARDS,IRON,BARK,DARK,PLASTER} from './surface.js'
import {height,ground,bridge,bridgeLevel,local,relative,site,WATER} from './land.js'
import {rng,mix,TAU,sq,clamp,ease,smooth} from './core.js'
import {buildings,atHouse,LEVEL,FLOOR,PORCH} from './space.js'
import {Letterpress} from './lettering.js'
import {hangSign,windPump,waterTower,crossing,pointers,fence,trough,telegraph,barn,locomotive} from './props.js'
import {interiors,lantern,seat} from './rooms.js'
import {frontage,crate} from './fronts.js'
export class Settlement{
 constructor(scene,surf,space){
   this.scene=scene;this.surf=surf;this.space=space;this.press=new Letterpress()
   this.houses=[];this.clusters=[];this.wheels=[];this.kegs=[];this.casks=new Map()
   this.flames=[]
   this.r=rng(189)
   for(const [i,a] of buildings.entries())this.houses.push(this.build(a,i))
   this.street()
   const river=this.cluster(bridge.x,bridge.z,321)
   crossing(river,surf,space,this.press)
   this.outlands()
   this.lights=Array.from({length:2},()=>{
     const l=new T.PointLight(0xffb462,0,10,1.77)
     scene.add(l);return l
   })
 }
 cluster(x,z,range){
   const group=new T.Group()
   this.scene.add(group);this.clusters.push({group,x,z,range});return group
 }
 build(a,index){
   const {surf,press,space,scene}=this
   const group=new T.Group()
   scene.add(group);group.name=a.title
   group.position.set(a.x,a.y,a.z);group.rotation.y=a.face*Math.PI/2
   const doors=frontage(a,group,surf,press,index)
   const trim=new Kit()
   hangSign(group,a,trim,index)
   const ornaments=trim.finish(surf,group)
   const room=interiors(a,group,surf,space,index)
   for(const side of [-1,1]){
     const p=local(a,side*(a.hw-1.435),a.hd+PORCH+.829)
     space.rect(p.x,p.z,a.face?.165:2.427,a.face?2.427:.165,a.y-.48,a.y+.573,'horse')
   }
   const marker=local(a,1.31,a.hd+.761)
   this.flames.push({...marker,y:a.y+1.763})
   const ao=surf.shadowSpot(group,0,-a.y+height(a.x,a.z),1,a.w*1.72,a.d*1.905,.89)
   for(const s of [-1,1])this.kegs.push({x:-s*(a.hw-.658),z:a.hd+1.714,group,scale:.81+.253*this.r()})
   return {a,index,group,room,doors,ornaments,ao}
 }
 street(){
   const {surf,space,press}=this,b=new Kit()
   const group=this.cluster(0,0,327),long=this.cluster(-59,-13,565)
   telegraph(long,surf,space);this.engine=locomotive(group,surf,space)
   waterTower(b,space,-53,11)
   const coach=surf.library.prop('coach',-4.42,0,-21.06,.021,2.664)
   group.add(coach);space.rect(-4.42,-21.06,2.44,5.31,0,3.46)
   surf.shadowSpot(group,-4.42,.001,-21.15,3.95,6.265,.89)
   group.add(surf.library.prop('coach',-41.32,0,7.584,1.64,2.5))
   space.rect(-41.32,7.58,4.63,2.32,0,3.28)
   for(let i=0;i<5;i++){
     crate(b,-52.25+i*1.04,.03,-4.006,1.02,.83,.891)
     if(i%3===0)crate(b,-52.25+i*1.04,.863,-4,.932,.776,.68)
   }
   space.rect(-50.17,-4,5.38,1.03,-.153,1.69)
   for(let i=0;i<7;i++)this.kegs.push({x:-36+i%4,z:-5.1+Math.floor(i/4),group,scale:.91+this.r()*.2})
   space.rect(-34.46,-4.7,4.01,1.935,-.14,1.042)
   for(const k of [-1,1]){
     const x=k*5.77
     let prev=null
     for(const z of [-43,-25,-6.45,6.45,25.96,43.25]){
       const h=5.98+this.r()*.383
       b.rod([x,-.08,z],[x,h,z],.124,.083,0x734932,BARK,8)
       b.box(x,h-.319,z,1.778,.113,.106,0x895834)
       for(const u of [-.73,0,.73])b.box(x+u,h-.176,z,.101,.196,.113,0x434843,METAL)
       if(prev)for(const u of [-.726,.726]){
         const pos=t=>[x+u,mix(prev.h,h,t)-.058-.573*Math.sin(t*Math.PI),mix(prev.z,z,t)]
         for(let j=0;j<6;j++)b.beam(pos(j/6),pos((j+1)/6),.016,.016,0x372e2a,METAL)
       }
       if(z>0||z===-6.45){
         b.beam([x,2.69,z],[x-.602*k,3.361,z],.086,.077,0x372e25,METAL)
         b.box(x-.379*k,3.286,z,.82,.061,.097,0x332621,METAL)
         lantern(b,x-.608*k,2.711,z,1.27)
         this.flames.push({x:x-.608*k,y:2.951,z})
       }
       space.rect(x,z,.246,.247,-.17,h)
       prev={h,z}
     }
   }
   for(const k of [-1,1]){
     fence(b,space,k*9.5,43.78,k*21.3,43.78)
     fence(b,space,k*21.3,43.78,k*21.3,55.209)
     fence(b,space,k*21.3,55.209,k*8.47,55.209)
     fence(b,space,k*8.47,55.209,k*8.47,49.447)
     fence(b,space,k*8.47,43.78,k*8.47,46.13)
     trough(b,space,k*12.278,45.643)
     fence(b,space,k*7.55,-39.611,k*23.699,-39.611)
     fence(b,space,k*23.699,-39.611,k*23.699,-58.113)
     fence(b,space,k*23.699,-58.113,k*7.41,-58.113)
     fence(b,space,k*7.41,-58.113,k*7.41,-47.153)
   }
   barn(group,surf,space,34,-46,.98)
   this.wheels.push(windPump(b,surf,group,space,26,51,1.27))
   this.wheels.push(windPump(b,surf,group,space,-26,-43,.94))
   trough(b,space,4.929,-37.741)
   b.finish(surf,group)
   pointers(group,surf,press,space,-4.048,5.327,[['WILLOW  RANCH',-.66],['PINE  LODGE',1.36],['RED  SPIRES',-1.99]])
   pointers(group,surf,press,space,3.781,53.929,[['COPPER  BEND',.038]])
 }
 outlands(){
   const {surf,space,press}=this
   let group=this.cluster(-227,158,423),b=new Kit()
   barn(group,surf,space,-203,148,1.265)
   barn(group,surf,space,-254,148,.896)
   this.wheels.push(windPump(b,surf,group,space,-243,164,1.22))
   waterTower(b,space,-217,142)
   const edge=[[-274,127,-180,127],[-274,127,-274,182],[-274,182,-230,182],[-218,182,-180,182],[-180,182,-180,164],[-180,154,-180,127],[-212,165,-189,165],[-212,165,-212,177],[-212,177,-197,177],[-192,177,-189,177],[-189,177,-189,165]]
   for(const segment of edge)fence(b,space,...segment,1.245,0xc9ab75)
   trough(b,space,-200,167)
   b.finish(surf,group)
   pointers(group,surf,press,space,-231,181,[['WILLOW  RANCH',0]])
   group=this.cluster(402,305,411);b=new Kit()
   this.wheels.push(windPump(b,surf,group,space,412,300,1.61))
   this.wheels.push(windPump(b,surf,group,space,415,312,1.21))
   for(let j=0;j<5;j++)this.kegs.push({group,x:396+j,z:317,scale:.995})
   fence(b,space,390,321,422,321)
   fence(b,space,422,321,422,293)
   fence(b,space,422,293,390,293)
   b.finish(surf,group)
   const camp=this.cluster(site.camp.x,site.camp.z,227)
   b=new Kit()
   for(const [x,z] of [[site.camp.x+4,site.camp.z+4],[site.camp.x-4,site.camp.z-2]]){
     const y=height(x,z)-.09
     space.rect(x,z,3.47,4.19,y-.33,y+2.67)
     b.beam([x,y+2.55,z-2.05],[x,y+2.55,z+2.15],.12,.112,0x483024)
     for(const k of [-1,1]){
       b.box(x,y+1.27,z+k*2,.106,2.68,.12,0x5d3c25)
       b.box(x+k*.896,y+1.241,z,3.26,.094,3.991,0xe9d5a6,PLASTER,0,-k*.966)
       b.beam([x+2.34*k,y,z-2.48],[x,y+2.456,z-2.057],.021,.022,0x543b24)
     }
   }
   const x=site.camp.x+3.064,z=site.camp.z-3.293,y=height(x,z)
   this.fire=hearth(this,camp,b,x,z,.81)
   space.rect(x,z,1.595,1.595,y-.24,y+.762)
   b.finish(surf,camp)
   for(const {x,z,group,scale} of this.kegs){
     if(!this.casks.has(group))this.casks.set(group,new Kit())
     const kit=this.casks.get(group)
     const y=group.position.y?0:height(x,z)
     function part(bottom,top,r0,r1,c,t,cap=false){
       kit.rod([x,y+bottom*scale,z],[x,y+top*scale,z],r0*scale,r1*scale,c,t,12,cap)
     }
     part(.01,.44,.278,.337,0xa07b4b,BOARDS)
     part(.44,.91,.337,.278,0xbd945c,BOARDS,true)
     for(const h of [.056,.25,.64,.81]){
       const r=.35-Math.abs(h-.439)*.13
       part(h,h+.041,r,r,0x514436,METAL)
     }
     part(.91,.932,.279,.274,0x704322,BOARDS,true)
   }
   for(const [parent,kit] of this.casks)kit.finish(surf,parent)
 }
 step(p,dt,climate,people=[],visit=null){
   this.inside=visit?.house||atHouse(p.x,p.z)
   for(const h of this.houses){
     const {a}=h,d2=sq(a.x-p.x,a.z-p.z)
     h.group.visible=d2<416**2
     h.room.visible=d2<25**2
     h.ornaments.visible=d2<61**2
     h.ao.visible=d2<103**2
     if(d2>45**2)continue
     const r=relative(a,p.x,p.z)
     const approach=Math.abs(r.u)<1.72&&Math.abs(r.v-a.hd)<2.125
     let npc=false
     for(const person of people){
       if(sq(person.x-a.x,person.z-a.z)>115)continue
       const at=relative(a,person.x,person.z)
       if(Math.abs(at.u)<1.32&&Math.abs(at.v-a.hd)<1.77){npc=true;break}
     }
     for(const {door,side,level} of h.doors){
       const open=visit?.house===a&&!level||approach&&Math.abs(p.y-a.y-level*LEVEL)<1.05||npc&&!level
       door.rotation.y=ease(door.rotation.y,open?-side*1.49:0,open?12:3.14,dt)
     }
   }
   for(const {group,x,z,range} of this.clusters)group.visible=sq(x-p.x,z-p.z)<range**2
   this.fire.step(climate,p)
   for(const wheel of this.wheels)if(wheel.parent.visible)wheel.rotation.z-=dt*(.46+climate.uniforms.wind.value)
   const current=this.inside
   let nearest=null,second=null,best=Infinity,next=Infinity
   for(const a of this.flames){
     const d2=sq(a.x-p.x,a.z-p.z)
     if(d2<best){second=nearest;next=best;nearest=a;best=d2}
     else if(d2<next){second=a;next=d2}
   }
   for(const [i,light] of this.lights.entries()){
     const point=i?second:nearest
     if(current&&i===0){
       const floor=p.y>current.y+2.43?LEVEL:0
       light.position.set(current.x,current.y+floor+2.51,current.z+.4)
       light.intensity=visit?26+climate.night*7:17+climate.night*10+.56*Math.sin(climate.elapsed*8.09)
     }else if(visit&&current&&i===1){
       const lodge=['ranch','cabin','hotel','forge','mill'].includes(current.id)
       const fire=local(current,lodge?-current.hw+1.85:1.547,lodge?-current.hd+1.87:current.hd*.55)
       light.position.set(fire.x,current.y+(lodge?1.13:2.39),fire.z)
       light.color.set(lodge?0xff973e:0xffe0b0)
       light.intensity=lodge?11+1.36*Math.sin(climate.elapsed*9):7.5
     }else if(point){
       light.color.set(point.hearth?0xff8b38:0xffb462)
       light.position.set(point.x,point.y,point.z)
       const t=climate.elapsed
       const power=point.hearth?3.11+climate.night*10.6+1.167*Math.sin(t*7.21)+1.27*Math.sin(t*14.18):.49+climate.night*10.62
       light.intensity=power*(1-smooth(12,26,Math.sqrt(i?next:best)))
     }
   }
 }
}
