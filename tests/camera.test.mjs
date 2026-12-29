import test from 'node:test'
import assert from 'node:assert/strict'
import {Space} from '../src/space.js'
import {ground,site,reserved} from '../src/land.js'
import {scatter} from '../src/ecology.js'

test('The mountain tents, guy ropes and fire share a level clearing',()=>{
 const {x,z}=site.camp,h=ground(x,z)
 for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
   assert.equal(ground(x+i,z+j),h)
   assert.ok(reserved(x+i,z+j))
 }
 for(let i=Math.floor((x-10)/64);i<=Math.floor((x+10)/64);i++)
   for(let j=Math.floor((z-10)/64);j<=Math.floor((z+10)/64);j++){
      const {trees,rocks}=scatter(i,j)
      for(const c of [...trees,...rocks])assert.ok(Math.abs(x-c.x)>9||Math.abs(z-c.z)>9)
   }
})

test('The chase camera stops in front of solid scenery and clears short rocks',()=>{
 const space=new Space(),{x,z}=site.camp,y=ground(x,z)+1.32
 const a={x,y,z},b={x:x+6,y,z}
 const obj={x:x+3,y,z,r:.362,base:y-2,top:y+4}
 let calls=0
 space.ecology={colliders:(cx,cz,span)=>{
   calls++
   assert.ok(Math.abs(cx-x-3)<.01&&span>3)
   return [obj]
 }}
 const arm=space.camera(a,b)
 assert.equal(calls,1)
 assert.ok(arm>.32&&arm<.424)
 obj.top=y-.181
 assert.equal(space.camera(a,b),1)
 obj.top=y+3;obj.z+=1.08
 assert.equal(space.camera(a,b),1)
})
