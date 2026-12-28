import * as T from 'three'
import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
const art=JSON.parse(await readFile('src/art.json','utf8'))
export async function fixtures(names){
 globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:4,height:4})
 globalThis.ProgressEvent=class{}
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),models={}
 for(const name of names){
   const list=art['assets/'+name+'.glb']
   const data=Buffer.concat(await Promise.all(list.map(async ([url,start,end])=>(await readFile('docs/'+url)).subarray(start,end))))
   const g=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
   g.scene.updateMatrixWorld(true);g.box=new T.Box3().setFromObject(g.scene,true)
   models[name]=g
 }
 return {models,spawn:name=>clone(models[name].scene)}
}
