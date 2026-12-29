import * as T from 'three'
import {Riding} from '../src/riding.js'
import {Space,buildings} from '../src/space.js'
import {sites,START,ground} from '../src/land.js'
import {interiors} from '../src/rooms.js'
import {dist} from '../src/core.js'
const space=new Space()
for(const [i,a] of buildings.entries())interiors(a,new T.Group(),{},space,i)
let done=0
for(const target of sites){
 const ride=new Riding(space,null)
 ride.travelTo(target,true)
 let frames=0
 const dt=1/30
 while(ride.guide.auto&&frames<9000){
   ride.update(dt,{power:0});frames++
 }
 const p=ride.p
 console.log(target.id,ride.guide.target?'fail':'pass',Math.round(frames/30),Math.round(ride.travel),p.x.toFixed(2),p.z.toFixed(2),Math.round(dist(p,target)))
 if(!ride.guide.target)done++
}
console.log('completed',done,'of',sites.length)
