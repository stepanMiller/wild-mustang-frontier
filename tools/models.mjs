// Build-time art tooling. The finished game never contacts any model provider.
import {NodeIO, Logger} from '@gltf-transform/core'
import {ALL_EXTENSIONS} from '@gltf-transform/extensions'
import {dedup, meshopt, prune, resample, simplify, weld, unpartition} from '@gltf-transform/functions'
import {MeshoptSimplifier,MeshoptEncoder,MeshoptDecoder} from 'meshoptimizer'
import path from 'node:path'
import fs from 'node:fs/promises'
import sharp from 'sharp'
import {createHash} from 'node:crypto'

const [base,...only]=process.argv.slice(2)
if(!base) throw Error('node tools/models.mjs <directory of licensed originals> [asset ...]')
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
 'meshopt.encoder':MeshoptEncoder,'meshopt.decoder':MeshoptDecoder
})
await Promise.all([MeshoptEncoder.ready,MeshoptSimplifier.ready,MeshoptDecoder.ready])
const hum=/^(walk|jog|sprint|greeting|idle-subtle)$/, pet=/^(idle|walk|run|canter|gallop|jump|lookaround|trot|eat|graze|call|fly|glide|soar|flight|takeoff|flap|land|drink|scratch|peck|idle2)$/i
const list=[
 ['silver','grab',37500,1536,1024,pet],
 ['rider','cowboy-character-rig',19900,1792,768,hum],
 ['rancher','cowgirl-character-rig',19900,2048,896,hum],
 ['dun','mustang-horse-rig',6100,640,0,pet],
 ['bay','bay-horse-rig',6000,640,0,pet],
 ['black','black-stallion-horse-rig',5700,640,0,pet],
 ['bison','american-bison-rig',5800,640,0,pet],
 ['deer','mule-deer-buck-rig',5400,640,0,pet],
 ['eagle','golden-eagle-rig',3500,384,0,pet],
 ['coach','western-stagecoach',15200,1024,512],
 ['porter','bartender-character',7400,768,384],
 ['foreman','western-cowboy-character',8700,768,384],
 ['grower','female-farmer-character',8200,768,384],
 ['hay','farmer-in-overalls',8100,768,384],
 ['keg','../poly/barrel_03/barrel_03.gltf',1750,512,256],
 ['granite','../poly/boulder_01/boulder_01.gltf',640,512,384],
 ['outcrop','../poly/namaqualand_boulder_04/namaqualand_boulder_04.gltf',880,768,512],
 ['sage','../poly/shrub_01/shrub_01.gltf',1100,512,0]
]
await fs.mkdir('docs/assets',{recursive:true})
const triangles=root=>root.listMeshes().reduce((s,m)=>s+m.listPrimitives().reduce((t,p)=>t+(p.getIndices()||p.getAttribute('POSITION')).getCount()/3,0),0)
const results=[]
for(const [name,source,budget,maxSize,normalSize,clips] of list){
 if(only.length && !only.includes(name))continue
 const sourcePath=path.resolve(base,source.endsWith('gltf')?source:source+'.glb')
 try{
 const doc=await io.read(sourcePath)
 doc.setLogger(new Logger(Logger.Verbosity.ERROR))
 const root=doc.getRoot()
 const start=triangles(root)
 for(const anim of root.listAnimations()){
   if(!clips||!clips.test(anim.getName()))anim.dispose()
   else anim.setName(anim.getName().toLowerCase())
 }
 const used=new Map()
 for(const m of root.listMaterials()){
   const c=m.getBaseColorTexture(),n=m.getNormalTexture()
   if(c)used.set(c,maxSize)
   if(n && normalSize)used.set(n,normalSize)
   else m.setNormalTexture(null)
   if(c!==m.getOcclusionTexture())m.setOcclusionTexture(null)
   m.setMetallicRoughnessTexture(null).setMetallicFactor(name==='stove'?.48:0).setRoughnessFactor(name==='stove'?.67:name==='silver'?.71:.84)
   if(m.getNormalTexture())m.setNormalScale(name==='silver'?.65:.72)
 }
 for(const [t,size] of used){
   const img=sharp(t.getImage()).resize(size,size,{fit:'inside',withoutEnlargement:true})
   const alpha=(await img.metadata()).hasAlpha
   const out=alpha?await img.webp({quality:84,alphaQuality:90}).toBuffer():await img.jpeg({quality:size>1024?88:82,chromaSubsampling:'4:2:0',mozjpeg:true}).toBuffer()
   if(alpha){
     const {EXTTextureWebP}=await import('@gltf-transform/extensions')
     doc.createExtension(EXTTextureWebP).setRequired(true)
   }
   t.setImage(out).setURI('').setMimeType(alpha?'image/webp':'image/jpeg')
 }
 if(name==='granite'){
   for(const mesh of root.listMeshes())for(const prim of mesh.listPrimitives()){
     prim.setAttribute('TANGENT',null).setAttribute('NORMAL',null)
   }
 }
 await doc.transform(prune(),dedup(),weld())
 if(start>budget)await doc.transform(simplify({simplifier:MeshoptSimplifier,ratio:budget/start,error:name==='granite'?.2:.035,lockBorder:false}))
 if(name==='granite'){
   const {normals}=await import('@gltf-transform/functions')
   await doc.transform(normals())
 }
 await doc.transform(resample({tolerance:.00035}),prune(),dedup(),unpartition(),meshopt({encoder:MeshoptEncoder,level:'high',quantizePosition:14,quantizeTexcoord:13,quantizeWeights:8}))
 const bin=await io.writeBinary(doc)
 await fs.writeFile('docs/assets/'+name+'.glb',bin)
 const rec={name,source,original:createHash('sha256').update(await fs.readFile(sourcePath)).digest('hex'),triangles:triangles(root),bytes:bin.byteLength,animations:root.listAnimations().map(a=>a.getName())}
 console.log(name,start,rec.triangles,rec.bytes,rec.animations.join(','))
 results.push(rec)
 }catch(e){console.error(name,e.message);process.exitCode=1}
}
if(!only.length)await fs.writeFile('design/assets.json',JSON.stringify(results,null,2)+'\n')
else {
 const previous=JSON.parse(await fs.readFile('design/assets.json','utf8')).filter(a=>!only.includes(a.name))
 await fs.writeFile('design/assets.json',JSON.stringify(previous.concat(results),null,2)+'\n')
}
