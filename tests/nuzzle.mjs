// Measure separation on the real, skinned muzzle mesh at three family beats.
// This catches invisible gaps between two landmarks that are close in rig space.
import assert from 'node:assert/strict'
import {fixtures} from './fixtures.mjs'
import {scenes} from './plates.mjs'
import {Mustang} from '../src/horse.js'
import {nuzzle} from '../src/sharing.js'
import * as T from 'three'
const lib=await fixtures(['silver'])
const a=new Mustang(lib),m=new Mustang(lib,null,'willow')
function muzzle(h){
 const mesh=h.root.getObjectByProperty('isSkinnedMesh',true)
 const attr=mesh.geometry.attributes.coat,ids=[]
 for(let i=0;i<attr.count;i++)if(attr.getZ(i)>1.076)ids.push(i)
 return ()=>ids.map(i=>mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld))
}
const A=muzzle(a),M=muzzle(m)
const frames=scenes(['muzzle','greeting','nest'])
assert.equal(frames.length,3)
for(const o of frames){
 const gaps=[],overlap=[]
 const p=o.hero,w=o.roles.willow
 for(let delta=-1.25;delta<1.32;delta+=1/18){
  a.clock=o.time+delta;m.clock=w.clock+delta
  a.advance(0,p,false);m.advance(0,w,false)
  const info=()=>{
    const tip=h=>h.bones.head.localToWorld(new T.Vector3(0,-.061,.188))
    let near=9,cross=Infinity
    const y=A(),z=M()
    for(const aa of y)for(const ww of z){
      near=Math.min(near,aa.distanceToSquared(ww))
      if(Math.abs(aa.z-ww.z)<.007&&Math.abs(aa.y-ww.y)<.007)cross=Math.min(cross,aa.x-ww.x)
    }
    return [tip(a).distanceTo(tip(m)),Math.sqrt(near),cross].map(t=>+t.toFixed(4))
  }
  const anchors=[...a.body.position.toArray(),...m.body.position.toArray()]
  nuzzle(a,m,p.nuzzle)
  const [,near,cross]=info()
  assert.deepEqual([...a.body.position.toArray(),...m.body.position.toArray()],anchors)
  gaps.push(near)
  overlap.push(cross)
 }
 console.log(o.name,gaps.length,'samples, nearest vertices at',Math.min(...gaps),'to',Math.max(...gaps),'cross',Math.min(...overlap))
 assert.ok(Math.max(...gaps)<.023)
 assert.ok(Math.min(...overlap)>-.003)
}
