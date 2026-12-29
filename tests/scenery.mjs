import {Ecology,scatter} from '../src/ecology.js'
// Collision queries only. Plant the same rocks and trees as the streamed world.
export class Scenery{
 constructor(){
   const cells=new Map()
   this.near=[];this.wood={get(id){
     if(!cells.has(id)){
       const z=Math.round(id/4096)
       cells.set(id,{data:scatter(id-z*4096,z)})
     }
     return cells.get(id)
   }}
 }
 colliders(...args){return Ecology.prototype.colliders.apply(this,args)}
}
