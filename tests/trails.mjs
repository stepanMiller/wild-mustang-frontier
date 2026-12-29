import {start,map} from './road.mjs'
import {Scenery} from './scenery.mjs'
import {places} from '../src/journal.js'
import {dist} from '../src/core.js'
import assert from 'node:assert/strict'
const geo=map()
geo.space.ecology=new Scenery()
const targets=places.slice(1).concat(places[0])
let s=start('wild',null,geo)
let done=0
const failed=[]
for(const target of targets){
 if(process.env.RADIAL&&target.id!=='home')s=start('wild',null,geo)
 const ride=s.ride,from=ride.travel
 ride.travelTo(target,true)
 let frames=0
 const dt=1/30
 while(ride.guide.auto&&frames<30*320){
   s.step(dt)
   frames++
 }
 const p=ride.p,success=dist(p,target)<4
 console.log(target.id,success?'pass':'fail',Math.round(frames/30),Math.round(ride.travel-from),p.x.toFixed(2),p.z.toFixed(2),Math.round(dist(p,target)))
 if(success)done++
 else failed.push({id:target.id,goal:ride.guide.goal&&[ride.guide.goal.x,ride.guide.goal.z],attempt:ride.guide.attempt})
}
console.log('completed',done,'of',targets.length)
assert.deepEqual(failed,[])
