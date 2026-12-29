import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {fixtures} from './fixtures.mjs'
import {Mustang} from '../src/horse.js'

// Check the deformed hair, not just the tail joints. The optional vertex
// shader adds lift and moves ends further back. This is the conservative pose.
test('long tail stays above level ground and clear of the hocks at gallop',async()=>{
 const lib=await fixtures(['silver'])
 const point=new Vector3()
 for(const role of ['amber','willow']){
   const horse=new Mustang(lib,null,role)
   horse.trailHeight=()=>0
   const mesh=horse.root.getObjectByProperty('isSkinnedMesh',true)
   const {coat}=mesh.geometry.attributes
   const ends=[]
   for(let i=0;i<coat.count;i++)if(coat.getW(i)>.45&&coat.getY(i)<.918)ends.push(i)
   assert.ok(ends.length>60)
   for(const speed of [0,1.25,3.25,7.6,12.6]){
     let floor=Infinity,near=-Infinity
     for(let i=0;i<84;i++){
       horse.phase=(i%21)/21;horse.clock=i*.078;horse.rate=speed
       horse.advance(0,{x:0,y:0,z:0,heading:0,speed})
       let z=0,count=0
       for(let j=0;j<ends.length;j+=5){
         mesh.getVertexPosition(ends[j],point).applyMatrix4(mesh.matrixWorld)
         floor=Math.min(floor,point.y);z+=point.z;count++
       }
       near=Math.max(near,z/count)
     }
     assert.ok(floor>.015,role+' tail near ground at '+speed+': '+floor)
     if(speed>7)assert.ok(near<-1.1,role+' tail in stride at '+speed+': '+near)
   }
 }
})
