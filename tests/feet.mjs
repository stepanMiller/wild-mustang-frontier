import {fixtures} from './fixtures.mjs'
import {Mustang} from '../src/horse.js'
import {Walker} from '../src/rig.js'
import * as T from 'three'
const lib=await fixtures(['silver','rider'])
const horse=new Mustang(lib),p=new T.Vector3()
horse.trailHeight=()=>0
const sample=horse.root.getObjectByProperty('isSkinnedMesh',true)
const buckets=[[],[],[],[]]
for(let i=0;i<sample.geometry.attributes.position.count;i++){
 sample.getVertexPosition(i,p).applyMatrix4(sample.matrixWorld)
 if(p.y<.205)buckets[(p.z>0?0:2)+(p.x>0?0:1)].push(i)
}
export function checkHoof(leg){
 let min=7
 for(const j of buckets[leg.index]){
   sample.getVertexPosition(j,p).applyMatrix4(sample.matrixWorld)
   min=Math.min(min,p.y)
 }
 return min
}
const rider=new Walker(lib,'rider')
horse.seat.add(rider.wrap)
for(const speed of [0,1.48,2.64,4.38,6.21,9.51,13.1]){
 const dt=1/60,stats=[],steps=[],tread=[],pivots=[]
 horse.rate=speed
 let t=0
 for(let i=0;i<120;i++){
   t+=dt
   const hits=horse.advance(dt,{x:0,y:0,z:t*speed,heading:0,speed})
   rider.ride(speed,horse.phase,0,0,0,t)
   horse.body.updateMatrixWorld(true)
   for(const hit of hits)steps.push(hit.leg)
   for(const leg of horse.legs){
     const min=checkHoof(leg)
     if(!speed||leg.contact)tread.push(min)
     stats.push(min)
     if(leg.contact)pivots.push(leg.plant.y)
   }
 }
 const range=a=>[Math.min(...a),a.reduce((t,i)=>t+i,0)/a.length,Math.max(...a)].map(i=>i.toFixed(4)).join(' ')
 console.log(speed,'all',range(stats),'stance',range(tread),'pivot',range(pivots),'beat',steps.join(''))
}
