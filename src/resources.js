import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import art from './art.json'
import sounds from './sound.json'

const index={...art,...sounds}
const files=new Map()
const groupProgress=new Map()
let callback=null
export const progress=fn=>{callback=fn}
export const clearPacks=()=>files.clear()
export function recording(id){
 const key=sounds['audio/'+id+'.mp3']?.[0]?.[0]
 if(!key)throw Error('Нет записи '+id)
 return globalThis.FRONTIER_FILES?.[key]||key
 }
export async function binary(key){
 const chunks=index[key]
 if(!chunks)throw Error('Ресурс не найден — '+key)
 const buffers=await Promise.all(chunks.map(async ([name,from,to,size])=>{
   if(!files.has(name)){
     const run=async()=>{
       for(let i=0;i<3;i++){
         try{
           const url=globalThis.FRONTIER_FILES?.[name]||name
           const res=await fetch(url,{cache:i?'reload':'default'})
           if(!res.ok)throw Error(name+' ('+res.status+')')
           const data=new Uint8Array(await res.arrayBuffer())
           if(data.length!==size) throw Error('Обрыв загрузки '+name)
           groupProgress.set(name,size)
           callback?.(Array.from(groupProgress.values()).reduce((a,b)=>a+b,0))
           return data
         }catch(e){
           if(i===2){files.delete(name);throw e}
           await new Promise(resolve=>setTimeout(resolve,350*(i+1)))
         }
       }
     }
     files.set(name,run())
   }
   const data=await files.get(name)
   return data.subarray(from,to)
 }))
 const out=new Uint8Array(buffers.reduce((n,b)=>n+b.length,0))
 let cursor=0
 for(const data of buffers){out.set(data,cursor);cursor+=data.length}
 return out.buffer
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
export class Library{
 constructor(){this.models={};this.textures={};this.inflight=new Map()}
 async texture(name){
   const bytes=await binary('assets/'+name+'.webp')
   const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
   try{
     const tex=await new T.TextureLoader().loadAsync(url)
     tex.colorSpace=name==='surface'?T.NoColorSpace:T.SRGBColorSpace
     tex.flipY=false
     tex.wrapS=T.RepeatWrapping
     tex.anisotropy=name==='earth'||name==='surface'?4:2
     this.textures[name]=tex
     return tex
   }finally{URL.revokeObjectURL(url)}
 }
 async model(name){
   if(!this.inflight.has(name)){
     this.inflight.set(name,(async()=>{
       const data=await binary('assets/'+name+'.glb')
       const g=await loader.parseAsync(data,'')
       g.scene.updateMatrixWorld()
       g.box=new T.Box3().setFromObject(g.scene,true)
       g.scene.traverse(n=>{
         if(n.isMesh){
           n.castShadow=n.receiveShadow=true
           if(n.isSkinnedMesh){
             // Clips are in place. Cover the motion of neck, legs and reins
             // while allowing the camera AND shadow frusta to reject a rig.
             n.computeBoundingSphere()
             n.boundingSphere.radius*=1.52
             n.frustumCulled=true
           }
           if(n.material.map)n.material.map.anisotropy=2
         }
       })
       this.models[name]=g
       return g
     })().catch(e=>{this.inflight.delete(name);throw e}))
   }
   return this.inflight.get(name)
 }
 async prepare(){
   await Promise.all(['earth','surface','skies','leaves'].map(n=>this.texture(n)).concat(['silver','rider','rancher','granite','outcrop','coach'].map(n=>this.model(n))))
 }
 async people(){await Promise.all(['porter','foreman','grower','hay'].map(n=>this.model(n)))}
 async wild(){await Promise.all(['bay','dun','black','bison','deer','eagle','sage'].map(n=>this.model(n)))}
 spawn(name){return clone(this.models[name].scene)}
 prop(name,x,y,z,yaw=0,scale=1){
   const model=this.models[name],group=new T.Group(),obj=model.scene.clone()
   const center=model.box.getCenter(new T.Vector3())
   obj.position.set(-center.x,-model.box.min.y,-center.z);group.add(obj)
   group.scale.setScalar(scale);group.position.set(x,y,z);group.rotation.y=yaw
   return group
 }
}
