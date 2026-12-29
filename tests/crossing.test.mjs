import test from 'node:test'
import assert from 'node:assert/strict'
import {start,map} from './road.mjs'
import {Scenery} from './scenery.mjs'
import {steerByHand} from './hand.mjs'

test('following the manual bearing leads clear of both railway signal posts',()=>{
 const geo=map()
 geo.space.ecology=new Scenery()
 const s=start('cross',null,geo),r=s.ride
 s.chat.end()
 const check=(x,z)=>{
   const log={stage:'cross',index:1}
   r.moveTo(x,z,Math.PI*.5)
   r.p.speed=x<-55?3.63:0
   for(let i=0;i<69&&r.p.x<-49.83;i++){
      const c=steerByHand(s,log)
      for(let j=0;j<16;j++)r.update(1/60,c)
   }
   assert.ok(!s.guided&&!r.guide.auto)
   assert.ok(r.p.x>=-49.83,'from '+[x,z]+' stopped at '+[r.p.x,r.p.z])
 }
 // First reproduce the exact stall seen while playing with the touch pad.
 check(-53.944,1.67)
 for(const x of [-76,-69,-65,-63.1,-61,-57,-54.66,-53.944]){
   for(let j=-8;j<=20;j++)check(x,j*.25)
 }
})
